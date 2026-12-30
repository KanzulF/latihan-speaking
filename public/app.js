const $ = (s, el = document) => el.querySelector(s)
const KUNCI = 'latihan-speaking-30'
const PER_BAGIAN = 5
const stabilo = s => s.replace(/\*([^*]+)\*/g, '<mark>$1</mark>').replace(/\[([^|\]]*)[^\]]*\]/g, '$1')
const stabiloYang = s => s.replace(/\byang\b/gi, '<mark>$&</mark>')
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
const EJA_SUARA = { live: 'liv', lives: 'livz' }
function ucapkan(teks, pesan, lambat) {
  tulis(pesan, '')
  if (!window.speechSynthesis) return tulis(pesan, 'Browser ini tidak bisa membacakan teks.', 'galat')
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(teks)
  u.lang = 'en-US'
  u.rate = lambat ? 0.7 : 0.95
  const inggris = speechSynthesis.getVoices().filter(v => v.lang.startsWith('en'))
  // Suara lokal dulu: suara online Chrome berhenti di tengah teks panjang.
  const suara = inggris.find(v => v.localService && /en.US/.test(v.lang)) || inggris.find(v => v.localService) || inggris[0]
  if (suara) u.voice = suara
  u.onerror = e => {
    if (!['canceled', 'interrupted'].includes(e.error)) tulis(pesan, 'Suara tidak bisa diputar. Pastikan suara bahasa Inggris terpasang di perangkatmu.', 'galat')
  }
  speechSynthesis.speak(u)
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
function pasangRekaman(bagian, batas) {
  const tombol = $('.rekam', bagian), pesan = $('.hasil', bagian), daftar = $('.rekaman', bagian)
  let perekam = null, ditutup = false, nomor = 0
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
      tombol.classList.remove('aktif'); tombol.textContent = 'Rekam lagi'
      const url = URL.createObjectURL(new Blob(potongan, { type: tipe }))
      alamat.push(url)
      const p = document.createElement('p')
      p.textContent = `Rekaman ${++nomor}`
      const audio = document.createElement('audio')
      audio.controls = true; audio.src = url
      audio.setAttribute('aria-label', p.textContent)
      p.append(audio); daftar.append(p)
      tulis(pesan, nomor === 1 ? 'Dengarkan, pilih satu hal untuk diperbaiki, lalu rekam lagi.' : 'Bandingkan dengan rekaman sebelumnya.')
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

const kartuKata = teks => `<div class="ucapan">${teks.match(/[a-z]+(?:'[a-z]+)*/gi).map(k =>
  `<button class="kata" aria-label="Dengarkan kata ${k}"><span lang="en">${k}</span><small>${UCAP[k.toLowerCase()]}</small></button>`).join('')}</div>`

// Teks Inggris dengan suara dan cara ucap. Untuk teks panjang, kartu katanya dilipat.
const contohUcap = (teks, tampil = teks, panjang = false) => `<div class="contoh" data-teks="${teks.replaceAll('"', '&quot;')}">
  <p class="${panjang ? 'bacaan' : 'inggris'}" lang="en">${tampil}</p>
  <div class="aksi"><button class="putar">Dengarkan</button><button class="lambat">Dengarkan pelan</button></div>
  ${panjang ? `<details><summary>Cara ucap per kata</summary>${kartuKata(teks)}</details>` : kartuKata(teks)}
  <p class="hasil" role="status"></p>
</div>`

const BUKA = 'Lihat jawaban dan cara ucap'
const tersembunyi = (isi, label = BUKA) => `<button class="lihat" aria-expanded="false" data-label="${label}">${label}</button><div class="jawaban" hidden>${isi}</div>`

const kepala = (judul, menit) => `<div class="kepala"><h3>${judul}</h3><button class="timer" data-menit="${menit}"></button></div>`

function buka(n) {
  bersihkan.forEach(f => f()); bersihkan = []
  window.speechSynthesis?.cancel()
  aktif = n
  const h = HARI[n], p = POLA[h.pola]
  const menitRekam = n >= 60 ? 4 : n >= 15 ? 3 : 2
  gambarMenu()
  $('#isi').innerHTML = `
    <div class="pola">
      <h2>Hari ${n + 1}: ${h.judul}</h2>
      <p class="besar">${stabiloYang(p.id)}</p>
      <p class="besar" lang="en">${stabilo(p.en)}</p>
      <p>${p.cara}</p>
      <p>Enam langkah, sekitar 30 menit. Boleh dibagi dua: langkah 1 sampai 3 pagi, sisanya malam.</p>
    </div>
    <section id="baca">
      ${kepala('1. Baca dengan suara keras', 5)}
      <p>Dengarkan sekali, lalu baca tiga kali: pelan, biasa, lalu seolah bercerita ke teman.</p>
      <div id="teks">${contohUcap(h.baca, h.baca, true)}</div>
    </section>
    <section id="cerita">
      ${kepala('2. Ceritakan ulang', 4)}
      <p>Tutup teksnya, lalu ceritakan isinya dengan kalimatmu sendiri. Ulangi sekali lagi dan tambahkan pendapatmu.</p>
      <ul class="kunci" lang="en" hidden>${h.kunci.map(k => `<li>${k}</li>`).join('')}</ul>
      <div class="aksi"><button class="utama tutup-teks">Tutup teks</button></div>
    </section>
    <section id="kalimat">
      ${kepala('3. Kalimat dengan “yang”', 5)}
      <p>Ucapkan dulu dalam bahasa Inggris, baru lihat jawabannya. Setelah itu tirukan contohnya.</p>
      <ol class="soal">${h.kalimat.map(([id, kode, utama, ...lain]) => `<li>
        <h4>${stabiloYang(id)}</h4>
        ${tersembunyi(`${contohUcap(polos(utama), stabilo(utama))}
          <p>${POLA[kode].cara}</p>
          ${lain.length ? `<p>Juga benar: <span lang="en">${lain.join(' ').replaceAll('*', '')}</span></p>` : ''}`)}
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
        ${contohUcap(ucapan, ucapan, true)}
        <h4>Giliranmu: ${petunjuk}</h4>
        ${tersembunyi(contohUcap(balas), 'Lihat contoh balasan')}
      </li>`).join('')}</ol>
    </section>
    <section id="tugas">
      ${kepala('6. Tugas hari ini', 6)}
      <p class="soal-tugas">${h.tugas.soal}</p>
      <ul class="kunci">${h.tugas.syarat.map(b => `<li>${b}</li>`).join('')}</ul>
      <p>Siapkan 3 kata kunci saja, jangan menulis naskah. Rekam maksimal ${menitRekam} menit, dengarkan, perbaiki satu hal, lalu rekam lagi.</p>
      <div class="aksi"><button class="rekam">Rekam</button></div>
      <p class="hasil" role="status"></p>
      <div class="rekaman"></div>
      ${tersembunyi(contohUcap(h.tugas.contoh, h.tugas.contoh, true), 'Lihat contoh jawaban')}
    </section>
    <p class="tutup"><button class="utama" id="tandai"></button></p>`

  document.querySelectorAll('.timer').forEach(t => pasangTimer(t, Number(t.dataset.menit)))
  pasangRekaman($('#tugas'), menitRekam * 60)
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

$('#isi').onclick = e => {
  const b = e.target.closest('button'), contoh = b?.closest('.contoh')
  if (!b) return
  if (b.matches('.lihat')) {
    const kotak = b.nextElementSibling
    kotak.hidden = !kotak.hidden
    b.setAttribute('aria-expanded', !kotak.hidden)
    b.textContent = kotak.hidden ? b.dataset.label : 'Tutup jawaban'
  } else if (contoh) {
    const k = b.matches('.kata') && $('span', b).textContent
    ucapkan(k ? EJA_SUARA[k] || k : contoh.dataset.teks, $('.hasil', contoh), !b.matches('.putar'))
  }
}
$('#hari').onclick = e => {
  const b = e.target.closest('button')
  if (b) { buka(Number(b.dataset.n)); $('#isi').focus() }
}
$('#pola').innerHTML = Object.values(POLA).map(p => `<dt>${p.nama}</dt><dd>${p.cara} ${stabiloYang(p.id)}: <span lang="en">${stabilo(p.en)}</span></dd>`).join('')
window.speechSynthesis?.getVoices() // memancing daftar suara dimuat sebelum tombol ditekan
const belum = HARI.findIndex((_, n) => !bacaSelesai().includes(n))
buka(belum < 0 ? 0 : belum)
