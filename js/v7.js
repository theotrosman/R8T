/* ============================================================
   R8T · v7.js — Competencia (v5 + datos y estructura de "Seguir publicaciones").

   Mismo wizard de 4 pasos que v5, cada paso pre-armado:
   1 Seguir (hasta 10, con ventas/tipo/envío/catálogo) → 2 Grupos (resumen como Real Trends:
   unidades, facturación, precio promedio, conversión y reparto de envío/tipo/catálogo)
   → 3 Tu publicación (+ costo opcional) → 4 Resultado:
     · puesto según lo que paga el comprador (precio + envío, Full, cuotas) y POR QUÉ,
     · "¿Y si…?" (precio, cuotas, envío gratis, Full) que recalcula en el momento,
     · precio para entrar al top 3 con el margen que te queda,
     · "Activar precio automático contra este grupo" (confirmación de prueba).

   v7 suma lo que Real Trends muestra en "Seguir publicaciones" y "Competencia" y lo deja masticado:
     · Paso 2: visitas, variación contra el período anterior, "Comparar por unidades o facturación"
       con el % de cada publicación dentro del grupo, Flex y botón Exportar (CSV).
     · Paso 4: "Cuánto te tocaría vender" (ventas y ganancia estimadas por mes, hoy vs. precio top 3)
       y "Quién se lleva las ventas" (el líder del grupo, qué tiene que vos no, vendedores).

   Los números son ejemplos y aproximaciones didácticas (ver CONSTANTES).
   Autónomo: icons.js + styles/v3.css + v5.css + v6.css. Estado en localStorage "r8t.v7c".
   ============================================================ */
(function () {
  'use strict';

  const MAX_FOLLOW = 10;
  const LS_KEY = 'r8t.v7c';

  /* ---------- Constantes del modelo (aproximadas, de ejemplo) ---------- */
  const ENVIO = 5999;                                   // lo que paga el comprador si no hay envío gratis (y lo que te cuesta darlo gratis)
  const FULL_ADV = 0.04;                                // Full (llega mañana) pesa como un 4 % menos de precio
  const CUOTAS_ADV = { 0: 0, 3: 0.015, 6: 0.03, 12: 0.05 };   // cuánto "pesan" las cuotas sin interés para el comprador
  const COMISION = 0.14;                                // comisión aprox. de ML (publicación Clásica)
  const CUOTAS_COSTO = { 0: 0, 3: 0.06, 6: 0.10, 12: 0.16 };  // costo aprox. de ofrecer cuotas sin interés
  const MARGEN_PISO = 0.10;                             // el piso del precio automático deja al menos 10 %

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
  /* Cuánto vendió cada una en los 30 días anteriores (para mostrar si viene subiendo o bajando). Ejemplo. */
  const PREV = { MLA1402231187: 165, MLA1388712044: 150, MLA1371190322: 98, MLA1419934410: 96, MLA1355620981: 205, MLA1398843127: 160, MLA1427701650: 45, MLA1366012375: 70, MLA1401188899: 118,
    MLA1412290034: 52, MLA1384456120: 118, MLA1376690212: 47, MLA1409912256: 58, MLA1395578843: 55, MLA1361123409: 100, MLA1418870561: 52 };
  const MINE = [
    { id: 'MLA1433310021', type: 'in', brand: 'Vox', color: '#16a34a', title: 'Auriculares Bluetooth Vox Go In-ear Inalámbricos', price: 34999, cost: 17500, kind: 'clasica', free: false, full: false, cuotas: 3, units: 22, conv: 0.014 },
    { id: 'MLA1433310877', type: 'over', brand: 'Vox', color: '#16a34a', title: 'Auriculares Vincha Vox Studio Bluetooth', price: 104999, cost: 56000, kind: 'clasica', free: true, full: false, cuotas: 3, units: 9, conv: 0.011 },
    { id: 'MLA1433311540', type: 'in', brand: 'Vox', color: '#16a34a', title: 'Auriculares In-ear Vox Sport Con Micrófono', price: 19999, cost: 9800, kind: 'premium', free: true, full: true, cuotas: 6, units: 54, conv: 0.031 },
  ];

  /* ---------- Estado ---------- */
  const blank = () => ({
    view: 'home', step: 1, q: '', days: 30,
    followed: [], metric: 'units',
    groups: [], builtFor: '', split: 'auto',   // 'auto' (por tipo o precio) | 'one'
    mode: 'own', ownId: null, title: '', price: null, cost: null, free: false, full: false, cuotas: 0, gid: null,
    base: null,                                // cómo llegó tu publicación al paso 4 (para "Volver a lo original")
    ruleRef: 'avg', rule: null,
    saved: false,
  });
  let S = load();
  function load() {
    try { const s = JSON.parse(localStorage.getItem(LS_KEY)); if (s && Array.isArray(s.followed)) return Object.assign(blank(), s); } catch (e) {}
    return blank();
  }
  const save = () => { try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) {} };

  /* ---------- Helpers ---------- */
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => (n < 0 ? '−' : '') + '$ ' + Math.round(Math.abs(n)).toLocaleString('es-AR');
  const moneyShort = n => n >= 1e6 ? '$ ' + (n / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + ' M' : money(n);
  const pct = (x, d) => (x * 100).toLocaleString('es-AR', { maximumFractionDigits: d == null ? 1 : d }) + ' %';
  const num = n => Math.round(n).toLocaleString('es-AR');
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const median = a => { const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  const roundPrice = n => Math.max(999, Math.round(n / 500) * 500 - 1);
  const floorPrice = n => Math.max(999, Math.floor((n + 1) / 500) * 500 - 1);   // el ...999 más alto que no pase n
  const ceilPrice = n => Math.ceil((n + 1) / 500) * 500 - 1;                    // el ...999 más bajo que llegue a n
  const byId = id => MARKET.find(x => x.id === id);
  const own = () => MINE.find(m => m.id === S.ownId);
  const thumb = (l, extra) => `<span class="pick__thumb v5-thumb${extra ? ' ' + extra : ''}" style="background:${l.color}">${esc(l.brand.slice(0, 2).toUpperCase())}</span>`;
  const visitsTxt = (l, k) => num(l.units / l.conv * k);
  const typeName = t => t === 'in' ? 'in-ear' : 'vincha';
  const cuotasTxt = c => c ? c + ' cuotas' : 'Sin cuotas';

  /* Etiquetas como las de la tabla de Real Trends (tipo de publicación, envío, catálogo) */
  function tags(l, opts) {
    const o = opts || {};
    const t = [];
    if (l.kind) t.push(`<i class="v6-tag">${l.kind === 'premium' ? 'Premium' : 'Clásica'}</i>`);
    if (l.full) t.push(`<i class="v6-tag v6-tag--full">${icon('bolt')}Full</i>`);
    if (l.free) t.push(`<i class="v6-tag v6-tag--ok">${icon('envios')}Gratis</i>`);
    else if (o.showPaid) t.push(`<i class="v6-tag v6-tag--muted">Envío a cargo</i>`);
    if (o.cuotas && l.cuotas) t.push(`<i class="v6-tag">${l.cuotas} cuotas</i>`);
    if (l.catalog) t.push(`<i class="v6-tag v6-tag--cat">Catálogo</i>`);
    return `<span class="v6-tags">${t.join('')}</span>`;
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
    t.className = 'toast toast--ok';
    t.innerHTML = icon(ic || 'check') + '<span>' + msg + '</span>';
    $('#toasts').appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity .25s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 260); }, 2600);
  }

  /* ---------- Modelo ---------- */
  /* Lo que "paga" el comprador al comparar: precio + envío si no es gratis, menos lo que valen Full y las cuotas. */
  const buyerPrice = l => l.price * (1 - (l.full ? FULL_ADV : 0) - (CUOTAS_ADV[l.cuotas] || 0)) + (l.free ? 0 : ENVIO);
  /* Lo que te queda por unidad (si sabemos tu costo). */
  function margin(p, me) {
    if (!S.cost) return null;
    const fees = p * (COMISION + (CUOTAS_COSTO[me.cuotas] || 0)) + (me.free ? ENVIO : 0);
    const m = p - fees - S.cost;
    return { m, pct: m / p, fees };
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
      ls, n, units, rev,
      avg: units ? rev / units : 0,                 // precio promedio ponderado por ventas (facturación / unidades)
      conv: visits ? units / visits : 0,
      min: n ? Math.min(...ls.map(l => l.price)) : 0,
      max: n ? Math.max(...ls.map(l => l.price)) : 0,
      visits,
      prevUnits: ls.reduce((a, l) => a + (PREV[l.id] || l.units) * k, 0),
      prevRev: ls.reduce((a, l) => a + (PREV[l.id] || l.units) * k * l.price, 0),
      flexK: count(l => l.free && !l.full),
      freeK: count(l => l.free), fullK: count(l => l.full), premK: count(l => l.kind === 'premium'), catK: count(l => l.catalog),
      cuotasMed: n ? median(ls.map(l => l.cuotas)) : 0,
      type: count(l => l.type === 'over') > n / 2 ? 'over' : 'in',
    };
  }
  const curGroup = () => S.groups.find(g => g.id === S.gid) || S.groups[0];
  const me = () => ({ me: true, title: meTitle(), price: S.price, free: S.free, full: S.full, cuotas: S.cuotas, kind: S.mode === 'own' ? own().kind : null });
  const meTitle = () => S.mode === 'own' ? own().title : (S.title.trim() || 'Tu publicación nueva');

  /* ============================================================
     Paso 1 · Seguir
     ============================================================ */
  function renderMarket() {
    const q = norm(S.q.trim());
    const list = MARKET.filter(l => !q || norm(l.title + ' ' + l.seller + ' ' + l.brand).includes(q));
    const full = S.followed.length >= MAX_FOLLOW;
    $('#counter').textContent = S.followed.length + ' de ' + MAX_FOLLOW;
    $('#counter').classList.toggle('is-full', full);
    $('#market').innerHTML = list.length ? list.map(l => {
      const on = S.followed.includes(l.id);
      return `<button class="pick${on ? ' is-sel' : ''}" data-follow="${l.id}" ${!on && full ? 'disabled' : ''}>
        ${thumb(l)}
        <span class="pick__main"><span class="pick__name">${esc(l.title)}</span>
          <span class="pick__meta">${esc(l.seller)} · ${num(l.units)} vendidas · conv. ${pct(l.conv)}</span>
          ${tags(l)}</span>
        <span class="pick__price">${money(l.price)}</span>
        <span class="pick__check">${icon('checkc')}</span>
      </button>`;
    }).join('') : `<div class="pick" style="color:var(--rt-gray-400)">No encontramos «${esc(S.q)}».</div>`;
  }

  /* ============================================================
     Paso 2 · Grupos (se arman solos)
     ============================================================ */
  function buildGroups() {
    const ls = S.followed.map(byId).filter(Boolean);
    const mk = (name, arr) => ({ id: 'g' + Math.random().toString(36).slice(2, 8), name, items: arr.map(l => l.id) });
    const ins = ls.filter(l => l.type === 'in'), overs = ls.filter(l => l.type === 'over');
    if (S.split === 'one') { S.groups = [mk('Mi competencia', ls)]; S.why = 'Están todas juntas en un solo grupo'; }
    else if (ins.length && overs.length) { S.groups = [mk('Auriculares in-ear', ins), mk('Auriculares vincha', overs)]; S.why = 'Las separamos por tipo de producto: in-ear y vincha'; }
    else if (ls.length >= 4) {
      const med = median(ls.map(l => l.price));
      S.groups = [mk('Económicas', ls.filter(l => l.price <= med)), mk('Premium', ls.filter(l => l.price > med))];
      S.why = 'Son todas del mismo tipo, así que las separamos por precio';
    } else { S.groups = [mk('Mi competencia', ls)]; S.why = 'Son pocas y parecidas, así que van todas juntas'; }
    S.builtFor = S.followed.slice().sort().join(',') + '|' + S.split;
  }

  /* Variación contra el período anterior: ▲ verde si sube, ▼ rojo si baja */
  function delta(now, before) {
    if (!before) return '';
    const d = now / before - 1;
    if (Math.abs(d) < 0.01) return '<span class="v7-delta">= igual que antes</span>';
    return `<span class="v7-delta v7-delta--${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'} ${pct(Math.abs(d), 0)} vs. período anterior</span>`;
  }
  function groupSummary(st) {
    const kpi = (k, v, extra) => `<div class="v6-kpi"><div class="v6-kpi__k">${k}</div><div class="v6-kpi__v">${v}</div>${extra || ''}</div>`;
    const top = st.ls.slice().sort((a, b) => b.units - a.units)[0];
    const dTop = top ? top.price / st.avg - 1 : 0;
    const share = (k, of) => `<span class="v6-share"><b>${k}</b> de ${of}</span>`;
    return `<div class="v6-kpis">
        ${kpi('Unidades vendidas', '+' + num(st.units), delta(st.units, st.prevUnits))}
        ${kpi('Facturación', '+' + moneyShort(st.rev), delta(st.rev, st.prevRev))}
        ${kpi('Precio promedio', money(st.avg))}
        ${kpi('Precio del que más vende', money(top.price), `<span class="v7-delta">${Math.abs(dTop) < 0.03 ? 'en el promedio' : pct(Math.abs(dTop), 0) + (dTop > 0 ? ' arriba' : ' abajo') + ' del promedio'}</span>`)}
        ${kpi('Visitas', num(st.visits))}
        ${kpi('Conversión', pct(st.conv))}
      </div>
      <div class="v6-dist">
        <span>Envío gratis ${share(st.freeK, st.n)}</span>
        <span>Flex ${share(st.flexK, st.n)}</span>
        <span>Full ${share(st.fullK, st.n)}</span>
        <span>Premium ${share(st.premK, st.n)}</span>
        <span>Catálogo ${share(st.catK, st.n)}</span>
      </div>`;
  }

  function renderGroups() {
    const sig = S.followed.slice().sort().join(',') + '|' + S.split;
    if (S.builtFor !== sig || !S.groups.length) buildGroups();
    $('#groupWhy').textContent = S.why || 'Te las dejamos agrupadas';
    $$('#periodSeg button').forEach(b => b.classList.toggle('is-on', +b.dataset.days === S.days));
    $$('#metricSeg button').forEach(b => b.classList.toggle('is-on', b.dataset.metric === S.metric));
    const two = S.groups.length === 2;
    const k = S.days / 30;
    $('#groups').innerHTML = S.groups.map((g, gi) => {
      const st = stats(g, S.days);
      const val = l => S.metric === 'rev' ? l.units * l.price : l.units;
      const ls = st.ls.slice().sort((a, b) => val(b) - val(a));
      const tot = ls.reduce((a, l) => a + val(l), 0) || 1;
      return `<div class="v5-group">
        <div class="v5-group__h"><span class="v5-group__ic">${icon('layers')}</span>
          <input class="v5-group__name" value="${esc(g.name)}" data-rename="${g.id}" maxlength="28" aria-label="Nombre del grupo"></div>
        <div class="v5-group__meta">${st.n} publicaci${st.n === 1 ? 'ón' : 'ones'}</div>
        ${st.n ? groupSummary(st) : ''}
        ${ls.map(l => `<div class="v5-member">${thumb(l)}<span class="v6-member__main"><span class="v5-member__t" title="${esc(l.title)}">${esc(l.title)}</span>
            <span class="v6-member__m">${num(l.units * k)} vendidas · ${pct(val(l) / tot, 0)} del grupo · ${visitsTxt(l, k)} visitas · conv. ${pct(l.conv)}</span>
            <span class="v7-bar" title="${pct(val(l) / tot, 0)} de ${S.metric === 'rev' ? 'la facturación' : 'las unidades'} del grupo"><i style="width:${Math.max(2, val(l) / val(ls[0]) * 100)}%"></i></span>
            <span class="v6-member__m">${l.free ? (l.full ? 'Full' : 'Flex') + ' · envío gratis' : 'envío a cargo'}${l.kind === 'premium' ? ' · Premium' : ''}${l.catalog ? ' · Catálogo' : ''}</span></span>
          <span class="v5-member__p">${money(l.price)}</span>
          ${two ? `<button class="v5-mv" data-move="${l.id}" data-to="${S.groups[1 - gi].id}" title="Pasar a «${esc(S.groups[1 - gi].name)}»">${icon('chevron')}</button>` : ''}</div>`).join('')
          || '<div class="v5-group__empty">Quedó vacío. Pasá alguna publicación acá o seguí sin este grupo.</div>'}
      </div>`;
    }).join('');
    $('#groups').classList.toggle('opts--2', two);
    const types = new Set(S.followed.map(id => byId(id).type));
    $('#btnOneGroup').textContent = S.split === 'one'
      ? (S.followed.length >= 4 || types.size > 1 ? 'Mejor separalas en dos grupos' : '')
      : (two ? 'Prefiero todas en un solo grupo' : '');
  }

  /* ============================================================
     Paso 3 · Tu publicación (llega pre-armado)
     ============================================================ */
  function prefillStep3() {
    S.groups = S.groups.filter(g => g.items.length);
    if (!S.groups.find(g => g.id === S.gid)) S.gid = null;
    if (S.mode === 'own' && !own()) {
      const big = S.groups.slice().sort((a, b) => b.items.length - a.items.length)[0];
      const t = stats(big).type;
      S.ownId = (MINE.find(m => m.type === t) || MINE[0]).id;
      S.price = null;
    }
    if (S.mode === 'own') {
      const m = own();
      if (!S.gid) S.gid = (S.groups.find(g => stats(g).type === m.type) || S.groups[0]).id;
      if (S.price == null) { S.price = m.price; S.free = m.free; S.full = m.full; S.cuotas = m.cuotas; S.cost = m.cost; }
    } else {
      if (!S.gid) S.gid = S.groups[0].id;
      if (S.price == null) { S.price = roundPrice(stats(curGroup()).avg); S.free = false; S.full = false; S.cuotas = 0; }
    }
  }

  function renderStep3() {
    $$('#modeOpts .opt').forEach(o => o.classList.toggle('is-sel', o.dataset.mode === S.mode));
    $('#ownPicker').classList.toggle('hidden', S.mode !== 'own');
    $('#newTitleField').classList.toggle('hidden', S.mode !== 'new');
    $('#ownPicker').innerHTML = `<div class="picker__list">` + MINE.map(m => `
      <button class="pick${m.id === S.ownId ? ' is-sel' : ''}" data-own="${m.id}">${thumb(m)}
        <span class="pick__main"><span class="pick__name">${esc(m.title)}</span><span class="pick__meta">${typeName(m.type)} · ${num(m.units)} vendidas · ${cuotasTxt(m.cuotas).toLowerCase()}</span>${tags(m)}</span>
        <span class="pick__price">${money(m.price)}</span><span class="pick__check">${icon('checkc')}</span></button>`).join('') + `</div>`;
    if (document.activeElement !== $('#newTitle')) $('#newTitle').value = S.title;
    if (document.activeElement !== $('#price')) $('#price').value = S.price ? S.price.toLocaleString('es-AR') : '';
    if (document.activeElement !== $('#cost')) $('#cost').value = S.cost ? S.cost.toLocaleString('es-AR') : '';
    $('#groupSeg').innerHTML = S.groups.map(g => `<button data-gid="${g.id}" class="${g.id === S.gid ? 'is-on' : ''}">${esc(g.name)}</button>`).join('');
    const g = curGroup(), st = stats(g);
    $('#priceHint').innerHTML = `El precio promedio de «${esc(g.name)}» es <b>${money(st.avg)}</b>.`;
    $('#freeDesc').textContent = `Lo ofrecen ${st.freeK} de ${st.n} publicaciones de «${g.name}».`;
    $('#freeSwitch').classList.toggle('is-on', S.free);
    $('#freeAddon').classList.toggle('is-on', S.free);
  }

  /* ============================================================
     Paso 4 · Resultado
     ============================================================ */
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
    const { st, m } = r;
    const rows = [];
    const d = S.price / st.avg - 1;
    rows.push({
      ic: 'precio', k: 'Precio',
      you: money(S.price), grp: 'promedio ' + money(st.avg),
      s: d <= -0.03 ? 'fav' : d >= 0.03 ? 'con' : 'eq',
      txt: Math.abs(d) < 0.03 ? 'Estás en el promedio' : `Estás ${pct(Math.abs(d), 0)} ${d > 0 ? 'arriba' : 'abajo'} del promedio`,
    });
    rows.push({
      ic: 'envios', k: 'Envío gratis',
      you: m.free ? 'Sí' : 'No', grp: `${st.freeK} de ${st.n} sí`,
      s: m.free ? (st.freeK === st.n ? 'eq' : 'fav') : (st.freeK ? 'con' : 'eq'),
      txt: m.free ? (st.freeK === st.n ? 'Como todo el grupo' : 'Te pone delante de los que cobran envío')
        : `Al comprador le suma ≈ ${money(ENVIO)}`,
    });
    rows.push({
      ic: 'bolt', k: 'Full',
      you: m.full ? 'Sí' : 'No', grp: `${st.fullK} de ${st.n} sí`,
      s: m.full ? (st.fullK >= st.n / 2 ? 'eq' : 'fav') : (st.fullK >= st.n / 2 ? 'con' : 'eq'),
      txt: m.full ? 'Llega mañana: el comprador lo prefiere' : (st.fullK >= st.n / 2 ? 'La mayoría llega más rápido que vos' : 'Pocos lo tienen, no te resta mucho'),
    });
    rows.push({
      ic: 'cuotas', k: 'Cuotas sin interés',
      you: cuotasTxt(m.cuotas), grp: st.cuotasMed ? `lo común: ${Math.round(st.cuotasMed)}` : 'lo común: sin cuotas',
      s: m.cuotas > st.cuotasMed ? 'fav' : m.cuotas < st.cuotasMed ? 'con' : 'eq',
      txt: m.cuotas > st.cuotasMed ? 'Ofrecés más que el resto' : m.cuotas < st.cuotasMed ? 'Ofrecés menos que el resto' : 'Igual que el resto',
    });
    return rows;
  }

  function renderStep4() {
    const r = result();
    const { g, st, m, pos, tot } = r;

    /* Frase + 4 datos */
    $('#sumSentence').innerHTML = pos === 1
      ? `Con <b>${money(S.price)}</b> serías <b>la mejor opción</b> de «${esc(g.name)}» para el comprador.`
      : `Con <b>${money(S.price)}</b> quedarías <b>${pos}º de ${tot}</b> en «${esc(g.name)}».`;
    const item = (k, v, ic) => `<div class="sitem"><div class="sitem__k">${k}</div><div class="sitem__v">${icon(ic)}${v}</div></div>`;
    $('#sumGrid').innerHTML =
      item('Tu puesto', `${pos}º de ${tot}`, 'chart') +
      item('Precio promedio del grupo', money(st.avg), 'precio') +
      item('Ventas del grupo (30 días)', `${num(st.units)} u. · ${moneyShort(st.rev)}`, 'stock') +
      item('Conversión del grupo', pct(st.conv), 'target');

    /* Por qué */
    const lab = { fav: 'A favor', con: 'En contra', eq: 'Parejo' };
    $('#why').innerHTML = whyRows(r).map(w => `<div class="v6-why">
        <span class="v6-why__ic">${icon(w.ic)}</span>
        <span class="v6-why__main"><span class="v6-why__k">${w.k}</span><span class="v6-why__d">Vos: <b>${w.you}</b> · Grupo: ${w.grp}</span><span class="v6-why__t">${w.txt}</span></span>
        <span class="v6-pill v6-pill--${w.s}">${lab[w.s]}</span>
      </div>`).join('');

    /* ¿Y si…? */
    if (document.activeElement !== $('#wiPrice')) $('#wiPrice').value = S.price.toLocaleString('es-AR');
    $$('#cuotasSeg button').forEach(b => b.classList.toggle('is-on', +b.dataset.cuotas === S.cuotas));
    $$('[data-wi]').forEach(b => b.classList.toggle('is-on', !!S[b.dataset.wi]));
    const changed = S.base && ['price', 'free', 'full', 'cuotas'].some(k => S.base[k] !== S[k]);
    $('#btnUndo').textContent = changed ? `Volver a lo original (${money(S.base.price)}${S.base.free ? ', envío gratis' : ''}${S.base.full ? ', Full' : ''}${S.base.cuotas ? ', ' + S.base.cuotas + ' cuotas' : ''})` : '';

    renderDemand(r);
    renderTop3(r);
    renderLeader(r);
    renderRank(r);
  }

  /* ---------- Cuánto te tocaría vender (estimación didáctica) ----------
     El grupo reparte sus ventas del mes entre las publicaciones según el puesto: el 1º se lleva más que el 2º, etc.
     Pozo = ventas actuales del grupo + las tuyas de hoy (si es una publicación que ya tenés). */
  const RANK_W = p => 1 / Math.pow(p, 1.1);
  function estimate(price, flags) {
    const g = curGroup(), st = stats(g);
    const m = Object.assign({}, me(), { price }, flags || {});
    const mine = buyerPrice(m);
    const rivals = st.ls.map(buyerPrice);
    const pos = rivals.filter(c => c < mine).length + 1, tot = st.n + 1;
    const pool = st.units + (S.mode === 'own' ? own().units : 0);
    let sum = 0; for (let i = 1; i <= tot; i++) sum += RANK_W(i);
    const units = pool * RANK_W(pos) / sum;
    const mg = margin(price, m);
    return { price, pos, tot, units, rev: units * price, profit: mg ? units * mg.m : null, mg };
  }
  function renderDemand(r) {
    const e = estimate(S.price);
    const base = S.mode === 'own' ? own().units : null;
    const p3 = r.pos > 3 ? top3Price(r) : null;
    const e3 = p3 ? estimate(p3) : null;
    const prof = x => x.profit == null ? '' : `<div class="v7-est__line">Ganancia <b>${money(x.profit)}</b> por mes</div>`;
    let h = `<div class="v6-card__h">Cuánto te tocaría vender <span class="v6-card__sub">Estimación para ${S.days === 30 ? 'los próximos 30 días' : 'un mes'}, según tu puesto</span></div>
      <div class="v7-est">
        <div class="v7-est__col"><div class="v7-est__k">Con ${money(S.price)}</div>
          <div class="v7-est__v">≈ ${num(e.units)} <small>ventas</small></div>
          <div class="v7-est__line">Facturás <b>${moneyShort(e.rev)}</b></div>${prof(e)}
          <div class="v7-est__line">${e.pos}º de ${e.tot}${base ? ` · hoy vendés ${num(base)}` : ''}</div></div>
        ${e3 ? `<div class="v7-est__arrow">${icon('chevron')}</div>
        <div class="v7-est__col v7-est__col--alt"><div class="v7-est__k">Con ${money(p3)} (top 3)</div>
          <div class="v7-est__v">≈ ${num(e3.units)} <small>ventas</small></div>
          <div class="v7-est__line">Facturás <b>${moneyShort(e3.rev)}</b></div>${prof(e3)}
          <div class="v7-est__line">${e3.pos}º de ${e3.tot}</div></div>` : ''}
      </div>`;
    if (e3 && e.profit != null) {
      h += e3.profit > e.profit
        ? verdict('fav', `<b>Bajar te conviene:</b> vendés más y ganás ${money(e3.profit - e.profit)} más por mes.`)
        : verdict('con', `<b>Bajar no te conviene:</b> vendés más, pero ganás ${money(e.profit - e3.profit)} menos por mes. Mejor mantené el precio.`);
    } else if (e3) {
      h += verdict('info', `Con ese precio venderías ${pct(e3.units / e.units - 1, 0)} más. Cargá tu costo para saber si también ganás más.`);
    }
    h += `<p class="v6-fine"><span>Es una estimación: reparte las ventas del grupo según el puesto, sin contar promociones ni cambios de la competencia.</span></p>`;
    $('#demandCard').innerHTML = h;
  }

  /* ---------- Quién se lleva las ventas ---------- */
  function renderLeader(r) {
    const { st, m } = r;
    const byU = st.ls.slice().sort((a, b) => b.units - a.units);
    const lead = byU[0], tot = st.units / (S.days / 30) || 1;
    const sh = l => l.units / tot;
    const top2 = (byU[0].units + (byU[1] ? byU[1].units : 0)) / tot;
    const gaps = [];
    if (lead.price < S.price) gaps.push(`cobra ${money(S.price - lead.price)} menos (${money(lead.price)})`);
    if (lead.full && !m.full) gaps.push('tiene Full');
    if (lead.free && !m.free) gaps.push('ofrece envío gratis');
    if (lead.cuotas > m.cuotas) gaps.push(`da ${lead.cuotas} cuotas sin interés`);
    if (lead.kind === 'premium' && m.kind !== 'premium') gaps.push('es publicación Premium');
    const sellers = {};
    st.ls.forEach(l => { const o = sellers[l.seller] || (sellers[l.seller] = { seller: l.seller, rep: l.rep, n: 0, units: 0 }); o.n++; o.units += l.units; });
    const sl = Object.values(sellers).sort((a, b) => b.units - a.units).slice(0, 4);
    let h = `<div class="v6-card__h">Quién se lleva las ventas <span class="v6-card__sub">${pct(top2, 0)} de lo que se vende en «${esc(r.g.name)}» está en 2 publicaciones</span></div>
      <div class="v7-lead">${thumb(lead)}<span class="v7-lead__main"><span class="v7-lead__t">${esc(lead.title)}</span>
        <span class="v7-lead__m">${esc(lead.seller)} · ${pct(sh(lead), 0)} de las ventas · ${num(lead.units * S.days / 30)} vendidas</span>${tags(lead, { cuotas: true })}</span><span class="v7-lead__p">${money(lead.price)}</span></div>`;
    h += gaps.length
      ? verdict('eq', `<b>El que más vende tiene ventajas sobre vos:</b> ${gaps.join(', ')}.`)
      : verdict('fav', `<b>Ya ofrecés lo mismo o más que el que más vende.</b> Lo que lo separa de vos es el puesto y el tiempo en el mercado.`);
    h += `<div class="v7-sellers"><div class="v7-sellers__k">Vendedores del grupo</div>` + sl.map(o => `<div class="v7-seller">
        <span class="v7-seller__n">${esc(o.seller)}</span><span class="v7-seller__m">${o.n} publicaci${o.n === 1 ? 'ón' : 'ones'} · ${esc(o.rep)}</span>
        <span class="v7-seller__p">${pct(o.units / (st.units / (S.days / 30)), 0)}</span></div>`).join('') + `</div>`;
    $('#leaderCard').innerHTML = h;
  }

  function renderTop3(r) {
    const now = margin(S.price, r.m);
    const p3 = r.pos > 3 ? top3Price(r) : null;
    const m3 = p3 ? margin(p3, r.m) : null;
    const line = (mm) => mm ? `te quedan <b>${money(mm.m)}</b> por unidad (${pct(mm.pct, 0)})` : '';
    let h = `<div class="v6-card__h">Precio para el top 3</div>`;

    if (r.st.n < 3) {
      h += `<p class="v6-p">El grupo tiene ${r.st.n} publicaciones: ya estás entre las 3 primeras.${now ? ' Con ' + money(S.price) + ' ' + line(now) + '.' : ''}</p>`;
    } else if (r.pos <= 3) {
      h += `<p class="v6-p"><b>Ya estás en el top 3</b> con ${money(S.price)}.${now ? ' ' + line(now).replace(/^t/, 'T') + '.' : ''}</p>`;
      if (now && now.m < 0) h += verdict('con', `Pero así perdés ${money(-now.m)} por unidad. Subí el precio o revisá el costo.`);
    } else if (!p3) {
      h += `<p class="v6-p">Ni regalándolo entrarías al top 3 con este envío. Probá sumar envío gratis o Full arriba.</p>`;
    } else {
      h += `<div class="v6-top3"><div><div class="v6-top3__k">Para entrar al top 3</div><div class="v6-top3__v">${money(p3)}</div>
          <div class="v6-top3__d">${pct(1 - p3 / S.price, 0)} menos que hoy${r.m.free && r.m.full ? '' : ', sin tocar envío ni Full'}</div></div>
          <button class="mpguide__btn" data-apply="top3" data-price="${p3}">${icon('precio')}Probar ${money(p3)}</button></div>`;
      if (!S.cost) {
        h += `<div class="v6-costask"><label for="cost4">¿Cuánto te cuesta? Así te decimos si te conviene</label>
          <div class="money-wrap"><input class="input input--money" id="cost4" inputmode="numeric" placeholder="Costo por unidad"></div></div>`;
      } else if (m3.m < 0) {
        h += verdict('con', `<b>No te conviene.</b> A ${money(p3)} perderías ${money(-m3.m)} por unidad.${!r.m.free || !r.m.full ? ' Antes de bajar, probá sumar ' + (!r.m.free ? 'envío gratis' : 'Full') + ': te sube el puesto sin tocar el precio.' : ''}`);
      } else if (m3.pct < 0.1) {
        h += verdict('eq', `<b>Ojo, te queda poco.</b> A ${money(p3)} ${line(m3)}. Hoy, con ${money(S.price)}, ${line(now)}.`);
      } else if (estimate(p3).profit < estimate(S.price).profit) {
        h += verdict('eq', `<b>Te queda buen margen, pero ganás menos en total.</b> A ${money(p3)} ${line(m3)} (hoy ${line(now)}), pero vendiendo más ganarías ${money(estimate(S.price).profit - estimate(p3).profit)} menos por mes. Mirá «Cuánto te tocaría vender».`);
      } else {
        h += verdict('fav', `<b>Te conviene.</b> A ${money(p3)} ${line(m3)}. Hoy, con ${money(S.price)}, ${line(now)}.`);
      }
    }
    if (S.cost) h += `<p class="v6-fine"><span>Costo ${money(S.cost)} · comisión aprox. ${pct(COMISION + (CUOTAS_COSTO[r.m.cuotas] || 0), 0)}${r.m.cuotas ? ' (incluye cuotas)' : ''}${r.m.free ? ' · envío gratis ≈ ' + money(ENVIO) + ' a tu cargo' : ''}. Valores de ejemplo.</span></p>`;

    /* Conexión con Precios automáticos */
    h += `<div class="v6-auto">
        <div class="v6-auto__t">${icon('bolt')}<span><b>Que se ajuste solo.</b> Usá este grupo como referencia en Precios automáticos.</span></div>
        ${S.mode === 'own'
          ? `<button class="btn btn--primary btn--sm" id="btnAuto">${icon('bolt')}<span>Activar precio automático contra este grupo</span></button>`
          : `<span class="v6-auto__off">Disponible cuando la publiques.</span>`}
      </div>`;
    $('#top3Card').innerHTML = h;
  }
  const verdict = (s, html) => `<div class="v6-verdict v6-verdict--${s}">${icon(s === 'fav' ? 'checkc' : s === 'con' ? 'alert' : 'info')}<span>${html}</span></div>`;

  function renderRank(r) {
    $('#rankName').textContent = r.g.name;
    const rows = r.st.ls.concat([r.m]).sort((a, b) => buyerPrice(a) - buyerPrice(b) || (a.me ? -1 : 1));
    $('#rank').innerHTML = rows.map((l, i) => l.me
      ? `<div class="pick v5-me"><span class="v5-pos">${i + 1}</span><span class="pick__thumb" style="background:var(--rt-navy);color:var(--rt-lime);font-weight:900;font-size:11px">VOS</span>
          <span class="pick__main"><span class="pick__name"><span class="v5-me__tag">VOS</span>${esc(l.title)}</span><span class="pick__meta">${S.mode === 'own' ? 'Tu publicación · prueba' : 'Prueba, no publicada'}</span>${tags(l, { showPaid: true, cuotas: true })}</span>
          <span class="pick__price">${money(l.price)}</span></div>`
      : `<div class="pick"><span class="v5-pos">${i + 1}</span>${thumb(l)}
          <span class="pick__main"><span class="pick__name">${esc(l.title)}</span><span class="pick__meta">${esc(l.seller)} · ${num(l.units)} vendidas · conv. ${pct(l.conv)}</span>${tags(l, { showPaid: true, cuotas: true })}</span>
          <span class="pick__price">${money(l.price)}</span></div>`).join('');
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
    const today = Math.min(Math.max(target, floor), ceil);
    return { r, ref, target, floor, ceil, today };
  }
  function renderRule() {
    const x = ruleFor();
    $('#ruleItem').textContent = meTitle();
    $('#ruleRivals').textContent = `${x.r.st.n} de «${x.r.g.name}»`;
    $$('#ruleRef button').forEach(b => b.classList.toggle('is-on', b.dataset.ref === S.ruleRef));
    $('#ruleFloor').innerHTML = money(x.floor) + `<small>${S.cost ? 'te deja al menos ' + pct(MARGEN_PISO, 0) + ' de margen' : '85 % de tu precio (cargá tu costo para afinarlo)'}</small>`;
    $('#ruleCeil').innerHTML = money(x.ceil) + '<small>el más caro del grupo</small>';
    $('#ruleToday').innerHTML = x.today === x.floor && x.target < x.floor
      ? `${icon('alert')}<span>Con el grupo de hoy quedarías en el piso, <b>${money(x.floor)}</b>: ${S.ruleRef === 'min' ? 'el más barato' : 'el promedio'} está por debajo de lo que te conviene.</span>`
      : `${icon('info')}<span>Con el grupo de hoy tu precio quedaría en <b>${money(x.today)}</b> (1 % menos que ${S.ruleRef === 'min' ? 'el más barato' : 'el promedio'}, ${money(x.ref)}).</span>`;
  }
  function openRule() { renderRule(); $('#autoModal').hidden = false; $('#ruleOk').focus(); }
  function closeRule() { $('#autoModal').hidden = true; }

  /* ============================================================
     Inicio · Mis grupos
     ============================================================ */
  function renderHome() {
    $('#savedWrap').classList.toggle('hidden', !S.saved);
    $('#btnStart').querySelector('span:last-child').textContent = S.saved ? 'Armar de nuevo' : 'Empezar';
    if (!S.saved) return;
    const { g, pos, tot } = result();
    $('#savedList').innerHTML = S.groups.map(gr => {
      const st = stats(gr);
      return `<div class="scard"><div class="scard__ic">${icon('layers')}</div><div class="scard__main">
        <div class="scard__name">${esc(gr.name)} <span class="chip chip--gray">${st.n} seguidas</span></div>
        <div class="scard__desc">${num(st.units)} vendidas · ${moneyShort(st.rev)} · precio promedio ${money(st.avg)} · conv. ${pct(st.conv)}</div></div></div>`;
    }).join('') +
      `<div class="scard scard--active"><div class="scard__ic">${icon('producto')}</div><div class="scard__main">
        <div class="scard__name">${esc(meTitle())} <span class="run-badge"><i></i>Prueba</span></div>
        <div class="scard__desc">Con ${money(S.price)} quedarías ${pos}º de ${tot} en «${esc(g.name)}».</div></div></div>` +
      (S.rule ? `<div class="scard"><div class="scard__ic">${icon('bolt')}</div><div class="scard__main">
        <div class="scard__name">Precio automático <span class="chip chip--lime">Prueba</span></div>
        <div class="scard__desc">Más barato que ${S.rule.ref === 'min' ? 'el más barato' : 'el promedio'} de «${esc(S.rule.group)}» · entre ${money(S.rule.floor)} y ${money(S.rule.ceil)}.</div></div></div>` : '');
  }

  /* ============================================================
     Navegación
     ============================================================ */
  function check(step) {
    if (step === 1 && S.followed.length < 2) return 'Elegí al menos 2 publicaciones.';
    if (step === 2 && !S.groups.some(g => g.items.length)) return 'Necesitás al menos un grupo con publicaciones.';
    if (step === 3) {
      if (S.mode === 'new' && S.title.trim().length < 3) return 'Ponele un nombre a tu publicación nueva.';
      if (!S.price || S.price < 100) return 'Poné un precio.';
    }
    return '';
  }
  function showError(msg) {
    $('#navErrorTxt').textContent = msg;
    $('#navError').classList.toggle('show', !!msg);
  }

  function render() {
    $('#home').hidden = S.view !== 'home';
    $('#wizard').hidden = S.view !== 'wiz';
    if (S.view === 'home') { renderHome(); return; }
    $$('#steps .steps__item').forEach(it => {
      const n = +it.dataset.step;
      it.classList.toggle('is-active', n === S.step);
      it.classList.toggle('is-done', n < S.step);
      it.querySelector('.steps__dot').innerHTML = n < S.step ? icon('check') : n;
    });
    $$('.pane').forEach(p => p.classList.toggle('is-active', +p.dataset.pane === S.step));
    $('#btnNext').classList.toggle('hidden', S.step === 4);
    $('#btnSave').classList.toggle('hidden', S.step !== 4);
    if (S.step === 1) renderMarket();
    if (S.step === 2) renderGroups();
    if (S.step === 3) { prefillStep3(); renderStep3(); }
    if (S.step === 4) { if (!S.base) prefillStep3(); renderStep4(); }
  }

  function go(step) {
    showError('');
    if (step === 4 && S.step === 3) S.base = { price: S.price, free: S.free, full: S.full, cuotas: S.cuotas };
    S.step = step; save(); render();
    $('#scroller').scrollTo({ top: 0, behavior: 'smooth' });
  }

  const reset3 = () => { S.price = null; S.base = null; };

  /* ---------- Eventos ---------- */
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-follow],[data-move],[data-mode],[data-own],[data-gid],[data-apply],[data-days],[data-nudge],[data-cuotas],[data-wi],[data-ref],[data-close],#btnAuto');
    if (!t) return;
    const d = t.dataset;
    if (d.follow) {
      const i = S.followed.indexOf(d.follow);
      if (i >= 0) S.followed.splice(i, 1);
      else if (S.followed.length < MAX_FOLLOW) S.followed.push(d.follow);
      showError(''); save(); renderMarket();
    } else if (d.move) {
      S.groups.forEach(g => g.items = g.items.filter(x => x !== d.move));
      S.groups.find(g => g.id === d.to).items.push(d.move);
      save(); renderGroups();
    } else if (d.days) {
      S.days = +d.days; save(); renderGroups();
    } else if (d.mode) {
      if (S.mode === d.mode) return;
      S.mode = d.mode; reset3(); S.gid = null; S.cost = null;
      if (d.mode === 'new') S.ownId = null;
      showError(''); prefillStep3(); save(); renderStep3();
      if (d.mode === 'new') $('#newTitle').focus();
    } else if (d.own) {
      S.ownId = d.own; reset3(); S.gid = null;
      prefillStep3(); save(); renderStep3();
    } else if (d.gid) {
      S.gid = d.gid;
      if (S.mode === 'new') S.price = roundPrice(stats(curGroup()).avg);
      save(); renderStep3();
    } else if (d.apply === 'top3') {
      S.price = Number(d.price); toast('Probando con ' + money(S.price), 'precio'); save(); renderStep4();
    } else if (d.nudge) {
      S.price = Math.max(1000, S.price + Number(d.nudge)); save(); renderStep4();
    } else if (d.cuotas) {
      S.cuotas = +d.cuotas; save(); renderStep4();
    } else if (d.wi) {
      S[d.wi] = !S[d.wi]; save(); renderStep4();
    } else if (d.ref) {
      S.ruleRef = d.ref; save(); renderRule();
    } else if (d.close !== undefined) {
      closeRule();
    } else if (t.id === 'btnAuto') {
      openRule();
    }
  });

  $('#ruleOk').addEventListener('click', () => {
    const x = ruleFor();
    S.rule = { ref: S.ruleRef, floor: x.floor, ceil: x.ceil, group: x.r.g.name };
    save(); closeRule();
    toast('Regla de prueba guardada. No se cambió nada en Mercado Libre.', 'bolt');
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#autoModal').hidden) closeRule(); });

  $('#metricSeg').addEventListener('click', e => { const b = e.target.closest('[data-metric]'); if (!b) return; S.metric = b.dataset.metric; save(); renderGroups(); });
  $('#btnExport').addEventListener('click', () => {
    const q = v => '"' + String(v).replace(/"/g, '""') + '"';
    const k = S.days / 30;
    const rows = [['Grupo', 'Publicación', 'Vendedor', 'Tipo', 'Full', 'Envío gratis', 'Cuotas', 'Catálogo', 'Precio', 'Unidades (' + S.days + ' días)', 'Facturación', '% unidades', 'Visitas', 'Conversión']];
    S.groups.forEach(g => { const st = stats(g, S.days); st.ls.forEach(l => rows.push([g.name, l.title, l.seller, l.kind, l.full ? 'Sí' : 'No', l.free ? 'Sí' : 'No', l.cuotas, l.catalog ? 'Sí' : 'No', l.price, Math.round(l.units * k), Math.round(l.units * k * l.price), (l.units * k / st.units * 100).toFixed(1) + '%', Math.round(l.units / l.conv * k), (l.conv * 100).toFixed(1) + '%'])); });
    const blob = new Blob(['\ufeff' + rows.map(r => r.map(q).join(';')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'competencia-grupos.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Exportamos tus grupos', 'download');
  });
  $('#btnStart').addEventListener('click', () => { S.view = 'wiz'; go(1); });
  $('#btnEdit').addEventListener('click', () => { S.view = 'wiz'; go(1); });
  $('#btnBack').addEventListener('click', () => { if (S.step === 1) { S.view = 'home'; save(); render(); } else go(S.step - 1); });
  $('#btnNext').addEventListener('click', () => { const err = check(S.step); if (err) { showError(err); return; } go(S.step + 1); });
  $('#btnSave').addEventListener('click', () => { S.saved = true; S.view = 'home'; save(); render(); $('#scroller').scrollTo({ top: 0 }); toast('Guardamos tus grupos', 'check'); });
  $('#btnReset').addEventListener('click', () => { S = blank(); save(); $('#q').value = ''; render(); toast('Listo, empezamos de cero', 'refresh'); });
  $('#btnUndo').addEventListener('click', () => { Object.assign(S, S.base); save(); renderStep4(); });
  $$('#steps .steps__item').forEach(it => it.addEventListener('click', () => {
    const n = +it.dataset.step;
    if (n < S.step) go(n);
  }));

  const readMoney = v => Number(String(v).replace(/\D/g, '')) || null;
  $('#q').addEventListener('input', e => { S.q = e.target.value; renderMarket(); });
  $('#groups').addEventListener('change', e => {
    const id = e.target.dataset.rename; if (!id) return;
    const g = S.groups.find(x => x.id === id); g.name = e.target.value.trim() || g.name; save();
  });
  $('#btnOneGroup').addEventListener('click', () => { S.split = S.split === 'one' ? 'auto' : 'one'; S.gid = null; save(); renderGroups(); });
  $('#newTitle').addEventListener('input', e => { S.title = e.target.value; showError(''); save(); });
  $('#price').addEventListener('input', e => { S.price = readMoney(e.target.value); save(); });
  $('#price').addEventListener('blur', () => { if (S.price) $('#price').value = S.price.toLocaleString('es-AR'); });
  $('#cost').addEventListener('input', e => { S.cost = readMoney(e.target.value); save(); });
  $('#cost').addEventListener('blur', () => { if (S.cost) $('#cost').value = S.cost.toLocaleString('es-AR'); });
  $('#freeSwitch').addEventListener('click', () => { S.free = !S.free; save(); renderStep3(); });
  $('#wiPrice').addEventListener('input', e => { const v = readMoney(e.target.value); if (v && v >= 1000) { S.price = v; save(); renderStep4(); } });
  $('#wiPrice').addEventListener('blur', () => { $('#wiPrice').value = S.price.toLocaleString('es-AR'); });
  $('#top3Card').addEventListener('change', e => {
    if (e.target.id !== 'cost4') return;
    S.cost = readMoney(e.target.value); save(); renderStep4();
  });

  /* ---------- Arranque ---------- */
  hydrateIcons();
  $('#q').value = S.q;
  render();
})();
