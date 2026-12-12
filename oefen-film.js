// Uitlegfilm: dia's met bewegend beeld en ondertitels, voorgelezen met ingesproken audio (of anders de Nederlandse stem van het apparaat).
// Beeldtypes volgen de theorieblokken van Getal & Ruimte: getallenlijn, plaatswaardetabel, komma verschuiven, afronden, vergelijken.
(function () {
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const PLEKKEN = { 6: 'miljoenen', 5: 'honderdduizendtallen', 4: 'tienduizendtallen', 3: 'duizendtallen', 2: 'honderdtallen', 1: 'tientallen', 0: 'eenheden', '-1': 'tienden', '-2': 'honderdsten', '-3': 'duizendsten', '-4': 'tienduizendsten' };
  const KORT = { 6: 'M', 5: 'HD', 4: 'TD', 3: 'D', 2: 'H', 1: 'T', 0: 'E', '-1': 't', '-2': 'h', '-3': 'd', '-4': 'td' };
  const factor = (p) => (p >= 0 ? '1' + '0'.repeat(p) : '0,' + '0'.repeat(-p - 1) + '1');
  const nf = (value, dec) => { if (dec != null) { const [w, f] = Number(value).toFixed(dec).split('.'); return groepeer(w) + (f ? ',' + f : ''); } const [w, f] = String(+Number(value).toFixed(4)).split('.'); return groepeer(w) + (f ? ',' + f : ''); };
  const groepeer = (whole) => whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  // '832,475' → [{d:'8',p:2}, …] en aantal decimalen
  function cijfers(text) {
    const [whole, frac = ''] = String(text).replace(/\s/g, '').split(',');
    return [...whole].map((d, i) => ({ d, p: whole.length - 1 - i })).concat([...frac].map((d, i) => ({ d, p: -1 - i })));
  }
  function getalHtml(list, opts = {}) {
    const { mark = {}, ghost = new Set(), labels = {} } = opts;
    let html = '';
    list.forEach((item, index) => {
      if (index > 0 && item.p === -1) html += '<span class="komma-teken">,</span>';
      else if (index > 0 && item.p >= 3 && item.p % 3 === 2) html += '<span class="spatie"></span>';
      html += `<span class="cijfer ${mark[item.p] || ''} ${ghost.has(item.p) ? 'ghost' : ''}">${esc(item.d)}${labels[item.p] ? `<em class="${mark[item.p] === 'kijk' ? 'onder' : ''}">${esc(labels[item.p])}</em>` : ''}</span>`;
    });
    return `<div class="getal-groot">${html}</div>`;
  }

  const VIS = {
    titel(v, stap) {
      return `<div class="vis-titel">${(v.items || []).map((item, i) => `<div class="titel-item ${i <= stap ? 'in' : ''}"><b>${esc(item.groot)}</b>${item.klein ? `<small>${esc(item.klein)}</small>` : ''}</div>`).join('')}</div>`;
    },
    getallenlijn(v, stap) {
      const W = 640, H = 170, L = 56, R = 584, Y = 112;
      const x = (n) => L + (n - v.van) / (v.tot - v.van) * (R - L);
      let ticks = '';
      const n = Math.round((v.tot - v.van) / v.stap);
      for (let i = 0; i <= n; i += 1) {
        const val = v.van + i * v.stap; const major = Math.abs(val / v.groot - Math.round(val / v.groot)) < 1e-9;
        ticks += `<line x1="${x(val)}" x2="${x(val)}" y1="${Y - (major ? 12 : 6)}" y2="${Y + (major ? 12 : 6)}" class="${major ? 'maj' : 'min'}"/>`;
        if (major) ticks += `<text x="${x(val)}" y="${Y + 34}" class="lbl">${nf(val, v.dec)}</text>`;
      }
      const pijlen = (v.pijlen || []).filter((p) => (p.stap ?? 0) <= stap).map((p, i) => { const h = p.hoog ? 34 : 0; return `<g class="pijl ${p.kleur || ''}" style="animation-delay:${i * 0.05}s"><line x1="${x(p.waarde)}" x2="${x(p.waarde)}" y1="${Y - 48 - h}" y2="${Y - 16}"/><path d="M${x(p.waarde) - 7},${Y - 24} L${x(p.waarde)},${Y - 12} L${x(p.waarde) + 7},${Y - 24}"/><text x="${x(p.waarde)}" y="${Y - 56 - h}">${esc(p.label ?? nf(p.waarde))}</text></g>`; }).join('');
      return `<svg class="vis-lijn" style="overflow:visible" viewBox="0 0 ${W} ${H}"><line x1="${L - 10}" x2="${R + 10}" y1="${Y}" y2="${Y}" class="as"/>${ticks}${pijlen}</svg>`;
    },
    plaatswaarde(v, stap) {
      const list = cijfers(v.getal);
      const order = v.volgorde || list.map((item) => item.p);
      const shown = order.slice(0, Math.max(0, stap - (v.start ?? 1) + 1));
      const now = shown[shown.length - 1];
      const kc = (item, html) => (item.p === -1 ? html : '');
      const cols = list.map((item) => kc(item, '<th></th>') + `<th>${esc(v.kort ? KORT[item.p] : PLEKKEN[item.p]).replace(/(duizend|honderd|tien)(?=[a-z])/g, '$1&shy;')}</th>`).join('');
      const cells = list.map((item) => kc(item, '<td class="komma-cel">,</td>') + `<td class="${item.p === now ? 'nu' : shown.includes(item.p) ? 'al' : ''} ${v.markeer === item.p ? 'nu' : ''}">${esc(item.d)}${item.p === -1 ? '' : ''}</td>`).join('');
      const komma = list.findIndex((item) => item.p === -1);
      const vals = list.map((item) => kc(item, '<td class="waarde"></td>') + `<td class="waarde">${shown.includes(item.p) || v.markeer === item.p ? esc(waardeTekst(item)) : ''}</td>`).join('');
      return `<div class="vis-tabel"><table style="--komma:${komma}"><tr>${cols}</tr><tr class="cijfers">${cells}</tr><tr>${vals}</tr></table>
        ${now != null || v.markeer != null ? `<p class="som">${esc(somTekst(list.find((item) => item.p === (v.markeer ?? now))))}</p>` : ''}</div>`;
    },
    komma(v, stap, vorige = -1) {
      // vaste vakjes met spookcijfers (nullen), de komma schuift er overheen
      const [whole, frac = ''] = v.getal.split(',');
      const k = v.k; const keer = v.keer;
      let digits = whole + frac; let komma = whole.length; let lead = 0;
      if (keer) { const extra = Math.max(0, k - frac.length); digits += '0'.repeat(extra); }
      else { lead = Math.max(0, k - whole.length + 1); digits = '0'.repeat(lead) + digits; komma += lead; }
      const target = keer ? komma + k : komma - k;
      const pos = stap >= 1 && vorige >= 1 ? target : komma; const beweeg = stap >= 1 && vorige < 1;
      const isGhost = (i) => (keer ? i >= whole.length + frac.length : i < lead);
      const cells = [...digits].map((d, i) => `<span class="vak ${isGhost(i) ? (stap >= 2 ? 'nieuw' : 'ghost') : ''}">${d}</span>`).join('');
      const hops = stap >= 1 ? Array.from({ length: k }, (_, i) => { const from = keer ? komma + i : komma - i; const to = keer ? from + 1 : from - 1; return `<path class="hop ${vorige >= 1 ? 'klaar' : ''}" style="animation-delay:${i * 0.35}s" d="M${from * 48 + 2},6 Q${(from + to) / 2 * 48 + 2},-26 ${to * 48 + 2},6"/>`; }).join('') : '';
      const showComma = !(keer && target >= digits.length);
      return `<div class="vis-komma"><div class="som-regel">${esc(v.getal)} ${keer ? '·' : ':'} ${esc(groepeer(String(10 ** k)))}</div>
        <div class="vakken" style="width:${digits.length * 48}px"><svg class="hops" viewBox="0 -30 ${digits.length * 48} 40" width="${digits.length * 48}" height="40">${hops}</svg>${cells}${showComma || stap < 1 ? `<span class="schuif-komma" ${beweeg ? `data-naar="${target * 48 - 7}"` : ''} style="left:${pos * 48 - 7}px">,</span>` : ''}</div>
        <p class="hint-groot">${stap >= 1 ? `${k} ${k === 1 ? 'nul' : 'nullen'}, dus de komma ${k} ${k === 1 ? 'plaats' : 'plaatsen'} naar ${keer ? 'rechts →' : '← links'}` : '&nbsp;'}</p>
        ${stap >= 3 ? `<div class="uitkomst">= ${esc(v.uitkomst)}</div>` : ''}</div>`;
    },
    afronden(v, stap) {
      // v.op = aantal decimalen (negatief: tientallen …); stap 1: plek, 2: cijfer erna, 3: besluit, 4: uitkomst
      const list = cijfers(v.getal);
      const plek = -v.op; const erna = plek - 1;
      const next = list.find((item) => item.p === erna);
      const omhoog = next && Number(next.d) >= 5;
      const mark = {}; const labels = {};
      if (stap >= 1) { mark[plek] = 'doel'; labels[plek] = v.op > 0 ? `${v.op}e decimaal` : v.op === 0 ? 'gehelen' : PLEKKEN[plek]; }
      if (stap >= 2 && next) { mark[erna] = 'kijk'; labels[erna] = 'kijk hiernaar'; }
      const cut = new Set(stap >= 3 ? list.filter((item) => item.p < erna).map((item) => item.p) : []);
      return `<div class="vis-afronden">${getalHtml(list, { mark, labels, ghost: stap >= 4 ? cut : new Set() })}
        ${stap >= 3 && next ? `<p class="besluit ${omhoog ? 'op' : 'neer'}">${esc(next.d)} is ${omhoog ? '5 of groter → naar boven' : 'kleiner dan 5 → naar beneden'}</p>` : '<p class="besluit leeg">&nbsp;</p>'}
        ${stap >= 4 ? `<div class="uitkomst">${esc(v.uitkomst)}</div>` : ''}</div>`;
    },
    vergelijk(v, stap) {
      // getallen onder elkaar met de komma's recht; stap 1: nullen erbij, stap 2: verschil
      const list = v.getallen.map((g) => { const [w, f = ''] = g.split(','); return { w, f }; });
      const maxW = Math.max(...list.map((g) => g.w.length)); const maxF = Math.max(...list.map((g) => g.f.length));
      const diffCol = (() => {
        for (let c = 0; c < maxW + maxF; c += 1) {
          const col = list.map((g) => (g.w.padStart(maxW, ' ') + g.f.padEnd(maxF, '0'))[c]);
          if (new Set(col).size > 1) return c;
        }
        return -1;
      })();
      const rows = list.map((g) => {
        const w = g.w.padStart(maxW, ' ');
        const cells = [...w].map((d, c) => `<span class="vak ${d === ' ' ? 'leeg' : ''} ${stap >= 2 && c === diffCol ? 'verschil' : ''}">${d === ' ' ? '' : d}</span>`).join('') + '<span class="vak komma">,</span>'
          + [...g.f.padEnd(maxF, '0')].map((d, i) => `<span class="vak ${i >= g.f.length ? (stap >= 1 ? 'nieuw' : 'ghost') : ''} ${stap >= 2 && maxW + i === diffCol ? 'verschil' : ''}">${d}</span>`).join('');
        return `<div class="rij">${cells}</div>`;
      }).join('');
      return `<div class="vis-vergelijk">${rows}${stap >= 3 && v.conclusie ? `<div class="uitkomst ${v.conclusie.length > 22 ? 'klein' : ''}">${esc(v.conclusie)}</div>` : ''}</div>`;
    },
    tabel(v, stap) {
      // verhoudingstabel met bogen (×, :) boven en onder, zoals in het boek
      const W = v.breed || 128; const L = v.rijen ? 150 : 0; const n = v.kolommen.length;
      const zie = (cel) => cel && (typeof cel === 'string' ? '' : (cel.s ?? 0)) <= stap;
      const tekst = (cel) => (cel == null ? '' : typeof cel === 'string' ? cel : cel.t);
      const toon = (cel) => (cel == null ? '' : typeof cel === 'string' ? cel : zie(cel) ? cel.t : '');
      const boog = (b, kant) => { const x1 = L + b.van * W + W / 2; const x2 = L + b.naar * W + W / 2; const m = (x1 + x2) / 2;
        return kant === 'boven' ? `<path class="boog" d="M${x1},48 Q${m},6 ${x2},48"/><path class="punt" d="M${x2 - 7},41 L${x2},49 L${x2 + 5},40"/><text x="${m}" y="22">${esc(b.tekst)}</text>`
          : `<path class="boog" d="M${x1},2 Q${m},44 ${x2},2"/><path class="punt" d="M${x2 - 7},9 L${x2},1 L${x2 + 5},10"/><text x="${m}" y="40">${esc(b.tekst)}</text>`; };
      const bogen = (kant) => (v.bogen || []).filter((b) => b.kant === kant && (b.s ?? 0) <= stap).map((b) => boog(b, kant)).join('');
      const breedte = L + n * W;
      const rij = (key, i) => `<tr>${v.rijen ? `<th>${esc(v.rijen[i])}</th>` : ''}${v.kolommen.map((k) => `<td class="${k[key] && typeof k[key] !== 'string' && k[key].nieuw && zie(k[key]) ? 'nieuw' : ''} ${k.markeer ? 'mark' : ''}">${esc(toon(k[key]))}</td>`).join('')}</tr>`;
      void tekst;
      return `<div class="vis-vt"><div class="vt-wrap" style="width:${breedte}px"><svg width="${breedte}" height="52" viewBox="0 0 ${breedte} 52">${bogen('boven')}</svg>
        <table style="width:${breedte}px"><colgroup>${v.rijen ? `<col style="width:${L}px">` : ''}${v.kolommen.map(() => `<col style="width:${W}px">`).join('')}</colgroup>${rij('boven', 0)}${rij('onder', 1)}</table>
        <svg width="${breedte}" height="44" viewBox="0 0 ${breedte} 44">${bogen('onder')}</svg></div>
        ${v.som && stap >= (v.somStap ?? 0) ? `<p class="som">${esc(v.som)}</p>` : ''}${v.uitkomst && stap >= (v.uitkomstStap ?? 99) ? `<div class="uitkomst">${esc(v.uitkomst)}</div>` : ''}</div>`;
    },
    regel(v) {
      return `<div class="vis-regel">${(v.regels || []).map((r) => `<div class="regelkaart"><b>${esc(r.kop)}</b><span>${esc(r.tekst)}</span></div>`).join('')}</div>`;
    }
  };
  function waardeTekst(item) {
    if (!item) return '';
    if (item.p >= 0) return groepeer(item.d + '0'.repeat(item.p));
    return '0,' + '0'.repeat(-item.p - 1) + item.d;
  }
  function somTekst(item) {
    if (!item) return '';
    const woorden = { '-1': 'tiende', '-2': 'honderdste', '-3': 'duizendste' };
    const getalwoord = ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen'][Number(item.d)];
    return `De ${item.d} staat bij de ${PLEKKEN[item.p]}: ${item.d} · ${factor(item.p)} = ${waardeTekst(item)}${item.p < 0 && woorden[item.p] ? ` (${getalwoord} ${woorden[item.p]})` : ''}`;
  }
  const beeld = (vis, stap = 99, vorige = 99) => (vis && VIS[vis.type] ? VIS[vis.type](vis, stap, vorige) : '');
  // na het tekenen: de komma laten verschuiven
  function beweeg(root) { root.querySelectorAll('[data-naar]').forEach((el) => { requestAnimationFrame(() => requestAnimationFrame(() => { el.style.left = el.dataset.naar + 'px'; })); }); }

  // ---------- voorlezen ----------
  // Getallen voluit in woorden, zodat elke stem 20 000 als twintigduizend uitspreekt
  const EEN = ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien'];
  const TIG = ['', '', 'twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig'];
  function onder1000(n) {
    const h = Math.floor(n / 100); const r = n % 100; let w = h ? (h === 1 ? 'honderd' : EEN[h] + 'honderd') : '';
    if (r) {
      if (r < 20) w += EEN[r];
      else { const e = r % 10; const t = TIG[Math.floor(r / 10)]; w += e ? EEN[e] + (/[ea]$/.test(EEN[e]) ? 'ën' : 'en') + t : t; }
    }
    return w;
  }
  function woorden(n) {
    if (n === 0) return 'nul';
    if (n >= 1e12) return String(n);
    const delen = [];
    const mld = Math.floor(n / 1e9); const mln = Math.floor(n / 1e6) % 1000; const dz = Math.floor(n / 1000) % 1000; const rest = n % 1000;
    if (mld) delen.push(onder1000(mld) + ' miljard');
    if (mln) delen.push(onder1000(mln) + ' miljoen');
    if (dz) delen.push((dz === 1 ? '' : onder1000(dz)) + 'duizend');
    if (rest) delen.push(onder1000(rest));
    return delen.join(' ');
  }
  const een = (n) => (n === 1 ? 'één' : woorden(n));
  const cijfers1 = (d) => [...d].map((c) => (c === '1' ? 'één' : EEN[Number(c)])).join(' ');
  const decimaal = (a, b) => `${een(Number(a))} komma ${b.length <= 2 && b[0] !== '0' ? een(Number(b)) : cijfers1(b)}`;
  const EENHEID = { kg: 'kilo', km: 'kilometer', cm: 'centimeter', mm: 'millimeter', 'm³': 'kubieke meter', 'm²': 'vierkante meter', m: 'meter', g: 'gram', ml: 'milliliter' };
  // Tekst zoals een docent hem uitspreekt: 2,75 → twee komma vijfenzeventig, €0,80 → tachtig cent, 35 : 21 = 5 : 3 → staat tot
  function uitspraak(text) {
    let s = String(text).replace(/(\d)[ \u00a0\u202f](?=\d{3}\b)/g, '$1');
    s = s.replace(/(\d+(?:,\d+)?) ?: ?(\d+(?:,\d+)?) = (\d+(?:,\d+)?) ?: ?(\d+(?:,\d+)?)/g, '$1 staat tot $2 is gelijk aan $3 staat tot $4');
    if (/verhouding/i.test(s)) s = s.replace(/(\d) : (\d)/g, '$1 staat tot $2');
    s = s.replace(/€\s?(\d+)(?:,(\d{2}))?/g, (m, e, c) => {
      const eu = Number(e); const ct = Number(c || 0);
      if (!eu && ct) return `${woorden(ct)} cent`;
      return `${een(eu)} euro${ct ? ' ' + woorden(ct) : ''}`;
    });
    s = s.replace(/(\d+)\/(\d+)/g, (m, a, b) => (b === '100' ? `${een(Number(a))} honderdste` : `${een(Number(a))} gedeeld door ${een(Number(b))}`));
    s = s.replace(/(\d)\s?%/g, '$1 procent');
    s = s.replace(/(\d)\s?(kg|km|cm|mm|m³|m²|ml|m|g)(?![\wÀ-ÿ³²])/g, (m, d, u) => `${d} ${EENHEID[u]}`);
    s = s.replace(/(\d)\s?[+]\s?(?=\d)/g, '$1 plus ').replace(/(\d)\s[−–-]\s(?=\d)/g, '$1 min ').replace(/\s−\s/g, ' min ').replace(/(\d)\s?×\s?(?=\d)/g, '$1 keer ');
    s = s.replace(/(\d+),(\d+)/g, (m, a, b) => decimaal(a, b))
      .replace(/(\d+)\.(\d+)/g, (m, a, b) => `${woorden(Number(a))} punt ${woorden(Number(b))}`)
      .replace(/\d+/g, (m) => een(Number(m)))
      .replace(/\s·\s/g, ' keer ').replace(/\s:\s/g, ' gedeeld door ').replace(/\s>\s/g, ' is groter dan ').replace(/\s<\s/g, ' is kleiner dan ')
      .replace(/≈/g, 'is ongeveer').replace(/→/g, ', ').replace(/\s*=\s*/g, ' is ').replace(/ {2,}/g, ' ');
    return s;
  }
  // Ingesproken audio (gemaakt met de Mac-stem): audio/<sleutel>.m4a, lijst in audio/klaar.js
  const gesproken = (r) => r.s || uitspraak(r.t);
  const sleutel = (tekst) => { let h = 0x811c9dc5; for (const ch of tekst) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
  const BASIS = (() => { try { return (document.currentScript?.src || '').replace(/[^/]*$/, ''); } catch { return ''; } })();
  try { if (typeof document !== 'undefined' && document.createElement && BASIS) { const sc = document.createElement('script'); sc.src = BASIS + 'audio/klaar.js'; document.head.appendChild(sc); } } catch { /* */ }
  const heeftAudio = (key) => !!(window.OEFEN_AUDIO && window.OEFEN_AUDIO[key]);
  let stem = null;
  const zoekStem = () => {
    if (!('speechSynthesis' in window)) return null;
    const voices = speechSynthesis.getVoices();
    return voices.find((v) => /^nl(-|_)NL/i.test(v.lang) && /Xander|Claire|Ellen|Colette|Fenna|Maarten|Google/i.test(v.name)) || voices.find((v) => /^nl/i.test(v.lang)) || null;
  };
  if ('speechSynthesis' in window) { stem = zoekStem(); speechSynthesis.addEventListener?.('voiceschanged', () => { stem = zoekStem(); }); }
  let geluid = (() => { try { return localStorage.getItem('ascend-oefen-geluid') !== 'uit'; } catch { return true; } })();

  // ---------- speler ----------
  function speel(root, film, { titel = '', klaar = () => {}, klaarTekst = 'Ik ga oefenen' } = {}) {
    let dia = 0; let regel = 0; let speelt = true; let timer = null; let token = 0; let laatst = { dia: -1, stap: -1 }; let speler = null;
    const stop = () => { clearTimeout(timer); token += 1; if (speler) { speler.onended = null; speler.onerror = null; speler.pause(); speler = null; } if ('speechSynthesis' in window) speechSynthesis.cancel(); };
    const kanPraten = () => !!stem || !!window.OEFEN_AUDIO;
    function teken() {
      const d = film[dia];
      const regels = d.regels.slice(0, regel + 1);
      const stap = d.regels[regel]?.stap ?? regel;
      root.innerHTML = `<div class="film">
        <div class="film-kop"><span class="film-label">🎬 Uitleg</span><b>${esc(titel)}</b><span class="film-teller">${dia + 1} / ${film.length}</span></div>
        <div class="film-beeld">${d.kop ? `<h2>${esc(d.kop)}</h2>` : ''}${beeld(d.vis, stap, laatst.dia === dia ? laatst.stap : -1)}</div>
        <div class="film-tekst">${regels.map((r, i) => `<p class="${i === regel ? 'nu' : ''}">${esc(r.t)}</p>`).join('')}</div>
        <div class="film-balk">${film.map((_, i) => `<i class="${i < dia ? 'al' : i === dia ? 'nu' : ''}"></i>`).join('')}</div>
        <div class="film-knoppen"><button class="rond" data-f="terug" aria-label="Vorige">⏮</button><button class="rond groot" data-f="pauze" aria-label="${speelt ? 'Pauze' : 'Afspelen'}">${speelt ? '⏸' : '▶'}</button><button class="rond" data-f="verder" aria-label="Volgende">⏭</button>
          <button class="rond ${geluid && kanPraten() ? '' : 'uit'}" data-f="geluid" title="${kanPraten() ? 'Voorlezen aan/uit' : 'Geen Nederlandse stem op dit apparaat: lees mee'}">${geluid && kanPraten() ? '🔊' : '🔇'}</button>
          <span class="flex"></span><button class="spel-knop ${dia === film.length - 1 && regel === film[dia].regels.length - 1 ? 'glim' : 'zacht'}" data-f="klaar">${esc(klaarTekst)} →</button></div></div>`;
      root.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => knop(b.dataset.f)));
      beweeg(root); laatst = { dia, stap };
    }
    function volgende() {
      const d = film[dia];
      if (regel < d.regels.length - 1) regel += 1;
      else if (dia < film.length - 1) { dia += 1; regel = 0; }
      else { speelt = false; teken(); return; }
      teken(); plan();
    }
    function plan() {
      stop(); if (!speelt) return;
      const mijn = token; const r = film[dia].regels[regel]; const tekst = r.t; const zeg = gesproken(r); const key = sleutel(zeg);
      const wacht = () => { if (mijn === token) timer = setTimeout(volgende, 900); };
      const stil = () => { if (mijn === token) timer = setTimeout(volgende, Math.max(2600, tekst.length * 60)); };
      const robot = () => {
        if (mijn !== token) return;
        if (stem && 'speechSynthesis' in window) {
          const u = new SpeechSynthesisUtterance(zeg); u.voice = stem; u.lang = stem.lang; u.rate = 0.95;
          u.onend = wacht; u.onerror = stil; speechSynthesis.speak(u);
        } else stil();
      };
      if (!geluid) stil();
      else if (heeftAudio(key)) {
        speler = new Audio(BASIS + 'audio/' + key + '.m4a'); speler.onended = wacht; speler.onerror = robot;
        speler.play().catch(robot);
      } else robot();
    }
    function knop(f) {
      if (f === 'pauze') { speelt = !speelt; if (!speelt) stop(); teken(); if (speelt) plan(); }
      if (f === 'verder') { stop(); if (dia < film.length - 1) { dia += 1; regel = 0; } else regel = film[dia].regels.length - 1; teken(); plan(); }
      if (f === 'terug') { stop(); if (regel > 0) regel = 0; else if (dia > 0) dia -= 1; teken(); plan(); }
      if (f === 'geluid') { geluid = !geluid; try { localStorage.setItem('ascend-oefen-geluid', geluid ? 'aan' : 'uit'); } catch { /* */ } stop(); teken(); plan(); }
      if (f === 'klaar') { stop(); klaar(); }
    }
    teken(); plan();
    return stop;
  }

  window.OefenFilm = { speel, beeld, beweeg, uitspraak, gesproken, sleutel, cijfers, PLEKKEN, factor };
})();
