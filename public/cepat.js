// Ucapan dalam percakapan: kata tugas melemah, kata isi ditekan, bunyi akhir menyambung ke vokal berikutnya.
// Penanda _ di data.js membedakan kata kembar: read_ (lampau, "réd") dan close_ (dekat, "klous").
const KHUSUS = { read_: 'réd', close_: 'klous' }
const LEMAH = { and: 'en', to: 'te', can: 'ken', of: 'ev', for: 'fer', at: 'et', from: 'frem', than: 'dhen', but: 'bet', as: 'ez', are: 'er', was: 'wez', them: 'dhem', your: 'yer', that: 'dhet' }
const TUGAS = new Set(`${Object.keys(LEMAH).join(' ')} a an the i you he she it we they me him her us my his its our their is am be been were do does did have has had will would could should
  in on by with or if so one there who which where when what`.split(/\s+/))
const TANYA = /^(who|which|where|when|what)$/ // di awal kalimat menjadi kata tanya, jadi ditekan
const SEBELUM_ITU = /^(at|in|on|with|like|do|did|after|about|than|for|of|from|by)$/ // "at that table": kata tunjuk, tidak melemah
const VOKAL_AWAL = /^[aiueoé]/i

const pecahKata = teks => [...teks.matchAll(/([a-z]+(?:'[a-z]+)*_?)([^a-z]*)/gi)].map(m => ({ kata: m[1], kecil: m[1].toLowerCase(), sisa: m[2] }))
const caraUcap = (k, lanjut) => KHUSUS[k.kecil] || (k.kecil === 'used' && lanjut?.kecil === 'to' ? 'yust' : UCAP[k.kecil.replace('_', '')])

function ucapanCepat(teks) {
  const kata = pecahKata(teks)
  const jeda = i => i === kata.length - 1 || /[.,!?;:"”]/.test(kata[i].sisa)
  const bunyi = kata.map((k, i) => {
    const awal = i === 0 || jeda(i - 1), lanjut = kata[i + 1], penuh = caraUcap(k, lanjut)
    const tugas = TUGAS.has(k.kecil.split("'")[0]) && !/n't$/.test(k.kecil)
    if (!tugas || (awal && TANYA.test(k.kecil))) return penuh.includes('-') ? penuh : penuh.toUpperCase()
    if (jeda(i)) return penuh
    const vokal = VOKAL_AWAL.test(caraUcap(lanjut, kata[i + 2]))
    if (k.kecil === 'the') return vokal ? 'dhi' : 'dhe'
    if (k.kecil === 'to' && vokal) return 'tu'
    if (k.kecil === 'that' && (awal || SEBELUM_ITU.test(kata[i - 1].kecil))) return penuh
    return LEMAH[k.kecil] || penuh
  })
  return bunyi.map((b, i) => {
    if (i === kata.length - 1) return b
    if (jeda(i)) return b + (/[.!?]/.test(kata[i].sisa) ? '. ' : ', ')
    return b + (!VOKAL_AWAL.test(b.at(-1)) && VOKAL_AWAL.test(bunyi[i + 1]) ? '‿' : ' ')
  }).join('')
}
