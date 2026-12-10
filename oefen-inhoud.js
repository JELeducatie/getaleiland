// Inhoud van de oefenwebsite H4 klas 1: werelden per niveau, uitleg en minigames.
// Elke minigame maakt zelf nieuwe sommen en herkent de bekende denkfouten.
(function () {
  // ---------- rekenhulpjes (met tekst, zodat er geen afrondfouten van de computer ontstaan) ----------
  const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const shuffle = list => { const copy = [...list]; for (let i = copy.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; } return copy; };

  // Een getal als { digits (BigInt), scale } : waarde = digits / 10^scale
  function dec(text) {
    let t = String(text).trim().replace(/[\s  ]/g, '').replace(',', '.');
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
    if (t.endsWith('.')) t = t.slice(0, -1);
    const negative = t.startsWith('-'); if (negative) t = t.slice(1);
    const [whole, frac = ''] = t.split('.');
    let digits = BigInt((whole || '0') + frac);
    if (negative) digits = -digits;
    return { digits, scale: frac.length };
  }
  // Invoer van een leerling: punt als duizendtal-scheiding herkennen (3.580) en als komma (3.58)
  function parseInput(text) {
    let t = String(text || '').trim().replace(/[\s  ]/g, '').replace(/[−–]/g, '-').replace(/^€/, '');
    if (!t) return null;
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '');
    t = t.replace(',', '.');
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
    return { value: dec(t), decimals: t.includes('.') ? t.split('.')[1].length : 0 };
  }
  const same = (a, b) => {
    if (!a || !b) return false;
    const s = Math.max(a.scale, b.scale);
    return a.digits * 10n ** BigInt(s - a.scale) === b.digits * 10n ** BigInt(s - b.scale);
  };
  function fmt(d, minDecimals = 0) {
    let s = (d.digits < 0n ? -d.digits : d.digits).toString().padStart(d.scale + 1, '0');
    let whole = d.scale ? s.slice(0, -d.scale) : s;
    let frac = d.scale ? s.slice(-d.scale) : '';
    frac = frac.replace(/0+$/, '');
    while (frac.length < minDecimals) frac += '0';
    whole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return (d.digits < 0n ? '−' : '') + whole + (frac ? ',' + frac : '');
  }
  const num = (n, decimals) => dec(Number(n).toFixed(decimals));
  // komma verschuiven: × 10^k (k mag negatief zijn)
  const shift = (d, k) => (k >= 0 ? { digits: d.digits * 10n ** BigInt(k), scale: d.scale } : { digits: d.digits, scale: d.scale - k });
  // afronden op 'places' decimalen (negatief = op tientallen, honderdtallen …), 5 of hoger naar boven
  function round(d, places, mode = 'half') {
    const drop = d.scale - places;
    if (drop <= 0) return { digits: d.digits * 10n ** BigInt(-drop), scale: places < 0 ? 0 : places, places };
    const unit = 10n ** BigInt(drop);
    let q = d.digits / unit; const r = d.digits % unit;
    if (mode === 'half' && r * 2n >= unit) q += 1n;
    if (places >= 0) return { digits: q, scale: places };
    return { digits: q * 10n ** BigInt(-places), scale: 0 };
  }

  // ---------- minigames ----------
  const GAMES = {
    volgorde: {
      titel: 'Getallenlijn-sprint', icoon: '📏', leerdoel: 'Ordenen',
      uitleg: {
        titel: 'Decimale getallen op volgorde',
        stappen: [
          'Vergelijk eerst de gehelen (het deel vóór de komma).',
          'Zijn die gelijk? Vergelijk dan de tienden, daarna de honderdsten, daarna de duizendsten.',
          'Handig: zet nullen erachter zodat alle getallen evenveel decimalen hebben. 6,4 = 6,400 en dat is groter dan 6,309.'
        ],
        valkuil: 'Meer cijfers achter de komma betekent níet dat een getal groter is.'
      },
      vraag() {
        const base = randInt(0, 12);
        const values = new Map();
        // Altijd een paar valkuilen: een kort getal dat groter is dan een lang getal
        const tenth = randInt(2, 8);
        const make = (frac, scale) => { const d = { digits: BigInt(base) * 10n ** BigInt(scale) + BigInt(frac), scale }; values.set(fmt(d), d); };
        make(tenth, 1);
        make(tenth * 100 - randInt(1, 95), 3);
        make((tenth - 1) * 10 + randInt(1, 9), 2);
        make(randInt(1, 9) * 10 + randInt(1, 9), 3); // 0,0xx: begint met een nul
        while (values.size < 5) { const s = pick([1, 2, 3]); make(randInt(1, 10 ** s - 1), s); }
        const list = [...values.values()].slice(0, 5);
        const sorted = [...list].sort((a, b) => (a.digits * 10n ** BigInt(3 - a.scale) < b.digits * 10n ** BigInt(3 - b.scale) ? -1 : 1));
        return { soort: 'volgorde', tekst: 'Tik de getallen aan van klein naar groot.', opties: shuffle(list.map((d) => fmt(d))), antwoord: sorted.map((d) => fmt(d)) };
      },
      controleer(vraag, invoer) {
        const order = invoer; // lijst met teksten in de gekozen volgorde
        if (order.join('|') === vraag.antwoord.join('|')) return { goed: true };
        const value = (t) => dec(t.replace(/ /g, '').replace(',', '.'));
        const big = (d) => d.digits * 10n ** BigInt(6 - d.scale);
        for (let i = 0; i < order.length - 1; i += 1) {
          const a = value(order[i]); const b = value(order[i + 1]);
          if (big(a) > big(b)) {
            if (a.scale > b.scale) return { goed: false, fout: 'langer', uitleg: `${order[i]} heeft meer cijfers achter de komma, maar is níet groter dan ${order[i + 1]}. Vul aan met nullen en vergelijk cijfer voor cijfer.` };
            return { goed: false, fout: 'vergelijk', uitleg: `${order[i]} is groter dan ${order[i + 1]}. Vergelijk eerst de tienden, dan de honderdsten.` };
          }
        }
        return { goed: false, fout: 'vergelijk', uitleg: 'Vergelijk cijfer voor cijfer: eerst de gehelen, dan de tienden, dan de honderdsten.' };
      }
    },

    komma: {
      titel: 'Komma-schuiver', icoon: '↔️', leerdoel: 'Komma verschuiven',
      uitleg: {
        titel: 'Keer en gedeeld door 10, 100 en 1000',
        stappen: [
          'Keer 10, 100 of 1000: de komma schuift 1, 2 of 3 plaatsen naar rechts. Het getal wordt groter.',
          'Gedeeld door 10, 100 of 1000: de komma schuift 1, 2 of 3 plaatsen naar links. Het getal wordt kleiner.',
          'Tel de nullen: 1000 heeft 3 nullen, dus 3 plaatsen. Zijn er te weinig cijfers? Vul aan met nullen.'
        ],
        voorbeeld: '3,58 · 1000 = 3580 en 1,4 : 100 = 0,014',
        valkuil: 'Bij keer wordt het getal groter, bij gedeeld door kleiner. Controleer of je de goede kant op bent geschoven.'
      },
      vraag() {
        const scale = pick([1, 2, 2, 3]);
        const d = { digits: BigInt(randInt(1, 99) * 10 ** scale + randInt(1, 10 ** scale - 1)), scale };
        if (Math.random() < 0.3) d.digits = BigInt(randInt(1, 10 ** scale - 1)); // 0,…
        const k = pick([1, 2, 3]);
        const times = Math.random() < 0.55;
        const factor = 10 ** k;
        const correct = shift(d, times ? k : -k);
        return { soort: 'getal', tekst: `${fmt(d)} ${times ? '·' : ':'} ${fmt(dec(String(factor)))} =`, d, k, times, antwoord: correct, toon: fmt(correct) };
      },
      controleer(vraag, invoer) {
        const p = parseInput(invoer);
        if (!p) return { leeg: true };
        if (same(p.value, vraag.antwoord)) return { goed: true };
        const k = vraag.k; const sign = vraag.times ? 1 : -1;
        if (same(p.value, shift(vraag.d, -sign * k))) return { goed: false, fout: 'richting', uitleg: `Je hebt de komma de verkeerde kant op geschoven. Bij ${vraag.times ? 'keer' : 'gedeeld door'} wordt het getal ${vraag.times ? 'groter: naar rechts' : 'kleiner: naar links'}.` };
        if (same(p.value, shift(vraag.d, sign * (k - 1))) || same(p.value, shift(vraag.d, sign * (k + 1)))) return { goed: false, fout: 'plaatsen', uitleg: `${fmt(dec(String(10 ** k)))} heeft ${k} ${k === 1 ? 'nul' : 'nullen'}, dus de komma schuift ${k} ${k === 1 ? 'plaats' : 'plaatsen'}.` };
        const digitsOnly = String(vraag.d.digits);
        if (vraag.times && String(p.value.digits) === digitsOnly && p.value.scale === 0) return { goed: false, fout: 'nullen', uitleg: 'Je bent nullen vergeten. Zijn er te weinig cijfers achter de komma? Vul dan aan met nullen.' };
        return { goed: false, fout: 'anders', uitleg: `Schuif de komma ${k} ${k === 1 ? 'plaats' : 'plaatsen'} naar ${vraag.times ? 'rechts' : 'links'}.` };
      }
    },

    afronden: {
      titel: 'Afrondrace', icoon: '🎯', leerdoel: 'Afronden',
      uitleg: {
        titel: 'Afronden',
        stappen: [
          'Zoek het cijfer waarop je moet afronden.',
          'Kijk naar het cijfer daar direct ná. Is dat 5 of hoger? Dan gaat jouw cijfer 1 omhoog. Is het 4 of lager? Dan blijft het staan.',
          'Op één decimaal schrijf je ook een nul op: 8,03 wordt 8,0.',
          'Grote getallen: op duizendtallen wordt 3 785 263 → 3 785 000. De nullen blijven staan.'
        ],
        voorbeeld: '10,627 → op één decimaal 10,6 · op twee decimalen 10,63 · op gehelen 11',
        valkuil: 'Niet gewoon afknippen: kijk altijd naar het cijfer erna.'
      },
      vraag() {
        if (Math.random() < 0.35) {
          const n = { digits: BigInt(randInt(1, 99)) * 100000n + BigInt(randInt(0, 99999)), scale: 0 };
          const [places, naam] = pick([[-3, 'duizendtallen'], [-4, 'tienduizendtallen'], [-5, 'honderdduizendtallen'], [-6, 'miljoenen']]);
          if (places === -6 && n.digits < 1000000n) n.digits += 3000000n;
          const correct = round(n, places);
          return { soort: 'getal', tekst: `Rond ${fmt(n)} af op ${naam}.`, n, places, antwoord: correct, toon: fmt(correct), groot: true };
        }
        const scale = pick([3, 3, 4]);
        const n = { digits: BigInt(randInt(0, 40)) * 10n ** BigInt(scale) + BigInt(randInt(1, 10 ** scale - 1)), scale };
        const places = pick([0, 1, 1, 2, 2]);
        const correct = round(n, places);
        const naam = places === 0 ? 'een geheel getal' : places === 1 ? 'één decimaal' : 'twee decimalen';
        return { soort: 'getal', tekst: `Rond ${fmt(n)} af op ${naam}.`, n, places, antwoord: correct, toon: fmt(correct, places), decimals: places };
      },
      controleer(vraag, invoer) {
        const p = parseInput(invoer);
        if (!p) return { leeg: true };
        const goedGetal = same(p.value, vraag.antwoord);
        if (goedGetal && !vraag.groot && p.decimals !== vraag.decimals) return { goed: false, fout: 'nul', uitleg: `Het getal klopt, maar op ${vraag.decimals === 1 ? 'één decimaal' : vraag.decimals + ' decimalen'} schrijf je ${vraag.toon}: ook de nul aan het eind hoort erbij.` };
        if (goedGetal) return { goed: true };
        const knip = round(vraag.n, vraag.places, 'knip');
        if (same(p.value, knip)) return { goed: false, fout: 'afknippen', uitleg: 'Je hebt het getal afgeknipt. Kijk naar het cijfer erna: is dat 5 of hoger, dan ga je 1 omhoog.' };
        if (vraag.groot && same(shift(p.value, -vraag.places), vraag.antwoord)) return { goed: false, fout: 'nullen', uitleg: `Bij afronden op ${vraag.tekst.split(' op ')[1].replace('.', '')} blijven de nullen staan: ${vraag.toon}.` };
        if (same(p.value, round(vraag.n, vraag.places + 1)) || same(p.value, round(vraag.n, vraag.places - 1))) return { goed: false, fout: 'plek', uitleg: 'Je hebt op de verkeerde plek afgerond. Zoek eerst het cijfer waarop je moet afronden.' };
        return { goed: false, fout: 'anders', uitleg: 'Zoek het cijfer waarop je afrondt en kijk naar het cijfer erna.' };
      }
    },

    cijferwaarde: {
      titel: 'Cijferwaarde', icoon: '🔢', leerdoel: 'Waarde van cijfers',
      uitleg: {
        titel: 'De waarde van een cijfer',
        stappen: [
          'Elk cijfer heeft een plek: eenheden, tientallen, honderdtallen, duizendtallen … en achter de komma tienden, honderdsten, duizendsten.',
          'De waarde is het cijfer keer zijn plek. In 24 690,571 is de 2 twintigduizend (20 000) waard en de 7 zeven honderdste (0,07).',
          'Nullen achter een decimaal getal veranderen niets: 3,89 = 3,890.'
        ],
        valkuil: 'Noem niet alleen het cijfer, maar ook wat het waard is.'
      },
      vraag() {
        const intDigits = randInt(3, 5); const fracDigits = randInt(1, 3);
        const digits = Array.from({ length: intDigits + fracDigits }, (_, i) => (i === 0 ? randInt(1, 9) : randInt(0, 9)));
        const d = { digits: BigInt(digits.join('')), scale: fracDigits };
        const candidates = digits.map((digit, index) => ({ digit, index })).filter((item) => item.digit > 0);
        const used = new Map(); candidates.forEach((item) => used.set(item.digit, (used.get(item.digit) || 0) + 1));
        const unique = candidates.filter((item) => used.get(item.digit) === 1);
        const target = pick(unique.length ? unique : candidates);
        const power = intDigits - 1 - target.index; // 10^power
        const value = power >= 0 ? { digits: BigInt(target.digit) * 10n ** BigInt(power), scale: 0 } : { digits: BigInt(target.digit), scale: -power };
        return { soort: 'getal', tekst: `Welke waarde heeft de ${target.digit} in ${fmt(d)}?`, digit: target.digit, power, antwoord: value, toon: fmt(value) };
      },
      controleer(vraag, invoer) {
        const p = parseInput(invoer);
        if (!p) return { leeg: true };
        if (same(p.value, vraag.antwoord)) return { goed: true };
        if (same(p.value, dec(String(vraag.digit)))) return { goed: false, fout: 'cijfer', uitleg: `Je noemt het cijfer, niet de waarde. Op welke plek staat de ${vraag.digit}?` };
        if (same(p.value, shift(vraag.antwoord, 1)) || same(p.value, shift(vraag.antwoord, -1))) return { goed: false, fout: 'plek', uitleg: 'Bijna: je zit één plek ernaast. Tel de plekken vanaf de komma.' };
        return { goed: false, fout: 'anders', uitleg: 'Bepaal eerst de plek van het cijfer: tienden, honderdsten, tientallen, honderdtallen …' };
      }
    }
  };


  // ---------- uitlegfilms en uitwerkingen (volgens de theorieblokken van Getal & Ruimte, editie 14) ----------
  const plain = (d) => fmt(d).replace(/ /g, '');
  const PLEK = { 6: 'miljoenen', 5: 'honderdduizendtallen', 4: 'tienduizendtallen', 3: 'duizendtallen', 2: 'honderdtallen', 1: 'tientallen', 0: 'eenheden', '-1': 'tienden', '-2': 'honderdsten', '-3': 'duizendsten', '-4': 'tienduizendsten' };
  const DECNAAM = { 1: 'eerste', 2: 'tweede', 3: 'derde', 4: 'vierde', 5: 'vijfde' };

  GAMES.volgorde.film = {
    HV: [
      { kop: 'Theorie A · Cijfers achter de komma', vis: { type: 'titel', items: [{ groot: '€ 2,75', klein: 'twee decimalen' }, { groot: '1,036 kg', klein: 'drie decimalen' }] }, regels: [
        { t: 'De prijs van een tros druiven is €2,75. Het getal 2,75 is een decimaal getal.' },
        { t: 'Er staan twee cijfers achter de komma. Daarom is 2,75 een getal met twee decimalen.', stap: 0 },
        { t: 'De druiven wegen 1,036 kg. Het getal 1,036 heeft drie decimalen.', stap: 1 }] },
      { kop: 'Decimale getallen op de getallenlijn', vis: { type: 'getallenlijn', van: 6.2, tot: 6.5, stap: 0.01, groot: 0.1, pijlen: [{ waarde: 6.3, stap: 1 }, { waarde: 6.4, stap: 1 }, { waarde: 6.38, stap: 1, kleur: 'goud', hoog: true }] }, regels: [
        { t: 'Net zoals gehele getallen hebben decimale getallen een plaats op de getallenlijn.' },
        { t: '6,38 ligt tussen 6,3 en 6,4.' },
        { t: 'Dus 6,38 > 6,3 en 6,38 < 6,4.' }] },
      { kop: 'De plaats geeft de waarde', vis: { type: 'plaatswaarde', getal: '832,475', start: 1 }, regels: [
        { t: 'Het getal 832,475 bestaat uit zes cijfers. De plaats van een cijfer geeft de waarde van dat cijfer aan.', stap: 0 },
        { t: 'De waarde van de 8 is 8 · 100 = 800.', stap: 1 }, { t: 'De 3 is 3 · 10 = 30.', stap: 2 }, { t: 'De 2 is 2 · 1 = 2.', stap: 3 },
        { t: 'De 4 is 4 · 0,1 = 0,4: vier tiende.', stap: 4 }, { t: 'De 7 is 7 · 0,01 = 0,07: zeven honderdste.', stap: 5 }, { t: 'De 5 is 5 · 0,001 = 0,005: vijf duizendste.', stap: 6 }] },
      { kop: 'Welk getal is groter?', vis: { type: 'vergelijk', getallen: ['4,82', '4,817'], conclusie: '4,82 > 4,817' }, regels: [
        { t: 'Is 4,82 groter of kleiner dan 4,817? Vergelijk de decimalen van links naar rechts.', stap: 0 },
        { t: 'Handig: zet een nul achter 4,82. Dan hebben beide getallen drie decimalen.', stap: 1 },
        { t: 'De eerste decimalen zijn gelijk. Bij de tweede decimaal is 2 groter dan 1.', stap: 2 },
        { t: 'Dus 4,82 > 4,817.', stap: 3 }] },
      { kop: 'Let op', vis: { type: 'vergelijk', getallen: ['0,9', '0,0975'], conclusie: '0,9 > 0,0975' }, regels: [
        { t: 'Meer cijfers achter de komma betekent níet dat een getal groter is.', stap: 0 },
        { t: 'Zet nullen erachter: 0,9000 en 0,0975.', stap: 1 },
        { t: 'Bij de eerste decimaal is 9 groter dan 0. Dus 0,9 is groter.', stap: 3 }] }
    ],
    MH: [
      { kop: 'Theorie B · Decimale getallen', vis: { type: 'titel', items: [{ groot: '€ 3,29', klein: 'twee decimalen' }, { groot: '50,471', klein: 'drie decimalen' }, { groot: '235', klein: 'een heel getal' }] }, regels: [
        { t: 'Een zak snoep kost €3,29. Een getal met cijfers achter de komma heet een decimaal getal.' },
        { t: 'Het getal 50,471 heeft drie cijfers achter de komma: drie decimalen.' },
        { t: 'Het getal 235 heeft geen komma. Je noemt 235 een heel getal.' }] },
      { kop: 'De getallenlijn', vis: { type: 'getallenlijn', van: 0, tot: 5, stap: 0.1, groot: 1, pijlen: [{ waarde: 0.5, stap: 1 }, { waarde: 2.8, stap: 1, kleur: 'goud' }] }, regels: [
        { t: 'Hele getallen en decimale getallen kun je op een getallenlijn zetten.' },
        { t: 'Hoe verder naar rechts, hoe groter het getal.' },
        { t: '2,8 is groter dan 0,5.' }] },
      { kop: 'Nullen erachter', vis: { type: 'vergelijk', getallen: ['6,4', '6,38'], conclusie: '6,40 > 6,38' }, regels: [
        { t: 'Achter decimale getallen mag je nullen zetten. De waarde van het getal verandert niet.', stap: 0 },
        { t: 'Wil je 6,4 en 6,38 vergelijken, dan maak je van 6,4 het getal 6,40.', stap: 1 },
        { t: 'Nu hebben ze evenveel decimalen. Vergelijk cijfer voor cijfer: 4 is groter dan 3.', stap: 2 },
        { t: '6,40 ligt verder naar rechts op de getallenlijn en is dus groter dan 6,38.', stap: 3 }] },
      { kop: 'Op volgorde zetten', vis: { type: 'vergelijk', getallen: ['9,09', '9,9', '9,099'], conclusie: '9,09 < 9,099 < 9,9' }, regels: [
        { t: 'Zet de getallen onder elkaar met de komma’s recht onder elkaar.', stap: 0 },
        { t: 'Vul aan met nullen zodat ze evenveel decimalen hebben.', stap: 1 },
        { t: 'Vergelijk van links naar rechts. Het kleinste getal eerst.', stap: 3 }] }
    ]
  };
  GAMES.volgorde.uitwerking = (v) => ({
    vis: { type: 'vergelijk', getallen: v.antwoord.map((t) => t.replace(/ /g, '')), conclusie: v.antwoord.join(' < ') },
    stappen: ['Zet nullen erachter, zodat alle getallen evenveel decimalen hebben.', 'Vergelijk van links naar rechts: eerst de gehelen, dan de eerste decimaal, dan de tweede …', `Van klein naar groot: ${v.antwoord.join(' < ')}`]
  });

  GAMES.komma.film = [
    { kop: 'Theorie B · De komma verschuiven', vis: { type: 'komma', getal: '3,58', k: 3, keer: true, uitkomst: '3580' }, regels: [
      { t: 'Bij vermenigvuldigen met 10, 100, 1000, enzovoort, verschuif je de komma naar rechts.', stap: 0 },
      { t: '1000 heeft drie nullen. De komma gaat drie plaatsen naar rechts.', stap: 1 },
      { t: 'Hierbij moet je soms nullen achter het getal zetten.', stap: 2 },
      { t: 'Zo is 3,58 · 1000 = 3580.', stap: 3 }] },
    { kop: 'Delen: komma naar links', vis: { type: 'komma', getal: '1,4', k: 2, keer: false, uitkomst: '0,014' }, regels: [
      { t: 'Bij delen door 10, 100, 1000, enzovoort, verschuif je de komma naar links.', stap: 0 },
      { t: '100 heeft twee nullen. De komma gaat twee plaatsen naar links.', stap: 1 },
      { t: 'Hierbij moet je soms nullen vóór het getal zetten.', stap: 2 },
      { t: 'Zo is 1,4 : 100 = 0,014.', stap: 3 }] },
    { kop: 'Controleer jezelf', vis: { type: 'regel', regels: [{ kop: '· 10, 100, 1000', tekst: 'komma naar rechts: het getal wordt groter' }, { kop: ': 10, 100, 1000', tekst: 'komma naar links: het getal wordt kleiner' }, { kop: 'tel de nullen', tekst: '1000 = 3 nullen = 3 plaatsen' }] }, regels: [
      { t: 'Keer: het getal wordt groter. Gedeeld door: het getal wordt kleiner.' },
      { t: 'Tel de nullen. Zoveel plaatsen schuift de komma.' }] }
  ];
  GAMES.komma.uitwerking = (v) => ({
    vis: { type: 'komma', getal: plain(v.d), k: v.k, keer: v.times, uitkomst: v.toon },
    stappen: [`${fmt(dec(String(10 ** v.k)))} heeft ${v.k} ${v.k === 1 ? 'nul' : 'nullen'}: de komma gaat ${v.k} ${v.k === 1 ? 'plaats' : 'plaatsen'} naar ${v.times ? 'rechts (keer: groter)' : 'links (gedeeld door: kleiner)'}.`,
      `Te weinig cijfers? Zet er nullen ${v.times ? 'achter' : 'voor'}.`, `${v.tekst} ${v.toon}`]
  });

  GAMES.afronden.film = [
    { kop: 'Theorie C · Afronden op één decimaal', vis: { type: 'afronden', getal: '10,627', op: 1, uitkomst: '10,6' }, regels: [
      { t: 'Rond je 10,627 af op één decimaal?', stap: 1 },
      { t: 'Kijk dan naar de tweede decimaal: dat is een 2.', stap: 2 },
      { t: '2 is kleiner dan 5. Dus rond je af naar beneden.', stap: 3 },
      { t: 'Je krijgt 10,6.', stap: 4 }] },
    { kop: 'Afronden op twee decimalen', vis: { type: 'afronden', getal: '10,627', op: 2, uitkomst: '10,63' }, regels: [
      { t: 'Bij het afronden op twee decimalen kijk je naar de derde decimaal: een 7.', stap: 2 },
      { t: '7 is 5 of groter. Dan rond je af naar boven.', stap: 3 },
      { t: 'Je krijgt 10,63.', stap: 4 }] },
    { kop: 'Afronden op gehelen', vis: { type: 'afronden', getal: '10,627', op: 0, uitkomst: '11' }, regels: [
      { t: 'Op gehelen kijk je naar de eerste decimaal: een 6.', stap: 2 },
      { t: '6 is 5 of groter: naar boven. Je krijgt 11.', stap: 4 }] },
    { kop: 'Schrijf de nul op', vis: { type: 'afronden', getal: '8,03', op: 1, uitkomst: '8,0' }, regels: [
      { t: 'Bij afronden op één decimaal noteer je één decimaal.', stap: 1 },
      { t: 'Dus 8,03 geeft afgerond 8,0. De nul hoort erbij.', stap: 4 }] },
    { kop: 'Pas op', vis: { type: 'afronden', getal: '5,46', op: 0, uitkomst: '5' }, regels: [
      { t: '5,46 afronden op één decimaal geeft 5,5.', stap: 0 },
      { t: 'Maar rond je 5,46 af op gehelen, dan kijk je naar de 4 in het échte getal.', stap: 2 },
      { t: '4 is kleiner dan 5. Dus 5,46 op gehelen is 5, niet 6. Rond nooit twee keer af.', stap: 4 }] },
    { kop: 'Theorie D · Grote getallen afronden', vis: { type: 'titel', items: [{ groot: 'duizend', klein: '1 000 · 3 nullen' }, { groot: 'miljoen', klein: '1 000 000 · 6 nullen' }, { groot: 'miljard', klein: '9 nullen' }, { groot: 'biljoen', klein: '12 nullen' }] }, regels: [
      { t: 'Duizend heeft drie nullen, een miljoen zes nullen.' }, { t: 'Een miljard heeft negen nullen.', stap: 2 }, { t: 'En een biljoen twaalf nullen.', stap: 3 }] },
    { kop: 'Afronden op duizendtallen', vis: { type: 'afronden', getal: '3 785 263', op: -3, uitkomst: '3 785 000' }, regels: [
      { t: 'Rond je 3 785 263 af op duizendtallen?', stap: 1 },
      { t: 'Kijk naar het cijfer van de honderdtallen: een 2.', stap: 2 },
      { t: '2 is kleiner dan 5: naar beneden. Je krijgt 3 785 000. De nullen blijven staan.', stap: 4 }] },
    { kop: 'Afronden op miljoenen', vis: { type: 'afronden', getal: '3 785 263', op: -6, uitkomst: '4 000 000' }, regels: [
      { t: 'Op miljoenen kijk je naar het cijfer van de honderdduizendtallen: een 7.', stap: 2 },
      { t: '7 is 5 of groter: naar boven. Je krijgt 4 000 000.', stap: 4 }] }
  ];
  GAMES.afronden.uitwerking = (v) => {
    const plek = -v.places; const naar = v.naam ? v.naam : v.groot ? PLEK[plek] : v.places === 0 ? 'gehelen' : v.places === 1 ? 'één decimaal' : 'twee decimalen';
    const erna = plek - 1; const getal = plain(v.n); const lijst = window.OefenFilm ? window.OefenFilm.cijfers(getal) : [];
    const cijfer = lijst.find((item) => item.p === erna)?.d ?? '0';
    const kijk = erna < 0 ? `de ${DECNAAM[-erna]} decimaal` : `het cijfer van de ${PLEK[erna]}`;
    return { vis: { type: 'afronden', getal: fmt(v.n), op: v.places, uitkomst: v.toon },
      stappen: [`Afronden op ${naar}: kijk naar ${kijk}. Dat is een ${cijfer}.`, Number(cijfer) >= 5 ? `${cijfer} is 5 of groter: rond af naar boven.` : `${cijfer} is kleiner dan 5: rond af naar beneden.`,
        `Je krijgt ${v.toon}.${v.decimals >= 1 && v.toon.endsWith('0') ? ' De nul aan het eind schrijf je ook op.' : ''}${v.groot ? ' De nullen blijven staan.' : ''}`] };
  };

  GAMES.cijferwaarde.film = [
    { kop: 'Theorie A · Waarde cijfers', vis: { type: 'plaatswaarde', getal: '24690,571', start: 1 }, regels: [
      { t: 'Het getal 24 690,571 bestaat uit acht cijfers. De plaats van elk cijfer geeft de waarde aan.', stap: 0 },
      { t: 'De 2 heeft de hoogste waarde: 20 000.', stap: 1 }, { t: 'De 4 heeft een waarde van 4000.', stap: 2 }, { t: 'De 6 heeft een waarde van 600.', stap: 3 },
      { t: 'De 9 heeft een waarde van 90. De 0 heeft een waarde van 0.', stap: 5 },
      { t: 'Achter de komma: de 5 heeft een waarde van 0,5.', stap: 6 }, { t: 'De 7 heeft een waarde van 0,07.', stap: 7 }, { t: 'En de 1 heeft een waarde van 0,001.', stap: 8 }] },
    { kop: 'Tientallen, tienden, honderdsten', vis: { type: 'plaatswaarde', getal: '46,935', start: 1 }, regels: [
      { t: 'Het getal 46,935 bestaat uit vijf cijfers.', stap: 0 },
      { t: 'De 4 staat bij de tientallen: 40. De 6 bij de eenheden: 6.', stap: 2 },
      { t: 'De 9 staat bij de tienden: 0,9.', stap: 3 }, { t: 'De 3 bij de honderdsten: 0,03.', stap: 4 }, { t: 'De 5 bij de duizendsten: 0,005.', stap: 5 }] },
    { kop: 'Onthoud', vis: { type: 'regel', regels: [{ kop: 'waarde = cijfer · plek', tekst: 'in 2500 heeft de 5 een waarde van 500' }, { kop: 'achter de komma', tekst: 'tienden 0,1 · honderdsten 0,01 · duizendsten 0,001' }, { kop: 'nullen erachter', tekst: '3,89 = 3,890: de waarde verandert niet' }] }, regels: [
      { t: 'Geef altijd de waarde, niet alleen het cijfer. In 2500 heeft de 5 een waarde van 500.' }] }
  ];
  GAMES.cijferwaarde.uitwerking = (v) => ({
    vis: { type: 'plaatswaarde', getal: v.tekst.match(/in (.+)\?$/)[1].replace(/ /g, ''), markeer: v.power },
    stappen: [`De ${v.digit} staat bij de ${PLEK[v.power]}.`, `Waarde: ${v.digit} · ${window.OefenFilm ? window.OefenFilm.factor(v.power) : ''} = ${v.toon}.`]
  });


  // ---------- §4.2 (1MH) en §4.3 (1HV en 1MH) ----------
  const euro = (cents) => '€' + fmt({ digits: BigInt(cents), scale: 2 }, 2);
  const trunc = (a, b) => { const q = a / b; const t = Math.floor(q * 100) / 100; return Math.abs(q - t) < 1e-9 ? fmt(num(q, 2)) : fmt(num(t, 2), 2) + '…'; };
  const lijnTussen = (q, lo, hi, ans, extra = {}) => ({ type: 'getallenlijn', van: lo, tot: hi, stap: (hi - lo) / 10, groot: hi - lo, dec: extra.dec,
    pijlen: [{ waarde: q, stap: 0, label: extra.label }, { waarde: ans, stap: 0, kleur: 'goud', hoog: true, label: extra.ansLabel }] });

  GAMES.afrondendec = {
    titel: 'Afrondrace', icoon: '🎯', leerdoel: 'Decimalen afronden',
    uitleg: {
      titel: 'Werkschema afronden decimale getallen',
      stappen: ['Kijk eerst op hoeveel decimalen je gaat afronden.', 'Kijk dan naar de decimaal die daarachter staat.',
        'Is die decimaal een 5 of hoger? Dan wordt het cijfer ervoor 1 hoger: afronden naar boven.', 'Is die decimaal lager dan 5? Dan verandert het cijfer ervoor niet: afronden naar beneden.'],
      voorbeeld: '20,8361 afgerond op twee decimalen is 20,84', valkuil: 'Op twee decimalen schrijf je ook twee decimalen op: 7,698 wordt 7,70.'
    },
    vraag() {
      const scale = pick([3, 3, 4, 4, 5]);
      const n = { digits: BigInt(randInt(0, 600)) * 10n ** BigInt(scale) + BigInt(randInt(1, 10 ** scale - 1)), scale };
      const places = pick([0, 1, 2, 2, 3].filter((p) => p < scale));
      const correct = round(n, places);
      const naam = ['een heel getal', 'één decimaal', 'twee decimalen', 'drie decimalen'][places];
      return { soort: 'getal', tekst: `Rond ${fmt(n)} af op ${naam}.`, n, places, naam, antwoord: correct, toon: fmt(correct, places), decimals: places };
    },
    controleer(vraag, invoer) { return GAMES.afronden.controleer(vraag, invoer); }
  };

  GAMES.afrondtallen = {
    titel: 'Tallen-tikker', icoon: '🏔️', leerdoel: 'Afronden op tallen',
    uitleg: {
      titel: 'Afronden op tientallen, honderdtallen, duizendtallen en tienduizendtallen',
      stappen: ['Zoek tussen welke twee tallen het getal ligt. 867 ligt tussen de honderdtallen 800 en 900.', 'Bij welk tal ligt het dichterbij? Kijk naar het cijfer daarna: 5 of hoger = naar boven.', '867 is afgerond op honderdtallen 900. De nullen blijven staan.'],
      voorbeeld: '45 497 afgerond op duizendtallen is 45 000', valkuil: 'Laat de nullen niet weg: 12 114 op duizendtallen is 12 000, niet 12.'
    },
    vraag() {
      const [plek, naam] = pick([[1, 'tientallen'], [2, 'honderdtallen'], [3, 'duizendtallen'], [4, 'tienduizendtallen']]);
      let value; do { value = randInt(10 ** (plek + 1) / 2, 10 ** (plek + 2) * 3); } while (value % 10 ** plek === 0);
      const n = { digits: BigInt(value), scale: 0 };
      const correct = round(n, -plek);
      return { soort: 'getal', tekst: `Rond ${fmt(n)} af op ${naam}.`, n, places: -plek, plek, naamTal: naam, antwoord: correct, toon: fmt(correct), groot: true };
    },
    controleer(vraag, invoer) { return GAMES.afronden.controleer(vraag, invoer); },
    uitwerking(v) {
      const value = Number(v.n.digits); const unit = 10 ** v.plek; const lo = Math.floor(value / unit) * unit; const hi = lo + unit;
      const cijfer = Math.floor(value / (unit / 10)) % 10; const ans = Number(v.antwoord.digits);
      const f = (x) => fmt({ digits: BigInt(x), scale: 0 });
      return { vis: lijnTussen(value, lo, hi, ans, { label: f(value), ansLabel: f(ans) }),
        stappen: [`${f(value)} ligt tussen de ${v.naamTal} ${f(lo)} en ${f(hi)}.`, `Kijk naar het cijfer daarna: een ${cijfer}. ${cijfer >= 5 ? `Dus ligt het dichter bij ${f(hi)}.` : `Dus ligt het dichter bij ${f(lo)}.`}`,
          `${f(value)} is afgerond op ${v.naamTal} ${f(ans)}.`] };
    }
  };

  // Praktisch afronden: de situatie bepaalt naar boven of naar beneden
  const SITUATIES = [
    { boven: true, maak() { const k = pick([3, 4, 5, 6]); let n; do { n = randInt(18, 34); } while (n % k === 0); return { a: n, b: k, tekst: `${n} leerlingen gaan roeien. In een roeiboot kunnen maximaal ${k} personen. Hoeveel boten zijn er nodig?`, som: `${n} : ${k}`, ding: 'boten', reden: 'Iedereen moet mee, dus je hebt een extra boot nodig: naar boven afronden.' }; } },
    { boven: true, maak() { const k = pick([5, 6, 7, 8]); let n; do { n = randInt(15, 45); } while (n % k === 0); return { a: n, b: k, tekst: `Er wachten ${n} mensen op een lift. Per keer kunnen er ${k} mee. Hoe vaak moet de lift omhoog om iedereen boven te krijgen?`, som: `${n} : ${k}`, ding: 'keer', reden: 'Ook de laatste mensen moeten naar boven: naar boven afronden.' }; } },
    { boven: true, maak() { const k = pick([6, 8, 10, 12]); let n; do { n = randInt(17, 31); } while ((n + 1) % k === 0); return { a: n + 1, b: k, tekst: `Je trakteert je ${n} klasgenoten en de docent op ijs. In een doos zitten ${k} ijsjes. Hoeveel dozen koop je?`, som: `${n} + 1 = ${n + 1} ijsjes, ${n + 1} : ${k}`, ding: 'dozen', reden: 'Met een doos minder heb je niet genoeg ijsjes: naar boven afronden.' }; } },
    { boven: true, maak() { const k = pick([40, 45, 48, 50, 60]); let n; do { n = randInt(90, 260); } while (n % k === 0); return { a: n, b: k, tekst: `${n} leerlingen gaan met de bus naar een pretpark. In een bus kunnen ${k} passagiers. Hoeveel bussen zijn er nodig?`, som: `${n} : ${k}`, ding: 'bussen', reden: 'Iedereen moet mee, dus naar boven afronden.' }; } },
    { boven: false, maak() { const p = pick([45, 55, 65, 75, 80, 85, 95, 120, 135]); let a; do { a = randInt(20, 100) * 10; } while (a % p === 0 || a < p * 2); return { a, b: p, tekst: `Je hebt ${euro(a)} in je portemonnee. Een chocoladereep kost ${euro(p)}. Hoeveel repen kun je kopen?`, som: `${fmt({ digits: BigInt(a), scale: 2 }, 2)} : ${fmt({ digits: BigInt(p), scale: 2 }, 2)}`, ding: 'repen', reden: 'Voor nog een reep heb je niet genoeg geld: naar beneden afronden.' }; } },
    { boven: false, maak() { const c = pick([35, 45, 55, 65, 70, 75]); let l; do { l = randInt(24, 48) * 10; } while (l % c === 0); return { a: l, b: c, tekst: `Een plank hout is ${fmt({ digits: BigInt(l), scale: 2 }, 2)} meter lang. Hoeveel planken van ${c} cm kun je eruit zagen?`, som: `${fmt({ digits: BigInt(l), scale: 2 }, 2)} m = ${l} cm, ${l} : ${c}`, ding: 'planken', reden: 'Het laatste stuk is te kort voor een hele plank: naar beneden afronden.' }; } }
  ];
  GAMES.praktisch = {
    titel: 'Situatie-check', icoon: '🚌', leerdoel: 'Praktisch afronden',
    uitleg: {
      titel: 'Afronden bij praktische situaties',
      stappen: ['Bereken eerst de deling. Je hoeft niet alle decimalen op te schrijven: zet drie puntjes, bijvoorbeeld 5,84…', 'Kijk dan goed naar de situatie.', 'Moet iedereen of alles mee? Rond naar boven af (7,25 boten → 8 boten).', 'Heb je niet genoeg voor nog één? Rond naar beneden af (4,75 repen → 4 repen).'],
      valkuil: 'De gewone afrondregel werkt hier niet altijd: 7,25 boten wordt 8, ook al is 2 kleiner dan 5.'
    },
    vraag() {
      const sit = pick(SITUATIES); const d = sit.maak();
      const q = d.a / d.b; const ans = sit.boven ? Math.ceil(q) : Math.floor(q);
      return { soort: 'getal', tekst: d.tekst, ...d, boven: sit.boven, q, antwoord: dec(String(ans)), toon: String(ans) };
    },
    controleer(vraag, invoer) {
      const p = parseInput(invoer);
      if (!p) return { leeg: true };
      if (same(p.value, vraag.antwoord)) return { goed: true };
      const other = vraag.boven ? Math.floor(vraag.q) : Math.ceil(vraag.q);
      if (same(p.value, dec(String(other)))) return { goed: false, fout: 'situatie', uitleg: vraag.reden };
      if (p.decimals > 0) return { goed: false, fout: 'heel', uitleg: `Je kunt geen ${fmt(p.value)} ${vraag.ding} hebben: het antwoord is een heel getal. Kijk naar de situatie.` };
      return { goed: false, fout: 'anders', uitleg: `Bereken eerst ${vraag.som} en kijk dan naar de situatie.` };
    },
    uitwerking(v) {
      const lo = Math.floor(v.q); const ans = Number(v.toon);
      return { vis: lijnTussen(v.q, lo, lo + 1, ans, { label: trunc(v.a, v.b), ansLabel: `${ans} ✔` }),
        stappen: [`Bereken: ${v.som} = ${trunc(v.a, v.b)}`, v.reden, `Dus ${ans} ${v.ding}.`] };
    }
  };

  const ZINNEN = [['duizend', 3], ['miljoen', 6], ['miljard', 9]];
  GAMES.grotegetallen = {
    titel: 'Miljoenenjacht', icoon: '💰', leerdoel: 'Grote getallen',
    uitleg: {
      titel: 'Rekenen met grote getallen',
      stappen: ['duizend = 1 000 (3 nullen), miljoen = 1 000 000 (6 nullen), miljard = 9 nullen, biljoen = 12 nullen.', '4,5 miljoen = 4,5 · 1 000 000: de komma 6 plaatsen naar rechts = 4 500 000.', 'Reken liever met het woord: 15 · 12,5 miljard = 187,5 miljard. Je hoeft niet alle nullen in te tikken.'],
      valkuil: 'Tel de nullen goed: een miljoen heeft er 6, een miljard 9.'
    },
    vraag() {
      if (Math.random() < 0.6) {
        const [woord, k] = pick(ZINNEN);
        const scale = pick([0, 1, 1, 2, 3].filter((s) => s < k));
        const g = scale === 0 ? { digits: BigInt(randInt(2, 950)), scale: 0 } : { digits: BigInt(randInt(1, 99) * 10 ** scale + randInt(1, 10 ** scale - 1)), scale };
        const ans = shift(g, k);
        return { soort: 'getal', soortje: 'cijfers', tekst: `Schrijf alleen met cijfers: ${fmt(g)} ${woord}`, g, k, woord, antwoord: ans, toon: fmt(ans) };
      }
      const [woord] = pick(ZINNEN.slice(1));
      const a = randInt(2, 25); const b = { digits: BigInt(randInt(11, 250)), scale: 1 };
      const ans = { digits: b.digits * BigInt(a), scale: 1 };
      return { soort: 'getal', soortje: 'woord', tekst: `Bereken ${a} · ${fmt(b)} ${woord}. Geef je antwoord in ${woord}.`, a, b, woord, antwoord: ans, toon: fmt(ans) };
    },
    controleer(vraag, invoer) {
      const p = parseInput(invoer);
      if (!p) return { leeg: true };
      if (same(p.value, vraag.antwoord)) return { goed: true };
      if (vraag.soortje === 'cijfers') {
        for (const d of [-3, -1, 1, 3]) if (same(p.value, shift(vraag.antwoord, d))) return { goed: false, fout: 'nullen', uitleg: `Tel de nullen: een ${vraag.woord} heeft er ${vraag.k}. De komma gaat ${vraag.k} plaatsen naar rechts.` };
      } else {
        const zonder = shift(vraag.antwoord, ZINNEN.find((z) => z[0] === vraag.woord)[1]);
        if (same(p.value, zonder)) return { goed: false, fout: 'woord', uitleg: `Dat klopt, maar de vraag is: geef je antwoord in ${vraag.woord}. Dan schrijf je alleen ${vraag.toon}.` };
      }
      return { goed: false, fout: 'anders', uitleg: vraag.soortje === 'cijfers' ? `Vermenigvuldig met 1 gevolgd door ${vraag.k} nullen: de komma ${vraag.k} plaatsen naar rechts.` : 'Reken met het woord: vermenigvuldig alleen de getallen en zet het woord erachter.' };
    },
    uitwerking(v) {
      if (v.soortje === 'cijfers') return { vis: { type: 'komma', getal: plain(v.g), k: v.k, keer: true, uitkomst: v.toon },
        stappen: [`Een ${v.woord} = 1 met ${v.k} nullen.`, `${fmt(v.g)} · ${fmt(dec('1' + '0'.repeat(v.k)))}: de komma gaat ${v.k} plaatsen naar rechts. Vul aan met nullen.`, `${fmt(v.g)} ${v.woord} = ${v.toon}`] };
      return { vis: null, stappen: [`Reken met het woord ${v.woord}: tik alleen ${v.a} · ${fmt(v.b)} in.`, `${v.a} · ${fmt(v.b)} = ${v.toon}`, `Het antwoord is ${v.toon} ${v.woord}.`] };
    }
  };

  GAMES.contant = {
    titel: 'Kassa-kraker', icoon: '🪙', leerdoel: 'Geldbedragen afronden',
    uitleg: {
      titel: 'Afronden met geld',
      stappen: ['Geldbedragen rond je af op twee decimalen (op centen).', 'Bij contante betalingen rond je af op veelvouden van vijf cent: op 0 of 5 cent.', '€22,48 ligt tussen €22,45 en €22,50 en ligt het dichtst bij €22,50.'],
      voorbeeld: 'Contant: €22,48 wordt €22,50 en €13,92 wordt €13,90', valkuil: 'Schrijf een geldbedrag met twee decimalen: €22,50, niet €22,5.'
    },
    vraag() {
      if (Math.random() < 0.55) {
        let c; do { c = randInt(150, 4999); } while (c % 5 === 0);
        const ans = Math.round(c / 5) * 5;
        return { soort: 'getal', soortje: 'contant', tekst: `Op de kassa staat ${euro(c)}. Je betaalt contant. Hoeveel euro betaal je?`, c, antwoord: { digits: BigInt(ans), scale: 2 }, toon: fmt({ digits: BigInt(ans), scale: 2 }, 2) };
      }
      const n = pick([3, 6, 7, 9, 11, 12]); let a; do { a = randInt(5, 60) * 100 + pick([0, 0, 50]); } while (a % n === 0);
      const cents = Math.round(a / n);
      return { soort: 'getal', soortje: 'delen', tekst: `${n} vrienden delen ${euro(a)} eerlijk. Hoeveel krijgt ieder? Rond af op centen.`, n, a, antwoord: { digits: BigInt(cents), scale: 2 }, toon: fmt({ digits: BigInt(cents), scale: 2 }, 2) };
    },
    controleer(vraag, invoer) {
      const p = parseInput(invoer);
      if (!p) return { leeg: true };
      const goed = same(p.value, vraag.antwoord);
      if (goed && p.decimals !== 2) return { goed: false, fout: 'nul', uitleg: `Het bedrag klopt, maar een geldbedrag schrijf je met twee decimalen: €${vraag.toon}.` };
      if (goed) return { goed: true };
      if (vraag.soortje === 'contant' && same(p.value, { digits: BigInt(vraag.c), scale: 2 })) return { goed: false, fout: 'contant', uitleg: 'Bij contant betalen rond je af op veelvouden van 5 cent.' };
      if (vraag.soortje === 'delen' && same(p.value, { digits: BigInt(Math.floor(vraag.a / vraag.n)), scale: 2 })) return { goed: false, fout: 'afknippen', uitleg: 'Je hebt afgeknipt. Kijk naar de derde decimaal: 5 of hoger = naar boven.' };
      return { goed: false, fout: 'anders', uitleg: vraag.soortje === 'contant' ? 'Zoek de twee bedragen op 0 of 5 cent waartussen het bedrag ligt, en kies het dichtstbijzijnde.' : `Bereken ${fmt({ digits: BigInt(vraag.a), scale: 2 }, 2)} : ${vraag.n} en rond af op twee decimalen.` };
    },
    uitwerking(v) {
      if (v.soortje === 'contant') {
        const lo = Math.floor(v.c / 5) * 5; const hi = lo + 5; const ans = Number(v.antwoord.digits);
        return { vis: lijnTussen(v.c / 100, lo / 100, hi / 100, ans / 100, { label: euro(v.c), ansLabel: euro(ans), dec: 2 }),
          stappen: ['Contant betalen: rond af op veelvouden van 5 cent.', `${euro(v.c)} ligt tussen ${euro(lo)} en ${euro(hi)}, het dichtst bij ${euro(ans)}.`, `Je betaalt ${euro(ans)}.`] };
      }
      const q = { digits: BigInt(Math.floor(v.a * 10 / v.n)), scale: 3 };
      return { vis: { type: 'afronden', getal: plain(q), op: 2, uitkomst: '€' + v.toon },
        stappen: [`Bereken: ${fmt({ digits: BigInt(v.a), scale: 2 }, 2)} : ${v.n} = ${trunc(v.a, v.n * 100)}`, 'Geldbedragen rond je af op twee decimalen: kijk naar de derde decimaal.', `Ieder krijgt €${v.toon}.`] };
    }
  };

  // ---------- expertlevels §4.2 en §4.3 ----------
  const expert = (titel, stappen, maak) => ({ titel, icoon: '🧠', leerdoel: 'Verdieping', expert: true, vragen: 6,
    uitleg: { titel: `Expertlevel: ${titel.split(' ').pop()}`, stappen, valkuil: 'Lees de vraag twee keer en schrijf tussenstappen op.' },
    vraag: maak, controleer(vraag, invoer) { return vraag.controleer ? vraag.controleer(vraag, invoer) : getalCheckLater(vraag, invoer); } });
  const getalCheckLater = (vraag, invoer) => {
    const p = parseInput(invoer);
    if (!p) return { leeg: true };
    if (same(p.value, vraag.antwoord)) return { goed: true };
    return { goed: false, fout: 'expert', uitleg: vraag.uitleg };
  };
  const nr = (x) => fmt({ digits: BigInt(x), scale: 0 });
  GAMES.expert42mh = expert('Expertlevel 4.2', ['Bij deze vragen zoek je de grenzen van het afronden.', 'Teken een getallenlijn met de twee tallen en het midden ertussen.', 'Precies in het midden (een 5) rond je naar boven af.'], () => {
    const soort = pick(['kleinste', 'grootste', 'wegwijzer', 'aantal']);
    if (soort === 'kleinste') { const t = randInt(3, 98) * 100; return { soort: 'getal', tekst: `Wat is het kleinste hele getal dat afgerond op honderdtallen ${nr(t)} wordt?`, antwoord: dec(String(t - 50)), toon: nr(t - 50), uitleg: `Het midden tussen ${nr(t - 100)} en ${nr(t)} is ${nr(t - 50)}. Vanaf daar rond je naar boven af.` }; }
    if (soort === 'grootste') { const t = randInt(3, 98) * 10; return { soort: 'getal', tekst: `Wat is het grootste hele getal dat afgerond op tientallen ${nr(t)} wordt?`, antwoord: dec(String(t + 4)), toon: nr(t + 4), uitleg: `${nr(t + 5)} wordt al ${nr(t + 10)}. Het grootste getal dat nog ${nr(t)} wordt is ${nr(t + 4)}.` }; }
    if (soort === 'wegwijzer') { const km = randInt(3, 25); return { soort: 'getal', tekst: `Op een wegwijzer staat ${km} km. Er is afgerond op hele kilometers. Wat is de grootst mogelijke afstand in hele meters?`, antwoord: dec(String(km * 1000 + 499)), toon: nr(km * 1000 + 499), uitleg: `1 km = 1000 m. Tot en met ${nr(km * 1000 + 499)} m rond je af op ${km} km; ${nr(km * 1000 + 500)} m wordt al ${km + 1} km.` }; }
    const t = randInt(2, 90) * 10; return { soort: 'getal', tekst: `Hoeveel hele getallen worden afgerond op tientallen ${nr(t)}?`, antwoord: dec('10'), toon: '10', uitleg: `Van ${nr(t - 5)} tot en met ${nr(t + 4)}: dat zijn 10 getallen.` };
  });
  GAMES.expert43hv = expert('Expertlevel 4.3', ['Dit zijn situaties met meerdere stappen.', 'Schrijf eerst op wat je moet berekenen, dan de deling, en kijk daarna naar de situatie.', 'Gebruik je rekenmachine.'], () => {
    const soort = pick(['verf', 'klassen', 'begeleiders', 'water']);
    if (soort === 'verf') { const a = randInt(9, 16); const b = randInt(6, 12); const c = pick([4.5, 5, 6, 7.5]); const tot = 2 * a + 2 * b; const ans = Math.ceil(tot / c - 1e-9);
      return { soort: 'getal', tekst: `Funda schildert de vier muren van haar kamer. Twee muren zijn elk ${a} m², de andere twee elk ${b} m². Met een blik verf kan ze ${String(c).replace('.', ',')} m² schilderen. Hoeveel blikken heeft ze nodig?`, antwoord: dec(String(ans)), toon: String(ans), uitleg: `Samen ${tot} m². ${tot} : ${String(c).replace('.', ',')} = ${trunc(tot * 10, c * 10)}, dus ${ans} blikken (naar boven).` }; }
    if (soort === 'klassen') { const n = randInt(170, 260); const z = randInt(3, 12); const m = pick([28, 30, 32]); const ans = Math.ceil((n + z) / m);
      return { soort: 'getal', tekst: `Een school heeft ${n} nieuwe brugklassers en ${z} brugklassers die blijven zitten. In een klas zitten niet meer dan ${m} leerlingen. Hoeveel brugklassen zijn er minstens?`, antwoord: dec(String(ans)), toon: String(ans), uitleg: `${n} + ${z} = ${n + z} leerlingen. ${n + z} : ${m} = ${trunc(n + z, m)}, dus ${ans} klassen.` }; }
    if (soort === 'begeleiders') { const per = 15; const n = randInt(130, 240); const b = Math.floor(n / per) + randInt(1, 4); const ans = b - Math.floor(n / per);
      return { soort: 'getal', tekst: `${n} brugklassers en ${b} begeleiders gaan naar een pretpark. Per ${per} leerlingen mag één begeleider gratis naar binnen. Voor hoeveel begeleiders moet entree worden betaald?`, antwoord: dec(String(ans)), toon: String(ans), uitleg: `${n} : ${per} = ${trunc(n, per)}, dus ${Math.floor(n / per)} begeleiders gratis (naar beneden). ${b} − ${Math.floor(n / per)} = ${ans}.` }; }
    const r = pick([2000, 4000, 5000, 8000]); const ans = 1000000 / r;
    return { soort: 'getal', tekst: `Bij een waterval valt per seconde ${nr(r)} m³ water naar beneden. Na hoeveel seconden is er 1 miljoen m³ gevallen?`, antwoord: dec(String(ans)), toon: String(ans), uitleg: `1 miljoen = 1 000 000. 1 000 000 : ${nr(r)} = ${ans} seconden.` };
  });
  GAMES.expert43mh = expert('Expertlevel 4.3', ['Dit zijn situaties met meerdere stappen.', 'Schrijf op wat je moet berekenen en kijk daarna naar de situatie.', 'Bij contant betalen rond je af op 5 cent.'], () => {
    const soort = pick(['trakteren', 'wisselgeld', 'leeg']);
    if (soort === 'trakteren') { const n = randInt(20, 31); const k = pick([6, 8, 10]); const ans = Math.ceil((n + 2) / k);
      return { soort: 'getal', tekst: `Je trakteert je ${n} klasgenoten en twee docenten op een koek. In een pak zitten ${k} koeken. Hoeveel pakken koop je?`, antwoord: dec(String(ans)), toon: String(ans), uitleg: `${n} + 2 = ${n + 2} koeken. ${n + 2} : ${k} = ${trunc(n + 2, k)}, dus ${ans} pakken (naar boven).` }; }
    if (soort === 'wisselgeld') { let c; do { c = randInt(500, 1899); } while (c % 5 === 0); const betaal = Math.round(c / 5) * 5; const terug = 2000 - betaal;
      return { soort: 'getal', tekst: `Op de kassa staat ${euro(c)}. Je betaalt contant met een briefje van €20. Hoeveel euro krijg je terug?`, antwoord: { digits: BigInt(terug), scale: 2 }, toon: fmt({ digits: BigInt(terug), scale: 2 }, 2), uitleg: `Contant afronden: ${euro(c)} wordt ${euro(betaal)}. €20,00 − ${euro(betaal)} = ${euro(terug)}.` }; }
    const k = pick([4, 5, 6]); let n; do { n = randInt(17, 35); } while (n % k === 0); const boten = Math.ceil(n / k); const ans = boten * k - n;
    return { soort: 'getal', tekst: `${n} leerlingen gaan roeien in boten voor ${k} personen. Er gaan zo weinig mogelijk boten. Hoeveel plekken blijven er leeg?`, antwoord: dec(String(ans)), toon: String(ans), uitleg: `${n} : ${k} = ${trunc(n, k)}, dus ${boten} boten. Daarin passen ${boten * k} personen: ${boten * k} − ${n} = ${ans} plekken leeg.` };
  });


  // ---------- uitlegfilms §4.2 (1MH) en §4.3 ----------
  GAMES.afrondendec.uitwerking = (v) => GAMES.afronden.uitwerking(v);
  GAMES.afrondendec.film = [
    { kop: 'Theorie C · Werkschema afronden', vis: { type: 'regel', regels: [{ kop: '1. Op hoeveel decimalen?', tekst: 'Kijk eerst op hoeveel decimalen je gaat afronden.' }, { kop: '2. De decimaal erachter', tekst: 'Kijk naar de decimaal die daarachter staat.' }, { kop: '3. 5 of hoger?', tekst: 'Dan wordt het cijfer ervoor 1 hoger: afronden naar boven.' }, { kop: '4. Lager dan 5?', tekst: 'Dan verandert het cijfer ervoor niet: afronden naar beneden.' }] }, regels: [
      { t: 'Voor het afronden van decimale getallen bestaan regels. Kijk eerst op hoeveel decimalen je gaat afronden.' },
      { t: 'Kijk dan naar de decimaal die daarachter staat.' },
      { t: 'Is die decimaal een 5 of hoger? Dan wordt het cijfer ervoor 1 hoger. Dat noemen we afronden naar boven.' },
      { t: 'Is die decimaal lager dan 5? Dan verandert het cijfer ervoor niet. Dat noemen we afronden naar beneden.' }] },
    { kop: 'Voorbeeld · Afronden naar boven', vis: { type: 'afronden', getal: '20,8361', op: 2, uitkomst: '20,84' }, regels: [
      { t: 'Rond 20,8361 af op twee decimalen.', stap: 1 },
      { t: 'Afronden op twee decimalen, dus kijken naar de derde decimaal.', stap: 2 },
      { t: 'Dat is een 6, dus afronden naar boven. De tweede decimaal wordt 1 hoger.', stap: 3 },
      { t: '20,8361 is afgerond op twee decimalen 20,84.', stap: 4 }] },
    { kop: 'Voorbeeld · Afronden naar beneden', vis: { type: 'afronden', getal: '5,264', op: 0, uitkomst: '5' }, regels: [
      { t: 'Rond 5,264 af op een heel getal.', stap: 1 },
      { t: 'Afronden op een heel getal, dus kijken naar de eerste decimaal: een 2.', stap: 2 },
      { t: 'Dat is lager dan 5, dus afronden naar beneden. Het getal voor de komma verandert niet.', stap: 3 },
      { t: '5,264 is afgerond op een heel getal 5.', stap: 4 }] },
    { kop: 'Let op de nul', vis: { type: 'afronden', getal: '7,698', op: 2, uitkomst: '7,70' }, regels: [
      { t: 'Je gaat 7,698 afronden op twee decimalen. Je kijkt naar de derde decimaal: een 8.', stap: 2 },
      { t: 'Dus afronden naar boven: 7,69 wordt 7,70.', stap: 3 },
      { t: 'Op twee decimalen schrijf je twee decimalen op: 7,70.', stap: 4 }] }
  ];
  GAMES.afrondtallen.film = [
    { kop: 'Theorie D · Afronden op tallen', vis: lijnTussen(12114, 12000, 13000, 12000, { label: '12 114', ansLabel: '12 000' }), regels: [
      { t: 'In de schoolkrant staat: Sponsorloop brengt 12 000 euro op. In het echt was het 12 114 euro.' },
      { t: 'Er is afgerond op duizendtallen. 12 114 ligt dichter bij 12 000 dan bij 13 000.' },
      { t: 'Daarom is 12 114 afgerond op duizendtallen 12 000.' }] },
    { kop: 'Voorbeeld · Afronden op honderdtallen', vis: lijnTussen(867, 800, 900, 900, { label: '867', ansLabel: '900' }), regels: [
      { t: 'Rond 867 af op honderdtallen.' },
      { t: '867 ligt tussen de honderdtallen 800 en 900. Het ligt dichter bij 900.' },
      { t: '867 is afgerond op honderdtallen 900.' }] },
    { kop: 'Voorbeeld · Afronden op duizendtallen', vis: lijnTussen(45497, 45000, 46000, 45000, { label: '45 497', ansLabel: '45 000' }), regels: [
      { t: 'Rond 45 497 af op duizendtallen.' },
      { t: '45 497 ligt tussen de duizendtallen 45 000 en 46 000. Het ligt dichter bij 45 000.' },
      { t: 'Kijk naar het cijfer van de honderdtallen: een 4. Lager dan 5, dus naar beneden: 45 000.' }] }
  ];
  GAMES.praktisch.film = {
    HV: [
      { kop: 'Theorie A · Afronden bij praktische situaties', vis: lijnTussen(7.25, 7, 8, 8, { label: '7,25', ansLabel: '8 boten' }), regels: [
        { t: 'De 29 leerlingen van een klas gaan roeien. In een roeiboot kunnen maximaal vier personen.' },
        { t: 'Roderick zegt: 29 : 4 = 7,25. Afgerond is dat 7, dus er zijn 7 boten nodig.' },
        { t: 'Maar dan kunnen er niet genoeg mee! Hier moet 7,25 naar boven worden afgerond: 8 boten.' }] },
      { kop: 'Soms juist naar beneden', vis: lijnTussen(4.75, 4, 5, 4, { label: '4,75', ansLabel: '4 repen' }), regels: [
        { t: 'Je hebt €3,80 in je portemonnee en wilt chocoladerepen van €0,80 kopen.' },
        { t: '3,80 : 0,80 = 4,75.' },
        { t: 'Voor een vijfde reep heb je niet genoeg geld. Je moet 4,75 hier naar beneden afronden: vier repen.' }] },
      { kop: 'Voorbeeld · De plank', vis: lijnTussen(5.846, 5, 6, 5, { label: '5,84…', ansLabel: '5 planken' }), regels: [
        { t: 'Jeroen heeft een plank van 3,80 meter. Hoeveel kleinere planken van 65 cm kan hij eruit zagen?' },
        { t: '3,80 m = 380 cm. 380 : 65 = 5,84…' },
        { t: 'Je hoeft niet alle decimalen op te schrijven. Zet na een aantal decimalen drie puntjes.' },
        { t: 'Het laatste stuk is te kort. Dus 5 planken.' }] },
      { kop: 'Onthoud', vis: { type: 'regel', regels: [{ kop: 'Iedereen of alles moet mee', tekst: 'naar boven afronden (boten, bussen, dozen, blikken verf)' }, { kop: 'Je hebt niet genoeg voor nog één', tekst: 'naar beneden afronden (repen kopen, planken zagen)' }, { kop: 'Tussenuitkomst', tekst: 'schrijf 5,84… met drie puntjes' }] }, regels: [
        { t: 'De gewone afrondregels kun je bij praktische situaties niet altijd gebruiken. Kijk altijd naar de situatie.' }] }
    ],
    MH: [
      { kop: 'Roeien', vis: lijnTussen(7.25, 7, 8, 8, { label: '7,25', ansLabel: '8 boten' }), regels: [
        { t: 'De 29 leerlingen van een klas gaan roeien. In een roeiboot kunnen niet meer dan vier personen.' },
        { t: 'Kevin zegt: 29 : 4 = 7,25. Afgerond is dat 7, dus 7 boten.' },
        { t: 'Dan kan niet iedereen mee. Hier rond je naar boven af: 8 boten.' }] },
      { kop: 'Theorie E · Afronden in praktische situaties', vis: { type: 'regel', regels: [{ kop: 'Kijk naar de situatie', tekst: 'om te weten hoe je moet afronden' }, { kop: 'Geldbedragen', tekst: 'rond je af op twee decimalen' }, { kop: 'Contant betalen', tekst: 'rond je af op veelvouden van vijf cent' }] }, regels: [
        { t: 'Staat er bij een opgave niet hoe je moet afronden, gebruik dan deze regels.' },
        { t: 'Kijk goed naar de situatie om te weten hoe je moet afronden.' },
        { t: 'Geldbedragen rond je af op twee decimalen. Bij contante betalingen rond je af op veelvouden van vijf cent.' }] },
      { kop: 'Voorbeeld · Trakteren', vis: lijnTussen(3.1666, 3, 4, 4, { label: '3,166…', ansLabel: '4 dozen' }), regels: [
        { t: 'Chantal trakteert haar 18 klasgenoten en de docent op ijs. In een doos zitten 6 ijsjes.' },
        { t: 'Chantal heeft 18 + 1 = 19 ijsjes nodig. 19 : 6 = 3,166…' },
        { t: 'Je hoeft niet alle decimalen op te schrijven: zet na drie decimalen drie puntjes.' },
        { t: 'Met drie dozen heeft ze niet genoeg ijsjes. Chantal koopt 4 dozen.' }] }
    ]
  };
  GAMES.grotegetallen.film = [
    { kop: 'Theorie B · Rekenen met grote getallen', vis: { type: 'titel', items: [{ groot: 'duizend', klein: '1 000 · 3 nullen' }, { groot: 'miljoen', klein: '1 000 000 · 6 nullen' }, { groot: 'miljard', klein: '9 nullen' }] }, regels: [
      { t: 'Duizend is 1000, dus 300 duizend is 300 000.' }, { t: 'Een miljoen heeft zes nullen.' }, { t: 'En een miljard heeft negen nullen.' }] },
    { kop: '4,5 miljoen met cijfers', vis: { type: 'komma', getal: '4,5', k: 6, keer: true, uitkomst: '4 500 000' }, regels: [
      { t: '4,5 miljoen is 4,5 · 1 000 000.', stap: 0 },
      { t: 'Een miljoen heeft zes nullen: de komma gaat zes plaatsen naar rechts.', stap: 1 },
      { t: 'Vul aan met nullen.', stap: 2 },
      { t: 'Zo is 4,5 miljoen = 4 500 000.', stap: 3 }] },
    { kop: 'Reken met het woord', vis: { type: 'titel', items: [{ groot: '15 · 12,5', klein: 'tik dit in' }, { groot: '187,5 miljard', klein: 'het antwoord' }] }, regels: [
      { t: '1,674 miljard voluit is 1 674 000 000. Je gebruikt hier liever het woord miljard: dat werkt makkelijker.' },
      { t: 'Bij 15 · 12,5 miljard tik je 15 · 12,5 in. Je krijgt 187,5.', stap: 0 },
      { t: 'Het antwoord is dus 187,5 miljard. Je hoeft niet alle nullen in te tikken.', stap: 1 }] }
  ];
  GAMES.contant.film = [
    { kop: 'Afronden met geld', vis: { type: 'regel', regels: [{ kop: 'Geldbedragen', tekst: 'rond je af op twee decimalen (centen)' }, { kop: 'Contant betalen', tekst: 'rond je af op veelvouden van vijf cent' }] }, regels: [
      { t: 'Geldbedragen rond je af op twee decimalen.' },
      { t: 'Bij contante betalingen rond je af op veelvouden van vijf cent: het bedrag eindigt op 0 of 5 cent.' }] },
    { kop: 'Contant betalen', vis: lijnTussen(22.48, 22.45, 22.5, 22.5, { label: '€22,48', ansLabel: '€22,50', dec: 2 }), regels: [
      { t: 'Op de kassa staat €22,48. Je betaalt contant.' },
      { t: '€22,48 ligt tussen €22,45 en €22,50.' },
      { t: 'Het ligt het dichtst bij €22,50. Je betaalt €22,50.' }] },
    { kop: 'Eerlijk delen', vis: { type: 'afronden', getal: '3,333', op: 2, uitkomst: '€3,33' }, regels: [
      { t: 'Drie vrienden delen €10. 10 : 3 = 3,333…', stap: 0 },
      { t: 'Geldbedragen rond je af op twee decimalen. Kijk naar de derde decimaal: een 3.', stap: 2 },
      { t: 'Lager dan 5: naar beneden. Ieder krijgt €3,33.', stap: 4 }] }
  ];

  // ---------- expertlevels (verdieping): pas open met 3 sterren op alle minigames van de wereld ----------
  const puzzel = (maak) => ({ vraag: maak });
  const getalCheck = (vraag, invoer, extra = []) => {
    const p = parseInput(invoer);
    if (!p) return { leeg: true };
    if (same(p.value, vraag.antwoord)) return { goed: true };
    for (const [value, fout, uitleg] of extra) if (value && same(p.value, value)) return { goed: false, fout, uitleg };
    return { goed: false, fout: 'expert', uitleg: vraag.uitleg };
  };
  GAMES.expert41hv = {
    titel: 'Expertlevel 4.1', icoon: '🧠', leerdoel: 'Verdieping', expert: true, vragen: 6,
    uitleg: {
      titel: 'Expertlevel: puzzelen met decimalen',
      stappen: [
        'Deze vragen staan niet zo in het boek: je moet zelf een aanpak bedenken.',
        'Maak een tekening van een getallenlijn of schrijf de getallen met evenveel decimalen onder elkaar.',
        'Je mag kladpapier gebruiken. Een rekenmachine heb je niet nodig.'
      ],
      valkuil: 'Lees de vraag twee keer: staat er kleinste of grootste, tussen of precies midden?'
    },
    vraag() {
      const soort = pick(['midden', 'tussen', 'keten', 'afrondterug']);
      if (soort === 'midden') {
        const a = randInt(10, 80); const step = pick([1, 3, 5, 7]);
        const lo = { digits: BigInt(a), scale: 1 }; const hi = { digits: BigInt(a * 10 + step * 5), scale: 2 };
        const mid = { digits: BigInt(a * 100 + step * 25), scale: 3 };
        return { soort: 'getal', tekst: `Welk getal ligt precies in het midden tussen ${fmt(lo, 1)} en ${fmt(hi, 2)}?`, antwoord: mid, toon: fmt(mid),
          uitleg: `Schrijf beide getallen met drie decimalen: ${fmt(lo, 3)} en ${fmt(hi, 3)}. Het verschil is ${fmt({ digits: BigInt(step * 50), scale: 3 })}; de helft daarvan tel je bij het kleinste getal op.`, controleer: getalCheck };
      }
      if (soort === 'tussen') {
        const a = randInt(10, 95); const gap = pick([1, 1, 2]);
        const lo = { digits: BigInt(a), scale: 1 }; const hi = { digits: BigInt(a + gap), scale: 1 };
        const count = gap * 10 - 1;
        return { soort: 'getal', tekst: `Hoeveel getallen met precies twee decimalen liggen er tussen ${fmt(lo)} en ${fmt(hi)}? (${fmt(lo)} en ${fmt(hi)} tellen niet mee.)`, antwoord: dec(String(count)), toon: String(count),
          uitleg: `Schrijf ${fmt(lo, 2)} en ${fmt(hi, 2)}. Daartussen zitten ${fmt({ digits: BigInt(a * 10 + 1), scale: 2 })}, ${fmt({ digits: BigInt(a * 10 + 2), scale: 2 })}, … tot en met ${fmt({ digits: BigInt((a + gap) * 10 - 1), scale: 2 })}.`,
          controleer: (v, i) => getalCheck(v, i, [[dec(String(count + 1)), 'grens', 'Bijna: let op, de getallen zelf tellen niet mee.'], [dec(String(gap * 10 + 1)), 'grens', 'Bijna: let op, de getallen zelf tellen niet mee.']]) };
      }
      if (soort === 'keten') {
        const d = { digits: BigInt(randInt(11, 99)), scale: 1 };
        const k1 = pick([2, 3]); const k2 = pick([1, 2, 3].filter((k) => k !== k1));
        const result = shift(shift(d, k1), -k2);
        return { soort: 'getal', tekst: `${fmt(d)} · ${fmt(dec(String(10 ** k1)))} : ${fmt(dec(String(10 ** k2)))} =`, antwoord: result, toon: fmt(result),
          uitleg: `Eerst ${k1} plaatsen naar rechts, daarna ${k2} naar links. Samen schuift de komma ${Math.abs(k1 - k2)} ${Math.abs(k1 - k2) === 1 ? 'plaats' : 'plaatsen'} naar ${k1 >= k2 ? 'rechts' : 'links'}.`, controleer: getalCheck };
      }
      const target = { digits: BigInt(randInt(11, 99)), scale: 1 };
      const smallest = Math.random() < 0.5;
      const answer = smallest ? { digits: target.digits * 10n - 5n, scale: 2 } : { digits: target.digits * 10n + 4n, scale: 2 };
      return { soort: 'getal', tekst: `Wat is het ${smallest ? 'kleinste' : 'grootste'} getal met twee decimalen dat afgerond op één decimaal ${fmt(target, 1)} wordt?`, antwoord: answer, toon: fmt(answer),
        uitleg: smallest ? `Vanaf ${fmt(answer)} rond je naar boven af op ${fmt(target, 1)}. Een getal lager (${fmt({ digits: answer.digits - 1n, scale: 2 })}) wordt nog ${fmt({ digits: target.digits - 1n, scale: 1 }, 1)}.`
          : `Tot en met ${fmt(answer)} rond je naar beneden af op ${fmt(target, 1)}. Bij ${fmt({ digits: answer.digits + 1n, scale: 2 })} ga je al naar ${fmt({ digits: target.digits + 1n, scale: 1 }, 1)}.`,
        controleer: (v, i) => getalCheck(v, i, [[smallest ? { digits: target.digits * 10n - 4n, scale: 2 } : { digits: target.digits * 10n + 5n, scale: 2 }, 'grens', 'Bijna! Kijk nog eens naar de grens: bij een 5 ga je naar boven.']]) };
    },
    controleer(vraag, invoer) { return vraag.controleer(vraag, invoer); }
  };
  GAMES.expert41mh = {
    titel: 'Expertlevel 4.1', icoon: '🧠', leerdoel: 'Verdieping', expert: true, vragen: 6,
    uitleg: {
      titel: 'Expertlevel: puzzelen met cijfers',
      stappen: [
        'Deze vragen zijn lastiger: je moet zelf een aanpak bedenken.',
        'Schrijf het getal op en zet onder elk cijfer zijn plek: T (tientallen), E (eenheden), t (tienden), h (honderdsten).',
        'Kladpapier mag, een rekenmachine heb je niet nodig.'
      ],
      valkuil: 'Lees goed: wordt er gevraagd naar het getal, de waarde of hoeveel keer zo groot?'
    },
    vraag() {
      const soort = pick(['bouw', 'keergroot', 'plus', 'midden']);
      if (soort === 'bouw') {
        const T = randInt(1, 9); const t = randInt(1, 9); const h = randInt(1, 9);
        const answer = { digits: BigInt(T * 1000 + t * 10 + h), scale: 2 };
        return { soort: 'getal', tekst: `Schrijf het getal met ${T} ${T === 1 ? 'tiental' : 'tientallen'}, ${t} ${t === 1 ? 'tiende' : 'tienden'} en ${h} ${h === 1 ? 'honderdste' : 'honderdsten'}.`, antwoord: answer, toon: fmt(answer),
          uitleg: `Tientallen staan vóór de eenheden: ${T}0. Daarna komma, tienden en honderdsten: ${fmt(answer)}.`,
          controleer: (v, i) => getalCheck(v, i, [[{ digits: BigInt(T * 100 + t * 10 + h), scale: 2 }, 'plek', 'Je hebt de tientallen als eenheden geschreven. Een tiental is 10.']]) };
      }
      if (soort === 'keergroot') {
        const digit = randInt(1, 9); const gap = pick([1, 2, 3]);
        const left = randInt(0, 1); // positie van de linker cijfer
        const text = left ? `${digit}${'0'.repeat(gap - 1)}${digit}` : `${digit},${'0'.repeat(gap - 1)}${digit}`;
        const shown = left ? text : text;
        const answer = dec(String(10 ** gap));
        return { soort: 'getal', tekst: `In ${shown} staat twee keer een ${digit}. Hoeveel keer zo groot is de waarde van de linker ${digit} als die van de rechter ${digit}?`, antwoord: answer, toon: fmt(answer),
          uitleg: `Elke plek naar links is 10 keer zo groot. De cijfers staan ${gap} ${gap === 1 ? 'plek' : 'plekken'} uit elkaar, dus ${gap === 1 ? '10' : gap === 2 ? '10 · 10 = 100' : '10 · 10 · 10 = 1000'}.`, controleer: getalCheck };
      }
      if (soort === 'plus') {
        const whole = randInt(2, 19);
        const [step, naam] = pick([[1, 'een honderdste'], [10, 'een tiende']]);
        const start = { digits: BigInt(whole * 100 - step), scale: 2 };
        const answer = { digits: BigInt(whole * 100), scale: 2 };
        return { soort: 'getal', tekst: `Welk getal is ${naam} groter dan ${fmt(start)}?`, antwoord: answer, toon: fmt(answer),
          uitleg: `${naam === 'een honderdste' ? '0,01' : '0,1'} erbij: ${fmt(start)} + ${naam === 'een honderdste' ? '0,01' : '0,1'} = ${fmt(answer)}. Let op de overgang naar het volgende hele getal.`,
          controleer: (v, i) => getalCheck(v, i, [[{ digits: BigInt(whole * 100 - step + (step === 1 ? 10 : 1)), scale: 2 }, 'plek', 'Je hebt op de verkeerde plek opgeteld. Tienden staan direct na de komma, honderdsten daarna.']]) };
      }
      const a = randInt(2, 30);
      const lo = { digits: BigInt(a * 10), scale: 1 }; const hi = { digits: BigInt(a * 10 + 1), scale: 1 };
      const mid = { digits: BigInt(a * 100 + 5), scale: 2 };
      return { soort: 'getal', tekst: `Welk getal ligt precies in het midden tussen ${fmt(lo, 1)} en ${fmt(hi, 1)}?`, antwoord: mid, toon: fmt(mid),
        uitleg: `Schrijf ze met twee decimalen: ${fmt(lo, 2)} en ${fmt(hi, 2)}. Precies in het midden ligt ${fmt(mid)}.`, controleer: getalCheck };
    },
    controleer(vraag, invoer) { return vraag.controleer(vraag, invoer); }
  };

  // ---------- werelden per niveau ----------
  const WERELDEN = {
    '1HV': [
      { id: '41', nr: '4.1', titel: 'Decimale getallen', wezen: 'kommakruiper', kleur: '#1aa59a', games: ['volgorde', 'komma', 'afronden'], expert: 'expert41hv' },
      { id: '43', nr: '4.3', titel: 'Rekenen in praktische situaties', wezen: 'muntmol', kleur: '#a0522d', games: ['praktisch', 'grotegetallen'], expert: 'expert43hv' },
      { id: '44', nr: '4.4', titel: 'Procenten', wezen: 'procentpad', kleur: '#2b3fc4', games: [], binnenkort: true },
      { id: '45', nr: '4.5', titel: 'Evenredig en omgekeerd evenredig', wezen: 'balansbok', kleur: '#8a3fd1', games: [], binnenkort: true }
    ],
    '1MH': [
      { id: '41', nr: '4.1', titel: 'Waarde cijfers', wezen: 'kommakruiper', kleur: '#1aa59a', games: ['cijferwaarde', 'volgorde'], expert: 'expert41mh' },
      { id: '42', nr: '4.2', titel: 'Afronden', wezen: 'rondol', kleur: '#d19a12', games: ['afrondendec', 'afrondtallen'], expert: 'expert42mh' },
      { id: '43', nr: '4.3', titel: 'Afronden in praktische situaties', wezen: 'muntmol', kleur: '#a0522d', games: ['praktisch', 'contant'], expert: 'expert43mh' },
      { id: '44', nr: '4.4', titel: 'Verhoudingstabel', wezen: 'rijtjesrups', kleur: '#5f9e1a', games: [], binnenkort: true },
      { id: '45', nr: '4.5', titel: 'Procenten', wezen: 'procentpad', kleur: '#2b3fc4', games: [], binnenkort: true }
    ]
  };
  const NIVEAUS = { '1HV': '1 havo/vwo en 1 vwo', '1MH': '1 mavo/havo' };

  // Vaste volgorde van alle minigames (voor de bewaarcode): nieuwe games komen er altijd achteraan bij
  const SLOTS = ['1HV:41:volgorde', '1HV:41:komma', '1HV:41:afronden', '1MH:41:cijferwaarde', '1MH:41:volgorde', '1HV:41:expert41hv', '1MH:41:expert41mh',
    '1MH:42:afrondendec', '1MH:42:afrondtallen', '1MH:42:expert42mh', '1HV:43:praktisch', '1HV:43:grotegetallen', '1HV:43:expert43hv', '1MH:43:praktisch', '1MH:43:contant', '1MH:43:expert43mh'];

  // Wezens van Getaleiland: elk onderwerp heeft een eigen wezen dat meegroeit (x/y = plek op de kaart in %)
  const WEZENS = {
    kommakruiper: { naam: 'Kommakruiper', gebied: 'het Kommamoeras', x: 38, y: 24 },
    rondol: { naam: 'Rondol', gebied: 'de Rolheuvels', x: 64, y: 20 },
    muntmol: { naam: 'Muntmol', gebied: 'de Muntmarkt', x: 82, y: 42 },
    rijtjesrups: { naam: 'Rijtjesrups', gebied: 'de Rijtjestuin', x: 70, y: 70 },
    procentpad: { naam: 'Procentpad', gebied: 'de Procentvijver', x: 29, y: 72 },
    balansbok: { naam: 'Balansbok', gebied: 'de Balansbergen', x: 14, y: 40 }
  };
  const VORMEN = [
    { key: 'ei', naam: 'ei' }, { key: 'baby', naam: 'baby' }, { key: 'tiener', naam: 'tiener' }, { key: 'stoer', naam: 'stoere vorm' }
  ];

  window.OEFEN = { WEZENS, VORMEN, GAMES, WERELDEN, NIVEAUS, SLOTS, helpers: { dec, fmt, parseInput, same, round, shift, num } };
})();
