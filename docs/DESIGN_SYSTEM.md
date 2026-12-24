# Design System Document — ERP TekBer (MVP)

> **Status:** Draft v1.0  
> **Tanggal:** Juli 2026  
> **Referensi:**
> - [Product Requirements Document](PRD.md)
> - [Technical Specification](TECH_SPEC.md)

---

## 1. Design Philosophy

ERP TekBer dirancang sebagai aplikasi internal perusahaan yang digunakan setiap hari oleh berbagai divisi operasional.

**Professional • Clean • Data First • Minimal Distraction**

UI harus membantu pengguna menyelesaikan pekerjaan dengan cepat tanpa terganggu elemen visual yang tidak diperlukan.

Prioritas utama:
- Keterbacaan data
- Efisiensi workflow
- Konsistensi
- Kemudahan navigasi
- Tampilan modern namun tidak berlebihan

---

## 2. Design Reference

Design language mengadopsi karakter dashboard enterprise modern yang telah disepakati sebagai referensi visual.

Karakter utama:
- White dominant
- Flat design
- Data-centric
- Clean typography
- Minimal color
- Comfortable spacing

Identitas visual tetap disesuaikan dengan karakter TekBer sebagai perusahaan engineering dan automation.

---

## 3. Visual Identity

- Modern
- Professional
- Reliable
- Technical
- Data Driven

---

## 4. Color Philosophy

### Distribution
- **75%** White & Light Gray
- **15%** Neutral Gray
- **10%** Primary Blue

*Blue hanya digunakan sebagai aksen.*

Primary digunakan untuk:
- Primary Button
- Active Sidebar
- Active Tab
- Link
- Focus Ring
- Progress
- Chart Highlight

Semantic Colors:
- **Success** → Green
- **Warning** → Amber
- **Danger** → Red
- **Info** → Sky

---

## 5. Typography

- **Primary Font:** Plus Jakarta Sans
- **Heading Font:** Plus Jakarta Sans

Font Weights:
- **Heading:** SemiBold
- **Body:** Regular
- **Button:** Medium
- **Table Header:** Medium
- **KPI Number:** Bold

---

## 6. Layout

### Header
- Clean
- Search di kiri
- Notification + User di kanan
- Logo tidak berada di header

### Sidebar
- White
- Collapsible
- Smooth transition
- Active state menggunakan Primary Blue
- User profile di kiri bawah

---

## 7. Spacing

- **Page Padding:** 24px
- **Card Gap:** 24px
- **Card Padding:** 20px
- **Form Gap:** 20px
- **Section Gap:** 32px

*Comfortable density.*

---

## 8. Card

- Flat
- Border tipis
- Radius kecil (Sharp)
- Subtle shadow
- White background

---

## 9. KPI Card

Menampilkan:
- Title
- Value
- Delta (Indikator naik/turun berwarna)
- Description

---

## 10. Chart

- **Library:** Recharts (Deferred hingga modul Insight)
- **Karakter:** Solid color, Flat, satu highlight untuk current month / anomaly / target.

---

## 11. Table

Standar:
- Search, Filter, Sorting, Sticky Header, Hover Row, Pagination
- **Header:** Gray-50
- **Hover:** Blue-50
- **Selected:** Blue-100
- *Tanpa zebra row.*

---

## 12. Form

- Single column
- Label di atas input
- Validation di bawah input
- Workflow mengikuti proses bisnis

---

## 13. Button

- **Primary:** Solid Blue
- **Secondary:** White + Border
- **Danger:** Red
- **Ghost:** Transparent

---

## 14. Icon

- Lucide React (Ukuran: 16, 18, 20)

---

## 15. Border Radius

- Sharp (Small Radius)

---

## 16. Density

- Comfortable

---

## 17. Motion

- Animasi maksimal ±200ms.
- Hanya digunakan pada: Sidebar, Modal, Drawer, Progress Bar, Chart.

---

## 18. Responsive Priority

1. Desktop
2. Laptop
3. Tablet

*(Mobile bukan prioritas MVP)*

---

## 19. UI Principles

- White space lebih penting daripada garis.
- Warna digunakan sebagai penanda, bukan dekorasi.
- Data adalah fokus utama.
- Konsistensi lebih penting daripada variasi.
- Semua modul memiliki pola layout yang sama.

---

## 20. Summary

- **Primary:** Blue
- **Theme:** Light + Dark Toggle
- **Sidebar:** White, Collapsible
- **Header:** Minimal
- **Card:** Flat
- **Radius:** Sharp
- **Typography:** Plus Jakarta Sans
- **Density:** Comfortable
- **Animation:** Minimal (≤200ms)
- **Color Ratio:** 75% White / 15% Gray / 10% Blue
