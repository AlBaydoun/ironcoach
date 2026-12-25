/* ================================================================
   IRONCOACH ANIMATION ENGINE
   2-D skeletal figure, forward kinematics, side view.
   Angles in degrees measured from "straight down", clockwise
   toward the facing direction (figure faces +x / right).
   torso: from vertical, + = lean forward.  Screen y grows down.
   ================================================================ */
(function(){
const T = 34, UA = 21, FA = 19, TH = 26, SH = 25, HEAD = 8.5, NECK = 5;
const FLOOR = 142, W = 220, H = 160;
const rad = d => d * Math.PI / 180;
const vec = (a, L) => [Math.sin(rad(a)) * L, Math.cos(rad(a)) * L];   // 0=down 90=fwd 180=up

/* ---------- pose interpolation ---------- */
const FIELDS = ['px','py','torso','lift','ua','fa','uaF','faF','th','sh','thF','shF','head'];
function lerpPose(a, b, k, kAlt){
  const p = {};
  for (const f of FIELDS){
    const av = a[f], bv = b[f];
    if (av === undefined && bv === undefined) continue;
    const A = av === undefined ? bv : av, B = bv === undefined ? av : bv;
    const useAlt = (f==='thF'||f==='shF'||f==='uaF'||f==='faF');
    p[f] = A + (B - A) * (useAlt && kAlt !== undefined ? kAlt : k);
  }
  return p;
}

/* ---------- forward kinematics ---------- */
function solve(p){
  const px = p.px ?? 100, py = p.py ?? 91;
  const pelvis = [px, py];
  const tdir = vec((p.torso ?? 0) + 180, T + (p.lift ?? 0));   // toward shoulder = opposite of down+torso
  const shoulder = [px + tdir[0], py + tdir[1]];
  const hdirU = vec((p.torso ?? 0) + (p.head ?? 0) + 180, NECK + HEAD);
  const headC = [shoulder[0] + hdirU[0], shoulder[1] + hdirU[1]];

  const limb = (o, a1, l1, a2, l2) => {
    const m = [o[0] + vec(a1, l1)[0], o[1] + vec(a1, l1)[1]];
    const e = [m[0] + vec(a2, l2)[0], m[1] + vec(a2, l2)[1]];
    return [m, e];
  };
  const ua = p.ua ?? 0, fa = p.fa ?? 0;
  const [elbow, hand]   = limb(shoulder, ua, UA, fa, FA);
  const [elbowF, handF] = limb(shoulder, p.uaF ?? ua, UA, p.faF ?? fa, FA);
  const th = p.th ?? 0, sh = p.sh ?? 0;
  const [knee, foot]    = limb(pelvis, th, TH, sh, SH);
  const [kneeF, footF]  = limb(pelvis, p.thF ?? th, TH, p.shF ?? sh, SH);
  return { pelvis, shoulder, headC, elbow, hand, elbowF, handF, knee, foot, kneeF, footF };
}

/* ---------- svg helpers ---------- */
const NS = 'http://www.w3.org/2000/svg';
function el(tag, attrs){
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
}
const line = (g, a, b, w2, color, cap) => g.appendChild(el('line',
  { x1:a[0], y1:a[1], x2:b[0], y2:b[1], stroke:color, 'stroke-width':w2, 'stroke-linecap':cap||'round' }));
const circ = (g, c, r, fill, stroke, sw) => {
  const a = { cx:c[0], cy:c[1], r, fill: fill || 'none' };
  if (stroke){ a.stroke = stroke; a['stroke-width'] = sw || 2; }
  return g.appendChild(el('circle', a));
};
const rect2 = (g, x, y, w2, h2, rx, fill, rot) => {
  const a = { x, y, width:w2, height:h2, rx: rx||2, fill };
  const r = el('rect', a);
  if (rot) r.setAttribute('transform', `rotate(${rot} ${x + w2/2} ${y + h2/2})`);
  return g.appendChild(r);
};

const INK = '#E8EEF6', FAR = '#5E6C80', VOLT = '#D8FF3E', METAL = '#8593A6', DARK = '#39465A';

/* ---------- prop renderers (behind / front layers) ---------- */
const PROPS = {
  floor:  { back: g => line(g, [8, FLOOR], [W-8, FLOOR], 3, DARK, 'round') },
  bench:  { back: g => { rect2(g, 62, 110, 84, 9, 4, DARK); line(g,[74,119],[74,FLOOR],4,DARK); line(g,[134,119],[134,FLOOR],4,DARK); } },
  benchlow:{ back: g => { rect2(g, 62, 118, 84, 9, 4, DARK); line(g,[74,127],[74,FLOOR],4,DARK); line(g,[134,127],[134,FLOOR],4,DARK); } },
  incline:{ back: g => { rect2(g, 58, 96, 66, 9, 4, DARK, -32); line(g,[92,120],[92,FLOOR],4,DARK); line(g,[120,112],[120,FLOOR],4,DARK); } },
  seat:   { back: g => { rect2(g, 80, 100, 40, 8, 3, DARK); line(g,[100,108],[100,FLOOR],5,DARK); rect2(g, 90, FLOOR-4, 22, 4, 2, DARK); } },
  backrest:{ back: g => rect2(g, 74, 58, 8, 46, 3, DARK) },
  frame:  { back: g => { line(g,[150,30],[150,FLOOR],5,DARK); line(g,[150,30],[186,30],5,DARK); line(g,[186,30],[186,FLOOR],5,DARK); } },
  bar:    { front: (g, j) => { line(g,[j.hand[0]-26, j.hand[1]],[j.hand[0]+26, j.hand[1]], 3.4, METAL); circ(g, j.hand, 8.6, '#222C3B', VOLT, 2.4); } },
  db:     { front: (g, j) => { for (const h of [j.handF, j.hand]){ line(g,[h[0]-7,h[1]],[h[0]+7,h[1]],3,METAL); circ(g,[h[0]-6.4,h[1]],4.4,'#222C3B',VOLT,1.8); circ(g,[h[0]+6.4,h[1]],4.4,'#222C3B',VOLT,1.8);} } },
  dbNear: { front: (g, j) => { const h=j.hand; line(g,[h[0]-7,h[1]],[h[0]+7,h[1]],3,METAL); circ(g,[h[0]-6.4,h[1]],4.4,'#222C3B',VOLT,1.8); circ(g,[h[0]+6.4,h[1]],4.4,'#222C3B',VOLT,1.8); } },
  cableHigh:{ back: (g, j) => { line(g,[196,6],[196,FLOOR],5,DARK); circ(g,[193,10],3.4,DARK); line(g,[193,10], j.hand, 1.8, METAL); }, front:(g,j)=> line(g,[j.hand[0]-9,j.hand[1]],[j.hand[0]+9,j.hand[1]],3.4,VOLT) },
  cableLow: { back: (g, j) => { line(g,[196,60],[196,FLOOR],5,DARK); circ(g,[193,FLOOR-6],3.4,DARK); line(g,[193,FLOOR-6], j.hand, 1.8, METAL); }, front:(g,j)=> line(g,[j.hand[0]-8,j.hand[1]],[j.hand[0]+8,j.hand[1]],3.4,VOLT) },
  cableMid: { back: (g, j) => { line(g,[204,70],[204,FLOOR],5,DARK); circ(g,[201,112],3.4,DARK); line(g,[201,112], j.hand, 1.8, METAL); }, front:(g,j)=> line(g,[j.hand[0]-8,j.hand[1]],[j.hand[0]+8,j.hand[1]],3.4,VOLT) },
  pullupbar:{ back: g => { line(g,[40,14],[180,14],4,METAL); line(g,[46,14],[46,FLOOR],5,DARK); line(g,[174,14],[174,FLOOR],5,DARK); } },
  dipbars:{ back: (g, j) => { line(g,[j.hand[0]-2, j.hand[1]],[j.hand[0]-2, FLOOR],5,DARK); circ(g,[j.hand[0]-2,j.hand[1]],4,DARK); } },
  sled:   { back: g => { rect2(g, 128, 62, 10, 52, 3, METAL, 24); line(g,[150,118],[172,140],6,DARK); } },
  preacherpad:{ back: g => { rect2(g, 96, 84, 34, 9, 3, DARK, -28); rect2(g, 88, 100, 40, 8, 3, DARK); line(g,[104,108],[104,FLOOR],5,DARK); } },
  treadmill:{ back: g => { rect2(g, 40, FLOOR-2, 140, 7, 3, DARK); line(g,[44,FLOOR-2],[44,96],4,DARK); line(g,[44,96],[62,92],4,DARK); } },
  bikeprop:{ back: g => { circ(g,[70,128],14,'none',DARK,4); circ(g,[136,128],14,'none',DARK,4); line(g,[70,128],[100,100],4,DARK); line(g,[136,128],[112,96],4,DARK); line(g,[112,96],[124,80],4,DARK); line(g,[120,80],[132,78],4,METAL); rect2(g,92,94,18,5,2,DARK,-10); } },
  ropesAnchor:{ back: g => { circ(g,[206,138],4,DARK); } },
  dipbench:{ back: g => { rect2(g, 36, 104, 40, 8, 3, DARK); line(g,[42,112],[42,FLOOR],4,DARK); line(g,[70,112],[70,FLOOR],4,DARK); } },
  step:   { back: g => rect2(g, 76, FLOOR-10, 52, 10, 2, DARK) },
};

/* dynamic props drawn with animation progress k */
function dynamicProps(g, def, j, k){
  if (def.props.includes('ropes')){
    for (const [h, ph] of [[j.hand, 0],[j.handF, Math.PI]]){
      const midY = 120 + Math.sin(k * Math.PI * 2 + ph) * 14;
      g.appendChild(el('path', { d:`M ${h[0]} ${h[1]} Q ${(h[0]+206)/2} ${midY} 206 138`,
        stroke: METAL, 'stroke-width':3, fill:'none', 'stroke-linecap':'round' }));
    }
  }
  if (def.props.includes('jumpropeArc')){
    const y = 20 + k * 140;                       // rope sweeps top → bottom
    const op = k < 0.15 || k > 0.85 ? 0.9 : 0.45;
    g.appendChild(el('path', { d:`M ${j.hand[0]} ${j.hand[1]} Q 100 ${y} ${j.handF[0]-1} ${j.handF[1]}`,
      stroke: METAL, 'stroke-width':2, fill:'none', opacity: op }));
  }
}

/* ---------- figure renderer ---------- */
function drawFigure(g, j){
  // far limbs first (darker)
  line(g, j.shoulder, j.elbowF, 5.4, FAR); line(g, j.elbowF, j.handF, 5.4, FAR);
  line(g, j.pelvis, j.kneeF, 6, FAR);      line(g, j.kneeF, j.footF, 6, FAR);
  // torso
  line(g, j.pelvis, j.shoulder, 7.5, INK);
  circ(g, j.headC, HEAD, INK);
  // near limbs
  line(g, j.pelvis, j.knee, 6.4, INK);     line(g, j.knee, j.foot, 6.4, INK);
  line(g, j.shoulder, j.elbow, 5.8, INK);  line(g, j.elbow, j.hand, 5.8, INK);
  circ(g, j.hand, 2.6, VOLT);
}

function renderFrame(svg, def, k, kAlt){
  svg.textContent = '';
  const pose = lerpPose(def.frames[0], def.frames[1], k, kAlt);
  const j = solve(pose);
  const back = el('g', {}), body = el('g', {}), front = el('g', {});
  svg.appendChild(back); svg.appendChild(body); svg.appendChild(front);
  PROPS.floor.back(back);
  for (const p of def.props){ const pr = PROPS[p]; if (pr && pr.back) pr.back(back, j); }
  dynamicProps(back, def, j, k);
  drawFigure(body, j);
  for (const p of def.props){ const pr = PROPS[p]; if (pr && pr.front) pr.front(front, j); }
  return j;
}

/* ---------- public API ---------- */
const active = new Set();
IC.anim = {
  play(container, animId, onPhase){
    const def = IC.ANIMS[animId] || IC.ANIMS.squat;
    container.textContent = '';
    const svg = el('svg', { viewBox:`0 0 ${W} ${H}`, preserveAspectRatio:'xMidYMid meet' });
    container.appendChild(svg);
    let raf, dead = false, lastPhase = -1;
    const t0 = performance.now();
    const loop = now => {
      if (dead) return;
      const t = ((now - t0) % def.dur) / def.dur;
      const k = (1 - Math.cos(t * Math.PI * 2)) / 2;          // ping-pong ease
      const kAlt = def.alt ? 1 - k : undefined;
      renderFrame(svg, def, k, kAlt);
      if (onPhase && def.phases){
        const ph = t < 0.5 ? 0 : 1;
        if (ph !== lastPhase){ lastPhase = ph; onPhase(def.phases[ph]); }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const handle = { stop(){ dead = true; cancelAnimationFrame(raf); active.delete(handle); } };
    active.add(handle);
    return handle;
  },
  still(container, animId){
    const def = IC.ANIMS[animId] || IC.ANIMS.squat;
    container.textContent = '';
    const svg = el('svg', { viewBox:`0 0 ${W} ${H}`, preserveAspectRatio:'xMidYMid meet' });
    container.appendChild(svg);
    renderFrame(svg, def, 0.25, def.alt ? 0.75 : undefined);
  },
  stopAll(){ for (const h of [...active]) h.stop(); },
};

/* ================================================================
   ANIMATION DEFINITIONS  (frames: [A, B])
   ================================================================ */
IC.ANIMS = {
pressFlat: { dur:2400, props:['bench','bar'], phases:['Press up','Lower to the chest'],
  frames:[ { px:112, py:104, torso:-90, ua:28, fa:168, th:72, sh:14, head:-6 },
           { px:112, py:104, torso:-90, ua:179, fa:179, th:72, sh:14, head:-6 } ] },

pressIncline: { dur:2400, props:['incline','db'], phases:['Press up & in','Lower to upper chest'],
  frames:[ { px:104, py:100, torso:-33, ua:35, fa:150, th:78, sh:6 },
           { px:104, py:100, torso:-33, ua:168, fa:172, th:78, sh:6 } ] },

pressMachine: { dur:2400, props:['seat','backrest','frame','bar'], phases:['Press forward','Return slowly'],
  frames:[ { px:96, py:96, torso:-4, ua:-22, fa:96, th:80, sh:6 },
           { px:96, py:96, torso:-4, ua:86, fa:90, th:80, sh:6 } ] },

flyMachine: { dur:2600, props:['seat','backrest'], phases:['Squeeze together','Open to the stretch'],
  frames:[ { px:96, py:96, torso:-4, ua:-55, fa:-42, uaF:-55, faF:-42, th:80, sh:6 },
           { px:96, py:96, torso:-4, ua:86, fa:92, uaF:86, faF:92, th:80, sh:6 } ] },

crossover: { dur:2600, props:['cableHigh'], phases:['Hug down & together','Open wide'],
  frames:[ { px:92, py:92, torso:14, ua:-135, fa:-120, th:16, sh:8, thF:-12, shF:-4 },
           { px:92, py:92, torso:16, ua:62, fa:78, th:16, sh:8, thF:-12, shF:-4 } ] },

flyFlat: { dur:2600, props:['bench','db'], phases:['Hug up together','Open to the stretch'],
  frames:[ { px:112, py:104, torso:-90, ua:118, fa:122, th:72, sh:14, head:-6 },
           { px:112, py:104, torso:-90, ua:177, fa:177, th:72, sh:14, head:-6 } ] },

pushup: { dur:2200, props:[], phases:['Push the floor away','Lower your chest'],
  frames:[ { px:100, py:120, torso:82, ua:-42, fa:52, th:-92, sh:-90, head:-14 },
           { px:100, py:106, torso:84, ua:4, fa:4, th:-93, sh:-91, head:-14 } ] },

benchdip: { dur:2400, props:['dipbench'], phases:['Press up','Lower to 90° elbows'],
  frames:[ { px:82, py:121, torso:0, ua:-82, fa:34, th:98, sh:12 },
           { px:82, py:101, torso:0, ua:-14, fa:-14, th:40, sh:34 } ] },

dip: { dur:2400, props:['dipbars'], phases:['Press up','Lower under control'],
  frames:[ { px:100, py:104, torso:20, ua:-30, fa:58, th:-30, sh:-140, head:-4 },
           { px:100, py:90, torso:14, ua:4, fa:6, th:-30, sh:-140, head:-4 } ] },

pulldown: { dur:2400, props:['seat','cableHigh'], phases:['Pull to your chest','Stretch back up'],
  frames:[ { px:96, py:96, torso:-12, ua:162, fa:166, th:80, sh:6 },
           { px:96, py:96, torso:-16, ua:-12, fa:118, th:80, sh:6 } ] },

pullup: { dur:2600, props:['pullupbar'], phases:['Chin over the bar','Lower to a hang'],
  frames:[ { px:100, py:92, torso:2, ua:178, fa:179, th:-14, sh:-120, head:0 },
           { px:100, py:66, torso:4, ua:135, fa:-155, th:-18, sh:-130, head:2 } ] },

rowSeated: { dur:2400, props:['benchlow','cableMid'], phases:['Pull to your ribs','Reach forward slowly'],
  frames:[ { px:84, py:110, torso:14, ua:84, fa:88, th:66, sh:32 },
           { px:84, py:110, torso:-4, ua:-24, fa:80, th:66, sh:32 } ] },

rowBent: { dur:2400, props:['bar'], phases:['Row to your ribs','Lower with control'],
  frames:[ { px:92, py:98, torso:62, ua:12, fa:12, th:14, sh:6, head:-8 },
           { px:92, py:98, torso:60, ua:-95, fa:18, th:14, sh:6, head:-8 } ] },

pullover: { dur:2600, props:['cableHigh'], phases:['Sweep down to your thighs','Let it rise slowly'],
  frames:[ { px:88, py:92, torso:24, ua:145, fa:150, th:12, sh:6 },
           { px:88, py:92, torso:26, ua:14, fa:16, th:12, sh:6 } ] },

deadlift: { dur:2600, props:['bar'], phases:['Drive up — stand tall','Hinge down the shins'],
  frames:[ { px:92, py:96, torso:64, ua:16, fa:14, th:32, sh:-8, head:-10 },
           { px:92, py:91, torso:4, ua:2, fa:2, th:2, sh:2, head:0 } ] },

backext: { dur:2400, props:['benchlow'], phases:['Lift your chest','Lower slowly'],
  frames:[ { px:104, py:122, torso:96, ua:-55, fa:-165, th:-90, sh:-88, head:-12 },
           { px:104, py:122, torso:56, ua:-55, fa:-165, th:-90, sh:-88, head:-8 } ] },

ohp: { dur:2400, props:['bar'], phases:['Press overhead','Lower to your shoulders'],
  frames:[ { px:96, py:91, torso:-4, ua:18, fa:162, th:2, sh:2 },
           { px:96, py:91, torso:0, ua:179, fa:179, th:2, sh:2 } ] },

latraise: { dur:2400, props:['db'], phases:['Raise to shoulder height','Lower in 3 seconds'],
  frames:[ { px:96, py:91, torso:2, ua:10, fa:12, uaF:-10, faF:-12, th:2, sh:2 },
           { px:96, py:91, torso:2, ua:80, fa:84, uaF:-80, faF:-84, th:2, sh:2 } ] },

frontraise: { dur:2400, props:['db'], phases:['Raise to eye height','Lower with control'],
  frames:[ { px:96, py:91, torso:2, ua:12, fa:14, uaF:6, faF:8, th:2, sh:2 },
           { px:96, py:91, torso:2, ua:92, fa:94, uaF:6, faF:8, th:2, sh:2 } ] },

rearfly: { dur:2400, props:['db'], phases:['Sweep out & back','Return slowly'],
  frames:[ { px:92, py:96, torso:55, ua:35, fa:40, uaF:35, faF:40, th:16, sh:8, head:-8 },
           { px:92, py:96, torso:55, ua:-70, fa:-62, uaF:-70, faF:-62, th:16, sh:8, head:-8 } ] },

shrug: { dur:2000, props:['db'], phases:['Shrug up & squeeze','Full stretch down'],
  frames:[ { px:96, py:91, torso:2, lift:0, ua:4, fa:4, th:2, sh:2 },
           { px:96, py:91, torso:2, lift:8, ua:2, fa:2, th:2, sh:2 } ] },

curl: { dur:2200, props:['db'], phases:['Curl & squeeze','Lower slowly'],
  frames:[ { px:96, py:91, torso:2, ua:4, fa:4, th:2, sh:2 },
           { px:96, py:91, torso:2, ua:-10, fa:150, th:2, sh:2 } ] },

preacher: { dur:2200, props:['preacherpad','dbNear'], phases:['Curl up','Lower to the stretch'],
  frames:[ { px:92, py:98, torso:18, ua:58, fa:70, th:78, sh:4 },
           { px:92, py:98, torso:18, ua:58, fa:165, th:78, sh:4 } ] },

pushdown: { dur:2000, props:['cableHigh'], phases:['Press to lockout','Control back up'],
  frames:[ { px:90, py:91, torso:8, ua:14, fa:118, th:2, sh:2 },
           { px:90, py:91, torso:8, ua:14, fa:8, th:2, sh:2 } ] },

ohext: { dur:2400, props:['dbNear'], phases:['Press to lockout','Stretch behind your head'],
  frames:[ { px:96, py:91, torso:2, ua:172, fa:-135, uaF:172, faF:-135, th:2, sh:2 },
           { px:96, py:91, torso:2, ua:174, fa:178, uaF:174, faF:178, th:2, sh:2 } ] },

skull: { dur:2200, props:['bench','bar'], phases:['Extend to lockout','Lower to your forehead'],
  frames:[ { px:112, py:104, torso:-90, ua:179, fa:-92, th:72, sh:14, head:-6 },
           { px:112, py:104, torso:-90, ua:179, fa:178, th:72, sh:14, head:-6 } ] },

squat: { dur:2600, props:['bar'], phases:['Drive the floor apart','Sit down & back'],
  frames:[ { px:96, py:91, torso:8, ua:-50, fa:-155, th:4, sh:4 },
           { px:88, py:106, torso:36, ua:-50, fa:-155, th:58, sh:-24, head:-6 } ] },

legpress: { dur:2400, props:['seat','backrest','sled'], phases:['Press away','Bend to 90°'],
  frames:[ { px:80, py:102, torso:-42, ua:30, fa:60, th:118, sh:52, head:6 },
           { px:80, py:102, torso:-42, ua:30, fa:60, th:96, sh:90, head:6 } ] },

legext: { dur:2200, props:['seat','backrest'], phases:['Extend & squeeze','Lower slowly'],
  frames:[ { px:96, py:96, torso:-6, ua:22, fa:30, th:84, sh:12 },
           { px:96, py:96, torso:-6, ua:22, fa:30, th:84, sh:86 } ] },

legcurl: { dur:2200, props:['benchlow'], phases:['Curl heels to glutes','Lower slowly'],
  frames:[ { px:96, py:114, torso:88, ua:35, fa:110, th:-88, sh:-86, head:-12 },
           { px:96, py:114, torso:88, ua:35, fa:110, th:-88, sh:-178, head:-12 } ] },

lunge: { dur:2600, props:['db'], phases:['Sink down','Drive back up'],
  frames:[ { px:98, py:108, torso:8, ua:4, fa:4, th:62, sh:-30, thF:-52, shF:-38, head:0 },
           { px:98, py:94, torso:4, ua:4, fa:4, th:34, sh:-6, thF:-38, shF:-20, head:0 } ] },

calf: { dur:2000, props:['step','dbNear'], phases:['Rise to tiptoes','Deep stretch down'],
  frames:[ { px:96, py:89, torso:2, ua:4, fa:4, th:2, sh:2 },
           { px:96, py:82, torso:2, ua:4, fa:4, th:2, sh:2 } ] },

hipthrust: { dur:2400, props:['benchlow','bar'], phases:['Squeeze up — flat table','Lower your hips'],
  frames:[ { px:96, py:122, torso:-58, ua:-30, fa:20, th:55, sh:-45, head:8 },
           { px:96, py:103, torso:-84, ua:-15, fa:25, th:88, sh:-72, head:14 } ] },

plank: { dur:2600, props:[], phases:['Hold the line','Breathe steady'],
  frames:[ { px:100, py:116, torso:84, ua:-30, fa:96, th:-92, sh:-90, head:-14 },
           { px:100, py:114, torso:84, ua:-30, fa:96, th:-92, sh:-90, head:-14 } ] },

sideplank: { dur:2600, props:[], phases:['Hips high','Hold the line'],
  frames:[ { px:100, py:112, torso:80, ua:10, fa:10, th:-88, sh:-86, head:-12 },
           { px:100, py:109, torso:80, ua:10, fa:10, th:-88, sh:-86, head:-12 } ] },

crunch: { dur:2200, props:[], phases:['Curl & exhale','Lower slowly'],
  frames:[ { px:104, py:126, torso:-94, ua:-140, fa:-110, th:52, sh:-62, head:-10 },
           { px:104, py:126, torso:-58, ua:-120, fa:-95, th:52, sh:-62, head:-24 } ] },

kneeraise: { dur:2400, props:['pullupbar'], phases:['Knees to your chest','Lower without swing'],
  frames:[ { px:100, py:92, torso:2, ua:178, fa:179, th:4, sh:4 },
           { px:100, py:92, torso:-6, ua:178, fa:179, th:92, sh:-40 } ] },

cablecrunch: { dur:2200, props:['cableHigh'], phases:['Crunch ribs to hips','Uncurl slowly'],
  frames:[ { px:96, py:116, torso:12, ua:155, fa:-150, th:4, sh:-172 },
           { px:96, py:116, torso:58, ua:120, fa:-130, th:4, sh:-172, head:-14 } ] },

twist: { dur:1800, props:[], phases:['Rotate to one side','Rotate to the other'],
  frames:[ { px:98, py:118, torso:-32, ua:45, fa:70, th:58, sh:-34, head:6 },
           { px:98, py:118, torso:-40, ua:100, fa:110, th:58, sh:-34, head:6 } ] },

bicycle: { dur:1600, alt:true, props:[], phases:['Elbow to knee','Switch sides'],
  frames:[ { px:102, py:124, torso:-70, ua:-120, fa:-95, th:112, sh:22, thF:112, shF:22, head:-16 },
           { px:102, py:124, torso:-78, ua:-130, fa:-100, th:55, sh:80, thF:55, shF:80, head:-12 } ] },

climber: { dur:1200, alt:true, props:[], phases:['Drive the knees','Hips stay flat'],
  frames:[ { px:100, py:108, torso:80, ua:4, fa:4, th:-88, sh:-86, thF:-88, shF:-86, head:-14 },
           { px:100, py:108, torso:80, ua:4, fa:4, th:28, sh:-85, thF:28, shF:-85, head:-14 } ] },

legraise: { dur:2400, props:[], phases:['Lower slowly','Raise to vertical'],
  frames:[ { px:92, py:127, torso:-92, ua:-40, fa:-40, th:168, sh:172, head:-8 },
           { px:92, py:127, torso:-92, ua:-40, fa:-40, th:96, sh:98, head:-8 } ] },

run: { dur:900, alt:true, props:['treadmill'], phases:['Drive','Stride'],
  frames:[ { px:100, py:89, torso:10, ua:42, fa:120, uaF:42, faF:120, th:42, sh:-45, thF:42, shF:-45, head:0 },
           { px:100, py:92, torso:12, ua:-40, fa:45, uaF:-40, faF:45, th:-38, sh:-60, thF:-38, shF:-60, head:0 } ] },

bike: { dur:1100, alt:true, props:['bikeprop'], phases:['Spin','Push the resistance'],
  frames:[ { px:98, py:95, torso:38, ua:65, fa:95, th:72, sh:-52, thF:72, shF:-52, head:-10 },
           { px:98, py:95, torso:38, ua:65, fa:95, th:106, sh:-18, thF:106, shF:-18, head:-10 } ] },

rowerg: { dur:2200, props:['benchlow','cableMid'], phases:['Drive & pull','Slide forward'],
  frames:[ { px:94, py:110, torso:26, ua:82, fa:86, th:104, sh:26, head:-4 },
           { px:80, py:110, torso:-14, ua:-28, fa:74, th:86, sh:86, head:0 } ] },

ropes: { dur:800, alt:true, props:['ropesAnchor','ropes'], phases:['Whip!','Keep the waves alive'],
  frames:[ { px:90, py:98, torso:18, ua:95, fa:115, uaF:95, faF:115, th:22, sh:-14, head:-4 },
           { px:90, py:98, torso:20, ua:25, fa:50, uaF:25, faF:50, th:22, sh:-14, head:-4 } ] },

jumprope: { dur:700, props:['jumpropeArc'], phases:['Small hops','Wrists spin'],
  frames:[ { px:98, py:90, torso:4, ua:18, fa:95, uaF:18, faF:95, th:2, sh:2 },
           { px:98, py:85, torso:4, ua:22, fa:100, uaF:22, faF:100, th:6, sh:-14 } ] },
};

/* equipment-free versions of loaded movements */
const bare = (id, arms) => { const d = IC.ANIMS[id];
  return Object.assign({}, d, { props: [], frames: d.frames.map(f => Object.assign({}, f, arms || {})) }); };
Object.assign(IC.ANIMS, {
  bwsquat: bare('squat', { ua:88, fa:88, uaF:88, faF:88 }), bwlunge: bare('lunge'), bwcalf: bare('calf'),
  bwbridge: bare('hipthrust', { ua:20, fa:20 }), latraise0: bare('latraise'),
});
})();
