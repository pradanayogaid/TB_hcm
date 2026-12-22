{{-- Offering letter siap cetak / simpan PDF (print browser). Layout mengikuti contoh FILE-HRD/1. Offering letter_Miftahul Ulum.docx. --}}
@php
    $bulan = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    $hari = ['Sunday'=>'Minggu','Monday'=>'Senin','Tuesday'=>'Selasa','Wednesday'=>'Rabu','Thursday'=>'Kamis','Friday'=>'Jumat','Saturday'=>'Sabtu'];
    $fmt = function ($date, $withDay = false) use ($bulan, $hari) {
        if (! $date) return '............';
        $t = strtotime($date);
        $text = (int) date('j', $t).' '.$bulan[(int) date('n', $t) - 1].' '.date('Y', $t);
        return $withDay ? $hari[date('l', $t)].', '.$text : $text;
    };
    $rupiah = 'Rp'.number_format((int) $letter->salary, 0, ',', '.').',-';
    $nama = $applicant?->name ?? '............';
@endphp
<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>Offering Letter {{ $letter->number }}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: 'Times New Roman', Times, serif; font-size: 11pt; color: #000; margin: 0; background: #f1f1f1; }
  .sheet { background: #fff; width: 100%; max-width: 1200px; min-height: 100vh; margin: 0 auto; padding: 24mm 60mm 16mm; display: flex; flex-direction: column; }
  .kop { margin-bottom: 12pt; }
  .kop img { width: 100%; height: auto; display: block; }
  .body { flex: 1; }
  .body p { margin: 0 0 1.5pt; line-height: 1.25; }
  .body p.tanggal { margin-left: 66%; }
  .perihal .judul { font-weight: bold; }
  .pembuka, .penutup { text-align: justify; }
  .spacer { height: 10pt; }
  .keterangan { margin: 4pt 0 2pt; }
  .keterangan .baris { display: flex; margin: 3pt 0; line-height: 1.25; }
  .keterangan .lbl { flex: none; width: 128pt; }
  .keterangan .sep { flex: none; width: 10pt; }
  .keterangan .val { flex: 1; }
  .ttd-table { width: 100%; border-collapse: collapse; margin-top: 8pt; }
  .ttd-table td { width: 50%; vertical-align: top; padding: 0; }
  .ttd-table td:last-child { padding-left: 28pt; text-align: right; }
  .ttd-table td:last-child .ttd-space { justify-content: flex-end; }
  .ttd-table p { margin: 0; line-height: 1.25; }
  .ttd-space { height: 52pt; display: flex; align-items: flex-end; }
  .ttd-space img { max-height: 52pt; max-width: 95%; }
  .footer { margin-top: auto; padding-top: 14pt; }
  .footer img { width: 100%; display: block; }
  .toolbar { max-width: 1200px; margin: 12px auto 0; padding: 0 60mm; text-align: right; }
  .toolbar button { font-family: sans-serif; font-size: 11pt; padding: 6px 14px; cursor: pointer; }
  @media print {
    body { background: #fff; }
    .sheet { margin: 0; width: auto; max-width: none; min-height: auto; padding: 15mm 25mm 8mm; }
    .toolbar { display: none; }
    .footer { position: fixed; bottom: 6mm; left: 25mm; right: 25mm; padding: 0; }
    @page { size: A4; margin: 0; }
  }
</style>
</head>
<body>
<div class="toolbar"><button onclick="window.print()">Cetak / Simpan PDF</button></div>
<div class="sheet">
  <div class="kop">
    <img src="{{ asset('assets/kop-laporan.jpg') }}" alt="Kop CV Teknologi Berjaya">
  </div>

  <div class="body">
    <p class="tanggal">Blitar, {{ $fmt($letter->letter_date) }}</p>
    <p>Nomor: {{ $letter->number }}</p>
    <p>Lampiran:-</p>
    <p class="perihal">Perihal: <span class="judul">Offering Letter</span></p>
    <div class="spacer"></div>
    <p>Kepada Yth,</p>
    <p>Sdr. {{ $nama }}</p>
    <div class="spacer"></div>

    <p class="pembuka">Dengan ini kami menyampaikan <b>Offering Letter</b> dari <b>CV Teknologi Berjaya</b> untuk posisi <b>{{ $letter->position_title }}</b>. Sesuai dengan informasi sebelumnya, dengan ini kami menawarkan ketentuan sebagai berikut:</p>

    <div class="keterangan">
      <div class="baris"><span class="lbl">Tanggal Bergabung</span><span class="sep">:</span><span class="val">{{ $fmt($letter->join_date, true) }}</span></div>
      <div class="baris"><span class="lbl">Posisi</span><span class="sep">:</span><span class="val">{{ $letter->position_title }}</span></div>
      <div class="baris"><span class="lbl">Gaji</span><span class="sep">:</span><span class="val">{{ $rupiah }} (Terbilang {{ $terbilang }})</span></div>
      <div class="baris"><span class="lbl">Tunjangan / Fasiltas</span><span class="sep">:</span><span class="val">{{ $letter->allowance }}</span></div>
      <div class="baris"><span class="lbl">PKWT</span><span class="sep">:</span><span class="val">{{ $letter->contract_type }}</span></div>
      <div class="baris"><span class="lbl">Lokasi Kerja</span><span class="sep">:</span><span class="val">{{ $letter->work_location }}</span></div>
      <div class="baris"><span class="lbl">Waktu Kerja</span><span class="sep">:</span><span class="val">{{ $letter->work_time }}</span></div>
    </div>
    <div class="spacer"></div>

    <p class="penutup">Kami ingin anda mulai bergabung sejak tanggal yang telah ditentukan dengan sistem kerja Work Form Anywhere dengan berorientasi kepada target dan hasil kerja. Setelah anda menerima dan mengerti isi surat ini harap untuk menandatangani dan mengembalikan kepada kami. Penawaran ini berlaku hingga <b>{{ $fmt($letter->valid_until, true) }}</b>. Kami yakin anda akan memberikan kontribusi yang baik di perusahaan dan jika ada hal yang perlu untuk didiskusikan, kami terbuka akan hal tersebut.</p>
    <div class="spacer"></div>

    <table class="ttd-table">
      <tr>
        <td>
          <p>Hormat Kami,</p>
          <p>CV Teknologi Berjaya</p>
          <div class="ttd-space"><img src="{{ asset('assets/ttd-stampel.jpg') }}" alt="Tanda tangan direktur"></div>
          <p>Kukuh Supramono</p>
          <p>Direktur</p>
        </td>
        <td>
          <p>Ttd menerima,</p>
          <p>&nbsp;</p>
          <div class="ttd-space">
            @if ($showSignature && $letter->signature_path)
              <img src="{{ asset('storage/'.$letter->signature_path) }}" alt="Tanda tangan {{ $nama }}">
            @endif
          </div>
          <p>{{ $nama }}</p>
        </td>
      </tr>
    </table>
  </div>

  <div class="footer">
    <img src="{{ asset('assets/footer-laporan.png') }}" alt="Footer CV Teknologi Berjaya">
  </div>
</div>
</body>
</html>
