// Isi: node test.mjs. Alur di browser memakai Playwright milik ../belajar-react.
import assert from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const f = n => readFileSync(new URL(n, import.meta.url), 'utf8')
const { POLA, HARI, MINGGU, UCAP } = new Function(f('data.js') + f('ucap.js') + 'return { POLA, HARI, MINGGU, UCAP }')()

assert.equal(HARI.length, MINGGU.length * 5)
for (const h of HARI) {
  assert(POLA[h.pola], h.judul)
  assert.equal(h.kalimat.length, 5, h.judul)
  for (const [id, pola, jawaban] of h.kalimat) {
    assert(/\byang\b/i.test(id) && POLA[pola] && /\*.+\*/.test(jawaban), id)
    for (const k of jawaban.replace(/\[([^|\]]*)[^\]]*\]/g, '$1').replace(/[*()]/g, '').toLowerCase().match(/[a-z']+/g)) assert(UCAP[k], `Belum ada cara ucap: ${k}`)
  }
}

const pw = new URL('../belajar-react/node_modules/playwright/index.mjs', import.meta.url)
if (!existsSync(pw)) { console.log('Isi lolos. Tes browser dilewati: Playwright tidak ditemukan.'); process.exit() }
const { chromium } = await import(pw)
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] })
try {
  const hal = await browser.newPage({ viewport: { width: 360, height: 740 } })
  const galat = []
  hal.on('pageerror', e => galat.push(e.message))
  await hal.addInitScript(() => { window.diucapkan = []; speechSynthesis.speak = u => window.diucapkan.push(u.text) })
  await hal.goto(process.argv[2] || pathToFileURL(new URL('index.html', import.meta.url).pathname.slice(1)).href)
  for (let n = 0; n < HARI.length; n++) {
    await hal.click(`#hari [data-n="${n}"]`)
    for (const b of await hal.$$('.lihat')) await b.click()
    const t = await hal.innerText('body')
    assert(!/undefined|\[|\]|\*|NaN/.test(t), `Teks rusak di hari ${n + 1}`)
    assert(await hal.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Meluber di hari ${n + 1}`)
  }
  await hal.click('#hari [data-n="0"]')
  await hal.click('.lihat')
  await hal.click('.jawaban .putar')
  await hal.click('.ucapan button:nth-child(4)')
  assert.deepEqual(await hal.evaluate(() => window.diucapkan), ['I have a new laptop.', 'new'])
  await hal.click('.tutup-teks')
  assert(await hal.isHidden('#baca .bacaan') && await hal.isVisible('#cerita .kunci'))
  await hal.click('#baca .timer')
  assert.match(await hal.innerText('#baca .timer'), /^(3:00|2:59)/)
  for (const ke of [1, 2]) {
    await hal.click('.rekam')
    await hal.waitForSelector('.rekam.aktif')
    await hal.waitForTimeout(600)
    await hal.click('.rekam')
    await hal.waitForFunction(k => document.querySelectorAll('audio').length === k, ke)
  }
  await hal.waitForFunction(() => [...document.querySelectorAll('audio')].every(a => a.readyState >= 1 && !a.error))
  await hal.click('#tandai')
  await hal.reload()
  assert.match(await hal.innerText('#kemajuan'), /^1 dari 20/)
  assert.match(await hal.innerText('.pola h2'), /^Hari 2/)
  assert.deepEqual(galat, [])
  if (process.argv[3]) {
    await hal.click('.lihat')
    await hal.screenshot({ path: process.argv[3] + '/hp.png', fullPage: true })
    await hal.setViewportSize({ width: 1200, height: 900 })
    await hal.screenshot({ path: process.argv[3] + '/laptop.png' })
  }
} finally { await browser.close() }
console.log('Isi dan alur browser lolos')
