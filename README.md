# Latihan speaking

Latihan bicara bahasa Inggris sekitar 40 menit per hari, 90 hari (3 bulan): percakapan sehari-hari, kantor, klien, memimpin, dan presentasi, dengan fokus pada pengganti kata "yang".

- Buka: klik dua kali `public/index.html`, atau https://latihan-speaking-kanzul.web.app
- Materi: `public/data.js`. Setelah mengubah teks Inggris, jalankan `npm install` (sekali) lalu `npm run ucap` untuk membuat ulang `public/ucap.js`.
- `read_` (lampau) dan `close_` (dekat) di `data.js` menandai kata yang ucapannya berbeda. Baris "Nyambung" dihitung di `public/cepat.js`.
- Tes: `node test.mjs` (tes browser memakai Playwright dari `../belajar-react`)
- Pasang: `firebase deploy --only hosting`
