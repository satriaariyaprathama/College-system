---
name: college-system-guard
description: Aturan arsitektur, styling Tailwind v4, dan logika domain khusus untuk College System. Wajib dipicu saat mengubah folder /college-system.
---

# College System: Architecture & Domain Guard

Skill ini adalah pelindung arsitektur untuk sistem manajemen perkuliahan. Patuhi aturan ini sebagai prioritas tertinggi.

## 1. Batasan Tech Stack (Core Constraints)
- **Framework:** Next.js 16 (App Router `src/app`) + React 19 (TypeScript).
- **Styling UI (SANGAT KRITIS):** Sistem ini menggunakan **Tailwind CSS v4** (`@tailwindcss/postcss`). Konfigurasi tema tidak menggunakan `tailwind.config.js` lama, melainkan menggunakan sintaks modern **`@theme inline`**. DILARANG memberikan solusi berbasis Tailwind v3.
- **Palet Warna:** Wajib mempertahankan palet *Custom Executive Dark*.
- **Komponen UI:** UI bersifat modular dan kustom yang ada di `ui.tsx` (`Button`, `Badge`, `Card`, dll.). Jangan menimpa komponen ini dengan *default* bawaan AI.

## 2. Logika Bisnis & Checklist Audit (Domain Rules)
1. **Audit Jadwal & Tenggat Waktu (Deadline):** Validasi fungsi yang menangani jadwal kuliah dan pengingat tugas. Pastikan AI tidak salah menulis logika komparasi waktu (`Date.now()` vs *deadline*).
2. **Perhitungan SKS & IPK:** Pastikan tipe data perhitungan bobot nilai akademik menggunakan angka desimal yang akurat, hindari *floating point error* dari JavaScript.
3. **Server Actions vs Client Components:** Karena ini React 19 & Next.js 16, pisahkan dengan tegas mana komponen yang butuh `'use client'` (untuk interaksi *state* Lucide React / *modal*) dan mana yang bisa murni Server Components.
