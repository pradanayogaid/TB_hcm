<!doctype html>
<html lang="id">
<body style="margin:0;background:#f4f7fb;padding:28px;font-family:Arial,sans-serif;color:#17263b">
  <main style="max-width:640px;margin:0 auto;background:#fff;border:1px solid #dce5ef;border-radius:10px;overflow:hidden">
    <header style="padding:22px 26px;background:#1f56c5;color:#fff">
      <div style="font-size:12px;opacity:.85">PENGUMUMAN HR · {{ $number }}</div>
      <h1 style="margin:8px 0 0;font-size:22px">{{ $title }}</h1>
    </header>
    <section style="padding:24px 26px;line-height:1.65">
      <p style="margin:0 0 16px;color:#607086">Kategori: {{ $category }}</p>
      <div class="announcement-content">{!! $htmlContent !!}</div>
      <p style="margin:24px 0 0;color:#607086;font-size:13px">Silakan buka portal HCM untuk melihat informasi perusahaan lainnya.</p>
    </section>
  </main>
</body>
</html>
