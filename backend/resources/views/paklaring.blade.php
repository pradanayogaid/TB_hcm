<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Paklaring {{ $letter->number }} - {{ $employee->name }}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #f1f1f1; font-family: 'Times New Roman', Times, serif; font-size: 11pt; color: #111; }
  .toolbar { max-width: 1200px; margin: 12px auto 0; padding: 0 16mm; text-align: right; }
  .toolbar button { font: inherit; padding: 6px 14px; cursor: pointer; }
  .sheet { background: #fff; width: 100%; max-width: 1200px; min-height: 100vh; margin: 0 auto; padding: 14mm 16mm 10mm; display: flex; flex-direction: column; }
  .kop { margin-bottom: 10pt; }
  .kop img { width: 100%; height: auto; display: block; }
  .body { flex: 1; }
  .body p { margin: 1.5pt 0; line-height: 1.3; }
  .title { text-align: center; font-weight: 700; font-size: 13pt; letter-spacing: 1pt; margin: 6pt 0 2pt; text-decoration: underline; }
  .nomor { text-align: center; margin-bottom: 12pt; }
  .spacer { height: 8pt; }
  .data { margin: 2pt 0; }
  .data .row { display: flex; margin: 1.5pt 0; }
  .data .lbl { flex: none; width: 128pt; }
  .data .sep { flex: none; width: 10pt; }
  .data .val { flex: 1; }
  .ttd { margin-top: 10pt; margin-left: 66%; }
  .ttd p { margin: 0; line-height: 1.3; }
  .ttd .space { height: 52pt; display: flex; align-items: flex-end; }
  .ttd .space img { max-height: 52pt; }
  .footer { margin-top: 14pt; }
  .footer img { width: 100%; display: block; }
  @media print {
    body { background: #fff; }
    .toolbar { display: none; }
    .sheet { margin: 0; width: auto; max-width: none; min-height: auto; padding: 8mm 10mm 6mm; }
    .footer { position: fixed; bottom: 6mm; left: 10mm; right: 10mm; padding: 0; }
    @page { size: A4; margin: 0; }
  }
</style>
</head>
<body>
@php
  $bulan = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  $fmt = fn ($d) => $d ? ((int) substr($d, 8, 2)).' '.$bulan[(int) substr($d, 5, 2)].' '.substr($d, 0, 4) : '-';
  $join = $employee->join_date?->format('Y-m-d');
  $end = $letter->end_date?->format('Y-m-d');
  $lahir = trim(($employee->birth_place ? $employee->birth_place.', ' : '').($employee->birth_date ? $fmt($employee->birth_date->format('Y-m-d')) : '')) ?: '-';
  $position = $employee->position?->title ?? '-';
@endphp
<div class="toolbar"><button onclick="window.print()">Cetak / Simpan PDF</button></div>
<div class="sheet">
  <div class="kop"><img src="{{ asset('assets/kop-laporan.jpg') }}" alt="Kop CV Teknologi Berjaya"></div>
  <div class="body">
    <div class="title">SURAT KETERANGAN PENGALAMAN KERJA</div>
    <div class="nomor">Nomor: {{ $letter->number }}</div>

    <p>Yang bertanda tangan di bawah ini:</p>
    <div class="data">
      <div class="row"><span class="lbl">Nama</span><span class="sep">:</span><span class="val">Kukuh Supramono</span></div>
      <div class="row"><span class="lbl">Jabatan</span><span class="sep">:</span><span class="val">Direktur</span></div>
    </div>

    <p class="spacer"></p>
    <p>Dengan ini menerangkan bahwa:</p>
    <div class="data">
      <div class="row"><span class="lbl">Nama</span><span class="sep">:</span><span class="val">{{ $employee->name }}</span></div>
      <div class="row"><span class="lbl">Tempat, Tanggal Lahir</span><span class="sep">:</span><span class="val">{{ $lahir }}</span></div>
      <div class="row"><span class="lbl">Jabatan Terakhir</span><span class="sep">:</span><span class="val">{{ $position }}</span></div>
      <div class="row"><span class="lbl">Masa Kerja</span><span class="sep">:</span><span class="val">{{ $letter->masa_kerja }}</span></div>
    </div>

    <p class="spacer"></p>
    <p>Adalah benar pernah bekerja di CV. Teknologi Berjaya sebagai {{ $position }} terhitung sejak tanggal {{ $fmt($join) }} sampai dengan tanggal {{ $fmt($end) }}.</p>
    <p>Selama bekerja di perusahaan kami, yang bersangkutan telah melaksanakan tugas dan tanggung jawabnya dengan baik sesuai dengan posisi dan ketentuan perusahaan.</p>
    <p>Terhitung sejak tanggal tersebut, yang bersangkutan sudah tidak lagi bekerja di CV. Teknologi Berjaya.</p>
    <p>Demikian surat keterangan pengalaman kerja ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.</p>

    <p class="spacer"></p>
    <p style="margin-left:66%">Blitar, {{ $fmt($letter->issue_date?->format('Y-m-d')) }}</p>

    <div class="ttd">
      <p>Hormat kami,</p>
      <p>CV. TEKNOLOGI BERJAYA</p>
      <p class="space"><img src="{{ asset('assets/ttd-stampel.jpg') }}" alt="Tanda tangan direktur"></p>
      <p>Kukuh Supramono</p>
      <p>Direktur</p>
    </div>
  </div>
  <div class="footer"><img src="{{ asset('assets/footer-laporan.png') }}" alt="Footer"></div>
</div>
</body>
</html>
