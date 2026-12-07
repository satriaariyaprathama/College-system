---
name: college-system-guard
description: Aturan arsitektur, styling Tailwind v4, autentikasi/RLS API, dan logika domain khusus untuk College System. Wajib dipicu saat mengubah folder /college-system.
---

# College System: Architecture & Domain Guard

Skill ini adalah pelindung arsitektur dan keamanan untuk sistem manajemen perkuliahan. Skill ini melengkapi instruksi Workspace dan governance proyek. Gunakan sebagai acuan khusus untuk keputusan teknis dan aturan domain di repository ini. Jika terjadi konflik dengan instruksi pemilik proyek, aturan keamanan, atau governance yang lebih tinggi, jangan menentukan prioritas sendiri; hentikan tindakan terkait dan minta klarifikasi.

## 1. Batasan Tech Stack & Styling
- **Framework:** Next.js 16 (`16.3.6`, App Router `src/app`) + React 19 (`19.2.8`, TypeScript).
- **Styling UI (Kritis):** Menggunakan **Tailwind CSS v4** (`@tailwindcss/postcss`) dengan `@import "tailwindcss";` dan blok **`@theme inline`** di `src/app/globals.css`. DILARANG memberikan solusi berbasis `tailwind.config.js` v3.
- **Komponen UI:** Pertahankan komponen kustom di `src/components/ui.tsx` dan palet *Executive Dark*.
- **Server vs Client Components:** Pisahkan dengan tegas komponen interaktif (`'use client'`) dari Server Components.
- **File Root Terproteksi:** JANGAN memodifikasi `AGENTS.md` atau `CLAUDE.md` di root proyek.

## 2. Autentikasi, RLS, dan Batas API Routes
- **Resolver Terpusat (`src/lib/api-auth.ts` -> `resolveApiContext`):** Semua API route (`/api/tasks`, `/api/periodic`, `/api/nexus-tokens`, `/api/active-courses`, `/api/pulse`, `/api/study-sessions`) menggunakan `resolveApiContext` dengan 4 mode auth:
  1. `link_token`: `x-nexus-link-token` / `Bearer nx_...` -> `adminClient` (`SUPABASE_SERVICE_ROLE_KEY`, bypass RLS), `userId` dari `nexus_link_tokens`.
  2. `ecosystem_key`: `x-ecosystem-key` / `x-nexus-pulse-key` / `Bearer` (`timingSafeEqual`) -> `adminClient` (bypass RLS), `userId` dari `ECOSYSTEM_USER_ID`.
  3. `jwt`: `Bearer <JWT>` -> client anon dengan header Authorization (RLS aktif), validasi `getUser(token)`.
  4. `cookie`: `createServerCookieClient()` (RLS aktif), validasi `getUser()`.
- **Middleware (`src/lib/supabase/middleware.ts`, dipanggil `src/proxy.ts`):** Sengaja melewati `/api/` (`if (pathname.startsWith("/api/")) return supabaseResponse;`). Keamanan API sepenuhnya bergantung pada `resolveApiContext` dan guard per-route.
- **Aturan Isolasi & Mutasi Wajib:**
  - Karena `link_token` dan `ecosystem_key` memakai `adminClient` (bypass RLS), **setiap query dan mutasi di API route wajib memfilter `.eq('user_id', userId)`** (dan `.eq('id', userId)` pada `profiles`). Contoh: `/api/study-sessions` wajib memverifikasi kepemilikan `course_id` dan `lecture_note_id` sebelum insert.
  - Mutasi via `cookie` (`/api/tasks` `POST`, `/api/nexus-tokens` `POST`/`DELETE`, `/api/study-sessions` `POST`) wajib memanggil `verifyCookieMutationOrigin(request)`.
  - `/api/periodic` (`GET`) wajib menolak `cookie` auth (`403`).
  - `/api/nexus-tokens` (`GET`/`POST`/`DELETE`) wajib menolak `link_token` (`403`), membuat token `nx_col_*`, dan hanya menyimpan `token_prefix` + `SHA-256` `token_hash`.
- **RLS Database (`supabase/*.sql`):** Tabel domain memakai `auth.uid() = user_id` (`auth.uid() = id` di `profiles`; `(select auth.uid()) = user_id` di `course_study_sessions` dan `nexus_link_tokens`).

## 3. Logika Bisnis & Invarian Domain
1. **Jadwal & Deadline:** Validasi komparasi waktu dan zona tanggal (`src/lib/date.ts`, `src/lib/periodic.ts`) secara konsisten.
2. **Perhitungan SKS & IPK (`src/lib/gpa.ts`):** Jaga akurasi perhitungan bobot nilai desimal.

## 4. Sibling Skill Terkait
- **`authentication-jwt` (`.agents/skills/authentication-jwt/SKILL.md`):** Konsultasikan saat mengaudit atau mengubah verifikasi JWT/Bearer, penanganan cookie/CORS/session, atau batas autentikasi di `src/lib/api-auth.ts`.

## 5. Perintah Verifikasi Terkonfirmasi
Dari `package.json`:
- Lint: `npm run lint` (`eslint`)
- Unit Tests: `npm test` (`node --test tests/project-status.test.ts tests/periodic.test.ts`)
- Build produksi: `npm run build` (`next build --webpack`)
