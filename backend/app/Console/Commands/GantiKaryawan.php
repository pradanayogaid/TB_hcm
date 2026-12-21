<?php

namespace App\Console\Commands;

use App\Models\Department;
use App\Models\Division;
use App\Models\Employee;
use App\Models\EmployeeProfile;
use App\Models\LeaveRequest;
use App\Models\Overtime;
use App\Models\Position;
use App\Models\SalaryAdjustment;
use App\Models\Timesheet;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class GantiKaryawan extends Command
{
    protected $signature = 'hcm:ganti-karyawan
        {file : JSON hasil DATA_KARYAWAN.xlsx}
        {--commit : simpan permanen (tanpa ini = SIMULASI, semua dibatalkan/ROLLBACK)}
        {--backup-file= : berkas cadangan pg_dump (wajib bila --commit)}';

    protected $description = 'Mengganti SELURUH data karyawan dengan DATA_KARYAWAN.xlsx (bawaan: simulasi)';

    public function handle(): int
    {
        $path = $this->argument('file');
        if (! is_file($path)) {
            $this->error("Berkas tidak ditemukan: $path");

            return self::FAILURE;
        }
        $rows = json_decode(file_get_contents($path), true)['rows'] ?? [];
        if (count($rows) < 1) {
            $this->error('JSON kosong.');

            return self::FAILURE;
        }
        $commit = (bool) $this->option('commit');
        if ($commit) {
            $bf = $this->option('backup-file');
            if (! $bf || ! is_file($bf) || filesize($bf) < 10000) {
                $this->error('--commit butuh --backup-file=<berkas pg_dump> yang ada dan berukuran wajar.');

                return self::FAILURE;
            }
        }
        if ($err = $this->validateRows($rows)) {
            $this->error($err);

            return self::FAILURE;
        }
        if (! DB::table('users')->where('role', 'admin')->exists()) {
            $this->error('Tidak ada akun admin; dibatalkan agar tidak terkunci.');

            return self::FAILURE;
        }

        $this->warn($commit ? '== MODE SIMPAN PERMANEN ==' : '== MODE SIMULASI (ROLLBACK di akhir) ==');
        DB::beginTransaction();
        try {
            $this->purge();
            Model::withoutEvents(fn () => $this->build($rows));
            $this->verify($rows);
            if ($commit) {
                DB::commit();
                $this->info('SELESAI: data karyawan baru DISIMPAN.');
            } else {
                DB::rollBack();
                $this->warn('SIMULASI selesai: semua perubahan DIBATALKAN. Jalankan lagi dengan --commit --backup-file=... untuk menyimpan.');
            }
        } catch (\Throwable $e) {
            DB::rollBack();
            $this->error('GAGAL (dibatalkan, database tidak berubah): '.$e->getMessage());

            return self::FAILURE;
        }

        return self::SUCCESS;
    }

    private function validateRows(array $rows): ?string
    {
        foreach (['code', 'email', 'name'] as $k) {
            $vals = array_map(fn ($r) => mb_strtolower(trim((string) ($r[$k] ?? ''))), $rows);
            if (in_array('', $vals, true)) {
                return "Ada baris dengan $k kosong.";
            }
            if (count($vals) !== count(array_unique($vals)) && $k !== 'name') {
                return "Ada $k ganda di JSON.";
            }
        }
        foreach ($rows as $r) {
            foreach (['position_title', 'company', 'join_date', 'employment_type'] as $k) {
                if (empty($r[$k])) {
                    return "Baris sumber {$r['source_row']}: $k kosong.";
                }
            }
            if (mb_strlen($r['code']) > 20) {
                return "Kode terlalu panjang (baris sumber {$r['source_row']}).";
            }
        }

        return null;
    }

    private function levelFor(string $title): string
    {
        $t = mb_strtolower(trim($title));
        if (in_array($t, ['direktur', 'wakil direktur'], true)) {
            return 'Direktur';
        }
        if (str_starts_with($t, 'manajer')) {
            return 'Manager';
        }
        if (str_contains($t, 'leader')) {
            return 'Supervisor';
        }

        return 'Staff';
    }

    private function purge(): void
    {
        $this->line('== SEBELUM: employees = '.DB::table('employees')->count().', users = '.DB::table('users')->count());
        $refs = DB::select("select c.conrelid::regclass::text as tabel, a.attname as kolom, c.confdeltype as aksi
            from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
            where c.contype = 'f' and c.confrelid = 'employees'::regclass order by 1, 2");
        $aksiNama = ['a' => 'NO ACTION', 'r' => 'RESTRICT', 'c' => 'CASCADE', 'n' => 'SET NULL'];
        $this->line('Data yang terhubung ke karyawan (akan ikut terhapus bila CASCADE/RESTRICT):');
        foreach ($refs as $r) {
            $n = DB::table($r->tabel)->whereNotNull($r->kolom)->count();
            if ($n > 0) {
                $this->line(sprintf('   %-28s %-12s %-10s %d baris', $r->tabel, $r->kolom, $aksiNama[$r->aksi] ?? $r->aksi, $n));
            }
        }
        // RESTRICT / NO ACTION harus dihapus lebih dulu
        foreach ($refs as $r) {
            if (in_array($r->aksi, ['a', 'r'], true)) {
                $n = DB::table($r->tabel)->whereNotNull($r->kolom)->delete();
                $this->line("   dihapus lebih dulu: {$r->tabel} ($n baris)");
            }
        }
        $n = DB::table('employees')->delete();
        $this->line("   employees dihapus: $n baris");

        // langkah persetujuan milik data yang sudah hilang
        foreach ([LeaveRequest::class, Overtime::class, Timesheet::class, SalaryAdjustment::class] as $m) {
            $tbl = (new $m)->getTable();
            $n = DB::table('approval_steps')->where('approvable_type', $m)
                ->whereNotIn('approvable_id', DB::table($tbl)->select('id'))->delete();
            $this->line("   approval_steps yatim ($m): $n baris dihapus");
        }

        // akun karyawan demo (akun admin/hrd/finance/manajemen dipertahankan)
        $ids = DB::table('users')->where('role', 'karyawan')->pluck('id')->all();
        $adminId = DB::table('users')->where('role', 'admin')->orderBy('id')->value('id');
        if ($ids) {
            $ufks = DB::select("select c.conrelid::regclass::text as tabel, a.attname as kolom, c.confdeltype as aksi
                from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
                where c.contype = 'f' and c.confrelid = 'users'::regclass and c.confdeltype in ('a','r')");
            foreach ($ufks as $f) {
                $n = DB::table($f->tabel)->whereIn($f->kolom, $ids)->count();
                if ($n === 0) {
                    continue;
                }
                $nullable = DB::selectOne('select is_nullable from information_schema.columns where table_name = ? and column_name = ?', [trim($f->tabel, '"'), $f->kolom]);
                $nilai = ($nullable && $nullable->is_nullable === 'YES') ? null : $adminId;
                DB::table($f->tabel)->whereIn($f->kolom, $ids)->update([$f->kolom => $nilai]);
                $this->line("   {$f->tabel}.{$f->kolom}: $n baris dialihkan ke ".($nilai === null ? 'NULL' : "admin #$adminId"));
            }
            DB::table('personal_access_tokens')->where('tokenable_type', 'App\\Models\\User')->whereIn('tokenable_id', $ids)->delete();
            if (Schema::hasTable('sessions')) {
                DB::table('sessions')->whereIn('user_id', $ids)->delete();
            }
            DB::table('users')->whereIn('id', $ids)->delete();
            $this->line('   akun karyawan demo dihapus: '.count($ids));
        }
        $this->line('Akun yang dipertahankan: '.DB::table('users')->orderBy('id')->get(['id', 'role'])->map(fn ($u) => "#{$u->id}:{$u->role}")->implode(', '));
    }

    private function build(array $rows): void
    {
        $deps = [];
        foreach (array_unique(array_column($rows, 'company')) as $company) {
            $div = Division::firstOrCreate(['name' => $company]);
            $deps[$company] = Department::firstOrCreate(['name' => $company], ['division_id' => $div->id, 'status' => 'Aktif']);
        }
        $positions = [];
        foreach ($rows as $r) {
            $key = $r['company'].'|'.$r['position_title'];
            $positions[$key] ??= Position::firstOrCreate(
                ['department_id' => $deps[$r['company']]->id, 'title' => $r['position_title']],
                ['level' => $this->levelFor($r['position_title']), 'status' => 'Aktif']
            );
        }
        foreach ($rows as $r) {
            $e = Employee::create([
                'code' => $r['code'], 'position_id' => $positions[$r['company'].'|'.$r['position_title']]->id,
                'name' => $r['name'], 'email' => $r['email'], 'phone' => $r['phone'], 'gender' => $r['gender'],
                'birth_date' => $r['birth_date'], 'join_date' => $r['join_date'], 'employment_type' => $r['employment_type'],
                'status' => 'Aktif', 'base_salary' => 0, 'bank_account' => $r['bank_account'],
            ]);
            EmployeeProfile::create([
                'employee_id' => $e->id, 'company' => $r['company'], 'employment_status_raw' => $r['employment_status_raw'],
                'nik' => $r['nik'], 'birth_place' => $r['birth_place'], 'address' => $r['address'], 'ptkp' => $r['ptkp'],
                'bank_name' => $r['bank_name'], 'education' => $r['education'], 'major' => $r['major'],
                'blood_type' => $r['blood_type'], 'disc_type' => $r['disc_type'], 'disc_note' => $r['disc_note'],
                'coretax' => $r['coretax'], 'source_row' => $r['source_row'],
                'needs_review' => $r['needs_review'], 'review_notes' => $r['review_notes'] ?: null,
            ]);
        }
    }

    private function verify(array $rows): void
    {
        $n = DB::table('employees')->count();
        abort_unless($n === count($rows), 500, "Jumlah karyawan $n tidak sama dengan JSON ".count($rows));
        abort_unless(DB::table('employee_profiles')->count() === $n, 500, 'Jumlah profil tidak sama.');
        $this->line("== SESUDAH: employees = $n, profil = ".DB::table('employee_profiles')->count());
        $this->line('   divisi baru: '.DB::table('divisions')->whereIn('name', array_unique(array_column($rows, 'company')))->count()
            .', posisi dipakai: '.DB::table('employees')->distinct()->count('position_id'));
        $by = DB::table('employee_profiles')->select('company', DB::raw('count(*) as n'))->groupBy('company')->orderBy('company')->get();
        $this->line('   per perusahaan: '.$by->map(fn ($x) => "$x->company=$x->n")->implode(', '));
        $ty = DB::table('employees')->select('employment_type', DB::raw('count(*) as n'))->groupBy('employment_type')->orderBy('employment_type')->get();
        $this->line('   tipe: '.$ty->map(fn ($x) => "$x->employment_type=$x->n")->implode(', '));
        $this->line('   perlu ditinjau: '.DB::table('employee_profiles')->where('needs_review', true)->count());
        $this->line('   TIDAK disentuh: payroll_periods = '.DB::table('payroll_periods')->count().' (periode tetap ada, isi item karyawan lama sudah hilang)');
    }
}
