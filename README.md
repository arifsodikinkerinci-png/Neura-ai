# NEURA AI PRO

Aplikasi chatbot OpenAI dengan UI futuristik, riwayat chat lokal, analisis gambar, dan voice chat berbasis fitur suara browser.

## Persyaratan
- Node.js 20 atau lebih baru
- OpenAI API key dari https://platform.openai.com/api-keys
- Akun API dengan billing/kuota aktif

## Menjalankan di komputer
1. Ekstrak ZIP.
2. Buka folder `neura-ai-pro` di terminal.
3. Jalankan `npm install`.
4. Salin `.env.example` menjadi `.env`.
5. Isi `OPENAI_API_KEY` di `.env` (jangan bagikan file ini).
6. Jalankan `npm start`.
7. Buka `http://localhost:3000`.

## Fitur
- Chat AI sungguhan melalui OpenAI Responses API.
- Riwayat percakapan tersimpan di localStorage browser.
- Upload gambar JPEG/PNG/WebP/GIF hingga 5 MB untuk analisis.
- Voice input melalui Web Speech API dan text-to-speech browser.
- Backend Express, Helmet security headers, rate limit, validasi payload.
- API key hanya dibaca oleh backend dari environment variable.

## Catatan penting sebelum dipublikasikan
- Jangan pernah menaruh API key di HTML/JavaScript frontend atau mengirimkannya kepada pengguna.
- Aplikasi demo ini menyimpan riwayat di browser pengguna, bukan database akun lintas perangkat.
- Voice input memakai dukungan browser (umumnya Chrome/Edge; dukungan berbeda-beda). Untuk voice realtime penuh/lebih natural, integrasikan OpenAI Realtime API dan token sesi sementara dari backend.
- Sebelum deployment publik, tambahkan autentikasi pengguna, rate limit berbasis akun/IP yang sesuai, batas biaya, monitoring, dan database server-side untuk riwayat. Rate limit bawaan per IP bukan pengganti autentikasi.
- Gunakan HTTPS saat deployment.
- Atur `OPENAI_MODEL` ke model yang tersedia di akun API kamu jika model default tidak tersedia.

## Struktur
```
neura-ai-pro/
  public/index.html
  server.js
  package.json
  .env.example
  .gitignore
  README.md
```
