const $ = (s, el = document) => el.querySelector(s)
const KUNCI = 'latihan-speaking-30'
const PER_BAGIAN = 5
const stabilo = s => s.replace(/\*([^*]+)\*/g, '<mark>$1</mark>').replace(/\[([^|\]]*)[^\]]*\]/g, '$1')
const stabiloYang = s => s.replace(/\byang\b/gi, '<mark>$&</mark>')
const tanpaTanda = s => s.replaceAll('_', '') // read_ dan close_, lihat cepat.js
const polos = s => stabilo(s).replace(/<[^>]*>|[()]/g, '')

function bacaSelesai() {
  try {
    const d = JSON.parse(localStorage.getItem(KUNCI))
    return Array.isArray(d) ? d.filter(n => HARI[n]) : []
  } catch { return [] } // penyimpanan diblokir atau rusak: latihan tetap bisa dipakai
}

let aktif = 0
let bersihkan = [] // dijalankan saat pindah hari: hentikan timer dan rekaman

// ---------- suara ----------
// Kata yang punya dua bunyi: tanpa kalimatnya, mesin suara bisa memilih bunyi yang salah.
const EJA_SUARA = { live: 'liv', lives: 'livz', read_: 'red' }

// Suara lokal dulu, Amerika di depan. Lawan bicara memakai suara lain supaya percakapannya mudah diikuti.
function pilihSuara(lawan) {
  const inggris = speechSynthesis.getVoices().filter(v => v.lang.startsWith('en')).sort((a, b) => /en.US/.test(b.lang) - /en.US/.test(a.lang))
  const lokal = inggris.filter(v => v.localService)
  const daftar = lokal.length ? lokal : inggris
  const pertama = daftar.find(v => /David|Samantha/.test(v.name)) || daftar[0]
  if (!lawan) return { suara: pertama, nada: 1 }
  const kedua = daftar.find(v => v !== pertama && /Zira|Daniel|Karen/.test(v.name)) || daftar.find(v => v !== pertama)
  return { suara: kedua || pertama, nada: kedua ? 1 : 0.7 }
}

function ucapkan(teks, pesan, { lambat, lawan } = {}) {
  tulis(pesan, '')
  if (!window.speechSynthesis) return tulis(pesan, 'Browser ini tidak bisa membacakan teks.', 'galat')
  speechSynthesis.cancel()
  const { suara, nada } = pilihSuara(lawan)
  // Per kalimat, karena suara online Chrome berhenti setelah sekitar 15 detik.
  for (const kalimat of teks.match(/(?:Mrs\.|[^.!?])+[.!?]*["”]?/g)) {
    const u = new SpeechSynthesisUtterance(tanpaTanda(kalimat.replaceAll('read_', 'red')).trim())
    u.lang = 'en-US'
    u.rate = lambat ? 0.7 : 0.95
    u.pitch = nada
    if (suara) u.voice = suara
    u.onerror = e => {
      if (!['canceled', 'interrupted'].includes(e.error)) tulis(pesan, 'Suara tidak bisa diputar. Pastikan suara bahasa Inggris terpasang di perangkatmu.', 'galat')
    }
    speechSynthesis.speak(u)
  }
}

function tulis(el, teks, kelas = '') { el.className = `hasil ${kelas}`; el.textContent = teks }

const PESAN_MIC = 'Mikrofon tidak diizinkan. Klik ikon di kiri alamat halaman, izinkan mikrofon, lalu coba lagi.'

// ---------- timer ----------
function pasangTimer(tombol, menit) {
  let id
  const awal = `Mulai ${menit} menit`
  const henti = teks => { clearInterval(id); id = null; tombol.textContent = teks }
  tombol.textContent = awal
  tombol.onclick = () => {
    if (id) return henti(awal)
    const akhir = Date.now() + menit * 60000
    const detak = () => {
      const s = Math.ceil((akhir - Date.now()) / 1000)
      if (s <= 0) return henti('Waktu habis, ulangi?')
      tombol.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} (hentikan)`
    }
    id = setInterval(detak, 250)
    detak()
  }
  bersihkan.push(() => clearInterval(id))
}

// ---------- rekaman ----------
const PUTARAN = { 2: [2, 1.5, 1], 3: [3, 2, 1.5], 4: [4, 3, 2] } // metode 4/3/2: isi sama, waktu makin pendek
const menitTeks = m => `${String(m).replace('.', ',')} menit`
const AKHIRAN = [['mp4', 'm4a'], ['ogg', 'ogg']]
let adaRekaman = () => false // sedang merekam, atau ada rekaman yang belum diunduh

function pasangRekaman(bagian, putaran, hari) {
  const tombol = $('.rekam', bagian), pesan = $(':scope > .hasil', bagian), daftar = $('.rekaman', bagian)
  let perekam = null, ditutup = false, nomor = 0
  const belumDiunduh = new Set()
  const label = () => { tombol.textContent = nomor < putaran.length ? `Rekam putaran ${nomor + 1} (${menitTeks(putaran[nomor])})` : 'Rekam lagi' }
  adaRekaman = () => Boolean(perekam) || belumDiunduh.size > 0
  label()
  const alamat = []
  tombol.onclick = async () => {
    if (perekam) return perekam.stop()
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return tulis(pesan, 'Browser ini tidak bisa merekam. Buka halaman lewat Chrome atau Edge.', 'galat')
    window.speechSynthesis?.cancel()
    tombol.disabled = true
    let aliran
    try { aliran = await navigator.mediaDevices.getUserMedia({ audio: true }) }
    catch (e) { return tulis(pesan, e.name === 'NotFoundError' ? 'Mikrofon tidak ditemukan. Pasang mikrofon, lalu coba lagi.' : PESAN_MIC, 'galat') }
    finally { tombol.disabled = false }
    const matikan = () => aliran.getTracks().forEach(t => t.stop())
    if (ditutup) return matikan()
    const potongan = []
    const batas = (putaran[nomor] ?? putaran.at(-1)) * 60
    const mulai = Date.now()
    perekam = new MediaRecorder(aliran)
    perekam.ondataavailable = e => potongan.push(e.data)
    const id = setInterval(() => {
      const s = Math.floor((Date.now() - mulai) / 1000)
      tombol.textContent = `Berhenti (${s} dari ${batas} detik)`
      if (s >= batas && perekam?.state === 'recording') perekam.stop()
    }, 250)
    perekam.onstop = () => {
      clearInterval(id); matikan()
      const tipe = perekam.mimeType
      perekam = null
      if (ditutup) return
      tombol.classList.remove('aktif')
      const url = URL.createObjectURL(new Blob(potongan, { type: tipe }))
      alamat.push(url)
      const p = document.createElement('p')
      p.textContent = `Rekaman ${++nomor}`
      const audio = document.createElement('audio')
      audio.controls = true; audio.src = url
      audio.setAttribute('aria-label', p.textContent)
      const unduh = document.createElement('a')
      const ini = nomor
      unduh.href = url
      unduh.download = `hari-${hari}-rekaman-${ini}.${AKHIRAN.find(([t]) => tipe.includes(t))?.[1] ?? 'webm'}`
      unduh.textContent = `Unduh rekaman ${ini}`
      unduh.onclick = () => belumDiunduh.delete(ini)
      belumDiunduh.add(ini)
      p.append(audio, unduh); daftar.append(p)
      label()
      tulis(pesan, nomor < putaran.length ? `Dengarkan dan pilih satu hal untuk diperbaiki. Lalu ceritakan hal yang sama dalam ${menitTeks(putaran[nomor])}.` : 'Bandingkan dengan rekaman pertama. Mana yang lebih lancar?')
    }
    perekam.start()
    tombol.classList.add('aktif'); tombol.textContent = 'Berhenti'
    tulis(pesan, 'Merekam...')
  }
  bersihkan.push(() => { ditutup = true; if (perekam) perekam.stop(); alamat.forEach(URL.revokeObjectURL) })
}

// ---------- tampilan ----------
function gambarMenu() {
  const selesai = bacaSelesai()
  $('#kemajuan').textContent = `${selesai.length} dari ${HARI.length} hari selesai`
  const bagian = BAGIAN.map((nama, m) => `<div><p>Bagian ${m + 1}: ${nama}</p><div>${
    HARI.slice(m * PER_BAGIAN, (m + 1) * PER_BAGIAN).map((h, i) => {
      const n = m * PER_BAGIAN + i, s = selesai.includes(n)
      return `<button data-n="${n}" class="${s ? 'selesai' : ''}" ${n === aktif ? 'aria-current="true"' : ''} aria-label="Hari ${n + 1}, ${h.judul}${s ? ', selesai' : ''}">${s ? '✓ ' : ''}${n + 1}</button>`
    }).join('')}</div></div>`)
  const perBulan = PER_BAGIAN * 6
  $('#hari').innerHTML = [0, 1, 2].map(b => `<details ${Math.floor(aktif / perBulan) === b ? 'open' : ''}>
    <summary>Bulan ${b + 1} (${selesai.filter(n => Math.floor(n / perBulan) === b).length} dari ${perBulan} selesai)</summary>
    <div class="bulan">${bagian.slice(b * 6, b * 6 + 6).join('')}</div>
  </details>`).join('')
}

const kartuKata = teks => `<p class="cepat"><b>Nyambung:</b> ${ucapanCepat(teks)}</p>
  <div class="ucapan">${pecahKata(teks).map((k, i, semua) =>
  `<button class="kata" data-kata="${k.kecil}"><span lang="en">${tanpaTanda(k.kata)}</span> <small>${caraUcap(k, semua[i + 1])}</small></button>`).join('')}</div>`

// Teks Inggris dengan suara dan cara ucap. Untuk teks panjang, kartu katanya dilipat.
const contohUcap = (teks, { tampil = teks, panjang = false, lawan = false } = {}) => `<div class="contoh" ${lawan ? 'data-lawan' : ''} data-teks="${teks.replaceAll('"', '&quot;')}">
  <p class="${panjang ? 'bacaan' : 'inggris'}" lang="en">${tanpaTanda(tampil)}</p>
  <div class="aksi"><button class="putar">Dengarkan</button><button class="lambat">Dengarkan pelan</button></div>
  ${panjang ? `<details><summary>Cara ucap</summary>${kartuKata(teks)}</details>` : kartuKata(teks)}
  <p class="hasil" role="status"></p>
</div>`

const BUKA = 'Lihat jawaban dan cara ucap'
const tersembunyi = (isi, label = BUKA) => `<button class="lihat" aria-expanded="false" data-label="${label}">${label}</button><div class="jawaban" hidden>${isi}</div>`

const kepala = (judul, menit) => `<div class="kepala"><h3>${judul}</h3><button class="timer" data-menit="${menit}"></button></div>`

// Kalimat yang sama muncul lagi setelah 1, 7, dan 30 hari, supaya tidak mudah lupa.
const ulangan = n => [1, 7, 30].map(j => n - j).filter(d => d >= 0).flatMap(d => {
  const { kalimat, siap } = HARI[d]
  return [kalimat[d % 4], kalimat.at(-1)].map(k => [d, k[0], polos(k[2])]).concat([[d, ...siap[d % 5]]])
})
const ulangiDulu = n => n === 0 ? '' : `<section id="ulangi">
      ${kepala('Ulangi dulu', 4)}
      <p>Kalimat dari hari-hari sebelumnya. Ucapkan dulu tanpa melihat jawaban. Yang masih macet, ucapkan tiga kali.</p>
      <ol class="soal">${ulangan(n).map(([d, id, en]) => `<li><p class="lawan">Hari ${d + 1}</p><h4>${id}</h4>${tersembunyi(contohUcap(en))}</li>`).join('')}</ol>
    </section>`

const detikBicara = teks => Math.round(pecahKata(teks).length / 130 * 6) * 10 // sekitar 130 kata per menit

function buka(n) {
  bersihkan.forEach(f => f()); bersihkan = []
  window.speechSynthesis?.cancel()
  aktif = n
  const h = HARI[n], p = POLA[h.pola]
  const putaran = PUTARAN[n >= 60 ? 4 : n >= 15 ? 3 : 2]
  gambarMenu()
  $('#isi').innerHTML = `
    <div class="pola">
      <h2>Hari ${n + 1}: ${h.judul}</h2>
      <p class="besar">${stabiloYang(p.id)}</p>
      <p class="besar" lang="en">${stabilo(p.en)}</p>
      <p>${p.cara}</p>
      <p>Sekitar 40 menit. Boleh dibagi dua: sampai langkah 3 pagi, sisanya malam.</p>
    </div>
    ${ulangiDulu(n)}
    <section id="baca">
      ${kepala('1. Baca dengan suara keras', 5)}
      <p>Dengarkan sekali, lalu baca tiga kali: pelan, biasa, lalu seolah bercerita ke teman.</p>
      <div id="teks">${contohUcap(h.baca, { panjang: true })}</div>
    </section>
    <section id="cerita">
      ${kepala('2. Ceritakan ulang', 4)}
      <p>Tutup teksnya, lalu ceritakan isinya dengan kalimatmu sendiri. Ulangi sekali lagi dan tambahkan pendapatmu.</p>
      <ul class="kunci" lang="en" hidden>${h.kunci.map(k => `<li>${k}</li>`).join('')}</ul>
      <div class="aksi"><button class="utama tutup-teks">Tutup teks</button></div>
    </section>
    <section id="kalimat">
      ${kepala('3. Kalimat dengan “yang”', 5)}
      <p>Ucapkan dulu dalam bahasa Inggris, baru lihat jawabannya. Setelah itu tirukan contohnya. Baris “Nyambung” menunjukkan ucapannya dalam percakapan. <a href="#nyambung">Cara membacanya</a></p>
      <ol class="soal">${h.kalimat.map(([id, kode, utama, ...lain]) => `<li>
        <h4>${stabiloYang(id)}</h4>
        ${tersembunyi(`${contohUcap(polos(utama), { tampil: stabilo(utama) })}
          <p>${POLA[kode].cara}</p>
          ${lain.length ? `<p>Juga benar: <span lang="en">${tanpaTanda(lain.join(' ').replaceAll('*', ''))}</span></p>` : ''}`)}
      </li>`).join('')}</ol>
    </section>
    <section id="siap">
      ${kepala('4. Kalimat siap pakai', 4)}
      <p>Hafalkan sebagai satu kesatuan, tanpa menerjemahkan kata per kata.</p>
      <ol class="soal">${h.siap.map(([id, en]) => `<li><h4>${id}</h4>${tersembunyi(contohUcap(en))}</li>`).join('')}</ol>
    </section>
    <section id="percakapan">
      ${kepala('5. Percakapan', 6)}
      <p>Dengarkan lawan bicaramu, lalu balas dengan suara keras sesuai petunjuk. Ulangi dari awal tanpa melihat contoh.</p>
      <ol class="soal">${h.dialog.map(([ucapan, petunjuk, balas]) => `<li>
        <p class="lawan">${h.lawan}</p>
        ${contohUcap(ucapan, { panjang: true, lawan: true })}
        <h4>Giliranmu: ${petunjuk}</h4>
        ${tersembunyi(contohUcap(balas), 'Lihat contoh balasan')}
      </li>`).join('')}</ol>
    </section>
    <section id="tugas">
      ${kepala('6. Tugas hari ini', 3)}
      <p class="soal-tugas">${h.tugas.soal}</p>
      <ul class="kunci">${h.tugas.syarat.map(b => `<li>${b}</li>`).join('')}</ul>
      <p>Siapkan 3 kata kunci dalam 3 menit, jangan menulis naskah. Lalu rekam isi yang sama tiga kali: ${putaran.map(menitTeks).join(', ')}. Waktu yang makin pendek melatih kelancaran. Kalau tugasnya menyebut waktu sendiri, ikuti yang di tugas.</p>
      ${tersembunyi(`<p>Setelah tiap kalimat pembuka, tambahkan 3 sampai 5 kalimatmu sendiri: contoh, alasan, atau perasaan.</p>${KERANGKA[JENIS_TUGAS[n]].map(k => contohUcap(k)).join('')}`, 'Bingung mulai? Lihat kerangka bicara')}
      <div class="aksi"><button class="rekam"></button></div>
      <p class="hasil" role="status"></p>
      <div class="rekaman"></div>
      ${tersembunyi(`<p>Contoh ini versi singkat, sekitar ${detikBicara(h.tugas.contoh)} detik. Versimu sebaiknya lebih panjang.</p>${contohUcap(h.tugas.contoh, { panjang: true })}`, 'Lihat contoh jawaban')}
    </section>
    <p class="tutup"><button class="utama" id="tandai"></button></p>`

  document.querySelectorAll('.timer').forEach(t => pasangTimer(t, Number(t.dataset.menit)))
  pasangRekaman($('#tugas'), putaran, n + 1)
  $('.tutup-teks').onclick = e => {
    const tutup = !$('#teks').hidden
    $('#teks').hidden = tutup
    $('#cerita .kunci').hidden = !tutup
    e.target.textContent = tutup ? 'Buka teks lagi' : 'Tutup teks'
    window.speechSynthesis?.cancel()
  }

  const tandai = $('#tandai')
  const labelTandai = () => { tandai.textContent = bacaSelesai().includes(n) ? 'Batalkan tanda selesai' : `Tandai hari ${n + 1} selesai` }
  labelTandai()
  tandai.onclick = () => {
    const s = bacaSelesai()
    try { localStorage.setItem(KUNCI, JSON.stringify(s.includes(n) ? s.filter(x => x !== n) : [...s, n])) }
    catch { alert('Kemajuan tidak bisa disimpan karena penyimpanan browser diblokir.') }
    gambarMenu(); labelTandai()
  }
}

function klikIsi(e) {
  const tautan = e.target.closest('a[href^="#"]')
  if (tautan) $(tautan.getAttribute('href')).open = true
  const b = e.target.closest('button'), contoh = b?.closest('.contoh')
  if (!b) return
  if (b.matches('.lihat')) {
    const kotak = b.nextElementSibling
    kotak.hidden = !kotak.hidden
    b.setAttribute('aria-expanded', !kotak.hidden)
    b.textContent = kotak.hidden ? b.dataset.label : 'Tutup jawaban'
  } else if (contoh) {
    const k = b.dataset.kata
    ucapkan(k ? EJA_SUARA[k] || k : contoh.dataset.teks, $('.hasil', contoh), { lambat: !b.matches('.putar'), lawan: 'lawan' in contoh.dataset })
  }
}
$('#isi').onclick = klikIsi
$('footer').onclick = klikIsi
$('#hari').onclick = e => {
  const b = e.target.closest('button')
  if (!b || (adaRekaman() && !confirm('Rekaman hari ini belum diunduh dan akan hilang. Tetap pindah hari?'))) return
  buka(Number(b.dataset.n)); $('#isi').focus()
}
window.addEventListener('beforeunload', e => { if (adaRekaman()) e.preventDefault() })
$('#materi-nyambung').innerHTML = NYAMBUNG.map(b => `<h3>${b.judul}</h3><p>${b.cara}</p>${b.contoh.map(c => contohUcap(c)).join('')}`).join('')
$('#pola').innerHTML = Object.values(POLA).map(p => `<dt>${p.nama}</dt><dd>${p.cara} ${stabiloYang(p.id)}: <span lang="en">${stabilo(p.en)}</span></dd>`).join('')
window.speechSynthesis?.getVoices() // memancing daftar suara dimuat sebelum tombol ditekan
const belum = HARI.findIndex((_, n) => !bacaSelesai().includes(n))
buka(belum < 0 ? 0 : belum)
