// Inhoud van de oefenwebsite H4 klas 1: werelden per niveau, uitleg en minigames.
// Elke minigame maakt zelf nieuwe sommen en herkent de bekende denkfouten.
(function () {
  // ---------- rekenhulpjes (met tekst, zodat er geen afrondfouten van de computer ontstaan) ----------
  const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = list => list[Math.floor(Math.random() * list.length)];
  // 1 vwo: zelfde werelden als 1 havo/vwo, maar zwaardere sommen
  const zwaar = () => window.OEFEN_NIVEAU === '1VWO';
  // Leercurve binnen een ronde (zoals in het boek): 0 = oefenopgave bij de theorie, 1 = midden, 2 = contextopgave
  const fase = () => Number(window.OEFEN_FASE || 0);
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
    let t = String(text || '').trim().replace(/[\s  ]/g, '').replace(/[−–]/g, '-').replace(/^€/, '').replace(/%$/, '');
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
        if (zwaar()) { make(tenth * 1000 + randInt(1, 9), 4); make((tenth * 100 - 1) * 10 + randInt(5, 9), 4); }
        if (fase() >= 1) { const heel = base + pick([0, 1]); values.set(String(heel), { digits: BigInt(heel), scale: 0 }); } // ook een heel getal, zoals in het boek
        if (fase() >= 2 && !zwaar()) make(tenth * 1000 + randInt(1, 9), 4);
        const aantal = (zwaar() ? 6 : 5) + Math.min(fase(), 2);
        while (values.size < aantal) { const s = pick(zwaar() ? [2, 3, 4] : [1, 2, 3]); make(randInt(1, 10 ** s - 1), s); }
        const list = shuffle([...values.values()]).slice(0, aantal);
        const sorted = [...list].sort((a, b) => (a.digits * 10n ** BigInt(6 - a.scale) < b.digits * 10n ** BigInt(6 - b.scale) ? -1 : 1));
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
        const scale = pick(zwaar() ? [2, 3, 3, 4] : [1, 2, 2, 3]);
        const d = { digits: BigInt(randInt(1, 99) * 10 ** scale + randInt(1, 10 ** scale - 1)), scale };
        if (Math.random() < (zwaar() ? 0.45 : 0.3)) d.digits = BigInt(randInt(1, 10 ** scale - 1)); // 0,…
        const k = pick(zwaar() ? (fase() ? [3, 4, 4, 5] : [2, 3, 4]) : fase() ? [2, 3, 4] : [1, 2, 3]);
        const factor = 10 ** k;
        // Contextopgave uit het boek: terugrekenen ("Floris deelt door 10 000 en krijgt 0,037")
        if (fase() >= 2 && Math.random() < 0.45) {
          const r = { digits: BigInt(randInt(11, 999)), scale: randInt(2, 4) };
          const naam = pick(['Floris', 'Noor', 'Daan', 'Esra', 'Milan']);
          return { soort: 'getal', tekst: `${naam} deelt een getal door ${fmt(dec(String(factor)))} en krijgt ${fmt(r)}. Welk getal had ${naam}?`, d: r, k, times: true, terug: true, antwoord: shift(r, k), toon: fmt(shift(r, k)) };
        }
        const times = Math.random() < 0.55;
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
          if (n.digits % 10n === 0n) n.digits += BigInt(randInt(1, 9));
          const correct = round(n, places);
          return { soort: 'getal', tekst: `Rond ${fmt(n)} af op ${naam}.`, n, places, antwoord: correct, toon: fmt(correct), groot: true };
        }
        const scale = pick(zwaar() ? [3, 4, 4, 5] : [3, 3, 4]);
        const n = { digits: BigInt(randInt(0, 40)) * 10n ** BigInt(scale) + BigInt(randInt(1, 10 ** scale - 1)), scale };
        if (n.digits % 10n === 0n) n.digits += BigInt(randInt(1, 9));
        if (zwaar() && Math.random() < 0.4) n.digits = BigInt(randInt(1, 40)) * 10n ** BigInt(scale) - BigInt(randInt(1, 4));
        const places = pick((zwaar() ? [0, 1, 2, 2, 3] : [0, 1, 1, 2, 2]).filter((p) => p < scale));
        const correct = round(n, places);
        const naam = ['een geheel getal', 'één decimaal', 'twee decimalen', 'drie decimalen'][places];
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
      if (n.digits % 10n === 0n) n.digits += BigInt(randInt(1, 9));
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
  const SITUATIES_VWO = [
    { boven: false, maak() { const p = pick([595, 695, 795, 1249, 1495]); let a; do { a = randInt(30, 99) * 100 + pick([25, 50, 75]); } while (a % p === 0); return { a, b: p, tekst: `Marja wil stripboeken van ${euro(p)} per stuk kopen. Ze heeft ${euro(a)} te besteden. Hoeveel stripboeken kan ze kopen?`, som: `${fmt({ digits: BigInt(a), scale: 2 }, 2)} : ${fmt({ digits: BigInt(p), scale: 2 }, 2)}`, ding: 'stripboeken', reden: 'Voor nog een stripboek heeft ze niet genoeg geld: naar beneden afronden.' }; } },
    { boven: true, maak() { const k = pick([18, 22, 24, 26]); let n; do { n = randInt(120, 260); } while (n % k === 0); return { a: n, b: k, tekst: `${n} auto’s staan in de rij voor een veerboot. Per overtocht kunnen er ${k} mee. Na hoeveel overtochten zijn alle auto’s aan de overkant?`, som: `${n} : ${k}`, ding: 'overtochten', reden: 'Ook de laatste auto’s moeten mee: naar boven afronden.' }; } },
    { boven: true, maak() { let m1; let m2; let c; do { m1 = randInt(9, 16); m2 = randInt(6, 12); c = pick([45, 55, 65]); } while ((20 * (m1 + m2)) % c === 0); return { a: 20 * (m1 + m2), b: c, tekst: `Je schildert twee muren van ${m1} m² en twee muren van ${m2} m². Met een blik verf kun je ${fmt({ digits: BigInt(c), scale: 1 })} m² schilderen. Hoeveel blikken heb je nodig?`, som: `2 · ${m1} + 2 · ${m2} = ${2 * (m1 + m2)} m², ${2 * (m1 + m2)} : ${fmt({ digits: BigInt(c), scale: 1 })}`, ding: 'blikken', reden: 'Met een blik minder is de muur niet af: naar boven afronden.' }; } }
  ];
  GAMES.praktisch = {
    titel: 'Situatie-check', icoon: '🚌', leerdoel: 'Praktisch afronden',
    uitleg: {
      titel: 'Afronden bij praktische situaties',
      stappen: ['Bereken eerst de deling. Je hoeft niet alle decimalen op te schrijven: zet drie puntjes, bijvoorbeeld 5,84…', 'Kijk dan goed naar de situatie.', 'Moet iedereen of alles mee? Rond naar boven af (7,25 boten → 8 boten).', 'Heb je niet genoeg voor nog één? Rond naar beneden af (4,75 repen → 4 repen).'],
      valkuil: 'De gewone afrondregel werkt hier niet altijd: 7,25 boten wordt 8, ook al is 2 kleiner dan 5.'
    },
    vraag() {
      const sit = pick(zwaar() ? [...SITUATIES, ...SITUATIES_VWO] : SITUATIES); const d = sit.maak();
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
  const ZINNEN_VWO = [['miljoen', 6], ['miljard', 9], ['biljoen', 12]];
  GAMES.grotegetallen = {
    titel: 'Miljoenenjacht', icoon: '💰', leerdoel: 'Grote getallen',
    uitleg: {
      titel: 'Rekenen met grote getallen',
      stappen: ['duizend = 1 000 (3 nullen), miljoen = 1 000 000 (6 nullen), miljard = 9 nullen, biljoen = 12 nullen.', '4,5 miljoen = 4,5 · 1 000 000: de komma 6 plaatsen naar rechts = 4 500 000.', 'Reken liever met het woord: 15 · 12,5 miljard = 187,5 miljard. Je hoeft niet alle nullen in te tikken.'],
      valkuil: 'Tel de nullen goed: een miljoen heeft er 6, een miljard 9.'
    },
    vraag() {
      // Contextopgave: verschil of som in miljoenen ("18 miljoen inwoners, 7,9 miljoen getrouwd")
      if (fase() >= 1 && Math.random() < 0.35) {
        const [ctx, a, b] = pick([
          [(x, y) => `Nederland had ${x} miljoen inwoners. Daarvan waren er ${y} miljoen getrouwd. Hoeveel inwoners waren níet getrouwd? Geef je antwoord in miljoen.`, randInt(170, 185), randInt(70, 95)],
          [(x, y) => `De winkels van een bond werden ${x} miljoen keer bezocht, de webshop ${y} miljoen keer. Hoe vaak samen? Geef je antwoord in miljoen.`, randInt(40, 120), randInt(150, 350)],
          [(x, y) => `Een land heeft ${x} miljoen inwoners. ${y} miljoen daarvan wonen in de stad. Hoeveel wonen er níet in de stad? Geef je antwoord in miljoen.`, randInt(120, 640), randInt(40, 110)]
        ]);
        const som = /samen/.test(ctx('', ''));
        const A = { digits: BigInt(a), scale: 1 }; const B = { digits: BigInt(b), scale: 1 };
        const ans = { digits: som ? A.digits + B.digits : A.digits - B.digits, scale: 1 };
        return { soort: 'getal', soortje: 'context', tekst: ctx(fmt(A), fmt(B)), A, B, som, woord: 'miljoen', antwoord: ans, toon: fmt(ans) };
      }
      if (zwaar() && Math.random() < 0.3) {
        const g = randInt(1200, 98000) * pick([1, 10]);
        const ans = shift(dec(String(g)), -3);
        return { soort: 'getal', soortje: 'omrekenen', tekst: `Schrijf ${fmt(dec(String(g)))} miljoen in miljard.`, g, antwoord: ans, toon: fmt(ans) };
      }
      if (Math.random() < 0.6) {
        const [woord, k] = pick(zwaar() ? ZINNEN_VWO : ZINNEN);
        const scale = pick([0, 1, 1, 2, 3].filter((s) => s < k));
        const g = scale === 0 ? { digits: BigInt(randInt(2, 950)), scale: 0 } : { digits: BigInt(randInt(1, 99) * 10 ** scale + randInt(1, 10 ** scale - 1)), scale };
        const ans = shift(g, k);
        return { soort: 'getal', soortje: 'cijfers', tekst: `Schrijf alleen met cijfers: ${fmt(g)} ${woord}`, g, k, woord, antwoord: ans, toon: fmt(ans) };
      }
      const [woord] = pick((zwaar() ? ZINNEN_VWO : ZINNEN).slice(1));
      const a = randInt(2, 25); const b = { digits: BigInt(randInt(11, 250)), scale: 1 };
      const ans = { digits: b.digits * BigInt(a), scale: 1 };
      return { soort: 'getal', soortje: 'woord', tekst: `Bereken ${a} · ${fmt(b)} ${woord}. Geef je antwoord in ${woord}.`, a, b, woord, antwoord: ans, toon: fmt(ans) };
    },
    controleer(vraag, invoer) {
      const p = parseInput(invoer);
      if (!p) return { leeg: true };
      if (same(p.value, vraag.antwoord)) return { goed: true };
      if (vraag.soortje === 'omrekenen') return { goed: false, fout: 'nullen', uitleg: 'Een miljard is 1000 miljoen. Deel het aantal miljoenen door 1000: de komma 3 plaatsen naar links.' };
      if (vraag.soortje === 'context') {
        if (same(p.value, shift(vraag.antwoord, 6))) return { goed: false, fout: 'woord', uitleg: `Dat klopt, maar geef je antwoord in miljoen: ${vraag.toon}.` };
        return { goed: false, fout: 'anders', uitleg: `Reken met het woord miljoen: ${fmt(vraag.A)} ${vraag.som ? '+' : '−'} ${fmt(vraag.B)}.` };
      }
      if (vraag.soortje === 'cijfers') {
        for (const d of [-3, -1, 1, 3]) if (same(p.value, shift(vraag.antwoord, d))) return { goed: false, fout: 'nullen', uitleg: `Tel de nullen: een ${vraag.woord} heeft er ${vraag.k}. De komma gaat ${vraag.k} plaatsen naar rechts.` };
      } else {
        const zonder = shift(vraag.antwoord, ZINNEN.find((z) => z[0] === vraag.woord)[1]);
        if (same(p.value, zonder)) return { goed: false, fout: 'woord', uitleg: `Dat klopt, maar de vraag is: geef je antwoord in ${vraag.woord}. Dan schrijf je alleen ${vraag.toon}.` };
      }
      return { goed: false, fout: 'anders', uitleg: vraag.soortje === 'cijfers' ? `Vermenigvuldig met 1 gevolgd door ${vraag.k} nullen: de komma ${vraag.k} plaatsen naar rechts.` : 'Reken met het woord: vermenigvuldig alleen de getallen en zet het woord erachter.' };
    },
    uitwerking(v) {
      if (v.soortje === 'context') return { vis: null, stappen: ['Reken met het woord miljoen: je hoeft de nullen niet in te tikken.', `${fmt(v.A)} ${v.som ? '+' : '−'} ${fmt(v.B)} = ${v.toon}`, `Het antwoord is ${v.toon} miljoen.`] };
      if (v.soortje === 'omrekenen') return { vis: { type: 'komma', getal: String(v.g), k: 3, keer: false, uitkomst: v.toon }, stappen: ['1 miljard = 1000 miljoen.', `${fmt(dec(String(v.g)))} : 1000: de komma 3 plaatsen naar links.`, `${fmt(dec(String(v.g)))} miljoen = ${v.toon} miljard.`] };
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
      // Contextopgave uit het boek: gewicht maal kiloprijs, afronden op centen
      if (fase() >= 1 && Math.random() < 0.35) {
        const prijs = randInt(129, 499); const gram = randInt(1105, 4895); let ans = Math.round(prijs * gram / 1000);
        const [wat, werkw] = pick([['Appels', 'kosten'], ['Aardappelen', 'kosten'], ['Druiven', 'kosten'], ['Mandarijnen', 'kosten']]);
        return { soort: 'getal', soortje: 'kilo', tekst: `${wat} ${werkw} ${euro(prijs)} per kg. Je koopt ${fmt({ digits: BigInt(gram), scale: 3 })} kg. Hoeveel betaal je? Rond af op centen.`, prijs, gram,
          antwoord: { digits: BigInt(ans), scale: 2 }, toon: fmt({ digits: BigInt(ans), scale: 2 }, 2) };
      }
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
      if (vraag.soortje === 'kilo') {
        if (same(p.value, { digits: BigInt(Math.floor(vraag.prijs * vraag.gram / 1000)), scale: 2 })) return { goed: false, fout: 'afknippen', uitleg: 'Je hebt afgeknipt. Kijk naar de derde decimaal: 5 of hoger, dan ga je 1 cent omhoog.' };
        return { goed: false, fout: 'anders', uitleg: `Bereken ${euro(vraag.prijs).replace('€', '')} · ${fmt({ digits: BigInt(vraag.gram), scale: 3 })} en rond af op twee decimalen.` };
      }
      if (vraag.soortje === 'contant' && same(p.value, { digits: BigInt(vraag.c), scale: 2 })) return { goed: false, fout: 'contant', uitleg: 'Bij contant betalen rond je af op veelvouden van 5 cent.' };
      if (vraag.soortje === 'delen' && same(p.value, { digits: BigInt(Math.floor(vraag.a / vraag.n)), scale: 2 })) return { goed: false, fout: 'afknippen', uitleg: 'Je hebt afgeknipt. Kijk naar de derde decimaal: 5 of hoger = naar boven.' };
      return { goed: false, fout: 'anders', uitleg: vraag.soortje === 'contant' ? 'Zoek de twee bedragen op 0 of 5 cent waartussen het bedrag ligt, en kies het dichtstbijzijnde.' : `Bereken ${fmt({ digits: BigInt(vraag.a), scale: 2 }, 2)} : ${vraag.n} en rond af op twee decimalen.` };
    },
    uitwerking(v) {
      if (v.soortje === 'kilo') {
        const exact = { digits: BigInt(v.prijs * v.gram), scale: 5 };
        return { vis: { type: 'afronden', getal: plain(exact), op: 2, uitkomst: '€' + v.toon },
          stappen: [`Prijs = kiloprijs · aantal kg = ${fmt({ digits: BigInt(v.prijs), scale: 2 }, 2)} · ${fmt({ digits: BigInt(v.gram), scale: 3 })} = ${fmt(exact)}`, 'Geldbedragen rond je af op centen: kijk naar de derde decimaal.', `Je betaalt €${v.toon}.`] };
      }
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
      { t: 'Duizend is 1000, dus 300 duizend is 300 000.', s: 'Duizend schrijf je als een één met drie nullen. Dus driehonderdduizend is driehonderd met nog drie nullen erachter.' }, { t: 'Een miljoen heeft zes nullen.' }, { t: 'En een miljard heeft negen nullen.' }] },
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


  // ---------- §4.4 en §4.5: procenten, verhoudingen, (omgekeerd) evenredig ----------
  const d1 = (x, max = 2) => fmt(num(x, max));              // getal met hoogstens 'max' decimalen, nullen weg
  const pct = (p) => fmt(shift(dec(String(p)), -2));
  const pc = (p) => String(p).replace('.', ',');       // 42 → 0,42
  const ggd = (a, b) => (b ? ggd(b, a % b) : a);
  const rond1 = (deel, geheel) => Math.round(deel * 1000 / geheel) / 10;
  const keuzeCheck = (vraag, invoer) => (invoer === vraag.antwoord ? { goed: true } : { goed: false, fout: vraag.fout || 'keuze', uitleg: vraag.uitleg });
  const vt = (kolommen, bogen, extra = {}) => ({ type: 'tabel', kolommen, bogen, ...extra });

  GAMES.procentvan = {
    titel: 'Procentpuls', icoon: '💯', leerdoel: 'Rekenen met percentages',
    uitleg: { titel: 'p% van een getal', stappen: ['Procent betekent van de honderd: 42% is het 42/100 deel.', 'Schrijf 42% als 0,42 en vermenigvuldig: 42% van 580 = 0,42 · 580 = 243,6.', 'Geldbedragen rond je af op centen en je schrijft ≈: 8% van €5,65 = 0,08 · 5,65 ≈ €0,45.'],
      valkuil: '8% is 0,08 en niet 0,8.' },
    vraag() {
      // Eindvraag van de ronde: nieuwe prijs na korting (twee stappen)
      if (fase() >= 2 && Math.random() < 0.4) {
        const p = pick([8, 12, 15, 20, 25, 35, 37.5]); let c; do { c = randInt(1999, 14999); } while (c % 100 === 0);
        const k = Math.round(c * p / 100);
        const ding = pick(['een jas', 'een tas', 'een koptelefoon', 'een paar schaatsen']);
        return { soort: 'getal', geld: true, nieuw: true, tekst: `${ding[0].toUpperCase() + ding.slice(1)} kost ${euro(c)}. Je krijgt ${pc(p)}% korting. Hoeveel betaal je nog?`, p, c, k,
          antwoord: { digits: BigInt(c - k), scale: 2 }, toon: fmt({ digits: BigInt(c - k), scale: 2 }, 2) };
      }
      if ((zwaar() && Math.random() < 0.6) || (fase() >= 1 && Math.random() < 0.4)) {
        const p10 = pick(zwaar() ? [56, 125, 375, 741, 25, 5, 179, 305] : [56, 125, 375, 175, 305, 741]); const n = randInt(120, 990);
        const ans = shift(dec(String(p10 * n)), -3);
        return { soort: 'getal', tekst: `Bereken ${fmt(dec(String(p10 / 10)))}% van ${n}. Rond niet af.`, p: p10 / 10, n, antwoord: ans, toon: fmt(ans) };
      }
      if (Math.random() < 0.55) {
        const p = pick([4, 5, 8, 12, 15, 23, 25, 33, 36, 42, 64, 78, 85]); const n = randInt(3, 95) * 10;
        const ans = shift(dec(String(p * n)), -2);
        return { soort: 'getal', tekst: `Bereken ${p}% van ${n}.`, p, n, antwoord: ans, toon: fmt(ans) };
      }
      const p = pick([8, 10, 15, 20, 25, 35, 40]); let c; do { c = randInt(199, 9999); } while (c % 100 === 0 || (c * p) % 100 === 0);
      const k = Math.round(c * p / 100);
      const ding = pick(['een spijkerbroek', 'een computerspel', 'een paar sneakers', 'een hoodie']);
      return { soort: 'getal', geld: true, tekst: `Je krijgt ${p}% korting op ${ding} van ${euro(c)}. Hoeveel euro korting krijg je?`, p, c, antwoord: { digits: BigInt(k), scale: 2 }, toon: fmt({ digits: BigInt(k), scale: 2 }, 2) };
    },
    controleer(v, invoer) {
      const p = parseInput(invoer);
      if (!p) return { leeg: true };
      const goed = same(p.value, v.antwoord);
      if (goed && v.geld && p.decimals !== 2) return { goed: false, fout: 'nul', uitleg: `Een geldbedrag schrijf je met twee decimalen: €${v.toon}.` };
      if (goed) return { goed: true };
      if (v.nieuw) {
        if (same(p.value, { digits: BigInt(v.k), scale: 2 })) return { goed: false, fout: 'stappen', uitleg: `€${fmt({ digits: BigInt(v.k), scale: 2 }, 2)} is de korting. Trek die nog af van de oude prijs.` };
        return { goed: false, fout: 'anders', uitleg: `Bereken eerst de korting: ${pct(v.p)} · ${fmt({ digits: BigInt(v.c), scale: 2 }, 2)}. Trek die af van de oude prijs.` };
      }
      if (v.geld && same(p.value, shift(dec(String(v.c * v.p)), -4))) return { goed: false, fout: 'centen', uitleg: 'Je berekening klopt, maar geldbedragen rond je af op centen (twee decimalen).' };
      for (const s of [2, 1, -1]) if (same(p.value, shift(v.antwoord, s))) return { goed: false, fout: 'factor', uitleg: `${pc(v.p)}% is het ${pc(v.p)}/100 deel. Schrijf ${pc(v.p)}% als ${pct(v.p)}.` };
      return { goed: false, fout: 'anders', uitleg: `Reken: ${pct(v.p)} · ${v.geld ? fmt({ digits: BigInt(v.c), scale: 2 }, 2) : v.n}.` };
    },
    uitwerking(v) {
      if (v.nieuw) {
        const oud = fmt({ digits: BigInt(v.c), scale: 2 }, 2); const korting = fmt({ digits: BigInt(v.k), scale: 2 }, 2);
        return { vis: { type: 'titel', items: [{ groot: `${pct(v.p)} · €${oud}`, klein: 'de korting' }, { groot: `≈ €${korting}`, klein: 'korting' }, { groot: `€${oud} − €${korting} = €${v.toon}`, klein: 'nieuwe prijs' }] },
          stappen: [`${pc(v.p)}% = ${pct(v.p)}.`, `Korting: ${pct(v.p)} · €${oud} ≈ €${korting}.`, `Je betaalt nog €${oud} − €${korting} = €${v.toon}.`] };
      }
      const getal = v.geld ? fmt({ digits: BigInt(v.c), scale: 2 }, 2) : String(v.n);
      const exact = v.geld ? fmt(shift(dec(String(v.c * v.p)), -4)) : v.toon;
      return { vis: { type: 'titel', items: [{ groot: `${pc(v.p)}% = ${pct(v.p)}`, klein: 'het honderdste deel' }, { groot: `${pct(v.p)} · ${getal}`, klein: 'vermenigvuldig' }, { groot: v.geld ? `≈ €${v.toon}` : `= ${v.toon}`, klein: v.geld ? 'afgerond op centen' : 'het antwoord' }] },
        stappen: [`${pc(v.p)}% is het ${pc(v.p)}/100 deel, dus ${pct(v.p)}.`, `${pct(v.p)} · ${getal} = ${exact}`, v.geld ? `Geldbedragen rond je af op centen: ≈ €${v.toon}.` : `${pc(v.p)}% van ${getal} is ${v.toon}.`] };
    }
  };

  const PCT_SIT = [
    [20, 34, (d, g) => ({ tekst: `In een klas zitten ${g} leerlingen. ${d} van hen hebben een voldoende. Hoeveel procent is dat?`, veel: 'leerlingen', een: 'leerling' })],
    [40, 80, (d, g) => ({ tekst: `Een bus heeft ${g} zitplaatsen. ${d} zitplaatsen zijn bezet. Welk percentage van de zitplaatsen is bezet?`, veel: 'zitplaatsen', een: 'zitplaats' })],
    [120, 650, (d, g) => ({ tekst: `Een voetbalclub heeft ${g} leden. ${d} leden spelen in de jeugd. Hoeveel procent is dat?`, veel: 'leden', een: 'lid' })],
    [400, 1600, (d, g) => ({ tekst: `Op een school zitten ${g} leerlingen. ${d} van hen komen op de fiets. Hoeveel procent is dat?`, veel: 'leerlingen', een: 'leerling' })]
  ];
  function pctVraag() {
    const [lo, hi, maak] = pick(zwaar() ? PCT_SIT.slice(1) : PCT_SIT);
    let g; let d; do { g = randInt(lo, hi); d = randInt(Math.ceil(g * 0.08), g - 1); } while ((d * 1000) % g === 0);
    const sit = maak(d, g); const ans = rond1(d, g);
    return { soort: 'getal', ...sit, d, g, antwoord: num(ans, 1), toon: fmt(num(ans, 1), 1), decimals: 1 };
  }
  function pctCheck(v, invoer) {
    const p = parseInput(invoer);
    if (!p) return { leeg: true };
    const goed = same(p.value, v.antwoord);
    if (goed && p.decimals !== 1) return { goed: false, fout: 'afronden', uitleg: `Procenten rond je af op één decimaal: ${v.toon}%.` };
    if (goed) return { goed: true };
    if (Math.abs(Number(fmt(p.value).replace(/ /g, '').replace(',', '.')) - v.d / v.g * 100) < 0.6) return { goed: false, fout: 'afronden', uitleg: `Bijna! Procenten rond je af op één decimaal: ${v.toon}%.` };
    if (same(p.value, num(rond1(v.g, v.d), 1))) return { goed: false, fout: 'omgedraaid', uitleg: `Je hebt het omgedraaid. Het deel (${v.d}) deel je door het geheel (${v.g}).` };
    if (Math.abs(Number(fmt(p.value).replace(/ /g, '').replace(',', '.')) - v.d / v.g) < 0.01) return { goed: false, fout: 'maal100', uitleg: 'Vergeet niet keer 100%: dan krijg je het percentage.' };
    return { goed: false, fout: 'anders', uitleg: `Reken: ${v.d} : ${v.g} · 100%.` };
  }
  GAMES.procentberekenen = {
    titel: 'Percentage-peiler', icoon: '📊', leerdoel: 'Percentages berekenen',
    uitleg: { titel: 'Hoeveel procent is het?', stappen: ['Het geheel is 100%.', 'Reken deel : geheel · 100%. 18 van de 26 leerlingen: 18 : 26 · 100% = 69,23…', 'Afspraak: rond procenten af op één decimaal. Dus ongeveer 69,2%.'],
      valkuil: '26% ván 105 is iets anders dan 26 van 105. Lees goed wat er gevraagd wordt.' },
    vraag: pctVraag, controleer: pctCheck,
    uitwerking(v) {
      return { vis: { type: 'titel', items: [{ groot: `${v.d} : ${v.g} · 100%`, klein: 'deel : geheel · 100%' }, { groot: `= ${trunc(v.d * 100, v.g)}%`, klein: 'met de rekenmachine' }, { groot: `≈ ${v.toon}%`, klein: 'op één decimaal' }] },
        stappen: [`Het geheel (${v.g} ${v.veel}) is 100%.`, `${v.d} : ${v.g} · 100% = ${trunc(v.d * 100, v.g)}%`, `Procenten rond je af op één decimaal: ≈ ${v.toon}%.`] };
    }
  };
  GAMES.percentagetabel = {
    titel: 'Percentage-peiler', icoon: '📊', leerdoel: 'Percentages berekenen',
    uitleg: { titel: 'Percentage berekenen met een verhoudingstabel', stappen: ['Zet 100% linksboven en het geheel eronder.', 'Ga eerst naar 1: deel door het geheel. Daarna keer het deel.', 'Bovenin krijg je de berekening 100 : geheel · deel. Rond procenten af op één decimaal.'],
      valkuil: 'Procenten rond je af op één decimaal: 93,65… wordt 93,7%.' },
    vraag: pctVraag, controleer: pctCheck,
    uitwerking(v) {
      return { vis: vt([{ boven: '100%', onder: `${v.g} ${v.veel}` }, { boven: '', onder: `1 ${v.een}` }, { boven: { t: `${v.toon}%`, nieuw: true }, onder: `${v.d} ${v.veel}` }],
        [{ van: 0, naar: 1, tekst: `: ${v.g}`, kant: 'onder' }, { van: 1, naar: 2, tekst: `· ${v.d}`, kant: 'onder' }], { som: `100 : ${v.g} · ${v.d} = ${trunc(v.d * 100, v.g)}`, breed: 150 }),
        stappen: [`Bij 100% horen ${v.g} ${v.veel}. Ga eerst naar 1 ${v.een}: delen door ${v.g}.`, `Dan naar ${v.d} ${v.veel}: keer ${v.d}. Bovenin: 100 : ${v.g} · ${v.d} = ${trunc(v.d * 100, v.g)}`, `Procenten rond je af op één decimaal: ≈ ${v.toon}%.`] };
    }
  };

  GAMES.procenttabel = {
    titel: 'Procentpuls', icoon: '💯', leerdoel: 'Rekenen met procenten',
    uitleg: { titel: 'Rekenen met procenten in een verhoudingstabel', stappen: ['Procent betekent van de 100. Zet 100% linksboven en het geheel eronder.', 'Je kunt niet in één keer van 100% naar 43%: ga eerst naar 1% (delen door 100), dan keer 43.', 'Onderin krijg je de berekening 365 : 100 · 43. Rond af zoals de situatie vraagt.'],
      valkuil: 'Gaat het om mensen? Rond af op een heel getal. Gaat het om geld? Op twee decimalen.' },
    vraag() {
      if (Math.random() < 0.6) {
        const p = randInt(5, 95); let n; do { n = randInt(120, 950); } while ((n * p) % 100 === 0);
        const sit = pick([['leerlingen', 'In de brugklas zitten', 'kiezen voor keuze-uur creatief'], ['zitplaatsen', 'Een theater heeft', 'zijn bezet'], ['bomen', 'Aan een laan staan', 'hebben een ziekte'], ['leden', 'Een sportclub heeft', 'is jonger dan 12 jaar']]);
        const ans = Math.round(n * p / 100);
        return { soort: 'getal', tekst: `${sit[1]} ${n} ${sit[0]}. ${p}% daarvan ${sit[2]}. Hoeveel ${sit[0]} zijn dat?`, p, n, ding: sit[0], antwoord: dec(String(ans)), toon: String(ans) };
      }
      const p = pick([7, 15, 25, 35, 40]); let c; do { c = randInt(1999, 14999); } while ((c * p) % 100 === 0);
      const k = Math.round(c * p / 100);
      return { soort: 'getal', geld: true, tekst: `Je krijgt ${p}% korting op een horloge van ${euro(c)}. Hoeveel euro korting krijg je?`, p, c, antwoord: { digits: BigInt(k), scale: 2 }, toon: fmt({ digits: BigInt(k), scale: 2 }, 2) };
    },
    controleer(v, invoer) {
      const p = parseInput(invoer);
      if (!p) return { leeg: true };
      const goed = same(p.value, v.antwoord);
      if (goed && v.geld && p.decimals !== 2) return { goed: false, fout: 'nul', uitleg: `Een geldbedrag schrijf je met twee decimalen: €${v.toon}.` };
      if (goed) return { goed: true };
      const exact = v.geld ? shift(dec(String(v.c * v.p)), -4) : shift(dec(String(v.n * v.p)), -2);
      if (same(p.value, exact)) return { goed: false, fout: 'heel', uitleg: v.geld ? 'Geldbedragen rond je af op twee decimalen.' : `Het gaat om ${v.ding}: rond af op een heel getal.` };
      return { goed: false, fout: 'anders', uitleg: `Zet 100% linksboven, ga via 1% naar ${v.p}%: ${v.geld ? fmt({ digits: BigInt(v.c), scale: 2 }, 2) : v.n} : 100 · ${v.p}.` };
    },
    uitwerking(v) {
      const g = v.geld ? '€' + fmt({ digits: BigInt(v.c), scale: 2 }, 2) : `${v.n} ${v.ding}`;
      const exact = v.geld ? fmt(shift(dec(String(v.c * v.p)), -4)) : fmt(shift(dec(String(v.n * v.p)), -2));
      return { vis: vt([{ boven: '100%', onder: g }, { boven: '1%', onder: '' }, { boven: `${v.p}%`, onder: { t: v.geld ? '€' + v.toon : `${v.toon}`, nieuw: true } }],
        [{ van: 0, naar: 1, tekst: ': 100', kant: 'boven' }, { van: 1, naar: 2, tekst: `· ${v.p}`, kant: 'boven' }, { van: 0, naar: 1, tekst: ': 100', kant: 'onder' }, { van: 1, naar: 2, tekst: `· ${v.p}`, kant: 'onder' }], { som: `${v.geld ? fmt({ digits: BigInt(v.c), scale: 2 }, 2) : v.n} : 100 · ${v.p} = ${exact}`, breed: 150 }),
        stappen: [`Zet 100% linksboven en ${g} eronder.`, `Ga via 1% (: 100) naar ${v.p}% (· ${v.p}): ${v.geld ? fmt({ digits: BigInt(v.c), scale: 2 }, 2) : v.n} : 100 · ${v.p} = ${exact}`, v.geld ? `Op centen afgerond: €${v.toon}.` : `${v.toon} ${v.ding}.`] };
    }
  };

  const VH_SIT = [['leerlingen', 'zakken chips'], ['gram bloem', 'gram rozijnen'], ['gram rijst', 'ml water'], ['personen', 'pizza’s'], ['km', 'minuten fietsen']];
  GAMES.verhouding = {
    titel: 'Tabeltovenaar', icoon: '⚖️', leerdoel: 'Verhoudingen',
    uitleg: { titel: 'Verhouding en verhoudingstabel', stappen: ['In een verhoudingstabel vermenigvuldig je boven en onder met hetzelfde getal, of je deelt boven en onder door hetzelfde getal.', 'Kun je niet in één keer? Neem een handige tussenstap.', 'Afspraak: vereenvoudig verhoudingen zo ver mogelijk. 72 : 64 = 9 : 8.'],
      valkuil: 'Wat je boven doet, doe je ook onder.' },
    vraag() {
      if (Math.random() < 0.35) {
        let x; let y; do { x = randInt(2, zwaar() ? 17 : 12); y = randInt(2, zwaar() ? 17 : 12); } while (x === y || ggd(x, y) !== 1);
        const g = zwaar() ? randInt(6, 15) : randInt(2, 9);
        return { soort: 'verhouding', tekst: `Schrijf de verhouding ${x * g} : ${y * g} zo eenvoudig mogelijk.`, x, y, g, antwoord: `${x} : ${y}`, toon: `${x} : ${y}` };
      }
      const [boven, onder] = pick(VH_SIT); const g = pick(zwaar() ? [3, 4, 6, 8] : [2, 3, 4, 5]); let x; let y; let m;
      do { x = randInt(1, 12) * (boven.startsWith('gram') ? 50 : 1); y = randInt(1, 12) * (onder.startsWith('gram') || onder.startsWith('ml') ? 25 : 1); m = randInt(2, 9); } while (m === g || x === y);
      return { soort: 'getal', tekst: `Bij ${x * g} ${boven} horen ${y * g} ${onder}. Hoeveel ${onder} horen bij ${x * m} ${boven}?`, boven, onder, x, y, g, m, antwoord: dec(String(y * m)), toon: String(y * m) };
    },
    controleer(v, invoer) {
      if (v.soort === 'verhouding') {
        const mt = String(invoer).match(/^\s*(\d+)\s*:\s*(\d+)\s*$/);
        if (!mt) return { leeg: true, melding: 'Typ een verhouding, bijvoorbeeld 3 : 4.' };
        const a = Number(mt[1]); const b = Number(mt[2]);
        if (a === v.x && b === v.y) return { goed: true };
        if (a * v.y === b * v.x) return { goed: false, fout: 'vereenvoudig', uitleg: 'Dezelfde verhouding, maar nog niet zo eenvoudig mogelijk. Deel beide getallen door hetzelfde getal.' };
        return { goed: false, fout: 'anders', uitleg: `Zoek het grootste getal waardoor ${v.x * v.g} en ${v.y * v.g} allebei deelbaar zijn.` };
      }
      const p = parseInput(invoer);
      if (!p) return { leeg: true };
      if (same(p.value, v.antwoord)) return { goed: true };
      return { goed: false, fout: 'tabel', uitleg: 'Maak een verhoudingstabel en doe boven en onder hetzelfde.' };
    },
    uitwerking(v) {
      if (v.soort === 'verhouding') return { vis: { type: 'titel', items: [{ groot: `${v.x * v.g} : ${v.y * v.g}` }, { groot: `: ${v.g}`, klein: 'beide delen door' }, { groot: `${v.x} : ${v.y}`, klein: 'zo eenvoudig mogelijk' }] },
        stappen: [`${v.x * v.g} en ${v.y * v.g} zijn allebei deelbaar door ${v.g}.`, `${v.x * v.g} : ${v.g} = ${v.x} en ${v.y * v.g} : ${v.g} = ${v.y}.`, `De verhouding is ${v.x} : ${v.y}.`] };
      return { vis: vt([{ boven: `${v.x * v.g}`, onder: `${v.y * v.g}` }, { boven: `${v.x}`, onder: { t: `${v.y}`, nieuw: true } }, { boven: `${v.x * v.m}`, onder: { t: `${v.y * v.m}`, nieuw: true } }],
        [{ van: 0, naar: 1, tekst: `: ${v.g}`, kant: 'boven' }, { van: 1, naar: 2, tekst: `· ${v.m}`, kant: 'boven' }, { van: 0, naar: 1, tekst: `: ${v.g}`, kant: 'onder' }, { van: 1, naar: 2, tekst: `· ${v.m}`, kant: 'onder' }], { rijen: [v.boven, v.onder] }),
        stappen: [`Tussenstap: deel boven en onder door ${v.g}: ${v.x} ${v.boven} hoort bij ${v.y} ${v.onder}.`, `Vermenigvuldig boven en onder met ${v.m}.`, `Bij ${v.x * v.m} ${v.boven} horen ${v.toon} ${v.onder}.`] };
    }
  };

  GAMES.evenredig = {
    titel: 'Recht of krom?', icoon: '🔁', leerdoel: '(Omgekeerd) evenredig',
    uitleg: { titel: 'Evenredig en omgekeerd evenredig', stappen: ['Evenredig: de ene hoeveelheid keer 2, dan de andere ook keer 2. Er hoort een verhoudingstabel bij; de grafiek is een rechte lijn door (0, 0).', 'Omgekeerd evenredig: de ene keer 2, dan de andere gedeeld door 2. Het product is steeds hetzelfde.', '4 glazenwassers doen 20 uur: samen 4 · 20 = 80 uur werk. 8 glazenwassers doen er 80 : 8 = 10 uur over.'],
      valkuil: 'Meer werkers betekent korter werken, niet langer.' },
    vraag() {
      const r = Math.random();
      if (r < 0.35) {
        const u = pick([2, 4, 5, 8]); const per = pick(zwaar() ? [6.25, 7.75, 8.4, 9.5, 12.5] : [4, 5, 6, 7.5, 8, 9]); const t = pick((zwaar() ? [3, 7, 9, 11, 13] : [3, 6, 10, 12, 15]).filter((x) => x !== u));
        const e = u * per; const ans = t * per;
        return { soort: 'getal', sub: 'even', tekst: `Eline werkt ${u} uur en verdient daarmee ${euro(Math.round(e * 100))}. Het bedrag is evenredig met de tijd. Hoeveel verdient ze in ${t} uur?`, u, e, t, antwoord: num(ans, 2), toon: d1(ans) };
      }
      if (r < 0.7) {
        const w = pick([2, 3, 4, 6]); const h = pick([6, 8, 10, 12, 15, 20]); const P = w * h;
        const opties = (zwaar() ? [5, 6, 8, 9, 16] : [1, 2, 3, 4, 5, 6, 8, 10, 12]).filter((x) => x !== w && (P * 10) % x === 0 && (zwaar() || P % x === 0)); const w2 = pick(opties.length ? opties : [1]);
        const sit = pick([['glazenwassers', 'uur over het wassen van de ramen'], ['oogstmachines', 'uur over het oogsten van een akker'], ['vulmachines', 'minuten over het vullen van de flessen']]);
        return { soort: 'getal', sub: 'omgekeerd', tekst: `${w} ${sit[0]} doen ${h} ${sit[1]}. Hoelang doen ${w2} ${sit[0]} erover?`, w, h, w2, sit, antwoord: num(P / w2, 1), toon: d1(P / w2, 1) };
      }
      const soort = pick(['evenredig', 'omgekeerd evenredig', 'geen van beide']);
      const xs = pick([[1, 2, 4, 8], [2, 4, 6, 12], [3, 6, 9, 18], [5, 10, 20, 40]]);
      const c = soort === 'omgekeerd evenredig' ? pick([72, 120, 144, 360]) : pick([2, 3, 4, 5]);
      const ys = xs.map((x) => (soort === 'evenredig' ? x * c : soort === 'omgekeerd evenredig' ? c / x : x + c + 1));
      return { soort: 'keuze', tekst: 'Is dit evenredig, omgekeerd evenredig of geen van beide?', vis: vt(xs.map((x, i) => ({ boven: String(x), onder: d1(ys[i]) })), [], { breed: 90 }),
        opties: ['evenredig', 'omgekeerd evenredig', 'geen van beide'], antwoord: soort, toon: soort, xs, ys, c,
        uitleg: soort === 'evenredig' ? `Boven keer 2, onder ook keer 2: evenredig (onder steeds ${c} keer zo groot).` : soort === 'omgekeerd evenredig' ? `Boven keer 2, onder gedeeld door 2. Het product is steeds ${c}: omgekeerd evenredig.` : 'Boven keer 2, maar onder niet keer 2 en niet gedeeld door 2. Het product is ook niet steeds gelijk: geen van beide.' };
    },
    controleer(v, invoer) {
      if (v.soort === 'keuze') return keuzeCheck(v, invoer);
      const p = parseInput(invoer);
      if (!p) return { leeg: true };
      if (same(p.value, v.antwoord)) return { goed: true };
      if (v.sub === 'omgekeerd' && same(p.value, num(v.h * v.w2 / v.w, 2))) return { goed: false, fout: 'richting', uitleg: 'Meer werkers zijn juist sneller klaar. Dit is omgekeerd evenredig: reken eerst het product uit.' };
      return { goed: false, fout: 'anders', uitleg: v.sub === 'even' ? 'Maak een verhoudingstabel: reken eerst uit wat ze in 1 uur verdient.' : 'Reken het product uit en deel door het nieuwe aantal.' };
    },
    uitwerking(v) {
      if (v.soort === 'keuze') return { vis: v.vis, stappen: [v.uitleg] };
      if (v.sub === 'even') return { vis: vt([{ boven: `${v.u} uur`, onder: `€${d1(v.e)}` }, { boven: '1 uur', onder: { t: `€${d1(v.e / v.u)}`, nieuw: true } }, { boven: `${v.t} uur`, onder: { t: `€${v.toon}`, nieuw: true } }],
        [{ van: 0, naar: 1, tekst: `: ${v.u}`, kant: 'boven' }, { van: 1, naar: 2, tekst: `· ${v.t}`, kant: 'boven' }, { van: 0, naar: 1, tekst: `: ${v.u}`, kant: 'onder' }, { van: 1, naar: 2, tekst: `· ${v.t}`, kant: 'onder' }]),
        stappen: ['Evenredig: maak een verhoudingstabel.', `In 1 uur verdient ze €${d1(v.e)} : ${v.u} = €${d1(v.e / v.u)}.`, `In ${v.t} uur: €${d1(v.e / v.u)} · ${v.t} = €${v.toon}.`] };
      const P = v.w * v.h;
      return { vis: { type: 'titel', items: [{ groot: `${v.w} · ${v.h} = ${P}`, klein: 'het product: de hele klus' }, { groot: `${P} : ${v.w2} = ${v.toon}`, klein: `met ${v.w2} ${v.sit[0]}` }] },
        stappen: [`Omgekeerd evenredig: het product blijft gelijk. ${v.w} · ${v.h} = ${P}.`, `${P} : ${v.w2} = ${v.toon}.`, `${v.w2} ${v.sit[0]} doen er ${v.toon} over.`] };
    }
  };

  GAMES.prijstabel = {
    titel: 'Prijzenpiraat', icoon: '🏷️', leerdoel: 'Verhoudingstabel',
    uitleg: { titel: 'Prijzen berekenen met een verhoudingstabel', stappen: ['Zet wat je weet linksboven: 4 komkommers, met €3,60 eronder.', 'Bedenk een handige tussenstap, bijvoorbeeld 2 komkommers: boven en onder delen door 2.', 'Dan boven en onder keer 3: 6 komkommers kosten €5,40.'],
      valkuil: 'Het gaat over geld: schrijf 1,8 als €1,80.' },
    vraag() {
      const ding = pick(['komkommers', 'pennen', 'appels', 'kiwi’s', 'schriften', 'broodjes']);
      const x = pick([1, 1, 2]); const g = pick([2, 3, 4, 5]); let m; do { m = randInt(2, 9); } while (m === g);
      const q = randInt(8, 60) * 5 * (x === 1 ? 1 : 2);
      return { soort: 'getal', tekst: `${x * g} ${ding} kosten ${euro(q * g)}. Hoeveel betaal je voor ${x * m} ${ding}?`, ding, x, g, m, q, antwoord: { digits: BigInt(q * m), scale: 2 }, toon: fmt({ digits: BigInt(q * m), scale: 2 }, 2) };
    },
    controleer(v, invoer) {
      const p = parseInput(invoer);
      if (!p) return { leeg: true };
      const goed = same(p.value, v.antwoord);
      if (goed && p.decimals !== 2) return { goed: false, fout: 'nul', uitleg: `Het gaat over geld: schrijf €${v.toon}.` };
      if (goed) return { goed: true };
      return { goed: false, fout: 'tabel', uitleg: `Neem een tussenstap: eerst ${v.x} ${v.x === 1 ? v.ding.replace(/s$|’s$/, '') : v.ding} (delen door ${v.g}), daarna keer ${v.m}.` };
    },
    uitwerking(v) {
      return { vis: vt([{ boven: `${v.x * v.g} ${v.ding}`, onder: euro(v.q * v.g) }, { boven: `${v.x}`, onder: { t: euro(v.q), nieuw: true } }, { boven: `${v.x * v.m} ${v.ding}`, onder: { t: euro(v.q * v.m), nieuw: true } }],
        [{ van: 0, naar: 1, tekst: `: ${v.g}`, kant: 'boven' }, { van: 1, naar: 2, tekst: `· ${v.m}`, kant: 'boven' }, { van: 0, naar: 1, tekst: `: ${v.g}`, kant: 'onder' }, { van: 1, naar: 2, tekst: `· ${v.m}`, kant: 'onder' }], { breed: 150 }),
        stappen: [`Tussenstap: ${v.x} kost ${euro(v.q * v.g)} : ${v.g} = ${euro(v.q)}.`, `Daarna keer ${v.m}: ${euro(v.q)} · ${v.m} = ${euro(v.q * v.m)}.`, `${v.x * v.m} ${v.ding} kosten ${euro(v.q * v.m)}.`] };
    }
  };

  const WEL_NIET = [['het aantal broodjes', 'de prijs', true], ['het aantal broodjes', 'de afbaktijd in de oven', false], ['het aantal personen', 'de hoeveelheid macaroni', true], ['de hoeveelheid macaroni', 'de kooktijd', false],
    ['het aantal liter benzine', 'de prijs', true], ['je leeftijd', 'je lengte', false], ['het aantal bioscoopkaartjes', 'de prijs', true], ['het aantal spelers', 'de speelduur van een voetbalwedstrijd', false], ['het aantal personen', 'de hoeveelheid rijst', true], ['de hoeveelheid rijst', 'de kooktijd', false]];
  GAMES.voordeligst = {
    titel: 'Slimme shopper', icoon: '🛒', leerdoel: 'Prijzen vergelijken',
    uitleg: { titel: 'Prijzen vergelijken en verhouding of niet', stappen: ['Je kunt prijzen alleen eerlijk vergelijken als je ze omrekent naar dezelfde hoeveelheid, bijvoorbeeld 10 stuks.', 'Maak per artikel een verhoudingstabel met twee kolommen.', 'Er is een verhouding als bij twee keer zoveel ook twee keer zoveel hoort. De afbaktijd van 6 broodjes is niet twee keer zo lang: geen verhouding.'],
      valkuil: 'De goedkoopste pot is niet altijd het voordeligst.' },
    vraag() {
      if (Math.random() < 0.35) {
        const [a, b, wel] = pick(WEL_NIET);
        return { soort: 'keuze', tekst: `Is er een verhouding tussen ${a} en ${b}?`, opties: ['wel een verhouding', 'geen verhouding'], antwoord: wel ? 'wel een verhouding' : 'geen verhouding', toon: wel ? 'wel een verhouding' : 'geen verhouding',
          uitleg: wel ? `Bij twee keer zoveel hoort ook twee keer zo veel: er is een verhouding tussen ${a} en ${b}.` : `Bij twee keer zoveel wordt ${b} niet twee keer zo groot: geen verhouding.` };
      }
      const winkels = shuffle(['Van Gorp', 'Van Leeuwen', 'Smits', 'De Vries']).slice(0, 3);
      let per; do { per = winkels.map(() => randInt(90, 130)); } while (new Set(per).size < 3);
      const aantallen = shuffle([50, 60, 70, 80, 100, 120]).slice(0, 3);
      const aanbod = winkels.map((w, i) => ({ w, n: aantallen[i], prijs: per[i] * aantallen[i] / 10, per10: per[i] }));
      const best = aanbod.reduce((a, b) => (b.per10 < a.per10 ? b : a));
      return { soort: 'keuze', sub: 'prijs', tekst: 'Bij welke drogisterij zijn de vitaminetabletten in verhouding het voordeligst?', vis: { type: 'titel', items: aanbod.map((a) => ({ groot: euro(a.prijs), klein: `${a.w}: pot van ${a.n} stuks` })) },
        opties: aanbod.map((a) => a.w), antwoord: best.w, toon: best.w, aanbod, uitleg: 'Reken alle prijzen om naar dezelfde hoeveelheid, bijvoorbeeld 10 tabletten.' };
    },
    controleer: keuzeCheck,
    uitwerking(v) {
      if (!v.sub) return { vis: null, stappen: [v.uitleg] };
      return { vis: { type: 'titel', items: v.aanbod.map((a) => ({ groot: euro(a.per10), klein: `${a.w}: 10 tabletten` })) },
        stappen: ['Reken om naar 10 tabletten: deel de prijs door het aantal tientallen.', ...v.aanbod.map((a) => `${a.w}: ${euro(a.prijs)} : ${a.n / 10} = ${euro(a.per10)} per 10 tabletten`), `Bij ${v.toon} zijn de tabletten in verhouding het voordeligst.`] };
    }
  };

  // expertlevels §4.4 en §4.5
  GAMES.expert44hv = expert('Expertlevel 4.4', ['Puzzels met procenten.', 'Schrijf op wat het geheel is (100%) en wat het deel is.', 'Rekenmachine mag.'], () => {
    const soort = pick(['nieuweprijs', 'julia', 'land', 'onvoldoende']);
    if (soort === 'nieuweprijs') { const p = pick([15, 20, 25, 30, 35]); let c; do { c = randInt(1999, 8999); } while ((c * p) % 100 === 0); const k = Math.round(c * p / 100); const nieuw = c - k;
      return { soort: 'getal', tekst: `Een spel kost ${euro(c)}. Je krijgt ${p}% korting. Wat is de nieuwe prijs?`, antwoord: { digits: BigInt(nieuw), scale: 2 }, toon: fmt({ digits: BigInt(nieuw), scale: 2 }, 2), uitleg: `Korting: ${pct(p)} · ${fmt({ digits: BigInt(c), scale: 2 }, 2)} ≈ ${euro(k)}. Nieuwe prijs: ${euro(c)} − ${euro(k)} = ${euro(nieuw)}.` }; }
    if (soort === 'julia') { const p1 = pick([40, 45, 50, 55, 60, 65]); const h1 = 20 * p1 / 100; const r = randInt(1, 5); const h2 = h1 + r;
      return { soort: 'getal', tekst: `Julia neemt strafworpen. Van 20 pogingen gooit ze ${p1}% raak. Na vijf pogingen meer is haar scoringspercentage ${h2 * 4}%. Hoeveel van de laatste vijf pogingen waren raak?`, antwoord: dec(String(r)), toon: String(r), uitleg: `Eerst ${p1}% van 20 = ${h1} raak. Daarna ${h2 * 4}% van 25 = ${h2} raak. ${h2} − ${h1} = ${r}.` }; }
    if (soort === 'land') { const w = pick([70.8, 71.2, 69.5]); const ans = Math.round(510 * (100 - w) * 10) / 1000;
      return { soort: 'getal', tekst: `De aarde heeft een oppervlakte van 510 miljoen km². ${d1(w)}% bestaat uit water. Hoeveel miljoen km² is land?`, antwoord: num(ans, 3), toon: d1(ans, 3), uitleg: `Land is ${d1(100 - w)}% van 510 miljoen km²: ${d1((100 - w) / 100, 3)} · 510 = ${d1(ans, 3)} miljoen km².` }; }
    const g = randInt(24, 32); const o = randInt(2, 4); const ans = rond1(o, g);
    return { soort: 'getal', tekst: `Bij een toets kregen ${o} van de ${g} leerlingen een onvoldoende. Hoeveel procent is dat? Rond af op één decimaal.`, antwoord: num(ans, 1), toon: fmt(num(ans, 1), 1), uitleg: `${o} : ${g} · 100% ≈ ${fmt(num(ans, 1), 1)}%.` };
  });
  GAMES.expert45hv = expert('Expertlevel 4.5', ['Puzzels met verhoudingen.', 'Bij a : b : c tel je de delen op: dat is het totaal aantal delen.', 'Bij omgekeerd evenredig blijft het product gelijk.'], () => {
    const soort = pick(['fruit', 'kiwi', 'machines']);
    if (soort === 'fruit') { const [a, b, c] = pick([[6, 2, 1], [5, 3, 2], [4, 3, 1], [3, 2, 1]]); const S = a + b + c; const k = randInt(2, 8);
      return { soort: 'getal', tekst: `Op een fruitschaal liggen appels, peren en bananen in de verhouding ${a} : ${b} : ${c}. Er zijn ${S * k} vruchten. Hoeveel appels liggen er?`, antwoord: dec(String(a * k)), toon: String(a * k), uitleg: `${a} + ${b} + ${c} = ${S} delen. ${S * k} : ${S} = ${k} vruchten per deel. Appels: ${a} · ${k} = ${a * k}.` }; }
    if (soort === 'kiwi') { const [a, b, c] = pick([[5, 3, 1], [6, 4, 1], [7, 3, 2]]); const k = randInt(2, 5); const d = (a - b) * k;
      return { soort: 'getal', tekst: `Appels, peren en kiwi’s liggen in de verhouding ${a} : ${b} : ${c}. Er liggen ${d} appels meer dan peren. Hoeveel kiwi’s liggen er?`, antwoord: dec(String(c * k)), toon: String(c * k), uitleg: `Het verschil is ${a} − ${b} = ${a - b} delen = ${d} vruchten, dus 1 deel = ${k}. Kiwi’s: ${c} · ${k} = ${c * k}.` }; }
    const m = pick([4, 6]); const t = pick([24, 30, 36]); const P = m * t; const t2 = pick([P / 12, P / 8, P / 3].filter((x) => Number.isInteger(x) && x !== t));
    return { soort: 'getal', tekst: `Met ${m} vulmachines duurt het vullen van de flessen ${t} minuten. Het vullen duurt nu ${t2} minuten. Hoeveel vulmachines worden er gebruikt?`, antwoord: dec(String(P / t2)), toon: String(P / t2), uitleg: `Omgekeerd evenredig: ${m} · ${t} = ${P}. ${P} : ${t2} = ${P / t2} machines.` };
  });
  GAMES.expert44mh = expert('Expertlevel 4.4', ['Lastigere verhoudingen.', 'Reken om naar dezelfde hoeveelheid voordat je vergelijkt.', 'Gebruik een verhoudingstabel met een tussenstap.'], () => {
    const soort = pick(['recept', 'tussen', 'gram']);
    if (soort === 'recept') { const p = pick([4, 6]); const r = pick([240, 320, 360]); const p2 = pick([3, 5, 7, 10].filter((x) => (r * x) % p === 0));
      return { soort: 'getal', tekst: `Op een pak rijst staat: voor ${p} personen ${r} gram rijst. Hoeveel gram rijst heb je nodig voor ${p2} personen?`, antwoord: dec(String(r * p2 / p)), toon: String(r * p2 / p), uitleg: `1 persoon: ${r} : ${p} = ${r / p} gram. ${p2} personen: ${r / p} · ${p2} = ${r * p2 / p} gram.` }; }
    if (soort === 'tussen') { const q = randInt(30, 90) * 2; const n = pick([3, 4, 6]); const n2 = pick([5, 7, 9, 10].filter((x) => x !== n));
      return { soort: 'getal', tekst: `${n} kiwi’s kosten ${euro(q * n)}. Hoeveel kosten ${n2} kiwi’s?`, antwoord: { digits: BigInt(q * n2), scale: 2 }, toon: fmt({ digits: BigInt(q * n2), scale: 2 }, 2), uitleg: `1 kiwi: ${euro(q * n)} : ${n} = ${euro(q)}. ${n2} kiwi’s: ${euro(q)} · ${n2} = ${euro(q * n2)}.` }; }
    const a = pick([250, 400, 500]); const b = pick([750, 1000]); const pa = randInt(12, 25) * 10; const pb = Math.round(pa * b / a / 10) * 10 + pick([-30, 30]);
    const ca = pa * 100 / a; const cb = pb * 100 / b; const ans = ca < cb ? `${a} gram` : `${b} gram`;
    return { soort: 'keuze', tekst: `Een zak van ${a} gram kost ${euro(pa)}, een zak van ${b} gram kost ${euro(pb)}. Welke zak is in verhouding het voordeligst?`, opties: [`${a} gram`, `${b} gram`], antwoord: ans, toon: ans, uitleg: `Reken om naar 100 gram: ${euro(Math.round(ca))} tegen ${euro(Math.round(cb))}. De zak van ${ans} is voordeliger.`, controleer: keuzeCheck };
  });
  GAMES.expert45mh = expert('Expertlevel 4.5', ['Lastigere procentsommen.', 'Gebruik een verhoudingstabel met 100% linksboven.', 'Let op: 150% meer is iets anders dan 150%.'], () => {
    const soort = pick(['meer', 'nietbezet', 'nieuweprijs']);
    if (soort === 'meer') { const n = randInt(12, 40) * 20; const p = pick([50, 150, 25, 75]);
      return { soort: 'getal', tekst: `Een webwinkel had ${n} bestellingen per week. Een jaar later was dat ${p}% meer. Hoeveel bestellingen méér waren dat per week?`, antwoord: dec(String(n * p / 100)), toon: String(n * p / 100), uitleg: `${p}% van ${n}: ${n} : 100 · ${p} = ${n * p / 100}.` }; }
    if (soort === 'nietbezet') { const n = randInt(5000, 9000); const p = pick([2, 3, 4, 6]); const niet = Math.round(n * p / 100);
      return { soort: 'getal', tekst: `Een stadion heeft ${nr(n)} zitplaatsen. Bij een wedstrijd is ${p}% van de plaatsen niet bezet. Hoeveel plaatsen zijn er wél bezet?`, antwoord: dec(String(n - niet)), toon: nr(n - niet), uitleg: `Niet bezet: ${n} : 100 · ${p} ≈ ${niet}. Bezet: ${nr(n)} − ${niet} = ${nr(n - niet)}.` }; }
    const p = pick([20, 25, 35]); let c; do { c = randInt(1999, 7999); } while ((c * p) % 100 === 0); const k = Math.round(c * p / 100);
    return { soort: 'getal', tekst: `Een horloge kost ${euro(c)}. Je krijgt ${p}% korting. Hoeveel betaal je nog?`, antwoord: { digits: BigInt(c - k), scale: 2 }, toon: fmt({ digits: BigInt(c - k), scale: 2 }, 2), uitleg: `Korting: ${fmt({ digits: BigInt(c), scale: 2 }, 2)} : 100 · ${p} ≈ ${euro(k)}. Je betaalt ${euro(c)} − ${euro(k)} = ${euro(c - k)}.` };
  });


  // ---------- uitlegfilms §4.4 en §4.5 ----------
  GAMES.procentvan.film = [
    { kop: 'Theorie A · Percentages', vis: { type: 'titel', items: [{ groot: '26 van de 100', klein: '= 26%' }, { groot: '80 van de 400', klein: '= 20 van de 100 = 20%' }] }, regels: [
      { t: 'In een figuur zijn 26 van de 100 vierkantjes blauw. Je zegt: 26 procent is blauw. In plaats van 26 procent schrijf je 26%.' },
      { t: 'In een andere figuur zijn 80 van de 400 vierkantjes groen. 80 van de 400 komt op hetzelfde neer als 20 van de 100. Dus 20% is groen.' }] },
    { kop: '42% van 580', vis: { type: 'titel', items: [{ groot: '42% = 0,42', klein: 'het 42/100 deel' }, { groot: '0,42 · 580', klein: 'vermenigvuldig' }, { groot: '= 243,6', klein: 'het antwoord' }] }, regels: [
      { t: '42% van een getal is het 42/100 deel ervan.' },
      { t: 'In plaats van 42/100 kun je ook 0,42 schrijven.' },
      { t: 'Dus 42% van 580 is 0,42 · 580 = 243,6.' }] },
    { kop: 'Geld: rond af op centen', vis: { type: 'titel', items: [{ groot: '0,08 · 5,65', klein: '8% van €5,65' }, { groot: '= 0,452' }, { groot: '≈ €0,45', klein: '≈ is ongeveer gelijk aan' }] }, regels: [
      { t: 'Je berekent 8% van €5,65 met 0,08 · 5,65 = 0,452.' },
      { t: 'Geldbedragen rond je af op twee decimalen.' },
      { t: 'Het antwoord is €0,45. Aan het teken ≈ zie je dat er is afgerond.' }] },
    { kop: 'Voorbeeld · Korting', vis: { type: 'titel', items: [{ groot: '15% van €49,95' }, { groot: '0,15 · 49,95', klein: '= 7,4925' }, { groot: '≈ €7,49', klein: 'korting' }] }, regels: [
      { t: 'Bij Jeans World krijg je 15% korting. Esther koopt een spijkerbroek van €49,95.' },
      { t: 'Korting = 0,15 · 49,95 = 7,4925.' },
      { t: 'Afgerond op centen: ongeveer €7,49 korting.' }] }
  ];
  GAMES.procentberekenen.film = [
    { kop: 'Theorie B · Percentages berekenen', vis: { type: 'titel', items: [{ groot: '26 leerlingen', klein: 'is 100%' }, { groot: '1 leerling', klein: 'is 1/26 · 100%' }, { groot: '18 leerlingen', klein: 'is 18/26 · 100%' }] }, regels: [
      { t: 'In een klas zitten 26 leerlingen. 18 van hen hebben een voldoende. Hoeveel procent is dat?' },
      { t: '26 leerlingen is 100%. 1 leerling is dan 1/26 · 100%.' },
      { t: '18 leerlingen is 18/26 · 100%.' }] },
    { kop: 'Afspraak', vis: { type: 'titel', items: [{ groot: '18 : 26 · 100', klein: 'op de rekenmachine' }, { groot: '= 69,23…%' }, { groot: '≈ 69,2%', klein: 'op één decimaal' }] }, regels: [
      { t: 'Tik in: 18 gedeeld door 26 keer 100. Je krijgt 69,23…' },
      { t: 'Afspraak: rond procenten af op één decimaal.' },
      { t: 'Het percentage is dus ongeveer 69,2%.' }] },
    { kop: 'Let op het verschil', vis: { type: 'regel', regels: [{ kop: '26% ván 105', tekst: '0,26 · 105 = 27,3' }, { kop: '26 van 105', tekst: '26 : 105 · 100% ≈ 24,8%' }] }, regels: [
      { t: 'Lees goed wat er gevraagd wordt. 26% ván 105 is 27,3.' },
      { t: 'Maar hoeveel procent 26 van 105 is, bereken je met 26 : 105 · 100%: ongeveer 24,8%.' }] }
  ];
  GAMES.verhouding.film = [
    { kop: 'Theorie A · Verhouding en verhoudingstabel', vis: vt([{ boven: '5', onder: '3' }, { boven: '20', onder: '12' }, { boven: { t: '35', s: 1 }, onder: { t: '21', s: 1 }, markeer: true }, { boven: '70', onder: '42' }, { boven: '10', onder: '6' }],
      [{ van: 0, naar: 2, tekst: '· 7', kant: 'boven', s: 1 }, { van: 0, naar: 2, tekst: '· 7', kant: 'onder', s: 1 }], { rijen: ['leerlingen', 'zakken chips'], breed: 80 }), regels: [
      { t: 'Voor vijf leerlingen zijn drie zakken chips nodig. Iedere leerling krijgt evenveel.' },
      { t: 'Vermenigvuldig je in de bovenste rij met een getal, dan vermenigvuldig je in de onderste rij met hetzelfde getal.' },
      { t: 'Je mag ook boven en onder door hetzelfde getal delen.' },
      { t: 'De verhouding 35 : 21 is gelijk aan de verhouding 5 : 3. Je spreekt uit: vijf staat tot drie.' }] },
    { kop: 'Afspraak · Vereenvoudigen', vis: { type: 'titel', items: [{ groot: '72 : 64' }, { groot: ': 8', klein: 'beide delen door 8' }, { groot: '9 : 8', klein: 'zo eenvoudig mogelijk' }] }, regels: [
      { t: 'Afspraak: vereenvoudig verhoudingen zo ver mogelijk.' },
      { t: 'De verhouding tussen 72 en 64: beide zijn deelbaar door 8.' },
      { t: 'Dus 72 : 64 = 9 : 8.' }] }
  ];
  GAMES.evenredig.film = [
    { kop: 'Theorie B · Evenredig', vis: vt([1, 2, 3, 6, 8, 12].map((u) => ({ boven: String(u), onder: String(u * 5) })), [{ van: 0, naar: 1, tekst: '· 2', kant: 'boven', s: 1 }, { van: 0, naar: 1, tekst: '· 2', kant: 'onder', s: 1 }], { rijen: ['tijd in uren', 'bedrag in euro’s'], breed: 70 }), regels: [
      { t: 'Eline heeft een vakantiebaantje. In 8 uur verdient ze 40 euro.' },
      { t: 'Vermenigvuldig je het aantal uren met 2, dan wordt het bedrag ook met 2 vermenigvuldigd.' },
      { t: 'Het bedrag is evenredig met het aantal uren. Er hoort een verhoudingstabel bij.' },
      { t: 'De grafiek is een rechte lijn door het punt nul, nul.' }] },
    { kop: 'Theorie C · Omgekeerd evenredig', vis: vt([[4, 20], [2, 40], [8, 10], [10, 8], [5, 16], [1, 80]].map(([g, u]) => ({ boven: String(g), onder: String(u) })), [{ van: 0, naar: 2, tekst: '· 2', kant: 'boven', s: 1 }, { van: 0, naar: 2, tekst: ': 2', kant: 'onder', s: 1 }], { rijen: ['glazenwassers', 'aantal uren'], breed: 70, som: 'product steeds 4 · 20 = 80', somStap: 2 }), regels: [
      { t: 'Vier glazenwassers doen twintig uur over de ramen van een kantoor. Dat is een klus van 4 · 20 = 80 uur.' },
      { t: 'Twee keer zoveel glazenwassers: de klus duurt twee keer zo kort. 8 glazenwassers doen er 80 : 8 = 10 uur over.' },
      { t: 'Het aantal uren is omgekeerd evenredig met het aantal glazenwassers. Het product is telkens hetzelfde: 80.' }] },
    { kop: 'Voorbeeld · Oogstmachines', vis: { type: 'titel', items: [{ groot: '3 · 8 = 24', klein: 'uur werk in totaal' }, { groot: '24 : 4 = 6', klein: 'uur met 4 machines' }] }, regels: [
      { t: 'Drie oogstmachines doen acht uur over het oogsten van een akker. Hoelang doen vier machines erover?' },
      { t: 'Bedenk dat voor het oogsten in totaal 3 · 8 = 24 uur nodig is.' },
      { t: 'Vier oogstmachines doen er 24 : 4 = 6 uur over.', stap: 1 }] }
  ];
  GAMES.prijstabel.film = [
    { kop: 'Theorie F · Verhoudingstabel', vis: { type: 'regel', regels: [{ kop: 'boven en onder delen', tekst: 'door hetzelfde getal' }, { kop: 'boven en onder vermenigvuldigen', tekst: 'met hetzelfde getal' }] }, regels: [
      { t: 'Met een verhoudingstabel kun je prijzen berekenen.' },
      { t: 'In een verhoudingstabel kun je boven en onder door hetzelfde getal delen, of met hetzelfde getal vermenigvuldigen.' }] },
    { kop: 'Voorbeeld · Prijs berekenen', vis: vt([{ boven: '4 komkommers', onder: '€3,60' }, { boven: { t: '2 komkommers', s: 1 }, onder: { t: '€1,80', s: 3, nieuw: true } }, { boven: { t: '6 komkommers', s: 1 }, onder: { t: '€5,40', s: 4, nieuw: true } }],
      [{ van: 0, naar: 1, tekst: ': 2', kant: 'boven', s: 2 }, { van: 1, naar: 2, tekst: '· 3', kant: 'boven', s: 2 }, { van: 0, naar: 1, tekst: ': 2', kant: 'onder', s: 2 }, { van: 1, naar: 2, tekst: '· 3', kant: 'onder', s: 2 }], { breed: 150 }), regels: [
      { t: '4 komkommers kosten €3,60. Zet 4 komkommers linksboven in de tabel en €3,60 eronder.' },
      { t: 'Je wilt weten wat 6 komkommers kosten. Bedenk een handige tussenstap: 2 komkommers.' },
      { t: 'Je moet eerst delen door 2 en daarna vermenigvuldigen met 3. Zet dat met bogen bij de tabel.' },
      { t: '2 komkommers kosten €3,60 : 2 = €1,80. Het gaat over geld, dus schrijf 1,8 als 1,80.' },
      { t: '6 komkommers kosten €1,80 · 3 = €5,40.' }] }
  ];
  GAMES.voordeligst.film = [
    { kop: 'Theorie G · Prijzen vergelijken', vis: { type: 'titel', items: [{ groot: '€1,05', klein: 'Van Gorp: 100 voor €10,50' }, { groot: '€1,10', klein: 'Van Leeuwen: 70 voor €7,70' }, { groot: '€1,00', klein: 'Smits: 80 voor €8,00' }] }, regels: [
      { t: 'Soms zoek je het voordeligste artikel. Je kunt prijzen alleen eerlijk vergelijken als je ze omrekent naar dezelfde hoeveelheid.' },
      { t: 'Reken alle potten vitamine C om naar 10 tabletten.' },
      { t: 'Van Gorp €1,05, Van Leeuwen €1,10, Smits €1,00. Bij Smits zijn de tabletten in verhouding het voordeligst.', stap: 2 }] },
    { kop: 'Theorie H · Verhouding of niet', vis: { type: 'regel', regels: [{ kop: '3 broodjes €1,80 · 6 broodjes €3,60', tekst: 'wel een verhouding' }, { kop: '3 broodjes 8 minuten · 6 broodjes 8 minuten', tekst: 'geen verhouding' }] }, regels: [
      { t: 'Voor 3 broodjes betaal je €1,80. Voor 6 broodjes betaal je twee keer zoveel: er is een verhouding.' },
      { t: 'Het afbakken van 3 broodjes duurt 8 minuten. Het afbakken van 6 broodjes duurt ook 8 minuten.' },
      { t: 'Er is geen verhouding tussen het aantal broodjes en de afbaktijd.' }] }
  ];
  GAMES.procenttabel.film = [
    { kop: 'Theorie I · Rekenen met procenten', vis: { type: 'titel', items: [{ groot: 'cent', klein: 'betekent 100' }, { groot: 'procent', klein: 'betekent van de 100' }, { groot: '%', klein: 'het teken' }] }, regels: [
      { t: 'In procent zit het woord cent. Cent betekent 100 en procent betekent van de 100.' },
      { t: 'Bij het rekenen met procenten gebruik je een verhoudingstabel.' },
      { t: 'Sommige berekeningen kun je niet in één keer maken. Je gebruikt dan een tussenstap.' }] },
    { kop: 'Voorbeeld · 43% van 365 leerlingen', vis: vt([{ boven: '100%', onder: '365 leerlingen' }, { boven: { t: '1%', s: 1 }, onder: '' }, { boven: { t: '43%', s: 1 }, onder: { t: '157', s: 4, nieuw: true } }],
      [{ van: 0, naar: 1, tekst: ': 100', kant: 'boven', s: 2 }, { van: 1, naar: 2, tekst: '· 43', kant: 'boven', s: 2 }, { van: 0, naar: 1, tekst: ': 100', kant: 'onder', s: 2 }, { van: 1, naar: 2, tekst: '· 43', kant: 'onder', s: 2 }], { breed: 150, som: '365 : 100 · 43 = 156,95', somStap: 3 }), regels: [
      { t: 'In de brugklas zitten 365 leerlingen. 43% kiest voor keuze-uur creatief. Zet 100% linksboven en 365 leerlingen eronder.' },
      { t: 'Je kunt niet in één keer van 100% naar 43%. Daarom ga je eerst naar 1%.' },
      { t: 'Van 100% naar 1% is delen door 100. Van 1% naar 43% is vermenigvuldigen met 43.' },
      { t: 'Onderin krijg je de berekening 365 : 100 · 43 = 156,95.' },
      { t: 'Het gaat om leerlingen: 157 leerlingen kiezen voor creatief.' }] }
  ];
  GAMES.percentagetabel.film = [
    { kop: 'Theorie J · Percentage berekenen', vis: vt([{ boven: '100%', onder: '63 zitplaatsen' }, { boven: '', onder: { t: '1 zitplaats', s: 1 } }, { boven: { t: '93,7%', s: 4, nieuw: true }, onder: { t: '59 zitplaatsen', s: 1 } }],
      [{ van: 0, naar: 1, tekst: ': 63', kant: 'onder', s: 2 }, { van: 1, naar: 2, tekst: '· 59', kant: 'onder', s: 2 }], { breed: 160, som: '100 : 63 · 59 = 93,65…', somStap: 3 }), regels: [
      { t: 'Een bus heeft 63 zitplaatsen. 59 zijn bezet. Welk percentage is bezet? Zet 100% linksboven en 63 zitplaatsen eronder.' },
      { t: 'Je kunt niet in één keer van 63 naar 59 zitplaatsen. Ga eerst naar 1 zitplaats.' },
      { t: 'Van 63 naar 1 is delen door 63. Van 1 naar 59 is vermenigvuldigen met 59.' },
      { t: 'Bovenin krijg je de berekening 100 : 63 · 59 = 93,65…' },
      { t: 'Procenten rond je af op één decimaal: 93,7% van de zitplaatsen is bezet.' }] }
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
        // Varianten binnen één tiende (of honderdste), zodat elk getal ertussen echt die decimalen heeft
        const d = pick([2, 2, 3]); const unit = 10 ** (d - 1);
        let basis = randInt(10, 95) * unit; if (basis % (unit * 10) === 0) basis += unit; const i = pick([0, 0, randInt(1, 6)]); const j = pick([10, 10, randInt(i + 3, 10)]);
        const lo = { digits: BigInt(basis + i), scale: d }; const hi = { digits: BigInt(basis + j), scale: d };
        const count = j - i - 1; const naam = d === 2 ? 'twee' : 'drie';
        const eerste = { digits: BigInt(basis + i + 1), scale: d }; const laatste = { digits: BigInt(basis + j - 1), scale: d };
        return { soort: 'getal', sub: `tussen-${d}-${i}-${j}`, tekst: `Hoeveel getallen met ${naam} decimalen liggen er tussen ${fmt(lo)} en ${fmt(hi)}? (${fmt(lo)} en ${fmt(hi)} tellen niet mee.)`, antwoord: dec(String(count)), toon: String(count),
          uitleg: `Schrijf beide getallen met ${naam} decimalen: ${fmt(lo, d)} en ${fmt(hi, d)}. Daartussen zitten ${fmt(eerste, d)}, … tot en met ${fmt(laatste, d)}: dat zijn er ${count}.`,
          controleer: (v, inv) => getalCheck(v, inv, [[dec(String(count + 1)), 'grens', 'Bijna: let op, de getallen zelf tellen niet mee.'], [dec(String(count + 2)), 'grens', 'Bijna: let op, de getallen zelf tellen niet mee.']]) };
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

  // ---------- Derde minigame per wereld: elke wereld heeft drie basisrondes + een expertlevel ----------
  const geldD = (cents) => ({ digits: BigInt(cents), scale: 2 });
  const geldCheck = (v, invoer, extra) => {
    const p = parseInput(invoer);
    if (!p) return { leeg: true };
    const goed = same(p.value, v.antwoord);
    if (goed && p.decimals !== 2) return { goed: false, fout: 'nul', uitleg: `Het bedrag klopt, maar een geldbedrag schrijf je met twee decimalen: €${v.toon}.` };
    if (goed) return { goed: true };
    return extra(p) || { goed: false, fout: 'anders', uitleg: v.hint };
  };

  // §4.3 havo/vwo: gemiddelden van grote getallen en afronden (zoals de ANWB- en Niagara-opgaven)
  GAMES.dagteller = {
    titel: 'Dagteller', icoon: '📅', leerdoel: 'Gemiddelden met grote getallen',
    uitleg: { titel: 'Gemiddeld per dag, maand of uur', stappen: ['Schrijf het grote getal eerst voluit met cijfers, of reken met het woord miljoen.', 'Deel door het aantal dagen, maanden of winkels. Een jaar heeft 365 dagen en 12 maanden.', 'Rond pas aan het eind af, op de plek die in de vraag staat.'],
      voorbeeld: '214 miljoen bezoeken per jaar = 214 000 000 : 365 = 586 301,3… ≈ 586 000 per dag (op duizendtallen)', valkuil: 'Niet tussendoor afronden en de nullen van miljoen niet vergeten.' },
    vraag() {
      const soort = pick(['dag', 'maand', 'uur']);
      if (soort === 'dag') {
        const m = randInt(120, 480) * (zwaar() ? 10 : 1); const totaal = m * 1e6;
        const [plek, naam] = pick([[3, 'duizendtallen'], [4, 'tienduizendtallen']]);
        const ans = Math.round(totaal / 365 / 10 ** plek) * 10 ** plek;
        return { soort: 'getal', sub: 'dag', tekst: `Een website had in een jaar ${fmt(dec(String(m)))} miljoen bezoeken. Hoeveel bezoeken waren dat gemiddeld per dag? Rond af op ${naam}.`, totaal, deler: 365, plek, naam, antwoord: dec(String(ans)), toon: fmt(dec(String(ans))) };
      }
      if (soort === 'maand') {
        const winkels = pick([24, 36, 48, 60, 72]); const t = randInt(30, 140); const totaal = t * 1e5;
        const ans = Math.round(totaal / winkels / 12 / 100) * 100;
        return { soort: 'getal', sub: 'maand', tekst: `De ${winkels} winkels van een keten werden in een jaar samen ${fmt({ digits: BigInt(t), scale: 1 })} miljoen keer bezocht. Hoeveel bezoeken had één winkel gemiddeld per maand? Rond af op honderdtallen.`, totaal, deler: winkels * 12, plek: 2, naam: 'honderdtallen', antwoord: dec(String(ans)), toon: fmt(dec(String(ans))) };
      }
      const perSec = pick([2500, 3000, 4500, 5000, 6000]);
      const ans = { digits: BigInt(perSec * 3600), scale: 6 };
      return { soort: 'getal', sub: 'uur', tekst: `Bij een waterval valt elke seconde ${fmt(dec(String(perSec)))} m³ water naar beneden. Hoeveel m³ is dat in een uur? Geef je antwoord in miljoen m³.`, perSec, antwoord: ans, toon: fmt(ans) };
    },
    controleer(v, invoer) {
      const p = parseInput(invoer);
      if (!p) return { leeg: true };
      if (same(p.value, v.antwoord)) return { goed: true };
      if (v.sub === 'uur') {
        if (same(p.value, dec(String(v.perSec * 3600)))) return { goed: false, fout: 'woord', uitleg: 'Dat klopt, maar geef je antwoord in miljoen m³: deel door 1 000 000.' };
        if (same(p.value, { digits: BigInt(v.perSec * 60), scale: 6 })) return { goed: false, fout: 'tijd', uitleg: 'Een uur heeft 60 · 60 = 3600 seconden, niet 60.' };
        return { goed: false, fout: 'anders', uitleg: `Reken ${fmt(dec(String(v.perSec)))} · 3600 en schrijf het antwoord in miljoenen.` };
      }
      const exact = v.totaal / v.deler;
      for (const pl of [v.plek - 1, v.plek + 1, 0]) if (pl >= 0 && same(p.value, dec(String(Math.round(exact / 10 ** pl) * 10 ** pl)))) return { goed: false, fout: 'plek', uitleg: `Je hebt op de verkeerde plek afgerond. Rond af op ${v.naam}.` };
      if (Math.abs(Number(String(fmt(p.value)).replace(/ /g, '').replace(',', '.')) * 1e6 - exact) < exact * 0.01) return { goed: false, fout: 'nullen', uitleg: 'Vergeet de nullen van miljoen niet: schrijf het aantal eerst voluit.' };
      return { goed: false, fout: 'anders', uitleg: `Deel ${fmt(dec(String(v.totaal)))} door ${v.deler} en rond af op ${v.naam}.` };
    },
    uitwerking(v) {
      if (v.sub === 'uur') return { vis: null, stappen: ['Een uur = 60 · 60 = 3600 seconden.', `${fmt(dec(String(v.perSec)))} · 3600 = ${fmt(dec(String(v.perSec * 3600)))} m³`, `Dat is ${v.toon} miljoen m³.`] };
      const exact = v.totaal / v.deler;
      return { vis: null, stappen: [`Voluit: ${fmt(dec(String(v.totaal)))}.`, `${fmt(dec(String(v.totaal)))} : ${v.deler} = ${fmt(num(exact, 1))}…`, `Afgerond op ${v.naam}: ${v.toon}.`] };
    }
  };

  // §4.4 havo/vwo en §4.5 mavo/havo: korting, nieuwe prijs, prijsverhoging en "de rest is 100%"
  GAMES.prijsjager = {
    titel: 'Prijsjager', icoon: '🏷️', leerdoel: 'Korting en nieuwe prijs',
    uitleg: { titel: 'Korting, verhoging en de rest', stappen: ['Korting: bereken eerst hoeveel euro de korting is, en trek die af van de oude prijs.', 'Verhoging: bereken het bedrag erbij en tel het op. Of reken in één keer: 8% duurder = 108%.', 'Samen is altijd 100%: wat overblijft is 100% min de andere percentages.'],
      voorbeeld: '25% korting op €48,00: korting = 0,25 · 48 = €12,00, je betaalt €36,00', valkuil: 'De korting is niet de nieuwe prijs: trek hem nog af.' },
    vraag() {
      const mh = window.OEFEN_NIVEAU === '1MH';
      const soort = pick(fase() === 0 ? ['korting', 'rest'] : ['korting', 'verhoging', 'rest', 'korting']);
      if (soort === 'rest') {
        const a = randInt(3, 9) * 5; const b = randInt(2, 8) * 5; const c = mh ? 0 : pick([0, randInt(1, 4) * 5]);
        const rest = 100 - a - b - c;
        if (rest <= 0) return this.vraag();
        const delen = c ? `${a}% op de fiets, ${b}% met de bus en ${c}% met de auto` : `${a}% op de fiets en ${b}% met de bus`;
        return { soort: 'getal', sub: 'rest', tekst: `Van de leerlingen van een school komt ${delen}. De rest loopt. Hoeveel procent loopt?`, a, b, c, antwoord: dec(String(rest)), toon: String(rest) };
      }
      const p = mh ? pick([10, 15, 20, 25, 30, 40, 50]) : pick(fase() >= 2 ? [12, 17.5, 22, 37.5, 8, 35] : [10, 15, 20, 25, 30, 35]);
      let c; do { c = randInt(mh ? 8 : 15, mh ? 90 : 160) * 100 + pick([0, 50, 95, 99, 45]); } while ((c * p) % 100 === 0 && !mh);
      const k = Math.round(c * p / 100);
      if (soort === 'verhoging') {
        const wat = pick(['Een abonnement', 'Een concertkaartje', 'Een treinkaart']);
        return { soort: 'getal', geld: true, sub: 'verhoging', tekst: `${wat} van ${euro(c)} wordt ${pc(p)}% duurder. Wat is de nieuwe prijs?`, p, c, k, antwoord: geldD(c + k), toon: fmt(geldD(c + k), 2), hint: `Bereken ${pc(p)}% van ${euro(c)} en tel dat erbij op.` };
      }
      const ding = pick(['een jas', 'een skateboard', 'een koptelefoon', 'een paar sneakers']);
      return { soort: 'getal', geld: true, sub: 'korting', tekst: `${ding[0].toUpperCase() + ding.slice(1)} kost ${euro(c)}. Je krijgt ${pc(p)}% korting. Hoeveel betaal je nog?`, p, c, k, antwoord: geldD(c - k), toon: fmt(geldD(c - k), 2), hint: `Bereken eerst de korting (${pc(p)}% van ${euro(c)}) en trek die af.` };
    },
    controleer(v, invoer) {
      if (v.sub === 'rest') {
        const p = parseInput(invoer);
        if (!p) return { leeg: true };
        if (same(p.value, v.antwoord)) return { goed: true };
        return { goed: false, fout: 'rest', uitleg: `Samen is 100%. Reken 100 − ${v.a} − ${v.b}${v.c ? ` − ${v.c}` : ''}.` };
      }
      return geldCheck(v, invoer, (p) => (same(p.value, geldD(v.k)) ? { goed: false, fout: 'stappen', uitleg: `€${fmt(geldD(v.k), 2)} is ${v.sub === 'korting' ? 'de korting' : 'het bedrag erbij'}. ${v.sub === 'korting' ? 'Trek dat nog af van' : 'Tel dat nog op bij'} de oude prijs.` } : null));
    },
    uitwerking(v) {
      if (v.sub === 'rest') return { vis: null, stappen: ['Alle leerlingen samen is 100%.', `100 − ${v.a} − ${v.b}${v.c ? ` − ${v.c}` : ''} = ${v.toon}`, `${v.toon}% loopt.`] };
      const oud = fmt(geldD(v.c), 2); const bedrag = fmt(geldD(v.k), 2);
      return { vis: vt([[ '100%', '€' + oud ], ['1%', '€' + fmt(num(v.c / 10000, 4))], [`${pc(v.p)}%`, '€' + bedrag]], [':100', `·${pc(v.p)}`]),
        stappen: [`${pc(v.p)}% van €${oud} = ${pct(v.p)} · ${oud} ≈ €${bedrag}`, v.sub === 'korting' ? `Je betaalt €${oud} − €${bedrag} = €${v.toon}.` : `Nieuwe prijs: €${oud} + €${bedrag} = €${v.toon}.`] };
    }
  };

  // §4.5 havo/vwo: omgekeerd evenredig rekenen (pompen, glazenwassers, vulmachines)
  const OMG = [['pompen', 'uur', 'een bassin te vullen'], ['glazenwassers', 'uur', 'alle ramen van de school te lappen'], ['vulmachines', 'minuten', 'alle flessen te vullen'], ['oogstmachines', 'uur', 'de akker te oogsten']];
  GAMES.omgekeerd = {
    titel: 'Pompen-puzzel', icoon: '⚙️', leerdoel: 'Omgekeerd evenredig rekenen',
    uitleg: { titel: 'Omgekeerd evenredig', stappen: ['Meer machines of mensen = sneller klaar. Twee keer zoveel = de helft van de tijd.', 'Bij omgekeerd evenredig blijft het product gelijk: aantal · tijd is steeds hetzelfde.', 'Bereken eerst dat product, en deel het door het nieuwe aantal (of de nieuwe tijd).'],
      voorbeeld: '6 pompen doen 8 uur: 6 · 8 = 48. Met 12 pompen: 48 : 12 = 4 uur', valkuil: 'Niet vermenigvuldigen zoals bij evenredig: meer pompen betekent minder tijd.' },
    vraag() {
      const [wie, eenheid, klus] = pick(OMG);
      const a = randInt(2, 8); const t = randInt(3, 12) * (eenheid === 'minuten' ? 2 : 1); const P = a * t;
      const delers = []; for (let d = 2; d <= 24; d += 1) if (P % d === 0 && d !== a) delers.push(d);
      const b = pick(delers.length ? delers : [a * 2]);
      if (fase() >= 1 && Math.random() < 0.4) {
        const t2 = P / b;
        return { soort: 'getal', sub: 'aantal', tekst: `${a} ${wie} hebben ${t} ${eenheid} nodig om ${klus}. Het moet in ${fmt(num(t2, 1))} ${eenheid}. Hoeveel ${wie} zijn er nodig?`, a, t, b, t2, P, wie, eenheid, antwoord: dec(String(b)), toon: String(b) };
      }
      const ans = num(P / b, 1);
      return { soort: 'getal', sub: 'tijd', tekst: `${a} ${wie} hebben ${t} ${eenheid} nodig om ${klus}. Hoeveel ${eenheid} hebben ${b} ${wie} nodig?`, a, t, b, P, wie, eenheid, antwoord: ans, toon: fmt(ans) };
    },
    controleer(v, invoer) {
      const p = parseInput(invoer);
      if (!p) return { leeg: true };
      if (same(p.value, v.antwoord)) return { goed: true };
      const fout = v.sub === 'tijd' ? num(v.t * v.b / v.a, 2) : num(v.a * v.t2 / v.t, 2);
      if (same(p.value, fout) || Math.abs(Number(fmt(p.value).replace(/ /g, '').replace(',', '.')) - Number(fmt(fout).replace(/ /g, '').replace(',', '.'))) < 0.01) return { goed: false, fout: 'evenredig', uitleg: `Je rekende alsof het evenredig is. Meer ${v.wie} = minder tijd: het product ${v.a} · ${v.t} = ${v.P} blijft gelijk.` };
      return { goed: false, fout: 'anders', uitleg: `Het product blijft gelijk: ${v.a} · ${v.t} = ${v.P}. Deel ${v.P} door ${v.sub === 'tijd' ? v.b : fmt(num(v.t2, 1))}.` };
    },
    uitwerking(v) {
      return { vis: vt([[`${v.a} ${v.wie}`, `${v.t} ${v.eenheid}`], [v.sub === 'tijd' ? `${v.b} ${v.wie}` : '?', v.sub === 'tijd' ? '?' : `${fmt(num(v.t2, 1))} ${v.eenheid}`]], []),
        stappen: [`Omgekeerd evenredig: aantal · tijd blijft gelijk.`, `${v.a} · ${v.t} = ${v.P}`, v.sub === 'tijd' ? `${v.P} : ${v.b} = ${v.toon} ${v.eenheid}` : `${v.P} : ${fmt(num(v.t2, 1))} = ${v.toon} ${v.wie}`] };
    }
  };

  // §4.1 mavo/havo: getallen tussen, midden en verschil (theorie B)
  GAMES.tussenstop = {
    titel: 'Tussenstop', icoon: '📍', leerdoel: 'Getallen tussen andere getallen',
    uitleg: { titel: 'Tussen, midden en verschil', stappen: ['Zet nullen achter de getallen zodat ze evenveel decimalen hebben: 5,79 en 5,80.', 'Nog een nul erachter? Dan zie je getallen ertussen: 5,791 … 5,799.', 'Het midden: tel de twee getallen op en deel door 2.'],
      voorbeeld: 'Tussen 5,79 en 5,8 ligt bijvoorbeeld 5,795', valkuil: 'Tussen 5,79 en 5,80 liggen wél getallen, je hebt alleen meer decimalen nodig.' },
    vraag() {
      const soort = pick(['tussen', 'midden', 'verschil']);
      if (soort === 'tussen') {
        const s = pick([1, 2]); const lo = randInt(10, 950) * (s === 1 ? 1 : 1); const loD = { digits: BigInt(lo), scale: s }; const hiD = { digits: BigInt(lo + 1), scale: s };
        const voorbeeld = { digits: BigInt(lo) * 10n + 5n, scale: s + 1 };
        return { soort: 'getal', sub: 'tussen', tekst: `Schrijf een getal op dat tussen ${fmt(loD)} en ${fmt(hiD)} ligt.`, loD, hiD, antwoord: voorbeeld, toon: fmt(voorbeeld) };
      }
      if (soort === 'midden') {
        const a = randInt(10, 90); const d = pick([2, 4, 6, 8]);
        const ans = { digits: BigInt(a * 10 + d * 5), scale: 2 };
        return { soort: 'getal', sub: 'midden', tekst: `Welk getal ligt precies in het midden tussen ${fmt({ digits: BigInt(a), scale: 1 })} en ${fmt({ digits: BigInt(a + d), scale: 1 })}?`, a, d, antwoord: ans, toon: fmt(ans) };
      }
      const a = randInt(400, 700); const b = a + randInt(8, 60);
      const ans = { digits: BigInt(b - a), scale: 1 };
      return { soort: 'getal', sub: 'verschil', tekst: `Op een meetlint staan pijltjes bij ${fmt({ digits: BigInt(a), scale: 1 })} cm en bij ${fmt({ digits: BigInt(b), scale: 1 })} cm. Hoeveel centimeter zit ertussen?`, a, b, antwoord: ans, toon: fmt(ans) };
    },
    controleer(v, invoer) {
      const p = parseInput(invoer);
      if (!p) return { leeg: true };
      if (v.sub === 'tussen') {
        const big = (d) => d.digits * 10n ** BigInt(8 - d.scale);
        if (big(p.value) > big(v.loD) && big(p.value) < big(v.hiD)) return { goed: true };
        return { goed: false, fout: 'tussen', uitleg: `Zet een extra decimaal erbij: tussen ${fmt(v.loD)} en ${fmt(v.hiD)} ligt bijvoorbeeld ${v.toon}.` };
      }
      if (same(p.value, v.antwoord)) return { goed: true };
      return { goed: false, fout: 'anders', uitleg: v.sub === 'midden' ? 'Tel de twee getallen op en deel door 2.' : 'Trek het kleinste getal van het grootste af.' };
    },
    uitwerking(v) {
      if (v.sub === 'tussen') return { vis: null, stappen: [`Schrijf met een extra decimaal: ${fmt({ digits: v.loD.digits * 10n, scale: v.loD.scale + 1 }, v.loD.scale + 1)} en ${fmt({ digits: v.hiD.digits * 10n, scale: v.hiD.scale + 1 }, v.hiD.scale + 1)}.`, `Daartussen liggen bijvoorbeeld ${v.toon} en nog veel meer getallen.`] };
      if (v.sub === 'midden') return { vis: null, stappen: [`(${fmt({ digits: BigInt(v.a), scale: 1 })} + ${fmt({ digits: BigInt(v.a + v.d), scale: 1 })}) : 2 = ${v.toon}`] };
      return { vis: null, stappen: [`${fmt({ digits: BigInt(v.b), scale: 1 })} − ${fmt({ digits: BigInt(v.a), scale: 1 })} = ${v.toon} cm`] };
    }
  };

  // §4.2 mavo/havo: afronden in het echt (borden, rapportcijfers, inwonertallen)
  GAMES.rondocheck = {
    titel: 'Rondo-check', icoon: '🪧', leerdoel: 'Afgeronde getallen begrijpen',
    uitleg: { titel: 'Wat kan het echte getal zijn?', stappen: ['Een afgerond getal is niet precies: het echte getal ligt in de buurt.', "'Domburg 7' (km) betekent: tussen 6,5 km en 7,5 km. Dat is van 6 500 m tot 7 500 m.", 'Rapportcijfers met één decimaal: kijk naar de tweede decimaal om af te ronden.'],
      voorbeeld: '6,74 met één decimaal wordt 6,7', valkuil: 'Bij precies 5 rond je naar boven af.' },
    vraag() {
      const soort = pick(['bord', 'cijfer', 'inwoners']);
      if (soort === 'bord') {
        const km = randInt(3, 19); const plaats = pick(['Domburg', 'Ede', 'Velp', 'Zeist', 'Gouda']);
        const goed = (km - 1) * 1000 + randInt(5, 14) * 100 + randInt(0, 9) * 10;
        const fout = shuffle([(km - 1) * 1000 + randInt(0, 4) * 100, km * 1000 + randInt(5, 9) * 100, (km + 1) * 1000 + randInt(0, 4) * 100]).slice(0, 3);
        const opties = shuffle([goed, ...fout]).map((m) => `${fmt(dec(String(m)))} m`);
        return { soort: 'keuze', sub: 'bord', tekst: `Op een bord staat '${plaats} ${km}' (afgerond op hele km). Welke afstand kan het echt zijn?`, opties, antwoord: `${fmt(dec(String(goed)))} m`, toon: `${fmt(dec(String(goed)))} m`, km,
          uitleg: `'${km}' betekent tussen ${fmt(dec(String(km * 1000 - 500)))} m en ${fmt(dec(String(km * 1000 + 500)))} m.` };
      }
      if (soort === 'cijfer') {
        let g; do { g = randInt(450, 940); } while (g % 10 === 0);
        const ans = round({ digits: BigInt(g), scale: 2 }, 1);
        const vak = pick(['wiskunde', 'Engels', 'biologie', 'geschiedenis']);
        return { soort: 'getal', sub: 'cijfer', tekst: `Voor ${vak} sta je gemiddeld ${fmt({ digits: BigInt(g), scale: 2 })}. Op het rapport komt een cijfer met één decimaal. Welk cijfer krijg je?`, g, antwoord: ans, toon: fmt(ans, 1), decimals: 1 };
      }
      const k = randInt(21, 149) * 1000; const echt = k + pick([-1, 1]) * randInt(1, 6) * 100 + pick([-1, 1]) * randInt(1, 4) * 100;
      const kan = Math.abs(echt - k) < 500;
      return { soort: 'keuze', sub: 'inwoners', tekst: `Een gemeente heeft volgens de lijst ${fmt(dec(String(k)))} inwoners, afgerond op duizendtallen. Kan het echte aantal ${fmt(dec(String(echt)))} zijn?`, opties: ['ja', 'nee'], antwoord: kan ? 'ja' : 'nee', toon: kan ? 'ja' : 'nee',
        uitleg: `Afgerond op duizendtallen ligt het echte aantal tussen ${fmt(dec(String(k - 500)))} en ${fmt(dec(String(k + 499)))}.` };
    },
    controleer(v, invoer) {
      if (v.soort === 'keuze') return keuzeCheck(v, invoer);
      const p = parseInput(invoer);
      if (!p) return { leeg: true };
      const goed = same(p.value, v.antwoord);
      if (goed && p.decimals !== 1) return { goed: false, fout: 'nul', uitleg: `Met één decimaal schrijf je ${v.toon}.` };
      if (goed) return { goed: true };
      if (same(p.value, round({ digits: BigInt(v.g), scale: 2 }, 1, 'knip'))) return { goed: false, fout: 'afknippen', uitleg: 'Je hebt afgeknipt. Kijk naar de tweede decimaal: 5 of hoger, dan ga je omhoog.' };
      return { goed: false, fout: 'anders', uitleg: 'Rond af op één decimaal: kijk naar de tweede decimaal.' };
    },
    uitwerking(v) {
      if (v.sub === 'cijfer') return { vis: { type: 'afronden', getal: plain({ digits: BigInt(v.g), scale: 2 }), op: 1, uitkomst: v.toon }, stappen: ['Kijk naar de tweede decimaal.', `${fmt({ digits: BigInt(v.g), scale: 2 })} wordt ${v.toon}.`] };
      return { vis: null, stappen: [v.uitleg, `Het antwoord is: ${v.toon}.`] };
    }
  };

  // §4.3 mavo/havo: kiloprijs, prijs per 100 gram en afronden op centen
  GAMES.weegschaal = {
    titel: 'Weegschaal-wizard', icoon: '⚖️', leerdoel: 'Kiloprijzen en afronden op centen',
    uitleg: { titel: 'Rekenen met kiloprijzen', stappen: ['Prijs = kiloprijs · aantal kilo. 1 kg = 1000 gram.', 'Rond het bedrag af op centen: kijk naar de derde decimaal.', 'Prijs per 100 gram: deel de prijs door het aantal keer 100 gram.'],
      voorbeeld: '3,561 kg appels van €2,49 per kg = 8,866… ≈ €8,87', valkuil: 'Niet afknippen: 8,866 wordt 8,87.' },
    vraag() {
      if (Math.random() < 0.6) {
        const prijs = randInt(129, 499); const gram = randInt(1105, 4895);
        const ans = Math.round(prijs * gram / 1000);
        const [wat, werkw] = pick([['Appels', 'kosten'], ['Aardappelen', 'kosten'], ['Druiven', 'kosten'], ['Mandarijnen', 'kosten']]);
        return { soort: 'getal', geld: true, sub: 'kilo', tekst: `${wat} ${werkw} ${euro(prijs)} per kg. Je koopt ${fmt({ digits: BigInt(gram), scale: 3 })} kg. Hoeveel betaal je? Rond af op centen.`, prijs, gram, antwoord: geldD(ans), toon: fmt(geldD(ans), 2), hint: `Bereken ${fmt(geldD(prijs), 2)} · ${fmt({ digits: BigInt(gram), scale: 3 })} en rond af op centen.` };
      }
      const g = pick([200, 250, 400, 500, 750]); const per100 = randInt(35, 129); const prijs = per100 * g / 100;
      if (!Number.isInteger(prijs)) return this.vraag();
      return { soort: 'getal', geld: true, sub: 'per100', tekst: `Een zak drop van ${g} gram kost ${euro(prijs)}. Hoeveel kost 100 gram?`, g, prijs, per100, antwoord: geldD(per100), toon: fmt(geldD(per100), 2), hint: `${g} gram is ${g / 100} keer 100 gram: deel ${euro(prijs)} door ${g / 100}.` };
    },
    controleer(v, invoer) {
      return geldCheck(v, invoer, (p) => (v.sub === 'kilo' && same(p.value, geldD(Math.floor(v.prijs * v.gram / 1000))) ? { goed: false, fout: 'afknippen', uitleg: 'Je hebt afgeknipt. Kijk naar de derde decimaal: 5 of hoger, dan ga je 1 cent omhoog.' } : null));
    },
    uitwerking(v) {
      if (v.sub === 'per100') return { vis: vt([[`${v.g} g`, euro(v.prijs)], ['100 g', '€' + v.toon]], [`:${v.g / 100}`]), stappen: [`${v.g} gram = ${v.g / 100} · 100 gram.`, `${euro(v.prijs)} : ${v.g / 100} = €${v.toon}`] };
      const exact = { digits: BigInt(v.prijs * v.gram), scale: 5 };
      return { vis: { type: 'afronden', getal: plain(exact), op: 2, uitkomst: '€' + v.toon }, stappen: [`${fmt(geldD(v.prijs), 2)} · ${fmt({ digits: BigInt(v.gram), scale: 3 })} = ${fmt(exact)}`, 'Rond af op centen: kijk naar de derde decimaal.', `Je betaalt €${v.toon}.`] };
    }
  };

  // §4.4 mavo/havo: recepten en hoeveelheden met een verhoudingstabel (en naar boven afronden)
  GAMES.recept = {
    titel: 'Receptenrekenaar', icoon: '🍝', leerdoel: 'Hoeveelheden met een verhoudingstabel',
    uitleg: { titel: 'Recepten omrekenen', stappen: ['Zet in een verhoudingstabel het aantal personen boven en de hoeveelheid onder.', 'Kun je niet in één keer? Ga via 1 persoon (of een handig tussengetal).', 'Kun je niet een halve kan of bus kopen? Rond dan naar boven af.'],
      voorbeeld: '4 personen: 300 g pasta. 1 persoon: 75 g. 6 personen: 450 g', valkuil: 'Bij kannen en bussen rond je naar boven af, ook bij 3,3.' },
    vraag() {
      if (Math.random() < 0.35) {
        const per = pick([5, 6, 7, 8]); let glazen; do { glazen = randInt(12, 45); } while (glazen % per === 0);
        const ans = Math.ceil(glazen / per);
        return { soort: 'getal', sub: 'kannen', tekst: `Uit één kan ranja schenk je ${per} glazen. Hoeveel kannen ranja heb je nodig voor ${glazen} glazen?`, per, glazen, antwoord: dec(String(ans)), toon: String(ans) };
      }
      const [wat, eenheid, perPersoon] = pick([['pasta', 'gram', [60, 75, 80, 90, 100]], ['rijst', 'gram', [50, 60, 70, 75]], ['melk', 'ml', [100, 125, 150, 200]]]);
      const pp = pick(perPersoon); const a = pick([2, 3, 4, 5, 6]); let b; do { b = randInt(2, 12); } while (b === a);
      return { soort: 'getal', sub: 'recept', tekst: `In een recept voor ${a} personen staat ${pp * a} ${eenheid} ${wat}. Hoeveel ${eenheid} ${wat} heb je nodig voor ${b} personen?`, a, b, pp, wat, eenheid, antwoord: dec(String(pp * b)), toon: fmt(dec(String(pp * b))) };
    },
    controleer(v, invoer) {
      const p = parseInput(invoer);
      if (!p) return { leeg: true };
      if (same(p.value, v.antwoord)) return { goed: true };
      if (v.sub === 'kannen') {
        if (same(p.value, dec(String(Math.floor(v.glazen / v.per))))) return { goed: false, fout: 'afronden', uitleg: 'Dan heb je te weinig glazen. Bij kannen rond je naar boven af.' };
        return { goed: false, fout: 'anders', uitleg: `Deel ${v.glazen} door ${v.per} en rond naar boven af.` };
      }
      return { goed: false, fout: 'anders', uitleg: `Ga via 1 persoon: ${v.pp * v.a} : ${v.a} = ${v.pp} ${v.eenheid}. Dan keer ${v.b}.` };
    },
    uitwerking(v) {
      if (v.sub === 'kannen') return { vis: null, stappen: [`${v.glazen} : ${v.per} = ${fmt(num(v.glazen / v.per, 2))}…`, 'Een deel van een kan kun je niet maken, dus naar boven afronden.', `Je hebt ${v.toon} kannen nodig.`] };
      return { vis: vt([[`${v.a} pers.`, `${v.pp * v.a} ${v.eenheid}`], ['1 pers.', `${v.pp} ${v.eenheid}`], [`${v.b} pers.`, `${v.toon} ${v.eenheid}`]], [`:${v.a}`, `·${v.b}`]),
        stappen: [`Via 1 persoon: ${v.pp * v.a} : ${v.a} = ${v.pp}.`, `${v.pp} · ${v.b} = ${v.toon} ${v.eenheid}.`] };
    }
  };

  // ---------- uitlegfilms nieuwe minigames: twee eigen films, de rest gebruikt de film van dezelfde wereld ----------
  GAMES.prijsjager.film = [
    { kop: 'Korting · wat betaal je?', vis: vt([{ boven: '100%', onder: '€48,00' }, { boven: { t: '25%', s: 1 }, onder: { t: '€12,00', s: 2, nieuw: true } }, { boven: { t: '75%', s: 3 }, onder: { t: '€36,00', s: 3, nieuw: true } }],
      [{ van: 0, naar: 1, tekst: ': 4', kant: 'boven', s: 1 }, { van: 0, naar: 1, tekst: ': 4', kant: 'onder', s: 1 }], { breed: 130 }), regels: [
      { t: 'Een jas kost €48,00. Je krijgt 25% korting. Zet 100% boven en €48,00 eronder.', stap: 0 },
      { t: '25% is een kwart. Dus boven en onder deel je door 4.', stap: 1 },
      { t: 'De korting is €12,00. Let op: dat is nog niet wat je betaalt.', stap: 2 },
      { t: 'Je betaalt 100% − 25% = 75%. Dat is €48,00 − €12,00 = €36,00.', stap: 3 }] },
    { kop: 'Verhoging · er komt iets bij', vis: { type: 'titel', items: [{ groot: '€25,00 + 8%', klein: 'de prijs gaat omhoog' }, { groot: '100% + 8% = 108%', klein: 'de nieuwe prijs' }, { groot: '1,08 · 25 = €27,00', klein: 'in één keer' }] }, regels: [
      { t: 'Een abonnement voor het zwembad kost €25,00. De prijs gaat 8% omhoog.', stap: 0 },
      { t: 'De nieuwe prijs is de oude prijs plus 8%. Samen is dat 108%.', stap: 1 },
      { t: '108% is 1,08. Dus de nieuwe prijs is 1,08 · 25 = €27,00.', stap: 2 }] },
    { kop: 'De rest is 100%', vis: { type: 'titel', items: [{ groot: '35%', klein: 'fiets' }, { groot: '40%', klein: 'bus' }, { groot: '100% − 35% − 40% = 25%', klein: 'lopen' }] }, regels: [
      { t: 'Van de leerlingen komt 35% op de fiets en 40% met de bus. De rest loopt.', stap: 1 },
      { t: 'Alle leerlingen samen zijn 100%.', stap: 1 },
      { t: 'Dus 100% − 35% − 40% = 25% van de leerlingen loopt.', stap: 2 }] }
  ];
  GAMES.omgekeerd.film = [GAMES.evenredig.film[1], GAMES.evenredig.film[2],
    { kop: 'Voorbeeld · Pompen', vis: vt([[2, 12], [1, 24], [3, 8], [6, 4]].map(([pomp, uur], i) => (i ? { boven: { t: String(pomp), s: i }, onder: { t: String(uur), s: i, nieuw: true } } : { boven: String(pomp), onder: String(uur) })),
      [{ van: 0, naar: 1, tekst: ': 2', kant: 'boven', s: 1 }, { van: 0, naar: 1, tekst: '· 2', kant: 'onder', s: 1 }, { van: 1, naar: 2, tekst: '· 3', kant: 'boven', s: 2 }, { van: 1, naar: 2, tekst: ': 3', kant: 'onder', s: 2 }], { rijen: ['pompen', 'uren'] }), regels: [
      { t: 'Twee pompen doen 12 uur over het leegpompen van een kelder.', stap: 0 },
      { t: 'Met één pomp duurt het twee keer zo lang: 24 uur. Boven deel je door 2, onder vermenigvuldig je met 2.', stap: 1 },
      { t: 'Met drie pompen gaat het drie keer zo snel: 24 : 3 = 8 uur.', stap: 2 },
      { t: 'Controleer: pompen keer uren is steeds 24. 2 · 12 = 24, 3 · 8 = 24 en 6 · 4 = 24.', stap: 3 }] }
  ];
  GAMES.dagteller.film = GAMES.grotegetallen.film;
  GAMES.tussenstop.film = GAMES.volgorde.film;
  GAMES.rondocheck.film = GAMES.afrondtallen.film;
  GAMES.weegschaal.film = GAMES.contant.film;
  GAMES.recept.film = GAMES.prijstabel.film;

  const WERELDEN = {
    '1HV': [
      { id: '41', nr: '4.1', titel: 'Decimale getallen', wezen: 'kommakruiper', kleur: '#1aa59a', games: ['volgorde', 'komma', 'afronden'], expert: 'expert41hv' },
      { id: '43', nr: '4.3', titel: 'Rekenen in praktische situaties', wezen: 'muntmol', kleur: '#a0522d', games: ['praktisch', 'grotegetallen', 'dagteller'], expert: 'expert43hv' },
      { id: '44', nr: '4.4', titel: 'Procenten', wezen: 'procentpad', kleur: '#2b3fc4', games: ['procentvan', 'procentberekenen', 'prijsjager'], expert: 'expert44hv' },
      { id: '45', nr: '4.5', titel: 'Evenredig en omgekeerd evenredig', wezen: 'balansbok', kleur: '#8a3fd1', games: ['verhouding', 'evenredig', 'omgekeerd'], expert: 'expert45hv' }
    ],
    '1MH': [
      { id: '41', nr: '4.1', titel: 'Waarde cijfers', wezen: 'kommakruiper', kleur: '#1aa59a', games: ['cijferwaarde', 'volgorde', 'tussenstop'], expert: 'expert41mh' },
      { id: '42', nr: '4.2', titel: 'Afronden', wezen: 'rondol', kleur: '#d19a12', games: ['afrondendec', 'afrondtallen', 'rondocheck'], expert: 'expert42mh' },
      { id: '43', nr: '4.3', titel: 'Afronden in praktische situaties', wezen: 'muntmol', kleur: '#a0522d', games: ['praktisch', 'contant', 'weegschaal'], expert: 'expert43mh' },
      { id: '44', nr: '4.4', titel: 'Verhoudingstabel', wezen: 'rijtjesrups', kleur: '#5f9e1a', games: ['prijstabel', 'voordeligst', 'recept'], expert: 'expert44mh' },
      { id: '45', nr: '4.5', titel: 'Procenten', wezen: 'procentpad', kleur: '#2b3fc4', games: ['procenttabel', 'percentagetabel', 'prijsjager'], expert: 'expert45mh' }
    ]
  };
  WERELDEN['1VWO'] = WERELDEN['1HV'];
  const NIVEAUS = { '1MH': '1 mavo/havo', '1HV': '1 havo/vwo', '1VWO': '1 vwo / gymnasium' };

  // Vaste volgorde van alle minigames (voor de bewaarcode): nieuwe games komen er altijd achteraan bij
  const SLOTS = ['1HV:41:volgorde', '1HV:41:komma', '1HV:41:afronden', '1MH:41:cijferwaarde', '1MH:41:volgorde', '1HV:41:expert41hv', '1MH:41:expert41mh',
    '1MH:42:afrondendec', '1MH:42:afrondtallen', '1MH:42:expert42mh', '1HV:43:praktisch', '1HV:43:grotegetallen', '1HV:43:expert43hv', '1MH:43:praktisch', '1MH:43:contant', '1MH:43:expert43mh',
    '1HV:44:procentvan', '1HV:44:procentberekenen', '1HV:44:expert44hv', '1HV:45:verhouding', '1HV:45:evenredig', '1HV:45:expert45hv', '1MH:44:prijstabel', '1MH:44:voordeligst', '1MH:44:expert44mh', '1MH:45:procenttabel', '1MH:45:percentagetabel', '1MH:45:expert45mh',
    '1VWO:41:volgorde', '1VWO:41:komma', '1VWO:41:afronden', '1VWO:41:expert41hv', '1VWO:43:praktisch', '1VWO:43:grotegetallen', '1VWO:43:expert43hv', '1VWO:44:procentvan', '1VWO:44:procentberekenen', '1VWO:44:expert44hv', '1VWO:45:verhouding', '1VWO:45:evenredig', '1VWO:45:expert45hv',
    '1HV:43:dagteller', '1HV:44:prijsjager', '1HV:45:omgekeerd', '1MH:41:tussenstop', '1MH:42:rondocheck', '1MH:43:weegschaal', '1MH:44:recept', '1MH:45:prijsjager',
    '1VWO:43:dagteller', '1VWO:44:prijsjager', '1VWO:45:omgekeerd'];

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

  // Gehele getallen vanaf 1000 met spaties schrijven (1059 → 1 059), niet achter een komma
  const spaties = (t) => (typeof t === 'string' ? t.replace(/(?<![\d,.])\d{4,}(?!\d)/g, (m) => m.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')) : t);
  for (const game of Object.values(GAMES)) {
    const vraag = game.vraag;
    game.vraag = function () {
      const v = vraag.apply(this, arguments);
      v.tekst = spaties(v.tekst); if (typeof v.toon === 'string') v.toon = spaties(v.toon);
      if (typeof v.uitleg === 'string') v.uitleg = spaties(v.uitleg);
      if (Array.isArray(v.opties) && v.soort === 'keuze') { const oud = v.antwoord; v.opties = v.opties.map(spaties); if (typeof oud === 'string') v.antwoord = spaties(oud); }
      return v;
    };
  }

  window.OEFEN = { WEZENS, VORMEN, GAMES, WERELDEN, NIVEAUS, SLOTS, helpers: { dec, fmt, parseInput, same, round, shift, num } };
})();
