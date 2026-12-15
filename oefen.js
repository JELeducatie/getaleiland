// Oefenwebsite ASCEND H4 klas 1. Werkt zonder server: voortgang in de browser en een bewaarcode;
// punten gaan via een QR-code naar ASCEND (de docent scant met 📷 Scan).
// Naast sterren (Kennis) toont de leerling vaardigheden: dagdoel (Zelfstandigheid), herstelpunten (Reflectie),
// in één keer goed (Effectiviteit), coach/helpen (Samenwerken) en het expertlevel (verdieping).
(function () {
  const { GAMES, WERELDEN, NIVEAUS, SLOTS, WEZENS, VORMEN } = window.OEFEN;
  const app = document.getElementById('app');
  const CODE_RE = /^([A-Z]{2}[0-9]|[0-9]{4,8})$/;
  const ROUND = 8;
  const PTS = { ster: 2, expertSter: 3, dagdoel: 1, herstel: 2, eersteKeer: 2 };
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const fnv = (text) => { let h = 0x811c9dc5; for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; };
  const hex4 = (value) => (value & 0xffff).toString(16).padStart(4, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const readCode = (text) => {
    let code = String(text || '').trim().toUpperCase().replace(/\s+/g, '');
    const fromMail = code.split('@')[0].match(/^[A-Z.]*?(\d{4,8})$/);
    if (!CODE_RE.test(code) && fromMail) code = fromMail[1];
    return CODE_RE.test(code) ? code : null;
  };

  // ---------- opslag ----------
  const KEY = 'ascend-oefen-v1';
  let state = null;
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* privémodus: alleen de bewaarcode werkt */ } };
  const fresh = (code, niveau) => ({ code, niveau, games: {}, dag: null, dagdoelen: 0, dagen: [], helpers: [], reflecties: 0 });
  const slot = (worldId, gameId) => `${state.niveau}:${worldId}:${gameId}`;
  const gameState = (worldId, gameId) => (state.games[slot(worldId, gameId)] ||= { best: 0, rondes: 0, fouten: {}, herstel: {}, eersteKeer: false });

  // ---------- punten ----------
  const worlds = () => WERELDEN[state.niveau];
  const worldPoints = (world) => world.games.reduce((sum, gameId) => sum + gameState(world.id, gameId).best * PTS.ster, 0);
  const worldMax = (world) => world.games.length * 3 * PTS.ster;
  const expertOpen = (world) => Boolean(world.expert) && world.games.every((gameId) => gameState(world.id, gameId).best === 3);
  const expertPoints = (world) => (world.expert ? gameState(world.id, world.expert).best * PTS.expertSter : 0);
  // ---------- wezens: de vorm volgt de wereldpunten ----------
  const worldRounds = (world) => [...world.games, ...(world.expert ? [world.expert] : [])].reduce((sum, gameId) => sum + gameState(world.id, gameId).rondes, 0);
  function stageOf(world) {
    if (!world.wezen || world.binnenkort || !worldRounds(world)) return -1;
    // Volgroeid pas met alle wereldpunten én minstens één expertster: zo kan een wezen geen stap overslaan
    const points = worldPoints(world); const max = worldMax(world);
    if (points >= max) return world.expert && expertPoints(world) <= 0 ? 2 : 3;
    return points >= Math.ceil(max * 2 / 3) ? 2 : points >= Math.ceil(max / 3) ? 1 : 0;
  }
  // Gouden glans: alle drie de expertsterren
  const glans = (world) => Boolean(world.expert) && expertPoints(world) >= 3 * PTS.expertSter;
  const wezenSrc = (world, stage) => `img/${world.wezen}-${VORMEN[Math.max(0, stage)].key}.webp`;
  function wezenImg(world, extra = '') {
    const stage = stageOf(world);
    if (!world.wezen) return '';
    if (stage < 0) return `<span class="wezen-wrap ${extra}"><img class="wezen onbekend" src="${wezenSrc(world, 0)}" alt="Nog niet gevonden"><b class="vraag">?</b></span>`;
    return `<span class="wezen-wrap ${extra} ${glans(world) ? 'glans' : ''}"><img class="wezen" src="${wezenSrc(world, stage)}" alt="${esc(WEZENS[world.wezen].naam)} (${VORMEN[stage].naam})"></span>`;
  }
  function stageText(world) {
    const stage = stageOf(world); const wezen = WEZENS[world.wezen];
    if (!wezen) return '';
    if (stage < 0) return `In ${wezen.gebied} verstopt zich een ei. Speel een ronde om het te vinden!`;
    const max = worldMax(world); const points = worldPoints(world);
    const needs = [0, Math.ceil(max / 3), Math.ceil(max * 2 / 3), max];
    if (stage === 3) return glans(world) ? `Je ${wezen.naam} is volgroeid en glanst van je expertsterren!` : `Je ${wezen.naam} is volgroeid! Haal alle drie de expertsterren voor een gouden glans.`;
    if (stage === 2 && points >= max) return `Je ${wezen.naam} is een tiener. Haal een expertster in het expertlevel, dan wordt hij volgroeid!`;
    const nog = needs[stage + 1] - points;
    return `Je ${wezen.naam} is nu ${stage === 0 ? 'een ei' : `een ${VORMEN[stage].naam}`}. Nog ${nog} ${nog === 1 ? 'punt' : 'punten'} tot ${VORMEN[stage + 1].key === 'stoer' ? 'de stoere vorm' : `${VORMEN[stage + 1].naam}`}.`;
  }
  function showEvolution(world, before, after, glansNieuw) {
    const wezen = WEZENS[world.wezen];
    const title = before < 0 ? `Je hebt een ei gevonden!` : glansNieuw && after === before ? `Je ${wezen.naam} glanst!` : `Je ${wezen.naam} evolueert!`;
    const text = before < 0 ? `In ${wezen.gebied} lag een ei van de ${wezen.naam}. Verdien punten en het komt uit.` : glansNieuw && after === before ? 'Je expertsterren geven je wezen een gouden glans. Dat ziet je team in de eindstrijd!' : `Van ${before === 0 ? 'ei' : VORMEN[before].naam} naar ${VORMEN[after].naam}. Hoe sterker je wezen, hoe meer schade in de eindstrijd tegen De Nulvreter.`;
    const box = document.createElement('div');
    box.className = 'evolve';
    box.innerHTML = `<div class="evolve-card"><div class="evolve-stage">${before >= 0 && after !== before ? `<img class="oud" src="${wezenSrc(world, before)}" alt="">` : ''}<span class="flits"></span>
      <span class="wezen-wrap nieuw ${glans(world) ? 'glans' : ''}"><img class="wezen" src="${wezenSrc(world, after)}" alt="${esc(wezen.naam)}"></span></div>
      <h1>${esc(title)}</h1><p>${esc(text)}</p><button class="primary big" id="evolve-ok">Gaaf!</button></div>`;
    document.body.appendChild(box);
    box.querySelector('#evolve-ok').addEventListener('click', () => box.remove());
  }

  const herstelpunten = () => Object.values(state.games).reduce((sum, gs) => sum + Object.keys(gs.herstel || {}).length, 0);
  const eersteKeer = () => Object.values(state.games).filter((gs) => gs.eersteKeer).length;
  const skills = () => ({ Z: state.dagdoelen * PTS.dagdoel, R: herstelpunten() * PTS.herstel, E: eersteKeer() * PTS.eersteKeer });
  const totalPoints = () => {
    const s = skills();
    return worlds().reduce((sum, world) => sum + worldPoints(world) + expertPoints(world), 0) + s.Z + s.R + s.E;
  };

  // ---------- bewaarcode: leerlingcode + sterren, in-één-keer, dagdoelen en herstelpunten + controle ----------
  const B32 = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const bitsOf = (value, length) => Math.max(0, Math.min(2 ** length - 1, value)).toString(2).padStart(length, '0');
  function bewaarcode() {
    const mijn = SLOTS.filter((key) => key.startsWith(state.niveau + ':'));
    let bits = (state.niveau === '1VWO' ? '011' : '001') + (state.niveau === '1MH' ? '1' : '0') + bitsOf(mijn.length, 6);
    for (const key of mijn) { const gs = state.games[key] || {}; bits += bitsOf(gs.best || 0, 2) + (gs.eersteKeer ? '1' : '0') + bitsOf(Object.keys(gs.herstel || {}).length, 3); }
    bits += bitsOf(state.dagdoelen, 6) + bitsOf(state.dagen.length, 6);
    const check = bitsOf(fnv(`${state.code}|${bits}`) & 0x3ff, 10);
    bits = (bits + check).padEnd(Math.ceil((bits.length + 10) / 5) * 5, '0');
    let out = '';
    for (let i = 0; i < bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5), 2)];
    return `${state.code}-${out.match(/.{1,4}/g).join('-')}`;
  }
  function leesBewaarcode(text) {
    const clean = String(text || '').trim().toUpperCase().replace(/\s+/g, '');
    const match = clean.match(/^([A-Z]{2}[0-9]|[0-9]{4,8})-([2-9A-HJ-NP-Z-]+)$/);
    if (!match) return null;
    const bits = [...match[2].replace(/-/g, '')].map((char) => B32.indexOf(char).toString(2).padStart(5, '0')).join('');
    if (bits.slice(0, 3) !== '001' && bits.slice(0, 3) !== '011') return null;
    const count = parseInt(bits.slice(4, 10), 2);
    const length = 10 + count * 6 + 12;
    const body = bits.slice(0, length);
    if (bitsOf(fnv(`${match[1]}|${body}`) & 0x3ff, 10) !== bits.slice(length, length + 10)) return null;
    const restored = fresh(match[1], bits.slice(0, 3) === '011' ? '1VWO' : bits[3] === '1' ? '1MH' : '1HV');
    const mijn = SLOTS.filter((key) => key.startsWith(restored.niveau + ':'));
    for (let index = 0; index < count && index < mijn.length; index += 1) {
      const part = body.slice(10 + index * 6, 16 + index * 6);
      const best = parseInt(part.slice(0, 2), 2); const herstel = parseInt(part.slice(3), 2);
      if (best || herstel) restored.games[mijn[index]] = { best, rondes: best ? 1 : 0, fouten: {}, herstel: Object.fromEntries(Array.from({ length: herstel }, (_, i) => [`oud${i}`, true])), eersteKeer: part[2] === '1', uitlegGezien: true };
    }
    restored.dagdoelen = parseInt(body.slice(length - 12, length - 6), 2);
    restored.dagen = Array.from({ length: parseInt(body.slice(length - 6), 2) }, (_, i) => `eerder-${i}`);
    return restored;
  }

  // ---------- QR voor ASCEND: AS2|niveau|code|41:pts/max,X41:pts/max|Z,R,E|helpers|controle ----------
  function scanPayload() {
    const parts = [];
    for (const world of worlds().filter((item) => item.games.length)) {
      parts.push(`${world.id}:${worldPoints(world)}/${worldMax(world)}`);
      if (world.expert) parts.push(`X${world.id}:${expertPoints(world)}/${3 * PTS.expertSter}`);
    }
    const s = skills();
    const helpers = state.helpers.map((h) => `${h.code}.${h.slot.split(':').slice(1).join('.')}`).join(',');
    // Oefenstatistiek: rondes, gestelde en goede vragen, en de drie minigames met de meeste fouten
    let rondes = 0; let gesteld = 0; let goed = 0; const perGame = [];
    for (const [key, gs] of Object.entries(state.games)) {
      if (!key.startsWith(`${state.niveau}:`)) continue;
      rondes += gs.rondes || 0; gesteld += gs.gesteld || 0; goed += gs.goed || 0;
      const fout = (gs.gesteld || 0) - (gs.goed || 0);
      if (fout > 0) perGame.push([key.split(':').pop(), fout]);
    }
    const zwak = perGame.sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g, f]) => `${g}:${f}`);
    // Signalen: alleen aantallen (weggeklikt, waarvan goed, geplakt, binnen 2 s, goed na > 60 s, afgeraffelde rondes, vergelijkbare sommen, waarvan hersteld)
    const h = (state.hulp || {})[state.niveau];
    if (h) zwak.push(`~${h.w || 0}.${h.wg || 0}.${h.p || 0}.${h.s || 0}.${h.t || 0}.${h.r || 0}.${h.hk || 0}.${h.hh || 0}`);
    const body = `AS2|${state.niveau}|${state.code}|${parts.join(',')}|Z${s.Z},R${s.R},E${s.E}|${helpers}|S${rondes}.${gesteld}.${goed}${zwak.length ? ';' + zwak.join(',') : ''}`;
    return `${body}|${hex4(fnv(`${body}|ascend-oefen`))}`;
  }

  // ---------- dagdoel (Zelfstandigheid) ----------
  const dag = () => (state.dag && state.dag.datum === today() ? state.dag : null);
  function countRound() {
    if (!state.dagen.includes(today())) state.dagen.push(today());
    const d = dag();
    if (!d) return '';
    d.rondes += 1;
    if (!d.gehaald && d.rondes >= d.doel) { d.gehaald = true; state.dagdoelen += 1; return `Dagdoel gehaald: ${d.doel} ${d.doel === 1 ? 'ronde' : 'rondes'}! +${PTS.dagdoel} punt Zelfstandigheid.`; }
    return '';
  }

  // ---------- schermen ----------
  const stars = (count, max = 3) => Array.from({ length: max }, (_, index) => `<span class="star ${index < count ? 'on' : ''}">★</span>`).join('');
  const header = (back) => `<header class="top">${back ? `<button class="ghost back" data-go="${back}">← ${back === 'kaart' ? 'Kaart' : 'Terug'}</button>` : '<span class="logo">✦</span>'}
    <div class="who"><b>Getaleiland</b><small>${state ? `${esc(state.code)} · ${esc(NIVEAUS[state.niveau])}` : 'ASCEND · H4 klas 1'}</small></div>
    ${state ? `<div class="pts"><span>⭐</span><b>${totalPoints()}</b></div>` : ''}</header>`;

  function renderStart(message = '') {
    app.innerHTML = `${header()}<section class="card hero"><h1>Oefenen met H4</h1>
      <p>Volg de uitleg, speel de minigames en verdien punten voor de avatar van je team. Je docent scant je punten met een QR-code.</p>
      <label class="field" for="code">Jouw leerlingnummer (alleen de cijfers)</label>
      <input id="code" class="code" maxlength="60" autocomplete="off" placeholder="bijv. 123456">
      <p class="hint">Je leerlingnummer zit in je schoolmail: alleen de cijfers na de letters. Heb je een codestrookje, dan mag je ook die code gebruiken.</p>
      <div class="field">Jouw klas</div>
      <div class="choices">${Object.entries(NIVEAUS).map(([key, label]) => `<button class="choice" data-niveau="${key}">${esc(label)}</button>`).join('')}</div>
      <div class="error" id="err">${esc(message)}</div></section>
      <section class="card"><h2>Verder op een andere laptop?</h2><p class="hint">Vul je bewaarcode in, dan gaat je voortgang mee.</p>
      <div class="row"><input id="restore" class="code" placeholder="bijv. 123456-K7P2-QX9A" autocomplete="off"><button class="primary" id="restore-go">Verder</button></div>
      <div class="error" id="err2"></div></section>`;
    const input = document.getElementById('code');
    app.querySelectorAll('[data-niveau]').forEach((button) => button.addEventListener('click', () => {
      const code = readCode(input.value);
      if (!code) { document.getElementById('err').textContent = 'Typ eerst je leerlingnummer (alleen de cijfers) of je code van twee letters en een cijfer.'; input.focus(); return; }
      const old = load();
      state = old && old.code === code && old.niveau === button.dataset.niveau ? { ...fresh(code, old.niveau), ...old } : fresh(code, button.dataset.niveau);
      save(); renderMap();
    }));
    document.getElementById('restore-go').addEventListener('click', () => {
      const restored = leesBewaarcode(document.getElementById('restore').value);
      if (!restored) { document.getElementById('err2').textContent = 'Deze bewaarcode klopt niet. Controleer de letters en cijfers.'; return; }
      state = restored; save(); renderMap('Je voortgang is teruggezet.');
    });
  }

  function dagdoelCard() {
    const d = dag();
    if (!d) {
      return `<section class="card goal"><h2>🎯 Wat is je doel voor vandaag?</h2><p class="hint">Kies hoeveel rondes je vandaag wilt spelen. Haal je je dagdoel, dan krijg je een punt voor Zelfstandigheid.</p>
        <div class="choices">${[1, 2, 3].map((n) => `<button class="choice" data-doel="${n}">${n} ${n === 1 ? 'ronde' : 'rondes'}</button>`).join('')}</div></section>`;
    }
    return `<section class="card goal small-goal"><b>🎯 Dagdoel: ${Math.min(d.rondes, d.doel)} van ${d.doel} ${d.doel === 1 ? 'ronde' : 'rondes'}</b>${d.gehaald ? ' <span class="badge">gehaald ✓</span>' : ''}
      <span class="bar dark"><i style="width:${Math.min(100, Math.round(d.rondes / d.doel * 100))}%"></i></span></section>`;
  }

  function skillsCard() {
    const s = skills();
    const coach = Object.entries(state.games).filter(([key, gs]) => key.startsWith(state.niveau) && gs.best === 3 && GAMES[key.split(':')[2]] && !GAMES[key.split(':')[2]].expert).map(([key]) => GAMES[key.split(':')[2]].titel);
    const items = [
      ['Zelfstandigheid', `${state.dagdoelen} ${state.dagdoelen === 1 ? 'dagdoel' : 'dagdoelen'} gehaald · ${state.dagen.length} ${state.dagen.length === 1 ? 'dag' : 'dagen'} geoefend`, s.Z],
      ['Reflectie', `${herstelpunten()} ${herstelpunten() === 1 ? 'herstelpunt' : 'herstelpunten'}: een fout die je niet meer maakt`, s.R],
      ['Effectiviteit', `${eersteKeer()} ${eersteKeer() === 1 ? 'minigame' : 'minigames'} in één keer foutloos`, s.E],
      ['Samenwerken', `${state.helpers.length ? `Geholpen door ${state.helpers.length} ${state.helpers.length === 1 ? 'teamgenoot' : 'teamgenoten'}` : 'Help een teamgenoot: als coach krijg je de helpersbonus in ASCEND'}`, null]
    ];
    return `<section class="card skills"><h2>Jouw vaardigheden</h2><ul>${items.map(([name, text, pts]) => `<li><b>${name}</b><span>${esc(text)}</span>${pts != null ? `<em>${pts} p</em>` : ''}</li>`).join('')}</ul>
      ${coach.length ? `<p class="coach">🏅 Jij bent <b>coach</b> van: ${coach.map(esc).join(', ')}. Help een teamgenoot die hier vastloopt!</p>` : ''}</section>`;
  }

  function islandMap(list) {
    return `<section class="island"><img class="kaart" src="img/getaleiland.webp" alt="Kaart van Getaleiland">
      ${list.filter((world) => world.wezen).map((world) => { const plek = WEZENS[world.wezen]; return `<button class="plek ${world.binnenkort ? 'dicht' : ''}" style="left:${plek.x}%;top:${plek.y}%;width:${[9, 9, 11, 13, 15][stageOf(world) + 1]}%" ${world.binnenkort ? 'disabled' : `data-world="${world.id}"`} aria-label="§ ${world.nr} ${esc(world.titel)}">
        ${wezenImg(world)}<span class="label">§ ${world.nr}</span></button>`; }).join('')}
      <span class="krater" title="Hier woont De Nulvreter"><img src="img/nulvreter.webp" alt=""><span class="label">De Nulvreter</span></span></section>`;
  }

  function renderMap(notice = '') {
    const list = worlds();
    app.innerHTML = `${header()}${notice ? `<div class="toast">${esc(notice)}</div>` : ''}${dagdoelCard()}${islandMap(list)}<section class="actions">
      <button class="primary big" data-go="scan">📱 Punten laten scannen</button><button class="ghost" data-go="bewaar">💾 Bewaarcode</button><button class="ghost" data-go="uit">Wissel van leerling</button></section>
      <p class="hint eerlijk">✋ Oefen zelf, zonder internet of hulp van anderen. Een rekenmachine mag: gebruik 🧮 bij de som of je eigen rekenmachine. Je docent ziet het als je tijdens een som naar een ander venster gaat of een antwoord plakt.</p>
      <section class="worlds">${list.map((world) => {
        const points = worldPoints(world) + expertPoints(world); const max = worldMax(world) + (world.expert ? 3 * PTS.expertSter : 0);
        return `<button class="world ${world.binnenkort ? 'locked' : ''}" style="--w:${world.kleur}" ${world.binnenkort ? 'disabled' : `data-world="${world.id}"`}>
          ${wezenImg(world, 'mini')}<span class="nr">§ ${world.nr}${expertOpen(world) ? ' · 🧠 expert open' : ''}</span><strong>${esc(world.titel)}</strong>
          ${world.binnenkort ? '<small>Binnenkort</small>' : `<span class="bar"><i style="width:${max ? Math.round(points / max * 100) : 0}%"></i></span><small>${points} van ${max} punten · ${world.games.length} minigames${world.expert ? ' + expert' : ''}</small>`}</button>`;
      }).join('')}</section>${skillsCard()}`;
    app.querySelectorAll('[data-doel]').forEach((button) => button.addEventListener('click', () => { state.dag = { datum: today(), doel: Number(button.dataset.doel), rondes: 0, gehaald: false }; save(); renderMap(); }));
  }

  function adviceFor(world) {
    let worst = null;
    for (const gameId of world.games) {
      const gs = gameState(world.id, gameId);
      for (const [type, count] of Object.entries(gs.fouten || {})) if (type !== 'anders' && !gs.herstel?.[type] && count >= 2 && (!worst || count > worst.count)) worst = { gameId, type, count };
    }
    if (!worst) return '';
    const game = GAMES[worst.gameId];
    return `<section class="card advice"><b>Tip voor jou</b><p>Bij ${esc(game.titel)} ging het al ${worst.count} keer mis op hetzelfde punt: ${esc(TIP[worst.type] || game.uitleg.valkuil || '')} Speel een ronde zonder deze fout en je krijgt een herstelpunt.</p><button class="ghost" data-uitleg="${worst.gameId}">Lees de uitleg nog eens</button></section>`;
  }

  function gameRow(world, gameId) {
    const game = GAMES[gameId]; const gs = gameState(world.id, gameId);
    const locked = game.expert && !expertOpen(world);
    const tags = [gs.best === 3 && !game.expert ? '<span class="badge">🏅 coach</span>' : '', gs.eersteKeer ? '<span class="badge">⚡ in één keer</span>' : ''].join('');
    return `<div class="game card ${game.expert ? 'expert' : ''} ${locked ? 'locked' : ''}"><span class="icon">${locked ? '🔒' : game.icoon}</span><div><strong>${esc(game.titel)} ${tags}</strong>
      <small>${locked ? 'Gaat open als je bij alle minigames hierboven 3 sterren hebt.' : `${esc(game.leerdoel)} · ${gs.rondes} ${gs.rondes === 1 ? 'ronde' : 'rondes'}${game.expert ? ` · ${PTS.expertSter} punten per ster` : ''}`}</small><div class="stars">${stars(gs.best)}</div></div>
      ${locked ? '' : `<div class="game-buttons"><button class="ghost" data-uitleg="${gameId}">${game.film ? '🎬 Uitleg' : 'Uitleg'}</button><button class="primary" data-play="${gameId}">Speel ▶</button></div>`}</div>`;
  }

  function renderWorld(worldId) {
    const world = worlds().find((item) => item.id === worldId);
    if (!world) return renderMap();
    current.world = world;
    app.innerHTML = `${header('kaart')}<section class="card world-head" style="--w:${world.kleur};--bg:url(img/getaleiland.webp);--bx:${WEZENS[world.wezen]?.x ?? 50}%;--by:${WEZENS[world.wezen]?.y ?? 50}%">${wezenImg(world, 'groot')}<span class="nr">§ ${world.nr} · ${esc(WEZENS[world.wezen]?.gebied || '')}</span><h1>${esc(world.titel)}</h1>
      <p class="stage-text">${esc(stageText(world))}</p>
      <p class="hint">Per minigame tot 3 sterren (${PTS.ster} punten per ster). Overal 3 sterren? Dan gaat het expertlevel open.</p>
      <p class="hint eerlijk">✋ Oefen zelf, zonder internet of hulp van anderen. Een rekenmachine mag: gebruik 🧮 bij de som of je eigen rekenmachine. Je docent ziet het als je tijdens een som naar een ander venster gaat of een antwoord plakt.</p>
      <span class="bar"><i style="width:${Math.round(worldPoints(world) / worldMax(world) * 100)}%"></i></span><small>${worldPoints(world)} van ${worldMax(world)} punten</small></section>
      ${adviceFor(world)}
      <section class="games" style="--w:${world.kleur}">${world.games.map((gameId) => gameRow(world, gameId)).join('')}${world.expert ? gameRow(world, world.expert) : ''}</section>`;
  }

  let stopFilm = null;
  function renderUitleg(gameId, then) {
    const game = GAMES[gameId]; const u = game.uitleg;
    const film = game.film ? (Array.isArray(game.film) ? game.film : game.film[state.niveau.slice(1)] || game.film.HV) : null;
    if (film && window.OefenFilm) {
      app.innerHTML = `${header(`wereld:${current.world.id}`)}<section class="paneel film-paneel" id="film"></section>
        <details class="paneel spiek"><summary>📝 Spiekbriefje: ${esc(u.titel)}</summary><ol>${u.stappen.map((step) => `<li>${esc(step)}</li>`).join('')}</ol>
        ${u.voorbeeld ? `<div class="example"><b>Voorbeeld</b> ${esc(u.voorbeeld)}</div>` : ''}${u.valkuil ? `<div class="trap"><b>Let op</b> ${esc(u.valkuil)}</div>` : ''}</details>`;
      stopFilm = window.OefenFilm.speel(document.getElementById('film'), film, { titel: game.titel, klaarTekst: 'Ik ga oefenen', klaar: () => startGame(gameId, true, true) });
      return;
    }
    app.innerHTML = `${header(`wereld:${current.world.id}`)}<section class="card uitleg"><span class="icon">${game.icoon}</span><h1>${esc(u.titel)}</h1>
      <ol>${u.stappen.map((step) => `<li>${esc(step)}</li>`).join('')}</ol>
      ${u.voorbeeld ? `<div class="example"><b>Voorbeeld</b><br>${esc(u.voorbeeld)}</div>` : ''}
      ${u.valkuil ? `<div class="trap"><b>Let op</b><br>${esc(u.valkuil)}</div>` : ''}
      <button class="primary big" data-play="${gameId}" data-skip-help="1">${then === 'play' ? 'Begrepen, ik ga spelen' : 'Speel deze minigame'}</button></section>`;
  }

  // ---------- spelen ----------
  const current = { world: null, game: null, gameId: null, index: 0, correct: 0, fouten: {}, vraag: null, chosen: [], answered: false, helper: null, total: ROUND };
  const TIP = { langer: 'meer cijfers achter de komma betekent niet groter.', vergelijk: 'vergelijk cijfer voor cijfer, de tienden eerst.', richting: 'keer = groter = komma naar rechts; gedeeld door = kleiner = komma naar links.',
    plaatsen: 'tel het aantal nullen: zoveel plaatsen schuift de komma.', nullen: 'vul aan met nullen als er te weinig cijfers zijn; bij grote getallen blijven de nullen staan.', afknippen: 'niet afknippen: kijk naar het cijfer erna (5 of hoger = omhoog).',
    nul: 'op één decimaal schrijf je ook de nul: 8,0.', plek: 'zoek eerst de goede plek (welk cijfer).', cijfer: 'geef de waarde, niet alleen het cijfer.', grens: 'let goed op de grenzen.', expert: 'bedenk eerst een aanpak en schrijf tussenstappen op.' };
  const FOUTNAAM = { langer: 'langer is groter', vergelijk: 'vergelijken', richting: 'verkeerde kant op', plaatsen: 'aantal plaatsen', nullen: 'nullen vergeten', afknippen: 'afknippen', nul: 'nul vergeten', plek: 'verkeerde plek', cijfer: 'cijfer i.p.v. waarde', grens: 'grens', expert: 'aanpak' };

  function startGame(gameId, skipHelp = false, filmGezien = false) {
    if (stopFilm) { stopFilm(); stopFilm = null; }
    current.gameId = gameId; current.game = GAMES[gameId]; current.index = 0; current.correct = 0; current.fouten = {}; current.total = current.game.vragen || ROUND;
    current.raffel = 0; current.foutGehad = false; current.herstel = false;
    const gs = gameState(current.world.id, gameId);
    // Een ronde die halverwege is afgebroken (verversen, terug) gaat verder waar hij was: fouten blijven tellen
    if (gs.lopend && gs.lopend.total === current.total) {
      current.index = gs.lopend.index; current.correct = gs.lopend.correct; current.fouten = { ...gs.lopend.fouten }; current.helper = gs.lopend.helper || null;
      current.hervat = true;
      return nextQuestion();
    }
    if (!filmGezien && !gs.rondes && !gs.uitlegGezien) { gs.uitlegGezien = true; save(); renderUitleg(gameId, 'play'); return; }
    // Samenwerken: liep je hier vast? Wie heeft je geholpen?
    const helped = state.helpers.some((h) => h.slot === slot(current.world.id, gameId));
    if (!skipHelp && !current.game.expert && gs.rondes >= 1 && gs.best <= 1 && !helped) return renderHelpVraag();
    nextQuestion();
  }

  function renderHelpVraag() {
    app.innerHTML = `${header(`wereld:${current.world.id}`)}<section class="card"><h1>🤝 Heeft een teamgenoot je geholpen?</h1>
      <p>Dit onderdeel ging nog niet zo goed. Heeft een teamgenoot (een coach met 3 sterren) het je uitgelegd? Vul dan zijn of haar leerlingnummer in. Ga je er deze ronde op vooruit, dan krijgt je helper een helpersbonus in ASCEND.</p>
      <div class="row"><input id="helper" class="code" placeholder="leerlingnummer helper" autocomplete="off"><button class="primary" id="helper-go">Spelen</button></div>
      <div class="error" id="err"></div><button class="ghost" id="helper-skip">Niemand, ik ga zelf verder</button></section>`;
    document.getElementById('helper-go').addEventListener('click', () => {
      const code = readCode(document.getElementById('helper').value);
      if (!code) { document.getElementById('err').textContent = 'Dat is geen leerlingnummer. Alleen de cijfers, of de code van twee letters en een cijfer.'; return; }
      if (code === state.code) { document.getElementById('err').textContent = 'Je kunt jezelf niet als helper invullen.'; return; }
      current.helper = code; nextQuestion();
    });
    document.getElementById('helper-skip').addEventListener('click', () => { current.helper = null; nextQuestion(); });
  }

  function nextQuestion() {
    if (current.index >= current.total) return finishRound();
    window.OEFEN_NIVEAU = state.niveau;
    // Leercurve: eerste drie vragen basis, dan midden, de laatste vragen op het niveau van de contextopgaven
    window.OEFEN_FASE = current.game.expert ? 2 : current.index < 3 ? 0 : current.index < 6 ? 1 : 2;
    // Binnen één ronde geen dubbele sommen, en bij een expertlevel geen hetzelfde soort som (zelfde tekst zonder getallen)
    if (!current.index || !current.gehad) current.gehad = new Set();
    const sjabloon = (v) => (current.game.expert ? String(v.sub || '').split('-')[0] + '|' + String(v.tekst).replace(/[\d.,  ]+/g, '#') : String(v.tekst));
    // En over rondes heen: de laatste 40 sommen van deze minigame komen niet meteen terug
    const recentKey = slot(current.world.id, current.gameId);
    state.recent ||= {}; const recent = (state.recent[recentKey] ||= []);
    let v = current.game.vraag();
    for (let poging = 0; poging < 40 && (current.gehad.has(sjabloon(v)) || (poging < 30 && recent.includes(String(v.tekst)))); poging += 1) v = current.game.vraag();
    current.gehad.add(sjabloon(v));
    recent.push(String(v.tekst)); if (recent.length > 40) recent.splice(0, recent.length - 40);
    current.vraag = v; current.chosen = []; current.answered = false;
    current.tStart = Date.now(); current.weg = false; current.plak = false;
    renderQuestion();
    if (current.hervat) {
      current.hervat = false;
      app.querySelector('.play')?.insertAdjacentHTML('afterbegin', `<div class="toast hervat">Je gaat verder met je ronde: vraag ${current.index + 1} van ${current.total}, ${current.correct} goed tot nu toe. Fouten blijven meetellen.</div>`);
    }
  }

  // Na een fout: een vergelijkbare som, om te zien of het een slordigheid was (telt niet mee voor de sterren)
  function herstelQuestion() {
    const vorig = current.vraag;
    let v = current.game.vraag();
    for (let i = 0; i < 40 && (String(v.tekst) === String(vorig.tekst) || v.soort !== vorig.soort || (vorig.sub && v.sub !== vorig.sub)); i += 1) v = current.game.vraag();
    current.herstel = true; current.vraag = v; current.chosen = []; current.answered = false;
    current.tStart = Date.now(); current.weg = false; current.plak = false;
    renderQuestion();
  }

  // Lange sommen: elke zin op een eigen regel, de eigenlijke vraag (laatste zin) uitgelicht
  function zinnen(tekst) {
    const delen = String(tekst).split(/(?<=[.!?])\s+(?=[A-Z0-9€À-Ý])/).filter(Boolean);
    if (delen.length < 2) return esc(tekst);
    return delen.map((z, i) => `<span class="zin ${i === delen.length - 1 ? 'vraagzin' : ''}">${esc(z)}</span>`).join('');
  }

  // Rekenmachine op de pagina zelf: dan hoeft niemand naar een ander venster (dat telt als wegklikken)
  const reken = { open: false, invoer: '', uitkomst: '' };
  function rekenUit(tekst) {
    const t = String(tekst).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '.');
    let i = 0;
    const getal = () => { const m = t.slice(i).match(/^\d+(\.\d+)?|^\.\d+/); if (!m) throw new Error('getal'); i += m[0].length; return Number(m[0]); };
    const factor = () => { if (t[i] === '-') { i += 1; return -factor(); } if (t[i] === '(') { i += 1; const w = som(); if (t[i] !== ')') throw new Error(')'); i += 1; return w; } return getal(); };
    const term = () => { let w = factor(); while (t[i] === '*' || t[i] === '/') { const op = t[i]; i += 1; const r = factor(); w = op === '*' ? w * r : w / r; } return w; };
    const som = () => { let w = term(); while (t[i] === '+' || t[i] === '-') { const op = t[i]; i += 1; const r = term(); w = op === '+' ? w + r : w - r; } return w; };
    const w = som(); if (i !== t.length || !Number.isFinite(w)) throw new Error('fout');
    return String(+w.toPrecision(12)).replace('.', ',');
  }
  function rekenHtml() {
    if (!reken.open) return '';
    const toetsen = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', ',', '=', '+', 'C', '⌫', '(', ')'];
    return `<div class="reken" id="reken"><div class="reken-scherm"><span>${esc(reken.invoer || '0')}</span><b>${reken.uitkomst ? '= ' + esc(reken.uitkomst) : ''}</b></div>
      <div class="reken-toetsen">${toetsen.map((k) => `<button type="button" data-reken="${k}" class="${'÷×−+='.includes(k) ? 'op' : ''}">${k}</button>`).join('')}</div></div>`;
  }
  function rekenToets(k) {
    if (k === 'C') { reken.invoer = ''; reken.uitkomst = ''; }
    else if (k === '⌫') reken.invoer = reken.invoer.slice(0, -1);
    else if (k === '=') { try { reken.uitkomst = rekenUit(reken.invoer); } catch { reken.uitkomst = 'fout'; } }
    else { if (reken.uitkomst && reken.uitkomst !== 'fout' && '÷×−+'.includes(k)) reken.invoer = reken.uitkomst; else if (reken.uitkomst) reken.invoer = ''; reken.uitkomst = ''; reken.invoer += k; }
    const plek = document.getElementById('reken'); if (plek) plek.outerHTML = rekenHtml();
  }
  document.addEventListener('click', (event) => {
    if (event.target.closest?.('#reken-knop')) { reken.open = !reken.open; const plek = document.getElementById('reken'); if (plek) plek.remove(); if (reken.open) document.querySelector('.answer-row')?.insertAdjacentHTML('afterend', rekenHtml()); return; }
    const toets = event.target.closest?.('[data-reken]'); if (toets) rekenToets(toets.dataset.reken);
  });

  function renderQuestion(feedback = null) {
    const v = current.vraag;
    const dots = Array.from({ length: current.total }, (_, index) => `<i class="${index < current.index ? 'done' : index === current.index ? 'now' : ''}"></i>`).join('');
    let body = '';
    if (v.soort === 'volgorde') {
      const vol = current.chosen.length === v.opties.length;
      body = `<div class="chosen">${current.chosen.map((item, i) => `<button class="chip on" data-gekozen="${i}" ${current.answered ? 'disabled' : ''}>${esc(item)}</button>`).join('') || '<span class="hint">Tik hieronder het kleinste getal eerst aan.</span>'}</div>
        ${current.chosen.length && !current.answered ? '<p class="hint sleep-hint">Tik een gekozen getal om het terug te zetten, of sleep het naar een andere plek.</p>' : ''}
        <div class="chips">${v.opties.map((item) => `<button class="chip" data-chip="${esc(item)}" ${current.chosen.includes(item) || current.answered ? 'disabled' : ''}>${esc(item)}</button>`).join('')}</div>
        ${current.answered ? '' : `<div class="row"><button class="primary" id="check" ${vol ? '' : 'disabled'}>Controleer</button><button class="ghost" id="reset" ${current.chosen.length ? '' : 'disabled'}>Alles wissen</button></div>`}`;
    } else if (v.soort === 'keuze') {
      body = `<div class="choices keuzes">${v.opties.map((item) => `<button class="choice ${current.answered && item === current.keuze ? 'picked' : ''}" data-keuze="${esc(item)}" ${current.answered ? 'disabled' : ''}>${esc(item)}</button>`).join('')}</div>`;
    } else {
      body = `<div class="answer-row"><input id="answer" inputmode="${v.soort === 'verhouding' ? 'text' : 'decimal'}" autocomplete="off" placeholder="${v.soort === 'verhouding' ? 'bijv. 3 : 4' : 'jouw antwoord'}" ${current.answered ? 'disabled' : ''}><button class="primary" id="check" ${current.answered ? 'disabled' : ''}>Controleer</button><button class="ghost reken-knop" id="reken-knop" type="button">🧮</button></div>${rekenHtml()}`;
    }
    const uitw = feedback && !feedback.goed && current.game.uitwerking ? current.game.uitwerking(v) : null;
    const fb = feedback ? (feedback.goed
      ? (current.herstel ? '<div class="feedback good"><b>Hersteld! 💪</b> Dat was dus een slordigheidsfoutje.</div>' : `<div class="feedback good"><b>${pick(['Goed!', 'Top!', 'Raak!', 'Yes!', 'Precies!'])}</b></div>`)
      : `<div class="feedback bad"><div class="fout-kop"><b>Nog niet</b><span>Het goede antwoord: <b>${esc(v.soort === 'volgorde' ? v.antwoord.join(' < ') : v.toon)}</b></span></div>
        <p class="wat-mis">💡 ${esc(feedback.uitleg)}</p>
        ${uitw ? `<div class="uitwerking"><h3>Zo pak je het aan</h3>${uitw.vis && window.OefenFilm ? `<div class="film-beeld mini">${window.OefenFilm.beeld(uitw.vis, 99, -1)}</div>` : ''}<ol>${uitw.stappen.map((step) => `<li>${esc(step)}</li>`).join('')}</ol></div>` : ''}
        <div class="row"><button class="spel-knop" id="next" data-label="${current.herstel ? 'Volgende som →' : 'Probeer een vergelijkbare som →'}">${current.herstel ? 'Volgende som →' : 'Probeer een vergelijkbare som →'}</button>${current.game.film ? `<button class="ghost" data-uitleg="${current.gameId}">🎬 Uitleg opnieuw</button>` : ''}</div></div>`) : '';
    const mood = feedback ? (feedback.goed ? 'blij' : 'oei') : '';
    app.innerHTML = `${header(`wereld:${current.world.id}`)}<section class="paneel play ${current.game.expert ? 'expert' : ''}" style="--w:${current.world.kleur}"><div class="play-head"><span class="icon">${current.game.icoon}</span><strong>${esc(current.game.titel)}</strong><span class="score">✔ ${current.correct}</span></div>
      <div class="voortgang">${dots}</div>
      <div class="arena"><div class="maatje ${mood}">${wezenImg(current.world)}</div><div class="vraagvak">${current.herstel ? '<p class="herkans-label">🔁 Vergelijkbare som: laat zien dat je het nu wel kunt. Telt niet mee voor je sterren.</p>' : ''}<p class="question">${zinnen(v.tekst)}</p>${v.vis && window.OefenFilm ? `<div class="film-beeld mini vraagbeeld">${window.OefenFilm.beeld(v.vis)}</div>` : ''}${body}<div class="error" id="err"></div></div></div>${fb}</section>`;
    if (uitw && window.OefenFilm) window.OefenFilm.beweeg(app);
    const input = document.getElementById('answer');
    if (input && !current.answered) { input.focus(); input.addEventListener('keydown', (event) => { if (event.key === 'Enter') check(); }); document.getElementById('check').addEventListener('click', check); }
    app.querySelectorAll('[data-chip]').forEach((button) => button.addEventListener('click', () => {
      current.chosen.push(button.dataset.chip); renderQuestion();
    }));
    if (v.soort === 'volgorde' && !current.answered) {
      document.getElementById('check')?.addEventListener('click', check);
      sleepbaar(app.querySelector('.chosen'));
    }
    app.querySelectorAll('[data-keuze]').forEach((button) => button.addEventListener('click', () => { current.keuze = button.dataset.keuze; check(); }));
    document.getElementById('reset')?.addEventListener('click', () => { current.chosen = []; renderQuestion(); });
    document.getElementById('next')?.addEventListener('click', () => {
      if (feedback && !feedback.goed && !current.herstel) return herstelQuestion();
      current.herstel = false; current.index += 1; nextQuestion();
    });
    // Na een fout eerst de uitleg: de knop werkt pas na 3 seconden
    const verder = document.getElementById('next');
    if (verder && feedback && !feedback.goed) {
      let n = 3; verder.disabled = true; verder.textContent = `Lees eerst de uitleg… ${n}`;
      const klok = setInterval(() => { n -= 1; if (!document.body.contains(verder)) return clearInterval(klok); if (n <= 0) { clearInterval(klok); verder.disabled = false; verder.textContent = verder.dataset.label; } else verder.textContent = `Lees eerst de uitleg… ${n}`; }, 1000);
    }
  }

  // Gekozen getallen: tikken = terugzetten, slepen = verplaatsen (muis en touch)
  function sleepbaar(box) {
    if (!box) return;
    box.querySelectorAll('[data-gekozen]').forEach((chip) => {
      chip.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        const van = Number(chip.dataset.gekozen); const x0 = event.clientX; const y0 = event.clientY; let sleept = false;
        chip.setPointerCapture(event.pointerId);
        const beweeg = (e) => {
          const dx = e.clientX - x0; const dy = e.clientY - y0;
          if (!sleept && Math.hypot(dx, dy) > 8) { sleept = true; chip.classList.add('sleept'); }
          if (sleept) chip.style.transform = `translate(${dx}px,${dy}px) scale(1.08)`;
        };
        const los = (e) => {
          chip.removeEventListener('pointermove', beweeg); chip.removeEventListener('pointerup', los); chip.removeEventListener('pointercancel', los);
          if (!sleept) { current.chosen.splice(van, 1); renderQuestion(); return; }
          const anderen = [...box.querySelectorAll('[data-gekozen]')].filter((c) => c !== chip);
          let naar = anderen.length;
          for (let i = 0; i < anderen.length; i += 1) {
            const r = anderen[i].getBoundingClientRect();
            const voor = e.clientY < r.top ? true : e.clientY > r.bottom ? false : e.clientX < r.left + r.width / 2;
            if (voor) { naar = i; break; }
          }
          const [item] = current.chosen.splice(van, 1); current.chosen.splice(naar, 0, item); renderQuestion();
        };
        chip.addEventListener('pointermove', beweeg); chip.addEventListener('pointerup', los); chip.addEventListener('pointercancel', los);
      });
    });
  }

  function check() {
    const v = current.vraag;
    const result = current.game.controleer(v, v.soort === 'volgorde' ? current.chosen : v.soort === 'keuze' ? current.keuze : document.getElementById('answer').value);
    if (result.leeg) { document.getElementById('err').textContent = result.melding || 'Typ een getal. Een komma mag, bijvoorbeeld 3,58.'; return; }
    current.answered = true;
    // Hulpmiddelen bijhouden (alleen tellingen)
    state.hulp ||= {}; const h = (state.hulp[state.niveau] ||= { w: 0, wg: 0, p: 0, s: 0, t: 0 });
    const duur = Date.now() - (current.tStart || Date.now());
    if (current.weg) { h.w += 1; if (result.goed) h.wg += 1; }
    if (current.plak) h.p += 1;
    if (duur < 2000) h.s += 1;
    if (result.goed && duur > 60000) h.t += 1;
    // Afraffelen: na een eerdere fout in deze ronde binnen 3 seconden weer fout
    if (!result.goed && duur < 3000 && current.foutGehad) current.raffel = (current.raffel || 0) + 1;
    if (current.herstel) {
      h.hk = (h.hk || 0) + 1; if (result.goed) h.hh = (h.hh || 0) + 1; save();
      renderQuestion(result);
      if (result.goed) setTimeout(() => { if (current.herstel && current.answered) { current.herstel = false; current.index += 1; nextQuestion(); } }, 1600);
      return;
    }
    if (!result.goed) current.foutGehad = true;
    const bewaar = () => { gameState(current.world.id, current.gameId).lopend = { index: current.index + 1, correct: current.correct, fouten: { ...current.fouten }, total: current.total, helper: current.helper || null }; save(); };
    if (result.goed) {
      current.correct += 1; bewaar();
      renderQuestion(result);
      setTimeout(() => { current.index += 1; nextQuestion(); }, 900);
    } else {
      current.fouten[result.fout] = (current.fouten[result.fout] || 0) + 1; bewaar();
      renderQuestion(result);
    }
  }

  // Wegklikken tijdens een som (ander tabblad of programma) en plakken in het antwoordveld
  const somBezig = () => current.vraag && !current.answered && document.querySelector('.play');
  const merkWeg = () => { if (somBezig()) current.weg = true; };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return merkWeg();
    if (somBezig() && current.weg && !document.querySelector('.toast.weg')) document.querySelector('.play')?.insertAdjacentHTML('afterbegin', '<div class="toast hervat weg">Je ging naar een ander venster tijdens deze som. Rekenmachine nodig? Gebruik 🧮 naast het antwoordvak of je eigen rekenmachine.</div>');
  });
  window.addEventListener('blur', merkWeg);
  document.addEventListener('paste', (event) => { if (event.target?.id === 'answer' && somBezig()) current.plak = true; });

  function finishRound() {
    const gs = gameState(current.world.id, current.gameId);
    const total = current.total;
    const earned = current.correct >= total ? 3 : current.correct >= total - 2 ? 2 : current.correct >= total / 2 ? 1 : 0;
    delete gs.lopend;
    const before = gs.best; const firstRound = gs.rondes === 0;
    gs.gesteld = (gs.gesteld || 0) + current.total; gs.goed = (gs.goed || 0) + current.correct;
    const stageBefore = stageOf(current.world); const glansBefore = glans(current.world);
    const messages = [];
    // Afgeraffeld: na een fout steeds snel fout doorgeklikt → telt niet voor dagdoel en herstelpunten
    const afgeraffeld = (current.raffel || 0) >= 3;
    if (afgeraffeld) { state.hulp ||= {}; const hr = (state.hulp[state.niveau] ||= { w: 0, wg: 0, p: 0, s: 0, t: 0 }); hr.r = (hr.r || 0) + 1; }
    // Reflectie: een fout die je eerder maakte en nu niet meer (bij minstens 6 van de 8 goed) = herstelpunt
    if (current.correct >= total - 2 && !afgeraffeld) {
      for (const type of Object.keys(gs.fouten || {})) {
        if (type === 'anders' || gs.herstel[type] || current.fouten[type]) continue;
        gs.herstel[type] = true;
        messages.push(`Herstelpunt (+${PTS.herstel} Reflectie): je maakt de fout "${FOUTNAAM[type] || type}" niet meer.`);
      }
    }
    for (const [type, count] of Object.entries(current.fouten)) gs.fouten[type] = (gs.fouten[type] || 0) + count;
    gs.best = Math.max(gs.best, earned); gs.rondes += 1;
    // Effectiviteit: in de allereerste ronde meteen 3 sterren
    if (firstRound && earned === 3) { gs.eersteKeer = true; messages.push(`In één keer foutloos: +${PTS.eersteKeer} punten Effectiviteit.`); }
    // Samenwerken: vooruit gegaan na hulp → helper krijgt de bonus in ASCEND
    if (current.helper && earned > before) {
      state.helpers.push({ code: current.helper, slot: slot(current.world.id, current.gameId) });
      messages.push(`Je bent vooruitgegaan met hulp van ${current.helper}. Laat je punten scannen: dan krijgt je helper de helpersbonus.`);
    }
    current.helper = null;
    const stageAfter = stageOf(current.world); const glansNieuw = glans(current.world) && !glansBefore;
    const dagMelding = afgeraffeld ? '' : countRound();
    if (dagMelding) messages.push(dagMelding);
    if (afgeraffeld) messages.push('Je klikte snel door na een fout. Deze ronde telt niet mee voor je dagdoel. Bij een fout leer je het meest van de uitleg.');
    current.raffel = 0; current.foutGehad = false; current.herstel = false;
    save();
    const extra = (gs.best - before) * (current.game.expert ? PTS.expertSter : PTS.ster);
    const fouten = Object.values(current.fouten).reduce((sum, count) => sum + count, 0);
    const top = Object.entries(current.fouten).sort((a, b) => b[1] - a[1])[0];
    app.innerHTML = `${header(`wereld:${current.world.id}`)}<section class="card result"><h1>${current.correct} van ${total} goed</h1><div class="stars big">${stars(earned)}</div>
      <p>${earned === 3 ? 'Foutloos! Dat is het maximum voor deze minigame.' : extra ? `Nieuw record: +${extra} punten.` : `Je beste score blijft ${gs.best} ${gs.best === 1 ? 'ster' : 'sterren'}.`}</p>
      ${messages.map((text) => `<div class="toast">${esc(text)}</div>`).join('')}
      ${fouten ? `<div class="reflect" id="reflect"><b>Waarom ging het mis?</b>${top && TIP[top[0]] ? `<p class="hint">Je vaakste fout: ${esc(TIP[top[0]])}</p>` : ''}
        <div class="choices">${[['regel', 'Ik snap de regel nog niet'], ['slordig', 'Ik was slordig'], ['lezen', 'Ik las de vraag niet goed'], ['weetniet', 'Weet ik niet']].map(([key, label]) => `<button class="choice light" data-reden="${key}">${label}</button>`).join('')}</div>
        <div id="reflect-tip"></div></div>` : ''}
      <div class="row ${fouten ? 'wait' : ''}" id="after"><button class="primary" data-play="${current.gameId}" data-skip-help="1">Nog een ronde</button><button class="ghost" data-go="wereld:${current.world.id}">Naar de wereld</button></div></section>`;
    app.querySelectorAll('[data-reden]').forEach((button) => button.addEventListener('click', () => {
      state.reflecties += 1; save();
      const tips = { regel: 'Lees de uitleg nog eens rustig, of vraag een coach uit je team.', slordig: 'Kijk je antwoord nog één keer na voordat je op Controleer drukt.', lezen: 'Lees de vraag hardop in je hoofd en onderstreep wat er gevraagd wordt.', weetniet: 'Vergelijk jouw antwoord met het goede antwoord: waar zit het verschil?' };
      document.getElementById('reflect-tip').innerHTML = `<p class="tipline">${esc(tips[button.dataset.reden])}</p>${button.dataset.reden === 'regel' ? `<button class="ghost" data-uitleg="${current.gameId}">Uitleg</button>` : ''}`;
      app.querySelectorAll('[data-reden]').forEach((other) => other.classList.toggle('picked', other === button));
      document.getElementById('after').classList.remove('wait');
    }));
    if (current.world.wezen && (stageAfter > stageBefore || glansNieuw)) setTimeout(() => showEvolution(current.world, stageBefore, stageAfter, glansNieuw), 400);
  }

  function renderScan() {
    const payload = scanPayload();
    const s = skills();
    app.innerHTML = `${header('kaart')}<section class="card qrbox"><h1>Laat je docent scannen</h1><div id="qr" class="qr"></div>
      <p class="hint">Code ${esc(state.code)} · ${totalPoints()} punten. Scannen mag zo vaak als je wilt: ASCEND telt alleen wat er nieuw bij is gekomen.</p>
      <ul class="tally">${worlds().filter((world) => world.games.length).map((world) => `<li><span>§ ${world.nr} ${esc(world.titel)}</span><b>${worldPoints(world)} / ${worldMax(world)}</b></li>${world.expert ? `<li><span>§ ${world.nr} expertlevel</span><b>${expertPoints(world)} / ${3 * PTS.expertSter}</b></li>` : ''}`).join('')}
        <li><span>Zelfstandigheid (dagdoelen)</span><b>${s.Z}</b></li><li><span>Reflectie (herstelpunten)</span><b>${s.R}</b></li><li><span>Effectiviteit (in één keer)</span><b>${s.E}</b></li>
        ${state.helpers.length ? `<li><span>Geholpen door</span><b>${state.helpers.map((h) => esc(h.code)).join(', ')}</b></li>` : ''}</ul></section>`;
    const box = document.getElementById('qr');
    if (window.AscendQR?.toSVG) Promise.resolve(window.AscendQR.toSVG(payload, { width: 320, margin: 1 })).then((svg) => { box.innerHTML = svg; }).catch(() => { box.textContent = payload; });
    else box.textContent = payload;
  }

  function renderBewaar() {
    const code = bewaarcode();
    app.innerHTML = `${header('kaart')}<section class="card"><h1>Jouw bewaarcode</h1>
      <p>Je voortgang wordt op deze laptop vanzelf bewaard. Werk je een keer op een andere laptop (bijvoorbeeld een leenlaptop)? Vul daar deze code in bij "Verder op een andere laptop".</p>
      <div class="bewaarcode">${esc(code)}</div>
      <div class="row"><button class="primary" id="copy">Kopieer</button></div>
      <p class="hint">Schrijf de code in je schrift of maak een foto. De code verandert als je meer sterren of punten haalt: gebruik altijd de nieuwste. Laat je punten scannen voordat je van laptop wisselt; anders kan een helpersbonus verloren gaan.</p></section>`;
    document.getElementById('copy').addEventListener('click', async (event) => { try { await navigator.clipboard.writeText(code); event.target.textContent = 'Gekopieerd ✓'; } catch { event.target.textContent = 'Kopiëren lukt niet: schrijf hem over'; } });
  }

  // ---------- navigatie ----------
  app.addEventListener('click', (event) => {
    if (stopFilm && event.target.closest('[data-go],[data-world]')) { stopFilm(); stopFilm = null; }
    const go = event.target.closest('[data-go]')?.dataset.go;
    if (go === 'kaart') return renderMap();
    if (go === 'scan') return renderScan();
    if (go === 'bewaar') return renderBewaar();
    if (go === 'uit') { state = null; return renderStart(); }
    if (go?.startsWith('wereld:')) return renderWorld(go.split(':')[1]);
    const world = event.target.closest('[data-world]')?.dataset.world;
    if (world) return renderWorld(world);
    const uitleg = event.target.closest('[data-uitleg]')?.dataset.uitleg;
    if (uitleg) return renderUitleg(uitleg);
    const play = event.target.closest('[data-play]');
    if (play) return startGame(play.dataset.play, Boolean(play.dataset.skipHelp));
  });

  state = load();
  if (state && state.code && WERELDEN[state.niveau]) { state = { ...fresh(state.code, state.niveau), ...state }; renderMap(); } else { state = null; renderStart(); }
  window.__oefen = { evolve: (worldId, a, b, g) => showEvolution(worlds().find((w) => w.id === worldId), a, b, g), kaart: () => renderMap(), bewaarcode: () => bewaarcode(), leesBewaarcode, scanPayload: () => scanPayload(), get state() { return state; }, set state(value) { state = value; save(); } };
})();
