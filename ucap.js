// Panduan ucap aksen Amerika dengan ejaan Indonesia. Aturan bacanya ada di index.html (#cara-baca).
// "read" di jawaban selalu bentuk lampau ("red"); "live/lives/use/uses" selalu kata kerja.
const UCAP = Object.fromEntries(`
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
react ri-ÉKT|read réd|reads riidz|red réd|restaurant RÉS-te-rant|room rum|rules rulz|screen skriin|sentences SÉN-ten-siz|she syi|shirt syert|short syort|shows syouz|simple SIM-pel|sitting SI-ting|small smol|smart smart|soft soft|solve salv|someone SAM-wan|something SAM-thing|spicy SPAI-si|standing STÉN-ding|star star|starts starts|still stil|stories STO-riz|story STO-ri|strange stréinj|stubborn STA-bern|surprised ser-PRAIZD|sweet swiit
table TÉI-bel|talk tok|talking TO-king|teacher TII-cer|teaches TII-ciz|team tiim|tell tél|that dhét|the dhe|them dhém|there dhér|thing thing|things thingz|think think|this dhis|timer TAI-mer|to tu|together te-GÉ-dher|too tu|town taun|try trai
under AN-der|understand an-der-STÉND|use yuz|uses YU-ziz|very VÉ-ri|wall wol|want want|was waz|we wii|week wiik|well wél|what wat|which wic|white wait|who hu|window WIN-dou|wins winz|with with|woman WU-men|won wan|work werk|works werks|writes raits|wrong rong|wrote rout|you yu
`.trim().split(/[|\n]/).map(p => p.trim().split(/ (.*)/).slice(0, 2)))
