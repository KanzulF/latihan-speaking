// node test.mjs [url] [folder-screenshot]. Tes browser memakai Playwright milik ../belajar-react.
import assert from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
const f = n => readFileSync(new URL('public/' + n, import.meta.url), 'utf8')
const { POLA, HARI, BAGIAN, UCAP, KERANGKA, JENIS_TUGAS, NYAMBUNG, ucapanCepat } = new Function(f('data.js') + f('ucap.js') + f('cepat.js') + 'return { POLA, HARI, BAGIAN, UCAP, KERANGKA, JENIS_TUGAS, NYAMBUNG, ucapanCepat }')()

assert.equal(HARI.length, BAGIAN.length * 5)
assert.equal(JENIS_TUGAS.length, HARI.length)
assert([...JENIS_TUGAS].every(j => KERANGKA[j]))
for (const [teks, harap] of [
  ["I can help, but I can't stay late.", 'ai ken HÉLP, bet‿ai KÉNT STÉI LÉIT'],
  ['Yes, I can.', 'YÉS, ai kén'],
  ["I've read_ the offer.", 'aiv RÉD dhi O-fer'],
  ["Let's read at that table.", 'LÉTS RIID‿et dhét TÉI-bel'],
  ['I used to live close_ to it.', 'ai YUST te LIV KLOUS tu it'],
]) assert.equal(ucapanCepat(teks), harap)
for (const h of HARI) {
  assert(POLA[h.pola], h.judul)
  assert.deepEqual([h.kunci, h.kalimat, h.siap, h.dialog, h.tugas.syarat].map(x => x.length), [5, Math.max(5, Math.min(6, h.kalimat.length)), 5, 4, 3], h.judul)
  for (const [id, pola, jawaban] of h.kalimat) assert(/\byang\b/i.test(id) && POLA[pola] && /\*.+\*/.test(jawaban), id)
  const inggris = [h.baca, h.tugas.contoh, ...h.kalimat.map(k => k[2]), ...h.siap.map(s => s[1]), ...h.dialog.flatMap(d => [d[0], d[2]]), ...Object.values(KERANGKA).flat(), ...NYAMBUNG.flatMap(b => b.contoh)].join(' ')
  for (const k of inggris.toLowerCase().match(/[a-z]+(?:'[a-z]+)*/g)) assert(UCAP[k], `Belum ada cara ucap: ${k}. Jalankan npm run ucap.`)
}

const pw = new URL('../belajar-react/node_modules/playwright/index.mjs', import.meta.url)
if (!existsSync(pw)) { console.log('Isi lolos. Tes browser dilewati: Playwright tidak ditemukan.'); process.exit() }
const { chromium } = await import(pw)
const url = process.argv[2] || pathToFileURL(fileURLToPath(new URL('public/index.html', import.meta.url))).href
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] })
const galat = []
async function halaman() {
  const hal = await browser.newPage({ viewport: { width: 360, height: 740 } }) // konteks terpisah per halaman
  hal.setDefaultTimeout(15000)
  hal.on('pageerror', e => galat.push(e.message))
  await hal.addInitScript(() => { window.diucapkan = []; window.suara = []
    speechSynthesis.getVoices = () => ['David', 'Mark', 'Zira'].map(name => ({ name, lang: 'en-US', localService: true }))
    Object.defineProperty(SpeechSynthesisUtterance.prototype, 'voice', { set(v) { window.suara.push(v.name) } })
    speechSynthesis.speak = u => window.diucapkan.push(u.text) })
  await hal.goto(url)
  return hal
}

async function semuaHari(dari, sampai) {
  const hal = await halaman()
  for (let n = dari; n < sampai; n++) {
    await hal.evaluate(() => document.querySelectorAll('#hari details').forEach(d => { d.open = true }))
    await hal.click(`#hari [data-n="${n}"]`)
    await hal.evaluate(() => {
      document.querySelectorAll('.lihat').forEach(b => b.click())
      document.querySelectorAll('details').forEach(d => { d.open = true })
    })
    const { teks, lebar, judul } = await hal.evaluate(() => ({ teks: document.body.innerText, lebar: document.documentElement.scrollWidth - innerWidth, judul: document.querySelector('.pola h2').innerText }))
    assert(judul.startsWith(`Hari ${n + 1}:`))
    assert(!/undefined|\[|\]|\*|NaN|[a-z]_/.test(teks), `Teks rusak di hari ${n + 1}`)
    assert(lebar <= 0, `Meluber di hari ${n + 1}`)
  }
}

async function alur() {
  const hal = await halaman()
  await hal.click('#kalimat .lihat')
  await hal.click('#kalimat .jawaban .putar')
  await hal.click('#kalimat .kata:nth-child(3)')
  await hal.click('#percakapan .putar')
  assert.deepEqual(await hal.evaluate(() => window.diucapkan), ["I'd like the cold one.", 'the', 'Hi there!', 'What can I get for you?'])
  assert.deepEqual(await hal.evaluate(() => window.suara), ['David', 'David', 'Zira', 'Zira'])
  await hal.click('a[href="#nyambung"]')
  assert(await hal.isVisible('#materi-nyambung .contoh'))
  await hal.click('.tutup-teks')
  assert(await hal.isHidden('#teks') && await hal.isVisible('#cerita .kunci'))
  await hal.click('#baca .timer')
  assert.match(await hal.innerText('#baca .timer'), /^(5:00|4:59)/)
  assert.match(await hal.innerText('.rekam'), /putaran 1 \(2 menit\)/)
  for (const ke of [1, 2, 3]) {
    await hal.click('.rekam')
    await hal.waitForSelector('.rekam.aktif')
    await hal.waitForTimeout(600)
    await hal.click('.rekam')
    await hal.waitForFunction(k => document.querySelectorAll('audio').length === k, ke)
  }
  await hal.waitForFunction(() => [...document.querySelectorAll('audio')].every(a => a.readyState >= 1 && !a.error))
  assert.match(await hal.innerText('#tugas > .hasil'), /Bandingkan/)
  // Rekaman yang belum diunduh tidak boleh hilang diam-diam.
  let terima = false, tanya = 0
  hal.on('dialog', d => { tanya++; return terima ? d.accept() : d.dismiss() })
  await hal.click('#hari [data-n="2"]')
  assert.equal(tanya, 1)
  assert.equal(await hal.locator('audio').count(), 3)
  const [unduhan] = await Promise.all([hal.waitForEvent('download'), hal.click('.rekaman a >> nth=0')])
  assert.equal(unduhan.suggestedFilename(), 'hari-1-rekaman-1.webm')
  terima = true
  await hal.click('#hari [data-n="2"]')
  assert.equal(tanya, 2)
  assert.match(await hal.innerText('.pola h2'), /^Hari 3/)
  await hal.click('#hari [data-n="0"]') // tidak bertanya lagi: hari 3 tidak punya rekaman
  assert.equal(tanya, 2)
  await hal.click('#tandai')
  await hal.reload()
  assert.match(await hal.innerText('#kemajuan'), /^1 dari 90/)
  assert.match(await hal.innerText('.pola h2'), /^Hari 2/)
  assert.equal(await hal.locator('#ulangi li').count(), 3)
  if (process.argv[3]) {
    await hal.click('#percakapan .lihat')
    await hal.screenshot({ path: process.argv[3] + '/hp.png', fullPage: true })
  }
}

try {
  await Promise.all([semuaHari(0, 30), semuaHari(30, 60), semuaHari(60, 90), alur()])
  assert.deepEqual(galat, [])
} finally { await browser.close() }
console.log('Isi dan alur browser lolos')
