/* ============================================================
   R8T · v7.js — "Seguir publicaciones" de Real Trends + "Compararme".

   Misma estructura que la web real:
     Lista (Mis grupos, buscador para seguir, competidores)  →  Ver grupo  →
       · Resumen: KPIs (con variación vs. período anterior), reparto de catálogo / tipo / envío,
         Comparación de ventas por día (unidades o facturación) y tabla de publicaciones.
       · Compararme (NUEVO): elegís tu publicación y ves en qué puesto quedás y por qué, cuánto te
         tocaría vender, el precio para el top 3 con tu margen, quién se lleva las ventas y un
         precio automático de prueba.

   Los números son ejemplos y aproximaciones didácticas (ver CONSTANTES). No se cambia nada
   en Mercado Libre. Autónomo: icons.js + styles/v7.css. Estado en localStorage "r8t.v7d".
   ============================================================ */
(function () {
  'use strict';

  const MAX_FOLLOW = 10;
  const LS_KEY = 'r8t.v7d';

  /* ---------- Constantes del modelo (aproximadas, de ejemplo) ---------- */
  const ENVIO = 5999;                                   // lo que paga el comprador si no hay envío gratis (y lo que te cuesta darlo gratis)
  const FULL_ADV = 0.04;                                // Full (llega mañana) pesa como un 4 % menos de precio
  const CUOTAS_ADV = { 0: 0, 3: 0.015, 6: 0.03, 12: 0.05 };   // cuánto "pesan" las cuotas sin interés para el comprador
  const COMISION = 0.14;                                // comisión aprox. de ML (publicación Clásica)
  const CUOTAS_COSTO = { 0: 0, 3: 0.06, 6: 0.10, 12: 0.16 };  // costo aprox. de ofrecer cuotas sin interés
  const MARGEN_PISO = 0.10;                             // el piso del precio automático deja al menos 10 %
  const SERIES_COLORS = ['#e8590c', '#fcc419', '#63e6be', '#4194d8', '#a5d8ff', '#9775fa', '#f06595', '#868e96', '#20c997', '#94d82d'];

  /* Publicaciones del mercado. units = vendidas en 30 días; conv = conversión (ventas / visitas). */
  const MARKET = [
    // In-ear
    { id: 'MLA1402231187', type: 'in', brand: 'Kova', color: '#0f766e', title: 'Auriculares In-ear Bluetooth Kova Buds 2 Cancelación De Ruido', seller: 'AUDIOMAX_OK', rep: 'MercadoLíder Platinum', price: 38999, kind: 'premium', catalog: true, free: true, full: true, cuotas: 6, units: 210, conv: 0.052 },
    { id: 'MLA1388712044', type: 'in', brand: 'Aurix', color: '#7c3aed', title: 'Auriculares Inalámbricos Aurix Air Bluetooth 5.3 Con Micrófono', seller: 'TECNOSUR', rep: 'MercadoLíder Gold', price: 24999, kind: 'clasica', catalog: true, free: true, full: false, cuotas: 3, units: 140, conv: 0.038 },
    { id: 'MLA1371190322', type: 'in', brand: 'Pulse', color: '#dc2626', title: 'Auriculares Bluetooth Pulse Fit Deportivos In-ear Resistentes Al Agua', seller: 'MEGATECH-AR', rep: 'MercadoLíder', price: 21500, kind: 'clasica', catalog: false, free: false, full: false, cuotas: 0, units: 75, conv: 0.021 },
    { id: 'MLA1419934410', type: 'in', brand: 'Nimbus', color: '#2563eb', title: 'Auriculares In-ear Nimbus Pro Bluetooth Cancelación De Ruido Activa', seller: 'CASA HIFI', rep: 'MercadoLíder Platinum', price: 52999, kind: 'premium', catalog: true, free: true, full: true, cuotas: 12, units: 120, conv: 0.041 },
    { id: 'MLA1355620981', type: 'in', brand: 'Zentra', color: '#ea580c', title: 'Auriculares Inalámbricos Zentra Z1 Bluetooth Estuche De Carga', seller: 'ELSHOPDELSONIDO', rep: 'MercadoLíder Gold', price: 18999, kind: 'clasica', catalog: false, free: true, full: false, cuotas: 3, units: 260, conv: 0.047 },
    { id: 'MLA1398843127', type: 'in', brand: 'Kova', color: '#0f766e', title: 'Auriculares Bluetooth Kova Buds Lite In-ear Con Micrófono', seller: 'RUIDO CERO', rep: 'MercadoLíder', price: 27999, kind: 'premium', catalog: true, free: true, full: true, cuotas: 6, units: 165, conv: 0.044 },
    { id: 'MLA1427701650', type: 'in', brand: 'Bassline', color: '#111827', title: 'Auriculares In-ear Bassline Bluetooth 5.3 Graves Potentes 30hs', seller: 'DIGITAL POINT', rep: 'Reputación verde', price: 31999, kind: 'clasica', catalog: false, free: false, full: false, cuotas: 3, units: 32, conv: 0.012 },
    { id: 'MLA1366012375', type: 'in', brand: 'Aurix', color: '#7c3aed', title: 'Auriculares Bluetooth Aurix Air Pro Cancelación De Ruido In-ear', seller: 'AUDIOMAX_OK', rep: 'MercadoLíder Platinum', price: 44999, kind: 'premium', catalog: false, free: true, full: true, cuotas: 6, units: 88, conv: 0.033 },
    { id: 'MLA1401188899', type: 'in', brand: 'Sonora', color: '#0891b2', title: 'Auriculares Inalámbricos Sonora Mini In-ear Bluetooth Táctiles', seller: 'TECNOSUR', rep: 'MercadoLíder Gold', price: 22999, kind: 'clasica', catalog: true, free: true, full: false, cuotas: 0, units: 118, conv: 0.035 },
    // Vincha (over-ear)
    { id: 'MLA1412290034', type: 'over', brand: 'Sonora', color: '#0891b2', title: 'Auriculares Vincha Sonora Studio Bluetooth Cancelación De Ruido', seller: 'CASA HIFI', rep: 'MercadoLíder Platinum', price: 129999, kind: 'premium', catalog: true, free: true, full: true, cuotas: 12, units: 64, conv: 0.029 },
    { id: 'MLA1384456120', type: 'over', brand: 'Bassline', color: '#111827', title: 'Auriculares Vincha Bassline Over-ear Bluetooth Graves Plegables', seller: 'MEGATECH-AR', rep: 'MercadoLíder', price: 64999, kind: 'clasica', catalog: true, free: true, full: false, cuotas: 6, units: 110, conv: 0.036 },
    { id: 'MLA1376690212', type: 'over', brand: 'Nimbus', color: '#2563eb', title: 'Auriculares Over-ear Nimbus Max Bluetooth Cancelación De Ruido 40hs', seller: 'AUDIOMAX_OK', rep: 'MercadoLíder Platinum', price: 159999, kind: 'premium', catalog: false, free: true, full: true, cuotas: 12, units: 41, conv: 0.022 },
    { id: 'MLA1409912256', type: 'over', brand: 'Pulse', color: '#dc2626', title: 'Auriculares Vincha Pulse Gamer Bluetooth Con Micrófono Plegables', seller: 'DIGITAL POINT', rep: 'Reputación verde', price: 54999, kind: 'clasica', catalog: false, free: false, full: false, cuotas: 3, units: 58, conv: 0.019 },
    { id: 'MLA1395578843', type: 'over', brand: 'Kova', color: '#0f766e', title: 'Auriculares Vincha Kova Wave Bluetooth Over-ear Cancelación De Ruido', seller: 'RUIDO CERO', rep: 'MercadoLíder Gold', price: 99999, kind: 'premium', catalog: true, free: true, full: true, cuotas: 6, units: 72, conv: 0.031 },
    { id: 'MLA1361123409', type: 'over', brand: 'Zentra', color: '#ea580c', title: 'Auriculares Vincha Zentra Z5 Bluetooth Plegables 50hs Batería', seller: 'ELSHOPDELSONIDO', rep: 'MercadoLíder Gold', price: 47999, kind: 'clasica', catalog: false, free: true, full: false, cuotas: 3, units: 125, conv: 0.039 },
    { id: 'MLA1418870561', type: 'over', brand: 'Aurix', color: '#7c3aed', title: 'Auriculares Over-ear Aurix Hush Bluetooth Cancelación De Ruido', seller: 'TECNOSUR', rep: 'MercadoLíder Gold', price: 89999, kind: 'clasica', catalog: true, free: true, full: false, cuotas: 6, units: 47, conv: 0.024 },
  ];
  /* Cuánto vendió cada una en los 30 días anteriores (para la variación ▲/▼). Ejemplo. */
  const PREV = { MLA1402231187: 165, MLA1388712044: 150, MLA1371190322: 98, MLA1419934410: 96, MLA1355620981: 205, MLA1398843127: 160, MLA1427701650: 45, MLA1366012375: 70, MLA1401188899: 118,
    MLA1412290034: 52, MLA1384456120: 118, MLA1376690212: 47, MLA1409912256: 58, MLA1395578843: 55, MLA1361123409: 100, MLA1418870561: 52 };
  const MINE = [
    { id: 'MLA1433310021', type: 'in', brand: 'Vox', color: '#16a34a', title: 'Auriculares Bluetooth Vox Go In-ear Inalámbricos', price: 34999, cost: 17500, kind: 'clasica', free: false, full: false, cuotas: 3, units: 22, conv: 0.014 },
    { id: 'MLA1433310877', type: 'over', brand: 'Vox', color: '#16a34a', title: 'Auriculares Vincha Vox Studio Bluetooth', price: 104999, cost: 56000, kind: 'clasica', free: true, full: false, cuotas: 3, units: 9, conv: 0.011 },
    { id: 'MLA1433311540', type: 'in', brand: 'Vox', color: '#16a34a', title: 'Auriculares In-ear Vox Sport Con Micrófono', price: 19999, cost: 9800, kind: 'premium', free: true, full: true, cuotas: 6, units: 54, conv: 0.031 },
  ];

  /* ---------- Estado ---------- */
  const uid = () => 'g' + Math.random().toString(36).slice(2, 8);
  const blank = () => ({
    view: 'list', gid: null, tab: 'resumen', days: 30, metric: 'units', off: [], q: '',
    groups: [
      { id: uid(), name: 'Auriculares in-ear', items: MARKET.filter(l => l.type === 'in').slice(0, 5).map(l => l.id) },
      { id: uid(), name: 'Auriculares vincha', items: MARKET.filter(l => l.type === 'over').slice(0, 5).map(l => l.id) },
    ],
    mode: 'own', ownId: null, title: '', price: null, cost: null, free: false, full: false, cuotas: 0, base: null,
    ruleRef: 'avg', rule: null,
  });
  let S = load();
  function load() {
    try { const s = JSON.parse(localStorage.getItem(LS_KEY)); if (s && Array.isArray(s.groups)) return Object.assign(blank(), s); } catch (e) {}
    return blank();
  }
  const save = () => { try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) {} };

  /* ---------- Helpers ---------- */
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => (n < 0 ? '−' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('es-AR');
  const plusMoney = n => '+' + money(n);
  const moneyShort = n => n >= 1e6 ? '$' + (n / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + ' M' : money(n);
  const pct = (x, d) => (x * 100).toLocaleString('es-AR', { maximumFractionDigits: d == null ? 1 : d }) + '%';
  const num = n => Math.round(n).toLocaleString('es-AR');
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const median = a => { const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  const roundPrice = n => Math.max(999, Math.round(n / 500) * 500 - 1);
  const floorPrice = n => Math.max(999, Math.floor((n + 1) / 500) * 500 - 1);   // el ...999 más alto que no pase n
  const ceilPrice = n => Math.ceil((n + 1) / 500) * 500 - 1;                    // el ...999 más bajo que llegue a n
  const byId = id => MARKET.find(x => x.id === id);
  const own = () => MINE.find(m => m.id === S.ownId);
  const group = id => S.groups.find(g => g.id === id);
  const curGroup = () => group(S.gid) || S.groups[0];
  const cut = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
  const thumb = (l, big) => `<span class="thumb${big ? ' thumb--lg' : ''}" style="background:${l.color}">${esc(l.brand.slice(0, 2).toUpperCase())}</span>`;
  const typeName = t => t === 'in' ? 'in-ear' : 'vincha';
  const cuotasTxt = c => c ? c + ' cuotas' : 'Sin cuotas';
  const dmy = d => d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const readMoney = v => Number(String(v).replace(/\D/g, '')) || null;
  const verdict = (s, html) => `<div class="verdict verdict--${s}">${icon(s === 'fav' ? 'checkc' : s === 'con' ? 'alert' : 'info')}<span>${html}</span></div>`;

  /* Etiquetas como las de la tabla de Real Trends */
  function tags(l, opts) {
    const o = opts || {}, t = [];
    if (l.catalog) t.push(`<i class="tag tag--cat">En catálogo</i>`);
    if (l.kind) t.push(`<i class="tag${l.kind === 'premium' ? ' tag--prem' : ''}">${l.kind === 'premium' ? 'Premium' : 'Clásica'}</i>`);
    if (l.free) t.push(`<i class="tag tag--ok">${icon('envios')}Gratis</i>`);
    else if (o.showPaid) t.push(`<i class="tag tag--muted">Envío a cargo</i>`);
    if (l.full) t.push(`<i class="tag tag--ok">${icon('bolt')}Full | Gratis</i>`);
    else if (l.free) t.push(`<i class="tag tag--ok">${icon('envios')}Flex | Gratis</i>`);
    if (o.cuotas && l.cuotas) t.push(`<i class="tag">${l.cuotas} cuotas</i>`);
    return `<span class="tags">${t.join('')}</span>`;
  }
  /* Termómetro de reputación + medalla, como el de Real Trends */
  function repBar(rep) {
    const lvl = rep === 'Reputación verde' ? 4 : 5;
    const medal = /Platinum/.test(rep) ? 'Platinum' : /Gold/.test(rep) ? 'Gold' : /Líder/.test(rep) ? 'MercadoLíder' : 'Verde';
    return `<span class="rep" title="${esc(rep)}"><span class="rep__bar" style="--c:#2f9e44">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= lvl ? 'on' : ''}"></i>`).join('')}</span>${medal}</span>`;
  }

  function hydrateIcons(root) {
    (root || document).querySelectorAll('[data-ic]').forEach(el => {
      if (el.dataset.icDone) return;
      el.insertAdjacentHTML('afterbegin', icon(el.dataset.ic));
      el.dataset.icDone = '1';
    });
  }
  function toast(msg, ic) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = icon(ic || 'check') + '<span>' + msg + '</span>';
    $('#toasts').appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity .25s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 260); }, 2800);
  }

  /* ---------- Modelo ---------- */
  /* Lo que "paga" el comprador al comparar: precio + envío si no es gratis, menos lo que valen Full y las cuotas. */
  const buyerPrice = l => l.price * (1 - (l.full ? FULL_ADV : 0) - (CUOTAS_ADV[l.cuotas] || 0)) + (l.free ? 0 : ENVIO);
  /* Lo que te queda por unidad (si sabemos tu costo). */
  function margin(p, m) {
    if (!S.cost) return null;
    const fees = p * (COMISION + (CUOTAS_COSTO[m.cuotas] || 0)) + (m.free ? ENVIO : 0);
    const r = p - fees - S.cost;
    return { m: r, pct: r / p, fees };
  }
  /* Resumen de un grupo, como el "Resumen del grupo" de Real Trends */
  function stats(g, days) {
    const k = (days || 30) / 30;
    const ls = g.items.map(byId).filter(Boolean);
    const n = ls.length;
    const units = ls.reduce((a, l) => a + l.units * k, 0);
    const rev = ls.reduce((a, l) => a + l.units * k * l.price, 0);
    const visits = ls.reduce((a, l) => a + l.units / l.conv * k, 0);
    const count = f => ls.filter(f).length;
    return {
      ls, n, units, rev, visits,
      prevUnits: ls.reduce((a, l) => a + (PREV[l.id] || l.units) * k, 0),
      prevRev: ls.reduce((a, l) => a + (PREV[l.id] || l.units) * k * l.price, 0),
      avg: units ? rev / units : 0,
      conv: visits ? units / visits : 0,
      min: n ? Math.min(...ls.map(l => l.price)) : 0,
      max: n ? Math.max(...ls.map(l => l.price)) : 0,
      freeK: count(l => l.free), fullK: count(l => l.full), flexK: count(l => l.free && !l.full),
      premK: count(l => l.kind === 'premium'), catK: count(l => l.catalog),
      cuotasMed: n ? median(ls.map(l => l.cuotas)) : 0,
      type: count(l => l.type === 'over') > n / 2 ? 'over' : 'in',
    };
  }
  /* Ventas por día de una publicación (aproximadas, determinísticas, para el gráfico) */
  function series(l, days) {
    const out = [];
    let seed = 0; for (const c of l.id) seed = (seed * 31 + c.charCodeAt(0)) % 9973;
    for (let d = 0; d < days; d++) {
      const r = Math.abs(Math.sin((seed + 1) * 12.9898 + d * 78.233) * 43758.5453) % 1;
      out.push(Math.max(0, Math.round(l.units / 30 * (0.15 + 1.7 * r))));
    }
    return out;
  }
  const me = () => ({ me: true, title: meTitle(), price: S.price, free: S.free, full: S.full, cuotas: S.cuotas, kind: S.mode === 'own' && own() ? own().kind : null });
  const meTitle = () => S.mode === 'own' && own() ? own().title : (S.title.trim() || 'Tu publicación nueva');

  /* ============================================================
     Lista · Seguir publicaciones
     ============================================================ */
  function delta(now, before) {
    if (!before) return '';
    const d = now / before - 1;
    if (Math.abs(d) < 0.01) return '<div class="kpi__d">igual que el período anterior</div>';
    return `<div class="kpi__d kpi__d--${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'} ${pct(Math.abs(d), 0)} vs. período anterior</div>`;
  }

  function renderList() {
    const q = norm(S.q.trim());
    const followedAll = new Set(S.groups.flatMap(g => g.items));
    let h = `<div class="guide">
      <div class="guide__i"><span class="guide__n">1</span><div><div class="guide__t">Armá un grupo</div><div class="guide__d">Juntá hasta 10 publicaciones de tu competencia que compiten por el mismo comprador.</div></div></div>
      <div class="guide__i"><span class="guide__n">2</span><div><div class="guide__t">Entrá con «Ver grupo»</div><div class="guide__d">Ves cuánto venden, a qué precio, cómo envían y cómo vienen contra el período anterior.</div></div></div>
      <div class="guide__i"><span class="guide__n">3</span><div><div class="guide__t">Compará tu publicación</div><div class="guide__d">En la pestaña «Compararme» ves en qué puesto quedás, por qué y a qué precio te conviene estar.</div></div></div>
    </div>`;

    h += `<div class="card"><div class="card__row"><h2 class="card__h">Mis grupos</h2><span class="spacer"></span><button class="btn btn--primary" data-act="newGroup">Crear grupo</button></div><div class="glist">
      <div class="grow grow--off"><div class="grow__main"><div class="grow__name">⭐ Favoritas</div><div class="grow__meta">0 publicaciones</div></div><button class="btn btn--primary" disabled style="opacity:.5">Ver grupo</button></div>
      ${S.groups.map(g => {
        const st = stats(g, 30);
        return `<div class="grow"><div class="grow__main">
          <div class="grow__name">${esc(g.name)}</div>
          <div class="grow__meta">${st.n} publicaci${st.n === 1 ? 'ón' : 'ones'}</div>
          ${st.n ? `<div class="grow__stats">
            <div class="grow__stat">Unidades vendidas<b>${plusMoney(st.units).replace('$', '')}</b></div>
            <div class="grow__stat">Facturación<b>${plusMoney(st.rev)}</b></div>
            <div class="grow__stat">Precio promedio<b>${money(st.avg)}</b></div>
            <div class="grow__stat">Conversión<b>${pct(st.conv, 1)}</b></div></div>
          <div class="grow__thumbs">${st.ls.slice(0, 8).map(l => thumb(l)).join('')}</div>` : '<div class="grow__meta">Todavía no tiene publicaciones. Agregalas desde el buscador de abajo.</div>'}
        </div>
        <button class="btn btn--ghost btn--sm" data-act="editGroup" data-id="${g.id}" data-ic="edit"><span>Editar</span></button>
        <button class="btn btn--primary" data-act="openGroup" data-id="${g.id}">Ver grupo</button></div>`;
      }).join('')}
    </div></div>`;

    if (S.rule) h += `<div class="card"><h2 class="card__h">Precios automáticos <span class="badge-new">Prueba</span></h2>
      <p class="card__sub">Más barato que ${S.rule.ref === 'min' ? 'el más barato' : 'el promedio'} de «${esc(S.rule.group)}», entre ${money(S.rule.floor)} y ${money(S.rule.ceil)}. Es una prueba: no se cambió nada en Mercado Libre.</p></div>`;

    /* Buscador */
    const list = MARKET.filter(l => !q || norm(l.title + ' ' + l.seller + ' ' + l.brand).includes(q)).slice(0, q ? 12 : 6);
    h += `<div class="card"><h2 class="card__h">Buscá publicaciones que quieras seguir y agregalas a un grupo</h2>
      <p class="card__sub">Cuantas más sigas, más información vas a tener para compararte y tomar mejores decisiones.</p>
      <div class="search"><input class="inp" id="listQ" value="${esc(S.q)}" placeholder="Buscá por el título de la publicación, marca o vendedor" spellcheck="false"></div>
      <div>${list.length ? list.map(l => {
        const opts = S.groups.map(g => { const inG = g.items.includes(l.id), full = g.items.length >= MAX_FOLLOW; return `<option value="${g.id}" ${inG || full ? 'disabled' : ''}>${esc(g.name)}${inG ? ' (ya está)' : full ? ' (completo)' : ''}</option>`; }).join('');
        return `<div class="res">${thumb(l, true)}<div class="res__main"><div class="res__t">${esc(l.title)}</div>
          <div class="res__m">${esc(l.seller)} · ${money(l.price)} · ${num(l.units)} vendidas · conv. ${pct(l.conv)}${followedAll.has(l.id) ? ' · <b style="color:var(--ok)">Siguiendo</b>' : ''}</div>${tags(l)}</div>
          <select class="sel" data-addto="${l.id}"><option value="">Agregar a un grupo…</option>${opts}</select></div>`;
      }).join('') : `<div class="empty"><h3>No encontramos «${esc(S.q)}»</h3>Probá con otra marca o vendedor.</div>`}</div></div>`;

    /* Competidores en seguimiento (vendedores de tus grupos) */
    const sellers = {};
    [...followedAll].map(byId).filter(Boolean).forEach(l => {
      const o = sellers[l.seller] || (sellers[l.seller] = { seller: l.seller, rep: l.rep, n: 0, units: 0, rev: 0 });
      o.n++; o.units += l.units; o.rev += l.units * l.price;
    });
    const sl = Object.values(sellers).sort((a, b) => b.rev - a.rev);
    if (sl.length) {
      const totRev = sl.reduce((a, o) => a + o.rev, 0);
      h += `<div class="card card--flat"><div style="padding:24px 28px 8px"><h2 class="card__h">Competidores en seguimiento</h2><p class="card__sub">Los vendedores de las publicaciones que seguís. Ordenados por facturación.</p></div>
        <div class="twrap"><table class="tbl"><thead><tr><th>Competidor</th><th>Publicaciones seguidas</th><th>Unidades vendidas</th><th>Facturación</th><th>% de tus grupos</th></tr></thead><tbody>
        ${sl.map(o => `<tr><td><b>${esc(o.seller)}</b><div class="pub__s">${repBar(o.rep)}</div></td><td class="num">${o.n}</td><td class="num">+${num(o.units)}</td><td class="num">${plusMoney(o.rev)}</td><td class="num">${pct(o.rev / totRev, 0)}</td></tr>`).join('')}
        </tbody></table></div></div>`;
    }
    h += `<p class="fine">${icon('clock')}<span>Ventas de los últimos 30 días. Son aproximadas y llegan con 2 días de atraso. Prototipo con datos de ejemplo.</span> <button class="link" data-act="reset" style="margin-left:8px">Restablecer demo</button></p>`;
    $('#page').innerHTML = h;
  }

  /* ============================================================
     Detalle del grupo
     ============================================================ */
  function renderGroupView() {
    const g = curGroup();
    if (!g) { S.view = 'list'; return renderList(); }
    S.gid = g.id;
    const end = new Date(Date.now() - 2 * 864e5), start = new Date(end.getTime() - (S.days - 1) * 864e5);
    let h = `<button class="link back" data-act="toList">‹ Volver al listado</button>
      <div class="filters">
        <div class="field"><label for="selGroup">Mis grupos</label><select class="sel" id="selGroup">${S.groups.map(x => `<option value="${x.id}" ${x.id === g.id ? 'selected' : ''}>${esc(x.name)} (${x.items.length} publicaciones)</option>`).join('')}</select></div>
        <div class="field" ${S.tab === 'comparar' ? 'hidden' : ''}><label for="selDays">Período</label><select class="sel" id="selDays">${[7, 30, 60].map(d => `<option value="${d}" ${d === S.days ? 'selected' : ''}>Últimos ${d} días</option>`).join('')}</select></div>
        <span class="hint" style="align-self:center;margin:0" ${S.tab === 'comparar' ? 'hidden' : ''}>${dmy(start)} - ${dmy(end)}</span>
      </div>
      <div class="tabs"><button class="tab${S.tab === 'resumen' ? ' is-on' : ''}" data-tab="resumen">Resumen del grupo</button>
        <button class="tab${S.tab === 'comparar' ? ' is-on' : ''}" data-tab="comparar">Compararme con este grupo <span class="badge-new">Nuevo</span></button></div>
      <div id="tabBody"></div>`;
    $('#page').innerHTML = h;
    if (S.tab === 'resumen') renderResumen(); else renderComparar();
  }

  /* ---------- Pestaña: Resumen ---------- */
  function distBar(k, n, color, label) {
    return `<div class="dbar">${label} - <b>${k}</b> de ${n} (${n ? Math.round(k / n * 100) : 0}%)<div class="dbar__t"><i style="width:${n ? k / n * 100 : 0}%;background:${color}"></i></div></div>`;
  }
  function renderResumen() {
    const g = curGroup(), st = stats(g, S.days);
    if (!st.n) { $('#tabBody').innerHTML = `<div class="card"><div class="empty"><h3>Este grupo no tiene publicaciones</h3>Agregalas desde el buscador del listado.<br><br><button class="btn btn--primary" data-act="toList">Ir al listado</button></div></div>`; return; }
    const top = st.ls.slice().sort((a, b) => b.units - a.units)[0];
    const dTop = top.price / st.avg - 1;
    let h = `<div class="card"><h2 class="card__h">Resumen del grupo ${esc(g.name)}</h2><div style="height:12px"></div>
      <div class="kpis">
        <div class="kpi"><div class="kpi__k">Unidades vendidas</div><div class="kpi__v">+${num(st.units)}</div>${delta(st.units, st.prevUnits)}</div>
        <div class="kpi"><div class="kpi__k">Facturación</div><div class="kpi__v">${plusMoney(st.rev)}</div>${delta(st.rev, st.prevRev)}</div>
        <div class="kpi"><div class="kpi__k">Precio promedio</div><div class="kpi__v">${money(st.avg)}</div><div class="kpi__d">El que más vende: ${money(top.price)} (${Math.abs(dTop) < 0.03 ? 'en el promedio' : pct(Math.abs(dTop), 0) + (dTop > 0 ? ' arriba' : ' abajo')})</div></div>
        <div class="kpi"><div class="kpi__k">Conversión</div><div class="kpi__v">${pct(st.conv, 1)}</div><div class="kpi__d">${num(st.visits)} visitas</div></div>
      </div>
      <div class="dist">
        <div class="dcard"><div class="dcard__h">Catálogo</div>${distBar(st.catK, st.n, '#7886d9', 'En catálogo')}${distBar(st.n - st.catK, st.n, '#b9c1ee', 'No es de catálogo')}</div>
        <div class="dcard"><div class="dcard__h">Tipo de publicación</div>${distBar(st.premK, st.n, '#4194d8', 'Premium')}${distBar(st.n - st.premK, st.n, '#a8d0f5', 'Clásica')}</div>
        <div class="dcard"><div class="dcard__h">Tipo de envío</div><div class="dcard__grid">
          <div>${distBar(st.flexK, st.n, '#6cc26a', 'Flex')}${distBar(st.fullK, st.n, '#6cc26a', 'Full')}</div>
          <div>${distBar(st.freeK, st.n, '#6cc26a', 'Envío Gratis')}${distBar(st.n, st.n, '#6cc26a', 'Mercado Envíos')}</div></div></div>
      </div></div>`;

    /* Comparación de ventas */
    const on = st.ls.filter(l => !S.off.includes(l.id));
    h += `<div class="card"><div class="card__row"><h2 class="card__h">Comparación de ventas</h2><span class="spacer"></span>
        <div class="seg" id="metricSeg"><button data-metric="units" class="${S.metric === 'units' ? 'is-on' : ''}">Unidades vendidas</button><button data-metric="rev" class="${S.metric === 'rev' ? 'is-on' : ''}">Facturación</button></div>
        <button class="btn btn--ghost btn--sm" data-act="export" data-ic="download"><span>Exportar</span></button></div>
      ${chartSvg(st.ls, on)}
      <div class="legend">${st.ls.map((l, i) => `<span class="${S.off.includes(l.id) ? 'is-off' : ''}"><i style="background:${SERIES_COLORS[i % 10]}"></i>${i + 1}. ${esc(cut(l.title, 22))}</span>`).join('')}</div></div>`;

    /* Tabla */
    const tu = st.units || 1, tr = st.rev || 1, k = S.days / 30;
    const ord = st.ls.slice().sort((a, b) => b.units - a.units);
    h += `<div class="card card--flat"><div class="twrap"><table class="tbl"><thead><tr><th colspan="3">Publicación</th><th>Unidades<br>vendidas</th><th>% Un.<br>Vend.</th><th>Facturación</th><th>% Fact.</th><th>Precio<br>promedio</th><th>Visitas</th><th>Conversión</th><th></th></tr></thead><tbody>
      ${ord.map((l, i) => {
        const idx = st.ls.indexOf(l), u = l.units * k;
        return `<tr class="${S.off.includes(l.id) ? 'is-off' : ''}">
          <td style="width:30px"><input class="chk" type="checkbox" data-sel="${l.id}" ${S.off.includes(l.id) ? '' : 'checked'} aria-label="Mostrar en el gráfico" style="accent-color:${SERIES_COLORS[idx % 10]}"></td>
          <td class="pos">${i + 1}</td>
          <td><div class="pub">${thumb(l, true)}<div class="pub__main">${tags(l)}<div class="pub__t">${esc(l.title)}</div><div class="pub__s">${esc(l.seller)} ${repBar(l.rep)}</div></div></div></td>
          <td class="num">+${num(u)}</td><td class="num">${pct(u / tu, 0)}</td><td class="num">${plusMoney(u * l.price)}</td><td class="num">${pct(u * l.price / tr, 0)}</td>
          <td class="num">${money(l.price)}</td><td class="num">${num(l.units / l.conv * k)}</td><td class="num">${pct(l.conv, 1)}</td>
          <td class="kebab"><button class="kebab__b" data-pop="${l.id}" aria-label="Más opciones">⋮</button>${S.pop === l.id ? `<div class="pop">${S.groups.filter(x => x.id !== g.id).map(x => `<button data-move="${l.id}" data-to="${x.id}">Pasar a «${esc(x.name)}»</button>`).join('')}<button data-unfollow="${l.id}">Dejar de seguir</button></div>` : ''}</td></tr>`;
      }).join('')}
      </tbody></table></div><div class="tnote">${icon('clock')}<span>Tildá o destildá las publicaciones para mostrarlas en el gráfico. Datos aproximados, con 2 días de atraso.</span></div></div>`;
    $('#tabBody').innerHTML = h;
    hydrateIcons($('#tabBody'));
  }

  /* Gráfico de líneas por día (SVG, sin librerías) */
  function chartSvg(all, on) {
    const W = 1000, H = 300, L = 44, R = 14, T = 14, B = 54;
    const days = S.days;
    if (!on.length) return `<div class="empty">Tildá al menos una publicación en la tabla para ver el gráfico.</div>`;
    const data = all.map((l, i) => ({ i, l, v: series(l, days).map(u => S.metric === 'rev' ? u * l.price : u) })).filter(x => on.includes(x.l));
    const max = Math.max(1, ...data.flatMap(x => x.v));
    const nice = (() => { const p = Math.pow(10, Math.floor(Math.log10(max))), f = max / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; })();
    const X = d => L + (days === 1 ? 0 : d * (W - L - R) / (days - 1));
    const Y = v => T + (H - T - B) * (1 - v / nice);
    const end = new Date(Date.now() - 2 * 864e5);
    let g = '';
    for (let t = 0; t <= 4; t++) {
      const v = nice * t / 4, y = Y(v);
      g += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="#ececec"/><text x="${L - 8}" y="${y + 4}" text-anchor="end">${S.metric === 'rev' ? moneyShort(v).replace('$', '$') : num(v)}</text>`;
    }
    const step = days <= 7 ? 1 : days <= 30 ? 3 : 6;
    for (let d = 0; d < days; d += step) {
      const dt = new Date(end.getTime() - (days - 1 - d) * 864e5), x = X(d);
      g += `<text transform="translate(${x},${H - B + 14}) rotate(-45)" text-anchor="end">${dt.toISOString().slice(0, 10)}</text>`;
    }
    data.forEach(x => {
      const pts = x.v.map((v, d) => [X(d), Y(v)]);
      let p = `M${pts[0][0]},${pts[0][1]}`;
      for (let j = 1; j < pts.length; j++) { const mx = (pts[j - 1][0] + pts[j][0]) / 2; p += ` C${mx},${pts[j - 1][1]} ${mx},${pts[j][1]} ${pts[j][0]},${pts[j][1]}`; }
      const c = SERIES_COLORS[x.i % 10];
      g += `<path d="${p}" fill="none" stroke="${c}" stroke-width="2"/>` + (days <= 30 ? pts.map((q, d) => `<circle cx="${q[0]}" cy="${q[1]}" r="3" fill="#fff" stroke="${c}" stroke-width="1.6"><title>${esc(cut(x.l.title, 30))}: ${S.metric === 'rev' ? money(x.v[d]) : x.v[d] + ' u.'}</title></circle>`).join('') : '');
    });
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Comparación de ventas por día">${g}</svg>`;
  }

  /* ============================================================
     Pestaña: Compararme
     ============================================================ */
  function ensureCompare() {
    const g = curGroup(), type = stats(g).type;
    if (S.mode === 'own') {
      const fit = MINE.find(m => m.type === type);
      if (!own() || (own().type !== type && fit && S.fitFor !== g.id)) { S.ownId = (fit || MINE[0]).id; S.price = null; S.fitFor = g.id; }
    }
    if (S.price == null) {
      if (S.mode === 'own') { const m = own(); S.price = m.price; S.free = m.free; S.full = m.full; S.cuotas = m.cuotas; S.cost = m.cost; }
      else { S.price = roundPrice(stats(g).avg); S.free = false; S.full = false; S.cuotas = 0; }
      S.base = { price: S.price, free: S.free, full: S.full, cuotas: S.cuotas };
    }
    if (!S.base) S.base = { price: S.price, free: S.free, full: S.full, cuotas: S.cuotas };
  }

  function renderComparar() {
    const g = curGroup();
    if (!stats(g).n) { $('#tabBody').innerHTML = `<div class="card"><div class="empty"><h3>Este grupo no tiene publicaciones</h3>Agregá algunas para poder compararte.</div></div>`; return; }
    ensureCompare();
    $('#tabBody').innerHTML = `<div class="cmp"><div class="cmp__side" id="cmpForm"></div><div id="cmpResults"></div></div>`;
    renderForm(); renderResults();
  }

  function renderForm() {
    const g = curGroup(), st = stats(g);
    const m = S.mode === 'own' ? own() : null;
    const changed = S.base && ['price', 'free', 'full', 'cuotas'].some(k => S.base[k] !== S[k]);
    $('#cmpForm').innerHTML = `<div class="card"><h2 class="card__h">Tu publicación</h2>
      <p class="card__sub">Es una prueba: no se publica ni se cambia nada en Mercado Libre. Cambiá lo que quieras y mirá cómo se mueve tu puesto.</p>
      <label class="lbl" for="selOwn">¿Con cuál te comparás?</label>
      <select class="sel" id="selOwn">${MINE.map(x => `<option value="${x.id}" ${S.mode === 'own' && x.id === S.ownId ? 'selected' : ''}>${esc(cut(x.title, 44))}</option>`).join('')}<option value="new" ${S.mode === 'new' ? 'selected' : ''}>Una nueva (todavía no la publiqué)</option></select>
      ${m && m.type !== st.type ? `<div class="hint" style="color:var(--warn)">Ojo: tu publicación es ${typeName(m.type)} y este grupo es de ${typeName(st.type)}.</div>` : ''}
      ${S.mode === 'new' ? `<label class="lbl" for="fTitle">¿Cómo se llamaría?</label><input class="inp" id="fTitle" maxlength="60" value="${esc(S.title)}" placeholder="Ej: Auriculares Bluetooth In-ear con micrófono" spellcheck="false">` : ''}
      <label class="lbl" for="fPrice">Precio</label>
      <div style="display:flex;gap:6px"><button class="btn btn--ghost btn--sm" data-nudge="-1000" aria-label="Bajar $1.000">−</button><div class="money" style="flex:1"><input class="inp" id="fPrice" inputmode="numeric" value="${S.price ? S.price.toLocaleString('es-AR') : ''}"></div><button class="btn btn--ghost btn--sm" data-nudge="1000" aria-label="Subir $1.000">+</button></div>
      <div class="hint">El precio promedio de «${esc(g.name)}» es <b>${money(st.avg)}</b>.</div>
      <label class="lbl" for="fCost">Costo por unidad <span style="font-weight:400">(opcional)</span></label>
      <div class="money"><input class="inp" id="fCost" inputmode="numeric" value="${S.cost ? S.cost.toLocaleString('es-AR') : ''}" placeholder="Lo que te cuesta el producto"></div>
      <div class="hint">Con tu costo te decimos cuánto margen te queda.</div>
      <label class="lbl" for="fCuotas">Cuotas sin interés</label>
      <select class="sel" id="fCuotas">${[0, 3, 6, 12].map(c => `<option value="${c}" ${c === S.cuotas ? 'selected' : ''}>${c ? c + ' cuotas' : 'Sin cuotas'}</option>`).join('')}</select>
      <div class="sw" style="margin-top:14px"><span>Envío gratis<small>Lo ofrecen ${st.freeK} de ${st.n} publicaciones del grupo</small></span><button class="switch${S.free ? ' is-on' : ''}" data-sw="free" aria-label="Envío gratis"></button></div>
      <div class="sw"><span>Full<small>Lo tienen ${st.fullK} de ${st.n} publicaciones del grupo</small></span><button class="switch${S.full ? ' is-on' : ''}" data-sw="full" aria-label="Full"></button></div>
      ${changed ? `<div style="margin-top:10px"><button class="link" data-act="undo">↺ Volver a lo original (${money(S.base.price)}${S.base.free ? ', envío gratis' : ''}${S.base.full ? ', Full' : ''}${S.base.cuotas ? ', ' + S.base.cuotas + ' cuotas' : ''})</button></div>` : ''}
    </div>`;
  }

  function result() {
    const g = curGroup(), st = stats(g), m = me();
    const mine = buyerPrice(m);
    const rivals = st.ls.map(buyerPrice).sort((a, b) => a - b);
    const pos = rivals.filter(c => c < mine).length + 1, tot = st.n + 1;
    return { g, st, m, mine, rivals, pos, tot };
  }
  /* Precio que te mete en el top 3 sin tocar envío/Full/cuotas */
  function top3Price(r) {
    if (r.rivals.length < 3) return null;
    const adv = 1 - (r.m.full ? FULL_ADV : 0) - (CUOTAS_ADV[r.m.cuotas] || 0);
    const raw = (r.rivals[2] - 1 - (r.m.free ? 0 : ENVIO)) / adv;
    return raw > 999 ? floorPrice(raw) : null;
  }
  /* Qué te deja en ese puesto: precio, envío gratis, Full y cuotas contra el grupo */
  function whyRows(r) {
    const { st, m } = r, rows = [];
    const d = S.price / st.avg - 1;
    rows.push({ ic: 'precio', k: 'Precio', you: money(S.price), grp: 'promedio ' + money(st.avg),
      s: d <= -0.03 ? 'fav' : d >= 0.03 ? 'con' : 'eq',
      txt: Math.abs(d) < 0.03 ? 'Estás en el promedio' : `Estás ${pct(Math.abs(d), 0)} ${d > 0 ? 'arriba' : 'abajo'} del promedio` });
    rows.push({ ic: 'envios', k: 'Envío gratis', you: m.free ? 'Sí' : 'No', grp: `${st.freeK} de ${st.n} sí`,
      s: m.free ? (st.freeK === st.n ? 'eq' : 'fav') : (st.freeK ? 'con' : 'eq'),
      txt: m.free ? (st.freeK === st.n ? 'Como todo el grupo' : 'Te pone delante de los que cobran envío') : `Al comprador le suma ≈ ${money(ENVIO)}` });
    rows.push({ ic: 'bolt', k: 'Full', you: m.full ? 'Sí' : 'No', grp: `${st.fullK} de ${st.n} sí`,
      s: m.full ? (st.fullK >= st.n / 2 ? 'eq' : 'fav') : (st.fullK >= st.n / 2 ? 'con' : 'eq'),
      txt: m.full ? 'Llega mañana: el comprador lo prefiere' : (st.fullK >= st.n / 2 ? 'La mayoría llega más rápido que vos' : 'Pocos lo tienen, no te resta mucho') });
    rows.push({ ic: 'cuotas', k: 'Cuotas sin interés', you: cuotasTxt(m.cuotas), grp: st.cuotasMed ? `lo común: ${Math.round(st.cuotasMed)}` : 'lo común: sin cuotas',
      s: m.cuotas > st.cuotasMed ? 'fav' : m.cuotas < st.cuotasMed ? 'con' : 'eq',
      txt: m.cuotas > st.cuotasMed ? 'Ofrecés más que el resto' : m.cuotas < st.cuotasMed ? 'Ofrecés menos que el resto' : 'Igual que el resto' });
    return rows;
  }

  /* Cuánto te tocaría vender (estimación didáctica): el grupo reparte sus ventas del mes según el puesto.
     Pozo = ventas actuales del grupo + las tuyas de hoy (si es una publicación que ya tenés). */
  const RANK_W = p => 1 / Math.pow(p, 1.1);
  function estimate(price) {
    const g = curGroup(), st = stats(g);
    const m = Object.assign({}, me(), { price });
    const mine = buyerPrice(m);
    const pos = st.ls.map(buyerPrice).filter(c => c < mine).length + 1, tot = st.n + 1;
    const pool = st.units + (S.mode === 'own' && own() ? own().units : 0);
    let sum = 0; for (let i = 1; i <= tot; i++) sum += RANK_W(i);
    const units = pool * RANK_W(pos) / sum;
    const mg = margin(price, m);
    return { price, pos, tot, units, rev: units * price, profit: mg ? units * mg.m : null, mg };
  }

  function renderResults() {
    const r = result(), { g, st, pos, tot } = r;
    let h = '';

    /* 1 · Así quedarías */
    const item = (k, v) => `<div class="sitem"><div class="sitem__k">${k}</div><div class="sitem__v">${v}</div></div>`;
    h += `<div class="card"><h2 class="card__h">Así quedarías</h2>
      <p class="headline">${pos === 1 ? `Con <b>${money(S.price)}</b> serías <b>la mejor opción</b> de «${esc(g.name)}» para el comprador.` : `Con <b>${money(S.price)}</b> quedarías <b>${pos}º de ${tot}</b> en «${esc(g.name)}».`}</p>
      <div class="sgrid">${item('Tu puesto', pos + 'º de ' + tot)}${item('Precio promedio del grupo', money(st.avg))}${item('Ventas del grupo (30 días)', num(st.units) + ' u.')}${item('Conversión del grupo', pct(st.conv, 1))}</div>
      <p class="fine">${icon('info')}<span>Te ubicamos según lo que paga el comprador: precio, envío, Full y cuotas.</span></p></div>`;

    /* 2 · Qué te deja en ese puesto */
    const lab = { fav: 'A favor', con: 'En contra', eq: 'Parejo' };
    h += `<div class="card"><h2 class="card__h">Qué te deja en ese puesto</h2>${whyRows(r).map(w => `<div class="why"><span class="why__ic">${icon(w.ic)}</span>
      <div class="why__main"><div class="why__k">${w.k}</div><div class="why__d">Vos: <b>${w.you}</b> · Grupo: ${w.grp}</div><div class="why__d">${w.txt}</div></div><span class="pill pill--${w.s}">${lab[w.s]}</span></div>`).join('')}</div>`;

    /* 3 · Cuánto te tocaría vender */
    const e = estimate(S.price), base = S.mode === 'own' && own() ? own().units : null;
    const p3 = pos > 3 ? top3Price(r) : null, e3 = p3 ? estimate(p3) : null;
    const prof = x => x.profit == null ? '' : `<div class="est__l">Ganancia <b>${money(x.profit)}</b> por mes</div>`;
    h += `<div class="card"><h2 class="card__h">Cuánto te tocaría vender</h2><p class="card__sub">Estimación por mes, según tu puesto.</p>
      <div class="est"><div class="est__col"><div class="est__k">Con ${money(S.price)}</div><div class="est__v">≈ ${num(e.units)} <small>ventas</small></div>
        <div class="est__l">Facturás <b>${moneyShort(e.rev)}</b></div>${prof(e)}<div class="est__l">${e.pos}º de ${e.tot}${base ? ` · hoy vendés ${num(base)}` : ''}</div></div>
        ${e3 ? `<div class="est__arrow">${icon('chevron')}</div><div class="est__col est__col--alt"><div class="est__k">Con ${money(p3)} (top 3)</div><div class="est__v">≈ ${num(e3.units)} <small>ventas</small></div>
        <div class="est__l">Facturás <b>${moneyShort(e3.rev)}</b></div>${prof(e3)}<div class="est__l">${e3.pos}º de ${e3.tot}</div></div>` : ''}</div>`;
    if (e3 && e.profit != null) h += e3.profit > e.profit
      ? verdict('fav', `<b>Bajar te conviene:</b> vendés más y ganás ${money(e3.profit - e.profit)} más por mes.`)
      : verdict('con', `<b>Bajar no te conviene:</b> vendés más, pero ganás ${money(e.profit - e3.profit)} menos por mes. Mejor mantené el precio.`);
    else if (e3) h += verdict('info', `Con ese precio venderías ${pct(e3.units / e.units - 1, 0)} más. Cargá tu costo para saber si también ganás más.`);
    h += `<p class="fine">${icon('info')}<span>Es una estimación: reparte las ventas del grupo según el puesto, sin contar promociones ni cambios de la competencia.</span></p></div>`;

    /* 4 · Precio para el top 3 + precio automático */
    const now = margin(S.price, r.m), m3 = p3 ? margin(p3, r.m) : null;
    const line = mm => mm ? `te quedan <b>${money(mm.m)}</b> por unidad (${pct(mm.pct, 0)})` : '';
    h += `<div class="card"><h2 class="card__h">Precio para el top 3</h2>`;
    if (st.n < 3) h += `<p>El grupo tiene ${st.n} publicaciones: ya estás entre las 3 primeras.</p>`;
    else if (pos <= 3) {
      h += `<p><b style="color:var(--ink)">Ya estás en el top 3</b> con ${money(S.price)}.${now ? ' ' + line(now).replace(/^t/, 'T') + '.' : ''}</p>`;
      if (now && now.m < 0) h += verdict('con', `Pero así perdés ${money(-now.m)} por unidad. Subí el precio o revisá el costo.`);
    } else if (!p3) h += `<p>Ni regalándolo entrarías al top 3 con este envío. Probá sumar envío gratis o Full.</p>`;
    else {
      h += `<div class="top3"><div><div class="top3__k">Para entrar al top 3</div><div class="top3__v">${money(p3)}</div><div class="top3__d">${pct(1 - p3 / S.price, 0)} menos que hoy${r.m.free && r.m.full ? '' : ', sin tocar envío ni Full'}</div></div>
        <button class="btn btn--primary" data-apply="${p3}">Probar ${money(p3)}</button></div>`;
      if (!S.cost) h += `<div class="costask"><label class="lbl" for="cost4">¿Cuánto te cuesta? Así te decimos si te conviene</label><div class="money" style="max-width:240px"><input class="inp" id="cost4" inputmode="numeric" placeholder="Costo por unidad"></div></div>`;
      else if (m3.m < 0) h += verdict('con', `<b>No te conviene.</b> A ${money(p3)} perderías ${money(-m3.m)} por unidad.${!r.m.free || !r.m.full ? ' Antes de bajar, probá sumar ' + (!r.m.free ? 'envío gratis' : 'Full') + ': te sube el puesto sin tocar el precio.' : ''}`);
      else if (e.profit != null && e3.profit < e.profit) h += verdict('eq', `<b>Te queda buen margen, pero ganás menos en total.</b> A ${money(p3)} ${line(m3)} (hoy ${line(now)}), pero vendiendo más ganarías ${money(e.profit - e3.profit)} menos por mes.`);
      else if (m3.pct < 0.1) h += verdict('eq', `<b>Ojo, te queda poco.</b> A ${money(p3)} ${line(m3)}. Hoy, con ${money(S.price)}, ${line(now)}.`);
      else h += verdict('fav', `<b>Te conviene.</b> A ${money(p3)} ${line(m3)}. Hoy, con ${money(S.price)}, ${line(now)}.`);
    }
    if (S.cost) h += `<p class="fine"><span>Costo ${money(S.cost)} · comisión aprox. ${pct(COMISION + (CUOTAS_COSTO[r.m.cuotas] || 0), 0)}${r.m.cuotas ? ' (incluye cuotas)' : ''}${r.m.free ? ' · envío gratis ≈ ' + money(ENVIO) + ' a tu cargo' : ''}. Valores de ejemplo.</span></p>`;
    h += `<div class="auto"><div class="auto__t">${icon('bolt')} <b>Que se ajuste solo.</b> Usá este grupo como referencia en Precios automáticos.</div>
      ${S.mode === 'own' ? `<button class="btn btn--primary" data-act="auto">Activar precio automático contra este grupo</button>` : `<span class="hint">Disponible cuando la publiques.</span>`}</div></div>`;

    /* 5 · Quién se lleva las ventas */
    const byU = st.ls.slice().sort((a, b) => b.units - a.units), lead = byU[0];
    const tot30 = st.units;
    const top2 = (byU[0].units + (byU[1] ? byU[1].units : 0)) / (st.units || 1);
    const gaps = [];
    if (lead.price < S.price) gaps.push(`cobra ${money(S.price - lead.price)} menos (${money(lead.price)})`);
    if (lead.full && !r.m.full) gaps.push('tiene Full');
    if (lead.free && !r.m.free) gaps.push('ofrece envío gratis');
    if (lead.cuotas > r.m.cuotas) gaps.push(`da ${lead.cuotas} cuotas sin interés`);
    if (lead.kind === 'premium' && r.m.kind !== 'premium') gaps.push('es publicación Premium');
    const sellers = {};
    st.ls.forEach(l => { const o = sellers[l.seller] || (sellers[l.seller] = { seller: l.seller, rep: l.rep, n: 0, units: 0 }); o.n++; o.units += l.units; });
    const sl = Object.values(sellers).sort((a, b) => b.units - a.units).slice(0, 4);
    h += `<div class="card"><h2 class="card__h">Quién se lleva las ventas</h2><p class="card__sub">${pct(Math.min(1, top2), 0)} de lo que se vende en «${esc(g.name)}» está en 2 publicaciones.</p>
      <div class="lead">${thumb(lead, true)}<div class="lead__main"><div class="lead__t">${esc(lead.title)}</div><div class="lead__m">${esc(lead.seller)} · ${pct(lead.units / (tot30 || 1), 0)} de las ventas · ${num(lead.units)} vendidas</div>${tags(lead, { cuotas: true })}</div><div class="lead__p">${money(lead.price)}</div></div>
      ${gaps.length ? verdict('eq', `<b>El que más vende tiene ventajas sobre vos:</b> ${gaps.join(', ')}.`) : verdict('fav', `<b>Ya ofrecés lo mismo o más que el que más vende.</b> Lo que lo separa de vos es el puesto y el tiempo en el mercado.`)}
      <div class="subh">Vendedores del grupo</div>${sl.map(o => `<div class="seller"><span class="seller__n">${esc(o.seller)}</span><span class="seller__m">${o.n} publicaci${o.n === 1 ? 'ón' : 'ones'} · ${repBar(o.rep)}</span><span class="seller__p">${pct(o.units / (st.units || 1), 0)}</span></div>`).join('')}</div>`;

    /* 6 · Ranking */
    const rows = st.ls.concat([r.m]).sort((a, b) => buyerPrice(a) - buyerPrice(b) || (a.me ? -1 : 1));
    h += `<div class="card"><h2 class="card__h">Ranking · ${esc(g.name)}</h2><p class="card__sub">Ordenado por lo que paga el comprador.</p>${rows.map((l, i) => l.me
      ? `<div class="rank rank--me"><span class="rank__pos">${i + 1}</span><span class="thumb thumb--lg" style="background:var(--navy);color:var(--teal)">VOS</span><div class="rank__main"><div class="rank__t">${esc(l.title)}</div><div class="rank__m">${S.mode === 'own' ? 'Tu publicación · prueba' : 'Prueba, no publicada'}</div>${tags(l, { showPaid: true, cuotas: true })}</div><span class="rank__p">${money(l.price)}</span></div>`
      : `<div class="rank"><span class="rank__pos">${i + 1}</span>${thumb(l, true)}<div class="rank__main"><div class="rank__t">${esc(l.title)}</div><div class="rank__m">${esc(l.seller)} · ${num(l.units)} vendidas · conv. ${pct(l.conv)}</div>${tags(l, { showPaid: true, cuotas: true })}</div><span class="rank__p">${money(l.price)}</span></div>`).join('')}</div>`;

    $('#cmpResults').innerHTML = h;
    hydrateIcons($('#cmpResults'));
  }

  /* ============================================================
     Precio automático (confirmación de prueba)
     ============================================================ */
  function ruleFor() {
    const r = result();
    const ref = S.ruleRef === 'min' ? r.st.min : r.st.avg;
    const target = floorPrice(ref * 0.99);
    const fee = COMISION + (CUOTAS_COSTO[r.m.cuotas] || 0);
    const floor = S.cost ? ceilPrice((S.cost + (r.m.free ? ENVIO : 0)) / (1 - fee - MARGEN_PISO)) : roundPrice(S.price * 0.85);
    const ceil = Math.max(r.st.max, floor);
    return { r, ref, target, floor, ceil, today: Math.min(Math.max(target, floor), ceil) };
  }
  function renderRule() {
    const x = ruleFor();
    $('#ruleItem').textContent = meTitle();
    $('#ruleRivals').textContent = `${x.r.st.n} de «${x.r.g.name}»`;
    $$('#ruleRef button').forEach(b => b.classList.toggle('is-on', b.dataset.ref === S.ruleRef));
    $('#ruleFloor').innerHTML = money(x.floor) + `<small>${S.cost ? 'te deja al menos ' + pct(MARGEN_PISO, 0) + ' de margen' : '85% de tu precio (cargá tu costo para afinarlo)'}</small>`;
    $('#ruleCeil').innerHTML = money(x.ceil) + '<small>el más caro del grupo</small>';
    $('#ruleToday').innerHTML = x.today === x.floor && x.target < x.floor
      ? `${icon('alert')}<span>Con el grupo de hoy quedarías en el piso, <b>${money(x.floor)}</b>: ${S.ruleRef === 'min' ? 'el más barato' : 'el promedio'} está por debajo de lo que te conviene.</span>`
      : `${icon('info')}<span>Con el grupo de hoy tu precio quedaría en <b>${money(x.today)}</b> (1% menos que ${S.ruleRef === 'min' ? 'el más barato' : 'el promedio'}, ${money(x.ref)}).</span>`;
  }

  /* ============================================================
     Modal: crear / editar grupo (con sugerencia de separar por tipo)
     ============================================================ */
  let G = null;
  function openGroupModal(id) {
    const g = id ? group(id) : null;
    G = { id: id || null, name: g ? g.name : '', sel: g ? g.items.slice() : [], q: '' };
    $('#gmTitle').textContent = g ? 'Editar grupo' : 'Crear grupo';
    $('#gmName').value = G.name; $('#gmQ').value = '';
    $('#gmDelete').classList.toggle('hidden', !g);
    $('#gmError').textContent = '';
    $('#groupModal').hidden = false;
    renderGm(); $('#gmName').focus();
  }
  function renderGm() {
    const q = norm(G.q.trim());
    const list = MARKET.filter(l => !q || norm(l.title + ' ' + l.seller + ' ' + l.brand).includes(q));
    const full = G.sel.length >= MAX_FOLLOW;
    $('#gmCount').textContent = G.sel.length + ' de ' + MAX_FOLLOW;
    $('#gmCount').classList.toggle('is-full', full);
    $('#gmList').innerHTML = list.length ? list.map(l => {
      const on = G.sel.includes(l.id);
      return `<button class="gm__row${on ? ' is-sel' : ''}" data-gm="${l.id}" ${!on && full ? 'disabled' : ''}><input type="checkbox" tabindex="-1" ${on ? 'checked' : ''}>${thumb(l)}
        <span style="flex:1;min-width:0"><span class="res__t" style="display:block">${esc(l.title)}</span><span class="res__m">${esc(l.seller)} · ${num(l.units)} vendidas · ${typeName(l.type)}</span></span><b style="color:var(--ink)">${money(l.price)}</b></button>`;
    }).join('') : `<div class="empty">No encontramos «${esc(G.q)}».</div>`;
    const ls = G.sel.map(byId).filter(Boolean);
    const mixed = ls.some(l => l.type === 'in') && ls.some(l => l.type === 'over');
    $('#gmHint').classList.toggle('hidden', !mixed || !!G.id);
    $('#gmHint').innerHTML = `${icon('sparkles')}<span><b>Elegiste in-ear y vincha mezclados.</b> Compiten distinto: te conviene un grupo para cada tipo.</span><button class="btn btn--primary btn--sm" data-gmsplit>Separar por tipo</button>`;
  }
  const closeModals = () => { $('#groupModal').hidden = true; $('#autoModal').hidden = true; };

  /* ============================================================
     Render + eventos
     ============================================================ */
  function render() {
    if (S.view === 'group') renderGroupView(); else renderList();
    hydrateIcons($('#page'));
    save();
  }
  const go = (view, gid) => { S.view = view; if (gid) S.gid = gid; S.pop = null; render(); $('#scroller').scrollTo({ top: 0 }); };

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-act],[data-tab],[data-metric],[data-sel],[data-pop],[data-move],[data-unfollow],[data-nudge],[data-sw],[data-apply],[data-ref],[data-close],[data-gm],[data-gmsplit]');
    if (!t) { if (S.pop) { S.pop = null; if (S.view === 'group' && S.tab === 'resumen') renderResumen(); } return; }
    const d = t.dataset;
    if (d.act === 'newGroup') openGroupModal();
    else if (d.act === 'editGroup') openGroupModal(d.id);
    else if (d.act === 'openGroup') { S.tab = 'resumen'; S.off = []; go('group', d.id); }
    else if (d.act === 'toList') go('list');
    else if (d.act === 'reset') { S = blank(); go('list'); toast('Restablecimos la demo', 'refresh'); }
    else if (d.act === 'export') exportCsv();
    else if (d.act === 'undo') { Object.assign(S, S.base); save(); renderForm(); renderResults(); }
    else if (d.act === 'auto') { renderRule(); $('#autoModal').hidden = false; $('#ruleOk').focus(); }
    else if (d.tab) { S.tab = d.tab; S.pop = null; render(); }
    else if (d.metric) { S.metric = d.metric; save(); renderResumen(); }
    else if (d.sel) { const i = S.off.indexOf(d.sel); if (i >= 0) S.off.splice(i, 1); else S.off.push(d.sel); save(); renderResumen(); }
    else if (d.pop) { S.pop = S.pop === d.pop ? null : d.pop; renderResumen(); }
    else if (d.move) { const g = curGroup(), to = group(d.to); if (to.items.length >= MAX_FOLLOW) { toast('Ese grupo ya tiene 10 publicaciones', 'alert'); return; } g.items = g.items.filter(x => x !== d.move); to.items.push(d.move); S.pop = null; save(); toast('Pasó a «' + esc(to.name) + '»', 'check'); renderResumen(); }
    else if (d.unfollow) { const g = curGroup(); g.items = g.items.filter(x => x !== d.unfollow); S.pop = null; S.price = null; save(); toast('Dejaste de seguir esa publicación', 'check'); renderResumen(); }
    else if (d.nudge) { S.price = Math.max(1000, S.price + Number(d.nudge)); save(); renderForm(); renderResults(); }
    else if (d.sw) { S[d.sw] = !S[d.sw]; save(); renderForm(); renderResults(); }
    else if (d.apply) { S.price = Number(d.apply); toast('Probando con ' + money(S.price), 'precio'); save(); renderForm(); renderResults(); }
    else if (d.ref) { S.ruleRef = d.ref; save(); renderRule(); }
    else if (d.close !== undefined) closeModals();
    else if (d.gm) { const i = G.sel.indexOf(d.gm); if (i >= 0) G.sel.splice(i, 1); else if (G.sel.length < MAX_FOLLOW) G.sel.push(d.gm); $('#gmError').textContent = ''; renderGm(); }
    else if (d.gmsplit !== undefined) {
      const ls = G.sel.map(byId); const base = G.name.trim();
      const ins = ls.filter(l => l.type === 'in').map(l => l.id), ov = ls.filter(l => l.type === 'over').map(l => l.id);
      S.groups.push({ id: uid(), name: (base ? base + ' · ' : '') + 'in-ear', items: ins }, { id: uid(), name: (base ? base + ' · ' : '') + 'vincha', items: ov });
      closeModals(); render(); toast('Armamos un grupo para cada tipo', 'layers');
    }
  });

  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.addto) {
      if (!t.value) return;
      const g = group(t.value), id = t.dataset.addto;
      if (g.items.length < MAX_FOLLOW && !g.items.includes(id)) { g.items.push(id); toast('Agregada a «' + esc(g.name) + '»', 'check'); }
      render();
    } else if (t.id === 'selGroup') { S.gid = t.value; S.price = null; S.base = null; S.off = []; S.fitFor = null; render(); }
    else if (t.id === 'selDays') { S.days = +t.value; render(); }
    else if (t.id === 'selOwn') {
      if (t.value === 'new') { S.mode = 'new'; S.ownId = null; } else { S.mode = 'own'; S.ownId = t.value; }
      S.price = null; S.base = null; S.cost = null; ensureCompare(); save(); renderForm(); renderResults();
    }
    else if (t.id === 'fCuotas') { S.cuotas = +t.value; save(); renderResults(); }
    else if (t.id === 'cost4') { S.cost = readMoney(t.value); save(); renderForm(); renderResults(); }
  });

  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'listQ') { S.q = t.value; const pos = t.selectionStart; renderList(); hydrateIcons($('#page')); const n = $('#listQ'); n.focus(); n.setSelectionRange(pos, pos); }
    else if (t.id === 'fPrice') { S.price = readMoney(t.value); save(); if (S.price) renderResults(); }
    else if (t.id === 'fCost') { S.cost = readMoney(t.value); save(); renderResults(); }
    else if (t.id === 'fTitle') { S.title = t.value; save(); }
    else if (t.id === 'gmQ') { G.q = t.value; renderGm(); }
    else if (t.id === 'gmName') { G.name = t.value; }
  });
  document.addEventListener('focusout', e => {
    const t = e.target;
    if (t.id === 'fPrice' && S.price) t.value = S.price.toLocaleString('es-AR');
    if (t.id === 'fCost' && S.cost) t.value = S.cost.toLocaleString('es-AR');
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModals(); });

  $('#gmSave').addEventListener('click', () => {
    const name = G.name.trim();
    if (!name) { $('#gmError').textContent = 'Ponele un nombre al grupo.'; return; }
    if (G.sel.length < 2) { $('#gmError').textContent = 'Elegí al menos 2 publicaciones para poder compararlas.'; return; }
    if (G.id) { const g = group(G.id); g.name = name; g.items = G.sel.slice(); }
    else S.groups.push({ id: uid(), name, items: G.sel.slice() });
    closeModals(); S.price = null; S.base = null; render(); toast('Guardamos el grupo «' + esc(name) + '»', 'check');
  });
  $('#gmDelete').addEventListener('click', () => {
    S.groups = S.groups.filter(g => g.id !== G.id);
    if (S.gid === G.id) S.gid = null;
    closeModals(); S.view = 'list'; render(); toast('Eliminamos el grupo', 'trash');
  });
  $('#ruleOk').addEventListener('click', () => {
    const x = ruleFor();
    S.rule = { ref: S.ruleRef, floor: x.floor, ceil: x.ceil, group: x.r.g.name };
    save(); closeModals();
    toast('Regla de prueba guardada. No se cambió nada en Mercado Libre.', 'bolt');
  });

  function exportCsv() {
    const g = curGroup(), st = stats(g, S.days), k = S.days / 30;
    const q = v => '"' + String(v).replace(/"/g, '""') + '"';
    const rows = [['Grupo', 'Publicación', 'Vendedor', 'Tipo', 'Catálogo', 'Full', 'Envío gratis', 'Cuotas', 'Precio', 'Unidades (' + S.days + ' días)', 'Facturación', '% unidades', 'Visitas', 'Conversión']];
    st.ls.forEach(l => rows.push([g.name, l.title, l.seller, l.kind, l.catalog ? 'Sí' : 'No', l.full ? 'Sí' : 'No', l.free ? 'Sí' : 'No', l.cuotas, l.price, Math.round(l.units * k), Math.round(l.units * k * l.price), (l.units * k / st.units * 100).toFixed(1) + '%', Math.round(l.units / l.conv * k), (l.conv * 100).toFixed(1) + '%']));
    const blob = new Blob(['﻿' + rows.map(r => r.map(q).join(';')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'seguir-publicaciones-' + g.name.toLowerCase().replace(/\W+/g, '-') + '.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Exportamos «' + esc(g.name) + '»', 'download');
  }

  /* ---------- Arranque ---------- */
  hydrateIcons();
  render();
})();
