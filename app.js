const $ = (s, el = document) => el.querySelector(s)
const KUNCI = 'latihan-speaking'
const PER_MINGGU = 5
const stabilo = s => s.replace(/\*([^*]+)\*/g, '<mark>$1</mark>').replace(/\[([^|\]]*)[^\]]*\]/g, '$1')
const stabiloYang = s => s.replace(/\byang\b/gi, '<mark>$&</mark>')
const setara = s => s.replace(/\[([^\]]*)\]/g, (_, isi) => isi.replaceAll('|', '/')).replace(/\*/g, '')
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
const EJA_SUARA = { read: 'red', live: 'liv', lives: 'livz' }
function ucapkan(teks, pesan, lambat) {
  tulis(pesan, '')
  if (!window.speechSynthesis) return tulis(pesan, 'Browser ini tidak bisa membacakan teks.', 'galat')
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(teks)
  u.lang = 'en-US'
  u.rate = lambat ? 0.7 : 0.95
  const suara = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith('en'))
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
  $('#hari').innerHTML = MINGGU.map((nama, m) => `<div><p>Minggu ${m + 1}: ${nama}</p><div>${
    HARI.slice(m * PER_MINGGU, (m + 1) * PER_MINGGU).map((h, i) => {
      const n = m * PER_MINGGU + i, s = selesai.includes(n)
      return `<button data-n="${n}" class="${s ? 'selesai' : ''}" ${n === aktif ? 'aria-current="true"' : ''} aria-label="Hari ${n + 1}, ${h.judul}${s ? ', selesai' : ''}">${s ? '✓ ' : ''}${n + 1}</button>`
    }).join('')}</div></div>`).join('')
}

function buka(n) {
  bersihkan.forEach(f => f()); bersihkan = []
  window.speechSynthesis?.cancel()
  aktif = n
  const h = HARI[n], p = POLA[h.pola]
  const menitRekam = n >= 15 ? 2 : 1
  gambarMenu()
  $('#isi').innerHTML = `
    <div class="pola">
      <h2>Hari ${n + 1}: ${h.judul}</h2>
      <p class="besar">${stabiloYang(p.id)}</p>
      <p class="besar" lang="en">${stabilo(p.en)}</p>
      <p>${p.cara}</p>
    </div>
    <section id="baca">
      <div class="kepala"><h3>1. Baca dengan suara keras</h3><button class="timer"></button></div>
      <p class="bacaan" lang="en">${h.baca}</p>
      <div class="aksi"><button class="putar">Dengarkan contoh</button><button class="lambat">Dengarkan pelan</button></div>
      <p class="hasil" role="status"></p>
    </section>
    <section id="cerita">
      <div class="kepala"><h3>2. Ceritakan ulang</h3><button class="timer"></button></div>
      <p>Tutup teksnya, lalu ceritakan isinya dengan 3 sampai 5 kalimat pendek. Tidak perlu sama persis.</p>
      <ul class="kunci" lang="en" hidden>${h.kunci.map(k => `<li>${k}</li>`).join('')}</ul>
      <div class="aksi"><button class="utama tutup-teks">Tutup teks</button></div>
    </section>
    <section id="kalimat">
      <div class="kepala"><h3>3. Ucapkan dalam bahasa Inggris</h3><button class="timer"></button></div>
      <p>Ucapkan dulu dengan suara keras, baru lihat jawabannya. Setelah itu tirukan contohnya.</p>
      <ol class="soal">${h.kalimat.map(([id]) => `<li>
        <h4>${stabiloYang(id)}</h4>
        <button class="lihat" aria-expanded="false">Lihat jawaban dan cara ucap</button>
        <div class="jawaban" hidden></div>
        <p class="hasil" role="status"></p>
      </li>`).join('')}</ol>
    </section>
    <section id="bicara">
      <div class="kepala"><h3>4. Bicara ${menitRekam} menit</h3></div>
      <p class="bacaan" lang="en">${h.tanya}</p>
      <p>Awalan yang bisa kamu pakai:</p>
      <ul class="kunci" lang="en">${h.bantu.map(b => `<li>${b}</li>`).join('')}</ul>
      <div class="aksi"><button class="rekam">Rekam</button><button class="putar">Dengarkan pertanyaan</button></div>
      <p class="hasil" role="status"></p>
      <div class="rekaman"></div>
    </section>
    <p class="tutup"><button class="utama" id="tandai"></button></p>`

  const baca = $('#baca'), cerita = $('#cerita'), bicara = $('#bicara')
  pasangTimer($('.timer', baca), 3)
  pasangTimer($('.timer', cerita), 4)
  pasangTimer($('.timer', $('#kalimat')), 3)
  pasangRekaman(bicara, menitRekam * 60)
  $('.putar', baca).onclick = () => ucapkan(h.baca, $('.hasil', baca))
  $('.lambat', baca).onclick = () => ucapkan(h.baca, $('.hasil', baca), true)
  $('.putar', bicara).onclick = () => ucapkan(h.tanya, $('.hasil', bicara))
  $('.tutup-teks', cerita).onclick = e => {
    const tutup = !$('.bacaan', baca).hidden
    $('.bacaan', baca).hidden = tutup
    $('.kunci', cerita).hidden = !tutup
    e.target.textContent = tutup ? 'Buka teks lagi' : 'Tutup teks'
    window.speechSynthesis?.cancel()
  }

  document.querySelectorAll('.soal li').forEach((li, i) => {
    const [, kode, ...jawaban] = h.kalimat[i]
    const pesan = $('.hasil', li), kotak = $('.jawaban', li), lihat = $('.lihat', li)
    const teks = polos(jawaban[0])
    kotak.innerHTML = `
      <p class="inggris" lang="en">${stabilo(jawaban[0])}</p>
      <div class="ucapan">${teks.match(/[a-z']+/gi).map(k => `<button aria-label="Dengarkan kata ${k}"><span lang="en">${k}</span><small>${UCAP[k.toLowerCase()]}</small></button>`).join('')}</div>
      <div class="aksi"><button class="utama putar">Dengarkan kalimat</button><button class="lambat">Dengarkan pelan</button></div>
      <p>${POLA[kode].cara}</p>
      ${jawaban.length > 1 ? `<p>Juga benar: <span lang="en">${jawaban.slice(1).map(setara).join(' ')}</span></p>` : ''}`
    $('.putar', kotak).onclick = () => ucapkan(teks, pesan)
    $('.lambat', kotak).onclick = () => ucapkan(teks, pesan, true)
    kotak.querySelectorAll('.ucapan button').forEach(b => { const k = $('span', b).textContent; b.onclick = () => ucapkan(EJA_SUARA[k] || k, pesan, true) })
    lihat.onclick = () => {
      kotak.hidden = !kotak.hidden
      lihat.setAttribute('aria-expanded', !kotak.hidden)
      lihat.textContent = kotak.hidden ? 'Lihat jawaban dan cara ucap' : 'Tutup jawaban'
    }
  })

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

$('#hari').onclick = e => {
  const b = e.target.closest('button')
  if (b) { buka(Number(b.dataset.n)); $('#isi').focus() }
}
$('#pola').innerHTML = Object.values(POLA).map(p => `<dt>${p.nama}</dt><dd>${p.cara} ${stabiloYang(p.id)}: <span lang="en">${stabilo(p.en)}</span></dd>`).join('')
window.speechSynthesis?.getVoices() // memancing daftar suara dimuat sebelum tombol ditekan
const belum = HARI.findIndex((_, n) => !bacaSelesai().includes(n))
buka(belum < 0 ? 0 : belum)
