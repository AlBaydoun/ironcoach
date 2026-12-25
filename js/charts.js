/* ================================================================
   IRONCOACH CHARTS — hand-rolled SVG, dark surface #0C1117
   Palette: validated categorical set (see data.js group colors)
   ================================================================ */
(function(){
const NS = 'http://www.w3.org/2000/svg';
const MUTED = '#6B7A8D', GRID = '#1B2431', INK = '#F2F6FA', VOLT = '#D8FF3E';

function el(tag, attrs, parent){
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function txt(parent, x, y, s, size, fill, anchor, weight){
  const t = el('text', { x, y, 'font-size': size, fill, 'text-anchor': anchor || 'start',
    'font-family': 'inherit', 'font-weight': weight || 500 }, parent);
  t.textContent = s;
  return t;
}

/* shared tooltip */
const tipEl = () => document.getElementById('chart-tip');
function showTip(evt, html){
  const t = tipEl(); if (!t) return;
  t.innerHTML = html; t.hidden = false;
  const x = Math.min(evt.clientX + 12, window.innerWidth - 180);
  t.style.left = x + 'px';
  t.style.top = (evt.clientY - 14) + 'px';
}
function hideTip(){ const t = tipEl(); if (t) t.hidden = true; }

function nice(v){ return v >= 1000 ? (v/1000).toFixed(v >= 10000 ? 0 : 1) + 'k' : String(Math.round(v)); }

/* ---------- BAR CHART (single series: weekly volume) ---------- */
IC.barChart = function(container, data, opts){
  // data: [{label, value, hint}]
  const o = Object.assign({ h: 170, color: VOLT, unit: '' }, opts);
  container.textContent = '';
  const w = 340, padL = 34, padB = 22, padT = 12;
  const svg = el('svg', { viewBox: `0 0 ${w} ${o.h}`, style:'width:100%;display:block' }, container);
  const max = Math.max(1, ...data.map(d => d.value));
  const iw = w - padL - 8, ih = o.h - padT - padB;
  const bw = Math.min(30, iw / data.length - 6);

  for (let i = 0; i <= 2; i++){
    const y = padT + ih - (ih * i / 2);
    el('line', { x1: padL, y1: y, x2: w - 8, y2: y, stroke: GRID, 'stroke-width': 1 }, svg);
    txt(svg, padL - 5, y + 3, nice(max * i / 2), 9, MUTED, 'end');
  }
  data.forEach((d, i) => {
    const x = padL + (iw / data.length) * i + (iw / data.length - bw) / 2;
    const bh = Math.max(d.value > 0 ? 3 : 0, ih * d.value / max);
    const y = padT + ih - bh;
    if (bh > 0){
      // rounded top data-end, flat baseline
      el('path', { d: `M ${x} ${padT+ih} V ${y+4} Q ${x} ${y} ${x+4} ${y} H ${x+bw-4} Q ${x+bw} ${y} ${x+bw} ${y+4} V ${padT+ih} Z`,
        fill: d.hot ? '#FF7A3C' : o.color, opacity: d.dim ? 0.35 : 0.92 }, svg);
    }
    txt(svg, x + bw/2, o.h - 7, d.label, 9, d.hot ? '#FF7A3C' : MUTED, 'middle', d.hot ? 800 : 500);
    const hit = el('rect', { x: x - 3, y: padT, width: bw + 6, height: ih, fill: 'transparent' }, svg);
    hit.addEventListener('mousemove', e => showTip(e, `<b>${d.label}</b><br>${nice(d.value)} ${o.unit}${d.hint ? '<br>' + d.hint : ''}`));
    hit.addEventListener('mouseleave', hideTip);
  });
  el('line', { x1: padL, y1: padT + ih, x2: w - 8, y2: padT + ih, stroke: '#2A3648', 'stroke-width': 1 }, svg);
};

/* ---------- LINE CHART (1–2 series: bodyweight / waist) ---------- */
IC.lineChart = function(container, series, opts){
  // series: [{name, color, points:[{x:Date|num, y, label}]}]
  const o = Object.assign({ h: 180, unit: '' }, opts);
  container.textContent = '';
  const w = 340, padL = 36, padB = 20, padT = 12, padR = 10;
  const svg = el('svg', { viewBox: `0 0 ${w} ${o.h}`, style:'width:100%;display:block' }, container);
  const all = series.flatMap(s => s.points);
  if (!all.length) return;
  const xs = all.map(p => +p.x), ys = all.map(p => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (y1 - y0 < 2){ y0 -= 1.5; y1 += 1.5; }
  const pad = (y1 - y0) * 0.15; y0 -= pad; y1 += pad;
  const iw = w - padL - padR, ih = o.h - padT - padB;
  const X = v => x0 === x1 ? padL + iw/2 : padL + iw * ((+v) - x0) / (x1 - x0);
  const Y = v => padT + ih - ih * (v - y0) / (y1 - y0);

  for (let i = 0; i <= 2; i++){
    const yv = y0 + (y1 - y0) * i / 2, y = Y(yv);
    el('line', { x1: padL, y1: y, x2: w - padR, y2: y, stroke: GRID }, svg);
    txt(svg, padL - 5, y + 3, yv.toFixed(1), 9, MUTED, 'end');
  }
  for (const s of series){
    if (!s.points.length) continue;
    const d = s.points.map((p, i) => `${i ? 'L' : 'M'} ${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`).join(' ');
    el('path', { d, stroke: s.color, 'stroke-width': 2, fill: 'none',
      'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
    s.points.forEach((p, i) => {
      const last = i === s.points.length - 1;
      const c = el('circle', { cx: X(p.x), cy: Y(p.y), r: last ? 4.5 : 3.5, fill: s.color,
        stroke: '#0C1117', 'stroke-width': 2 }, svg);
      if (last) txt(svg, Math.min(X(p.x) + 7, w - 26), Y(p.y) - 7, p.y.toFixed(1), 10, INK, 'start', 700);
      c.addEventListener('mousemove', e => showTip(e, `<b>${s.name}</b><br>${p.label || ''} — ${p.y.toFixed(1)} ${o.unit}`));
      c.addEventListener('mouseleave', hideTip);
    });
  }
  // sparse x labels
  const first = all.reduce((a,b) => +a.x < +b.x ? a : b), lastP = all.reduce((a,b) => +a.x > +b.x ? a : b);
  txt(svg, padL, o.h - 5, first.label || '', 9, MUTED, 'start');
  txt(svg, w - padR, o.h - 5, lastP.label || '', 9, MUTED, 'end');
};

/* ---------- DONUT (muscle split) ---------- */
IC.donut = function(container, data, opts){
  // data: [{label, value, color}]
  const o = Object.assign({ size: 150, center: '' }, opts);
  container.textContent = '';
  const wrap = document.createElement('div');
  wrap.style.cssText = 'display:flex;align-items:center;gap:18px;flex-wrap:wrap';
  container.appendChild(wrap);
  const svg = el('svg', { viewBox: '0 0 120 120', style: `width:${o.size}px;flex:none` });
  wrap.appendChild(svg);
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const R = 46, C = 2 * Math.PI * R;
  let acc = 0;
  const gapPx = 2.5;
  for (const d of data){
    if (d.value <= 0) continue;
    const frac = d.value / total;
    const seg = el('circle', { cx: 60, cy: 60, r: R, fill: 'none', stroke: d.color,
      'stroke-width': 13, 'stroke-dasharray': `${Math.max(0, frac * C - gapPx)} ${C}`,
      'stroke-dashoffset': -(acc * C) - gapPx / 2, 'stroke-linecap': 'butt',
      transform: 'rotate(-90 60 60)' }, svg);
    seg.addEventListener('mousemove', e => showTip(e, `<b>${d.label}</b><br>${Math.round(frac * 100)}% · ${nice(d.value)} ${o.unit || ''}`));
    seg.addEventListener('mouseleave', hideTip);
    acc += frac;
  }
  txt(svg, 60, 57, o.center, 15, INK, 'middle', 800);
  txt(svg, 60, 72, o.centerSub || '', 8.5, MUTED, 'middle');

  const lg = document.createElement('div');
  lg.className = 'legend'; lg.style.cssText = 'flex-direction:column;gap:7px;margin-top:0';
  for (const d of data){
    if (d.value <= 0) continue;
    const row = document.createElement('div');
    row.className = 'lg';
    row.innerHTML = `<span class="gdot" style="background:${d.color}"></span>${d.label} <b style="color:${INK};margin-left:2px">${Math.round(d.value / total * 100)}%</b>`;
    lg.appendChild(row);
  }
  wrap.appendChild(lg);
};
})();
