// Membuat public/ucap.js dari kamus CMU: npm run ucap. Jalankan setiap kali teks Inggris di data.js berubah.
import { readFileSync, writeFileSync } from 'node:fs'
import { dictionary } from 'cmu-pronouncing-dictionary'

// Ditulis tangan: menang atas kamus, misalnya untuk kata yang punya dua bunyi.
const MANUAL = `
a e|about e-BAUT|added É-did|advice ed-VAIS|again e-GÉN|all ol|am ém|an en|and énd|answer ÉN-ser|app ép|are ar
bag bég|beautiful BYU-ti-fel|best bést|better BÉ-ter|big big|black blék|blue blu|book buk|bought bot|box baks|boy boi|bright brait|brother BRA-dher|busy BI-zi|button BA-ten
can kén|card kard|chair cér|changed céinjd|cheaper CII-per|choose cuz|chose couz|clue klu|code koud|coffee KO-fi|cold kould|color KA-ler|confused ken-FYUZD|counts kaunts|cousin KA-zen
dark dark|day déi|design di-ZAIN|developer di-VÉ-le-per|do du|does daz|door dor|down daun|draw dro
easiest II-zi-est|easy II-zi|empty ÉMP-ti|everyone ÉV-ri-wan|expensive iks-PÉN-siv|fast fést|finds faindz|first ferst|floor flor|for for|four for|friend frénd|fun fan|funny FA-ni
game géim|games géimz|gave géiv|gift gift|girl gerl|give giv|good gud|got gat|green griin|hair hér|hard hard|has héz|have hév|helped hélpt|helps hélps|hides haidz|hot hat
i ai|idea ai-DI-e|important im-POR-tent|in in|interesting IN-tres-ting|is iz|it it|jakarta je-KAR-te|job jab|key kii|kind kaind|laptop LÉP-tap|last lést|learn lern|like laik|likes laiks|listen LI-sen|live liv|lives livz|lock lak|long long|looking LU-king
made méid|make méik|making MÉI-king|man mén|me mii|message MÉ-sij|mine main|mistake mis-TÉIK|most moust|mother MA-dher|music MYU-zik|must mast|my mai
near nir|need niid|needs niidz|new nu|next nékst|nice nais|nobody NOU-ba-di|noisy NOI-zi|noodles NU-delz|not nat|number NAM-ber|of ev|old ould|on an|one wan|opened OU-pend|opens OU-penz
part part|patient PÉI-syent|people PII-pel|person PER-sen|picture PIK-cer|pictures PIK-cerz|place pléis|play pléi|player PLÉI-er|players PLÉI-erz|playing PLÉI-ing|please pliiz|problem PRAB-lem|project PRA-jékt|proud praud|quiet KWAI-et
react ri-ÉKT|read riid|reads riidz|red réd|restaurant RÉS-te-rant|room rum|rules rulz|screen skriin|sentences SÉN-ten-siz|she syi|shirt syert|short syort|shows syouz|simple SIM-pel|sitting SI-ting|small smol|smart smart|soft soft|solve salv|someone SAM-wan|something SAM-thing|spicy SPAI-si|standing STÉN-ding|star star|starts starts|still stil|stories STO-riz|story STO-ri|strange stréinj|stubborn STA-bern|surprised ser-PRAIZD|sweet swiit
table TÉI-bel|talk tok|talking TO-king|teacher TII-cer|teaches TII-ciz|team tiim|tell tél|that dhét|the dhe|them dhém|there dhér|thing thing|things thingz|think think|this dhis|timer TAI-mer|to tu|together te-GÉ-dher|too tu|town taun|try trai
under AN-der|understand an-der-STÉND|use yuz|uses YU-ziz|very VÉ-ri|wall wol|want want|was waz|we wii|week wiik|well wél|what wat|which wic|white wait|who hu|window WIN-dou|wins winz|with with|woman WU-men|won wan|work werk|works werks|writes raits|wrong rong|wrote rout|you yu
putting PU-ting|sometimes SAM-taimz|weekend WIIK-énd|weekends WIIK-éndz|arrived e-RAIVD|arrives e-RAIVZ|correctly ke-RÉKT-li|interrupted in-te-RAP-tid|outside aut-SAID|halfway héf-WÉI|thirty THER-ti|cause koz|here hir|hear hir|without with-AUT|document DA-kyu-ment|popular PA-pyu-ler|tomorrow te-MO-rou|usually YU-zyu-e-li|company KAM-pe-ni|warranty WO-ren-ti|immediately i-MII-di-et-li|probably PRA-beb-li|learned lernd
fourteenth for-TIINTH|clothes klouz|review ri-VYU|hurry HA-ri|worry WA-ri|restaurants RÉS-te-rants|hm hem|haha ha-HA|budi BU-di|hmm hem|record ri-KORD|minute MI-nit|excuse iks-KYUS|used yuzd|update AP-déit|close klouz|lead liid|presenting pri-ZÉN-ting
`.trim().split(/[|\n]/).map(p => p.trim().split(/ (.*)/).slice(0, 2))

const VOKAL = { AA: 'a', AE: 'é', AO: 'o', AW: 'au', AY: 'ai', EH: 'é', ER: 'er', EY: 'éi', IH: 'i', OW: 'ou', OY: 'oi', UH: 'u', UW: 'u' }
const KONSONAN = { CH: 'c', HH: 'h', JH: 'j', SH: 'sy', ZH: 'zy' }
const AWALAN = /^(|[^ ]+|[PBKGFT] R|D R|TH R|[PBKGF] L|S [PTKMNLW]|S [PTK] R|S [PK] L|[KTDS] W|[PBKFMHV] Y|HH Y)$/ // gugus yang boleh membuka suku kata

export function eja(arpabet) {
  const suku = [{ awal: [], vokal: null, akhir: [] }]
  for (const f of arpabet.split(' ')) {
    const kini = suku.at(-1)
    if (!/\d/.test(f)) { (kini.vokal ? kini.akhir : kini.awal).push(f); continue }
    if (!kini.vokal) { kini.vokal = f; continue }
    const awal = []
    while (kini.akhir.length && kini.akhir.at(-1) !== 'NG' && AWALAN.test([kini.akhir.at(-1), ...awal].join(' '))) awal.unshift(kini.akhir.pop())
    suku.push({ awal, vokal: f, akhir: [] })
  }
  // "ar-rive": bunyi r di antara dua vokal membuka suku berikutnya (e-RAIV, bukan er-AIV)
  suku.forEach((k, i) => {
    const lanjut = suku[i + 1]
    if (k.vokal === 'ER0' && !k.akhir.length && lanjut && !lanjut.awal.length) { k.vokal = 'AH0'; lanjut.awal.push('R') }
  })
  const huruf = k => KONSONAN[k] || k.toLowerCase()
  return suku.map(({ awal, vokal, akhir }) => {
    const v = vokal.slice(0, 2), tekan = vokal[2]
    const bunyi = v === 'AH' ? (tekan === '0' ? 'e' : 'a') : v === 'IY' ? (tekan === '0' ? 'i' : 'ii') : VOKAL[v]
    const s = awal.map(huruf).join('') + bunyi + akhir.map(huruf).join('')
    return tekan === '1' && suku.length > 1 ? s.toUpperCase() : s
  }).join('-')
}

const { HARI, KERANGKA, NYAMBUNG } = new Function(readFileSync('public/data.js', 'utf8') + 'return { HARI, KERANGKA, NYAMBUNG }')()
const teks = HARI.flatMap(h => [h.baca, h.tugas.contoh, ...h.kalimat.map(k => k[2]), ...h.siap.map(s => s[1]), ...h.dialog.flatMap(d => [d[0], d[2]])])
  .concat(...Object.values(KERANGKA), ...NYAMBUNG.map(b => b.contoh))
const kata = [...new Set(teks.join(' ').toLowerCase().match(/[a-z]+(?:'[a-z]+)*/g))].sort()
const manual = Object.fromEntries(MANUAL)
const hilang = kata.filter(k => !manual[k] && !dictionary[k])
if (hilang.length) { console.error('Tambahkan ke MANUAL:', hilang.join(' ')); process.exit(1) }
const hasil = Object.fromEntries(kata.map(k => [k, manual[k] || eja(dictionary[k])]))
writeFileSync('public/ucap.js', `// Dibuat oleh buat-ucap.mjs, jangan diedit langsung.\nconst UCAP = ${JSON.stringify(hasil)}\n`)
if (process.argv[2]) console.log(kata.filter(k => !manual[k]).map(k => k + ' ' + hasil[k]).join(' | '))
console.log(kata.length, 'kata')
