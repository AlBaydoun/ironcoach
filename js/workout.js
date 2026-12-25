/* ================================================================
   IRONCOACH WORKOUT ENGINE
   - buildSession: time-budgeted plan from goal + available machines
   - progression: suggests weights from your history
   - guided trainer: work/rest phase machine with signature tones
   ================================================================ */
(function(){

/* ---------------- AUDIO: signature tones + voice ---------------- */
IC.audio = {
  ctx: null, enabled: true,
  init(){
    if (!this.ctx){
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){}
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  beep(freq, dur, when, type, gain){
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime + (when || 0);
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.22, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t); o.stop(t + dur + 0.05);
  },
  /* each event has its own recognizable signature */
  tone(name){
    this.init();
    IC.platform.buzz(name);
    switch(name){
      case 'ready': this.beep(523,.14,0,'sine',.16); this.beep(523,.14,.22,'sine',.16); break;                    // double soft blip
      case 'start': this.beep(440,.12,0,'triangle'); this.beep(554,.12,.14,'triangle'); this.beep(659,.12,.28,'triangle'); this.beep(880,.4,.46,'triangle',.3); break; // rising “GO”
      case 'stop':  this.beep(660,.16,0,'sine',.26); this.beep(392,.34,.18,'sine',.26); break;                    // falling “done”
      case 'rest':  this.beep(392,.5,0,'sine',.14); this.beep(294,.7,.3,'sine',.12); break;                       // low calm gong
      case 'tick':  this.beep(1050,.06,0,'square',.09); break;                                                    // countdown tick
      case 'half':  this.beep(740,.1,0,'sine',.18); this.beep(740,.1,.16,'sine',.18); break;                      // halfway
      case 'win':   [523,659,784,1047].forEach((f,i)=>this.beep(f,.18,i*.15,'triangle',.24));
                    this.beep(1319,.6,.62,'triangle',.28); break;                                                 // victory
    }
  },
  speak(text){
    if (!IC.app || !IC.app.state.settings.voice) return;
    IC.platform.speak(text);
  },
};

/* ---------------- helpers ---------------- */
function seededShuffle(arr, seed){
  const a = [...arr];
  let s = (seed * 9301 + 49297) % 233280;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = a.length - 1; i > 0; i--){
    const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const fmtT = s => `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;

function available(state, ex){
  return ex.eq.every(id => state.equipment[id]);
}
function lastPerf(state, exId){
  for (let i = state.sessions.length - 1; i >= 0; i--){
    const it = state.sessions[i].items.find(x => x.exId === exId);
    if (it && it.sets.length){
      const best = it.sets.reduce((a,b) => (b.w*b.reps > a.w*a.reps ? b : a));
      const allHit = it.sets.length >= Math.min(2, it.targetSets || 1) && it.sets.every(s => s.reps >= (it.targetReps || 8));
      return { w: best.w, reps: best.reps, allHit, rpe: it.rpe || null, date: state.sessions[i].date };
    }
  }
  return null;
}

/* Weights are stored in kg everywhere; these convert only at the edge of the UI. */
const LB = 2.2046226;
IC.units = {
  get lb(){ return IC.app.state.settings.units === 'lb'; },
  get name(){ return this.lb ? 'lb' : 'kg'; },
  show(kg){ return this.lb ? Math.round(kg * LB * 2) / 2 : Math.round(kg * 100) / 100; },
  read(v){ const n = Math.max(0, parseFloat(v) || 0); return this.lb ? n / LB : n; },
  vol(kg){ return Math.round(this.lb ? kg * LB : kg); },
};

/* estimated one-rep max (Epley); unreliable past ~15 reps, so reps are capped */
const e1rm = s => s.w > 0 && s.reps > 0 ? (s.reps === 1 ? s.w : s.w * (1 + Math.min(s.reps, 15) / 30)) : 0;

const LIVE_KEY = 'ironcoach.live';
const OWN_WEIGHT = new Set(['dips-chest','pullup','bench-dip','hanging-knee-raise']);
const RING = 2 * Math.PI * 92;

const WARMUPS = {
  pulse: { n:'Pulse raiser', anim:'jumprope', cue:'Light hops or marching on the spot. Breathe through the nose, loosen the ankles.' },
  squat: { n:'Slow bodyweight squats', anim:'bwsquat', cue:'Sit deep, pause, stand tall. Open the hips and wake up the glutes.' },
  lunge: { n:'Alternating reverse lunges', anim:'bwlunge', cue:'Long steps back, tall chest. Feel the front of the hip open.' },
  arms:  { n:'Arm circles & shoulder rolls', anim:'latraise0', cue:'Small circles growing bigger, then reverse. Keep the ribs down.' },
  press: { n:'Easy push-ups', anim:'pushup', cue:'Slow and light. Drop to your knees if you need to: this is a warm-up.' },
  core:  { n:'Easy crunches', anim:'crunch', cue:'Exhale as you curl up. Switch the deep abs on before they have to work.' },
};
const STRETCHES = {
  chest:     { n:'Doorway chest stretch', cue:'Forearm on a frame or machine, turn gently away. Swap sides halfway.' },
  back:      { n:'Child\'s pose', cue:'Hips to heels, arms long, let the back widen as you breathe out.' },
  shoulders: { n:'Cross-body shoulder stretch', cue:'Pull one arm across the chest. Swap sides halfway.' },
  arms:      { n:'Overhead triceps stretch', cue:'Hand between the shoulder blades, ease the elbow back. Swap sides halfway.' },
  legs:      { n:'Standing quad stretch', cue:'Heel to glute, knees together, hold something. Swap sides halfway.' },
  core:      { n:'Cobra stretch', cue:'Lie face down, press the chest up, hips stay heavy on the floor.' },
  cardio:    { n:'Calf & hamstring stretch', cue:'Heel down, leg straight, lean in slowly. Swap sides halfway.' },
  breathe:   { n:'Slow breathing', cue:'In for four seconds, out for six. Let the heart rate come down.' },
};
function warmupFor(groups){
  const w = ['pulse'];
  if (groups.some(g => ['chest','back','shoulders','arms'].includes(g))) w.push('arms');
  if (groups.includes('legs') || groups.includes('cardio')) w.push('squat','lunge');
  if (groups.includes('chest')) w.push('press');
  if (groups.includes('core')) w.push('core');
  if (w.length < 3) w.push('squat');
  return w.slice(0, 4).map(k => WARMUPS[k]);
}

IC.workout = {

suggestGroup(state){
  const order = ['chest','back','legs','shoulders','arms','core'];
  const last = {};
  for (const s of state.sessions) for (const g of s.groups || []) last[g] = s.date;
  let best = order[0], bestT = Infinity;
  for (const g of order){
    const t = last[g] || 0;
    if (t < bestT){ bestT = t; best = g; }
  }
  return best;
},

suggestWeight(state, ex){
  if (!ex.eq.length || ex.time) return 0;
  const lb = state.settings.units === 'lb';
  const snap = kg => {                                 // round to plates that exist in the gym
    const step = ex.cmp ? (lb ? 5 : 2.5) : (lb ? 2.5 : 1.25);
    const v = Math.max(step, Math.round((lb ? kg * LB : kg) / step) * step);
    return lb ? v / LB : v;
  };
  const p = lastPerf(state, ex.id);
  if (!p){
    const base = { chest:20, back:25, shoulders:10, arms:10, legs:40, core:10 }[ex.g] || 10;
    const lvl = [0, 0.8, 1, 1.25][state.profile.level || 1];
    if (OWN_WEIGHT.has(ex.id)) return 0;               // dips and pull-ups start unloaded
    const start = (ex.cmp ? base : base * 0.6) * lvl * (ex.cmp && ex.eq.includes('dumbbells') ? 0.5 : 1);   // per dumbbell
    return snap(ex.eq.includes('barbell') && ex.g !== 'arms' ? Math.max(20, start) : start);                // an empty bar is 20 kg
  }
  const step = ex.cmp ? (ex.g === 'legs' ? 5 : 2.5) : 1.25;
  if (p.w === 0) return 0;
  if (p.rpe === 'hard' && !p.allHit) return snap(p.w * 0.95);
  if (p.allHit && p.rpe !== 'hard') return snap(p.w + step * (p.rpe === 'easy' ? 2 : 1));
  return p.w;
},

lastPerf, e1rm,

/* best estimated 1RM per exercise, optionally only counting sessions before a date */
records(state, before){
  const out = {};
  for (const s of state.sessions){
    if (before && s.date >= before) continue;
    for (const it of s.items) for (const x of it.sets){
      const v = e1rm(x);
      if (v > 0 && (!out[it.exId] || v > out[it.exId].e)) out[it.exId] = { e: v, w: x.w, reps: x.reps, date: s.date };
    }
  }
  return out;
},
history(state, exId){
  const pts = [];
  for (const s of state.sessions){
    const it = s.items.find(x => x.exId === exId); if (!it) continue;
    const v = Math.max(0, ...it.sets.map(e1rm));
    if (v > 0) pts.push({ x: s.date, y: IC.units.show(v), label: new Date(s.date).toLocaleDateString() });
  }
  return pts;
},
alternatives(state, exId, exclude){
  const cur = IC.exById(exId);
  return IC.EXERCISES.filter(x => x.g === cur.g && x.id !== exId && available(state, x) && !(exclude || []).includes(x.id))
    .sort((a, b) => (b.cmp === cur.cmp) - (a.cmp === cur.cmp) || (b.pm[0] === cur.pm[0]) - (a.pm[0] === cur.pm[0]));
},

makeItem(ex, state, minutes, opts){
  const o = opts || {};
  const goal = IC.GOALS[state.profile.goal], level = state.profile.level || 1;
  const timed = !!ex.time, hiit = ex.g === 'cardio' && ex.met >= 9;
  let sets = o.sets || goal.sets, workSec, repsLabel, targetReps = 0;
  if (hiit){ sets = o.sets || 6; workSec = 30; repsLabel = '30 s hard'; }
  else if (ex.g === 'cardio'){ sets = 1; workSec = Math.min(900, minutes * 30); repsLabel = fmtT(workSec) + ' min steady'; }
  else if (timed){ sets = o.sets || 3; workSec = 25 + level * 10; repsLabel = `${workSec} s${/plank|superman|hold/.test(ex.id) && ex.id !== 'plank-tap' ? ' hold' : ''}`; }
  else {
    targetReps = ['cut','lose'].includes(state.profile.goal) ? goal.reps[1] : Math.round((goal.reps[0] + goal.reps[1]) / 2);
    workSec = targetReps * 3;
    repsLabel = `${targetReps} reps`;
  }
  return { exId: ex.id, sets, targetReps, repsLabel, workSec, timed, finisher: !!o.finisher,
    rest: hiit ? 60 : Math.round(goal.rest * (state.settings.restMult || 1)), w: this.suggestWeight(state, ex) };
},

/* ---------------- SESSION BUILDER ---------------- */
buildSession(groups, minutes, state, seed){
  seed = seed || 0;
  const goal = IC.GOALS[state.profile.goal];
  const level = state.profile.level || 1;
  const isCardioOnly = groups.length === 1 && groups[0] === 'cardio';
  const hasCore = groups.includes('core');

  const pool = g => {
    let list = IC.EXERCISES.filter(e => e.g === g && available(state, e) && e.lvl <= level + 1);
    if (!list.length) list = IC.EXERCISES.filter(e => e.g === g && !e.eq.length);   // bodyweight fallback
    const comp = seededShuffle(list.filter(e => e.cmp), seed + g.length);
    const iso  = seededShuffle(list.filter(e => !e.cmp), seed * 7 + g.length);
    return [...comp, ...iso];
  };

  const mkItem = (ex, o) => this.makeItem(ex, state, minutes, o);
  const itemTime = it => it.sets * (it.workSec + it.rest) + 45;

  const warm = state.settings.warmup !== false && minutes >= 25;
  const warmSec = warm ? 4 * 40 + 4 * 30 : 0;
  let budget = minutes * 60 - warmSec;
  const items = [];

  // reserve time for the belly-fat core finisher + cardio finisher
  let coreFin = null, cardioFin = null;
  if (!hasCore && !isCardioOnly && minutes >= 25){
    const cp = pool('core').filter(e => e.id !== 'plank');
    const ex = cp[seed % Math.max(1, cp.length)] || IC.exById('crunch');
    coreFin = mkItem(ex, { sets: 3, finisher: true });
    budget -= itemTime(coreFin);
  }
  if (goal.cardioMin > 0 && !isCardioOnly && minutes >= 40){
    const cpool = pool('cardio').filter(e => e.met >= 9);
    if (cpool.length){
      cardioFin = mkItem(cpool[seed % cpool.length], { finisher: true, sets: Math.max(3, Math.round(goal.cardioMin * 60 / 90)) });
      budget -= goal.cardioMin * 60;
    }
  }

  // round-robin through requested groups
  const pools = groups.map(g => ({ g, list: pool(g), i: 0 }));
  let guard = 40;
  while (budget > 0 && guard-- > 0){
    let placed = false;
    for (const P of pools){
      if (P.i >= P.list.length) continue;
      const ex = P.list[P.i++];
      if (items.some(x => x.exId === ex.id)) continue;
      const it = mkItem(ex);
      if (itemTime(it) <= budget || items.length < 2){
        items.push(it); budget -= itemTime(it); placed = true;
      }
      if (budget <= 0) break;
    }
    if (!placed) break;
    if (items.length >= (isCardioOnly ? 4 : 8)) break;
  }
  if (coreFin) items.push(coreFin);
  if (cardioFin) items.push(cardioFin);

  const est = Math.round((items.reduce((s, it) => s + itemTime(it), 0) + warmSec) / 60);
  const title = groups.map(g => IC.GROUPS[g].name).join(' + ');
  return { title, groups, minutes, items, warm, estMin: est };
},

suggestToday(state){
  const g = this.suggestGroup(state);
  return this.buildSession([g], state.profile.sessionLen || 45, state, new Date().getDate());
},

/* ================================================================
   LIVE WORKOUT
   ================================================================ */
run: null,

buildQueue(plan){
  const q = [], n = plan.items.length;
  if (plan.warm) for (const m of warmupFor(plan.groups)) q.push({ type:'warm', dur:40, m });
  plan.items.forEach((it, ii) => {
    q.push({ type:'ready', dur:12, ii, set:1 });
    for (let s = 1; s <= it.sets; s++){
      const lastSet = s === it.sets, lastAll = lastSet && ii === n - 1;
      q.push({ type:'work', dur:it.workSec, ii, set:s });
      q.push({ type:'rest', dur: lastAll ? 25 : it.rest + (lastSet ? 20 : 0), ii, set:s,
        nextIi: lastAll ? null : lastSet ? ii + 1 : ii, nextSet: lastSet ? 1 : s + 1 });
    }
  });
  if (plan.warm) for (const k of [...plan.groups.slice(0, 3), 'breathe']) q.push({ type:'cool', dur:30, m:STRETCHES[k] });
  return q;
},

newRec(it){ return { exId: it.exId, targetReps: it.targetReps, targetSets: it.sets, repsLabel: it.repsLabel, sets: [] }; },

start(plan, state, opts){
  if (!plan || !plan.items.length) return IC.app.toast('No exercises fit your equipment. Check My Gym.');
  plan = JSON.parse(JSON.stringify(plan));             // the live copy gets edited; the saved plan card must not
  const rec = { id: 'w' + Date.now(), date: Date.now(), title: plan.title, groups: plan.groups,
    items: plan.items.map(this.newRec), durationSec: 0, volume: 0, kcal: 0 };
  this.launch({ plan, rec, state, guided: !opts || opts.guided !== false, qi: 0, mIdx: 0, active: 0 });
  const first = IC.exById(plan.items[0].exId);
  if (!plan.warm) IC.audio.speak(IC.rand(IC.CUES.start).replace('{ex}', first.n));
},

launch(o){
  IC.audio.init();
  this.run = Object.assign(o, { q: this.buildQueue(o.plan), remain: 0, paused: false, anim: null, lastTick: Date.now(), phaseDone: {} });
  document.getElementById('workout-overlay').hidden = false;
  document.getElementById('app').style.display = 'none';
  IC.platform.keepAwake(true);
  if (o.guided) this.enterPhase(o.qi); else this.renderManual();
  if (this.run) this.run.timer = setInterval(() => this.tick(), 250);
},

/* ---------------- survive the app being killed mid-session ---------------- */
persist(){
  const R = this.run; if (!R) return;
  try { localStorage.setItem(LIVE_KEY, JSON.stringify({ plan: R.plan, rec: R.rec, guided: R.guided, qi: R.qi,
    mIdx: R.mIdx, active: R.active, at: Date.now() })); } catch(e){}
},
saved(){
  try {
    const s = JSON.parse(localStorage.getItem(LIVE_KEY));
    if (!s || Date.now() - s.at > 6 * 36e5) return null;
    s.rec.items.forEach(i => { i.sets = i.sets.filter(Boolean); });
    return s;
  } catch(e){ return null; }
},
discard(){ localStorage.removeItem(LIVE_KEY); },
resume(state){
  const s = this.saved(); if (!s) return;
  this.launch({ plan: s.plan, rec: s.rec, state, guided: s.guided, qi: s.qi || 0, mIdx: s.mIdx || 0, active: s.active || 0 });
},

/* ---------------- phase machine (guided) ---------------- */
logSet(ph, reps){
  const R = this.run, it = R.plan.items[ph.ii], sets = R.rec.items[ph.ii].sets;
  if (!sets[ph.set - 1]) sets[ph.set - 1] = { w: it.timed ? 0 : it.w, reps: reps ?? (it.timed ? it.workSec : it.targetReps) };
},
enterPhase(qi){
  const R = this.run; if (!R) return;
  this.saveRestInputs();
  R.qi = qi; R.phaseDone = {};
  if (qi >= R.q.length) return this.finish();
  const ph = R.q[qi];
  R.remain = ph.dur; R.total = ph.dur;
  const it = ph.ii != null ? R.plan.items[ph.ii] : null, ex = it && IC.exById(it.exId);

  if (ph.type === 'warm' || ph.type === 'cool'){
    const first = !qi || R.q[qi - 1].type !== ph.type;
    IC.audio.tone(first ? 'ready' : 'half');
    IC.audio.speak((first ? (ph.type === 'warm' ? 'Warm-up. ' : 'Great work. Cool down. ') : '') + ph.m.n);
  } else if (ph.type === 'ready'){
    IC.audio.tone('ready');
    IC.audio.speak(`Get ready. ${ex.n}. ${it.repsLabel}${it.w ? `, ${IC.units.show(it.w)} ${IC.units.lb ? 'pounds' : 'kilos'}` : ''}.`);
  } else if (ph.type === 'work'){
    IC.audio.tone('start');
    IC.audio.speak(ph.set === it.sets && it.sets > 1 ? IC.rand(IC.CUES.lastSet) : 'Go!');
  } else {
    this.logSet(ph);
    IC.audio.tone('rest');
    IC.audio.speak(IC.rand(IC.CUES.setDone).replace('{name}', R.state.profile.name || ''));
  }
  this.persist();
  this.renderGuided();
},

tick(){
  const R = this.run; if (!R) return;
  const now = Date.now(), dt = (now - R.lastTick) / 1000;
  R.lastTick = now;
  if (R.paused) return;
  R.active += dt;
  const el = document.getElementById('wo-clock');
  if (el) el.textContent = fmtT(R.active);
  if (!R.guided) return;

  R.remain -= dt;
  const ph = R.q[R.qi], D = R.phaseDone;
  if (ph.type === 'work' && ph.dur >= 60 && R.remain <= ph.dur/2 && !D.half){
    D.half = true; IC.audio.tone('half'); IC.audio.speak(IC.rand(IC.CUES.halfway));
  }
  const rInt = Math.ceil(R.remain);
  if (rInt <= 3 && rInt >= 1 && !D['t'+rInt]){ D['t'+rInt] = 1; IC.audio.tone('tick'); }
  if (R.remain <= 0){
    if (ph.type === 'work') IC.audio.tone('stop');
    return this.enterPhase(R.qi + 1);
  }
  this.paintClock();
},
paintClock(){
  const R = this.run;
  const cnt = document.getElementById('gd-count');
  if (cnt) cnt.firstChild.textContent = fmtT(Math.ceil(Math.max(0, R.remain)));
  const ring = document.getElementById('gd-ring-fg');
  if (ring) ring.style.strokeDashoffset = RING * (1 - Math.min(1, Math.max(0, R.remain) / R.total));
},
addTime(sec){
  const R = this.run;
  R.remain = Math.max(1, R.remain + sec); R.total = Math.max(R.total, R.remain);
  this.paintClock();
},

/* ---------------- guided UI ---------------- */
renderGuided(){
  const R = this.run, ph = R.q[R.qi];
  const rest = ph.type === 'rest', mob = ph.type === 'warm' || ph.type === 'cool';
  const switching = rest && ph.nextIi !== ph.ii;       // the next set belongs to another exercise, or to nothing
  const shown = mob ? null : rest ? (ph.nextIi == null ? null : R.plan.items[ph.nextIi]) : R.plan.items[ph.ii];
  const ex = shown && IC.exById(shown.exId);
  const doneIt = rest ? R.plan.items[ph.ii] : null;
  const label = { warm:'Warm-up', cool:'Cool-down', ready:'Get ready', work:'Work', rest:'Rest' }[ph.type];
  const heading = mob ? ph.m.n : !ex ? 'Last set done' : switching ? 'Next: ' + ex.n : ex.n;
  const sub = mob ? ph.m.cue
    : !ex ? 'Check your numbers, then we finish.'
    : `Set <b>${rest ? ph.nextSet : ph.set}</b> of ${shown.sets} · <b>${shown.repsLabel}</b>${shown.w ? ` · <b>${IC.units.show(shown.w)} ${IC.units.name}</b>` : ''}`;
  const logged = rest && R.rec.items[ph.ii].sets[ph.set - 1];
  const rpe = rest && R.rec.items[ph.ii].rpe;
  const mainBtn = { warm:'Next', cool:'Next', ready:'Start set', work:'Set done', rest: ex ? 'Start next set' : 'Finish' }[ph.type];

  const ov = document.getElementById('workout-overlay');
  IC.anim.stopAll();
  ov.className = 'ph-' + ph.type;
  ov.innerHTML = `
    ${this.topBar()}
    <div class="wo-body">
      ${ex ? this.mediaHtml(ex) : ph.type === 'warm' ? '<div class="wo-media solo"><div class="wm-anim" id="wo-anim"></div></div>' : ''}
      <div class="gd-head">
        <div class="gd-label">${label}</div>
        <div class="wo-exname">${heading}</div>
        <div class="wo-target">${sub}</div>
      </div>
      <div class="gd-dial">
        <button class="dial-btn" data-act="gd-minus" aria-label="15 seconds less">−15</button>
        <div class="rest-ring">
          <svg viewBox="0 0 210 210"><circle class="rc-bg" cx="105" cy="105" r="92" fill="none" stroke-width="12"/>
          <circle class="rc-fg" id="gd-ring-fg" cx="105" cy="105" r="92" fill="none" stroke-width="12" stroke-dasharray="${RING}" stroke-dashoffset="0"/></svg>
          <div class="rest-count" id="gd-count">0:00<small id="gd-cue">${R.paused ? 'Paused' : ''}</small></div>
        </div>
        <button class="dial-btn" data-act="gd-plus" aria-label="15 seconds more">+15</button>
      </div>
      ${rest && !doneIt.timed ? `
        <div class="log-card">
          <div class="lc-title">Set ${ph.set} logged: ${IC.exById(doneIt.exId).n}</div>
          <div class="lc-row">
            <label>${IC.units.name}<input class="input" type="number" inputmode="decimal" id="gd-w" value="${IC.units.show(logged.w)}"></label>
            <label>reps<input class="input" type="number" inputmode="numeric" id="gd-r" value="${logged.reps}"></label>
          </div>
          <div class="seg rpe">${[['easy','Too easy'],['good','Just right'],['hard','Too hard']].map(([k,l]) =>
            `<button data-act="gd-rpe" data-v="${k}" class="${rpe === k ? 'on' : ''}">${l}</button>`).join('')}</div>
        </div>` : ''}
      ${rest ? `<div class="rest-tipbox"><b>Belly-fat hint</b> ${R.tip && R.tip.qi === R.qi ? R.tip.t : (R.tip = { qi: R.qi, t: IC.rand(IC.BELLY_TIPS) }).t}</div>` : ''}
    </div>
    <div class="wo-foot">
      ${ex ? `<button class="btn" data-act="m-info" data-id="${ex.id}">How to</button><button class="btn" data-act="gd-swap">Swap</button>` : ''}
      <button class="btn" data-act="gd-pause">${R.paused ? 'Resume' : 'Pause'}</button>
      <button class="btn primary grow" data-act="gd-skip">${mainBtn}</button>
    </div>`;
  this.playAnim(ex ? ex.anim : ph.type === 'warm' ? ph.m.anim : null, p => {
    const c = document.getElementById('gd-cue'); if (c && !R.paused && ph.type === 'work') c.textContent = p;
  });
  this.paintClock();
  this.bind(ov);
},

topBar(){
  const R = this.run;
  const done = R.rec.items.map(i => i.sets.filter(Boolean).length);
  return `<div class="wo-top">
      <button class="icon-btn" data-act="wo-exit" aria-label="End session">${IC.icon('x')}</button>
      <div class="wo-name">${R.plan.title}</div>
      <button class="wo-mode" data-act="${R.guided ? 'gd-manual' : 'gd-guided'}">${R.guided ? 'Manual' : 'Guided'}</button>
      <div class="wo-clock" id="wo-clock">${fmtT(R.active)}</div>
    </div>
    <div class="wo-segs">${R.plan.items.map((it, i) => `<i><b style="width:${Math.min(100, 100 * done[i] / it.sets)}%"></b></i>`).join('')}</div>`;
},
mediaHtml(ex){
  return `<div class="wo-media"><img src="assets/ex/${ex.id}.jpg" alt="" onerror="this.parentNode.classList.add('solo');this.remove()"><div class="wm-anim" id="wo-anim"></div></div>`;
},
playAnim(id, onPhase){
  const box = document.getElementById('wo-anim');
  this.run.anim = box && id ? IC.anim.play(box, id, onPhase) : null;
},

/* ---------------- manual UI ---------------- */
renderManual(){
  const R = this.run;
  const it = R.plan.items[R.mIdx], ex = IC.exById(it.exId), rIt = R.rec.items[R.mIdx];
  const prev = lastPerf(R.state, it.exId), last = R.mIdx === R.plan.items.length - 1;
  const ov = document.getElementById('workout-overlay');
  IC.anim.stopAll();
  ov.className = '';
  ov.innerHTML = `
    ${this.topBar()}
    <div class="wo-body">
      ${this.mediaHtml(ex)}
      <div class="gd-head">
        <div class="gd-label" style="color:${IC.GROUPS[ex.g].color}">Exercise ${R.mIdx + 1} of ${R.plan.items.length}${it.finisher ? ' · belly finisher' : ''}</div>
        <div class="wo-exname">${ex.n}</div>
        <div class="wo-target">${it.sets} sets · <b>${it.repsLabel}</b> · rest <b>${it.rest}s</b></div>
      </div>
      ${prev && !it.timed ? `<div class="ghost-prev">Last time: ${prev.w ? IC.units.show(prev.w) + ' ' + IC.units.name + ' × ' : ''}${prev.reps} reps${it.w > prev.w ? '. You earned more weight today.' : ''}</div>` : ''}
      <div class="set-cols"><span>Set</span><span>${IC.units.name}</span><span>${it.timed ? 'seconds' : 'reps'}</span><span>Log</span></div>
      <div class="wo-sets">${Array.from({ length: it.sets }, (_, s) => { const l = rIt.sets[s]; return `
        <div class="setrow ${l ? 'done' : ''}" data-set="${s}">
          <span class="sn">${s + 1}</span>
          <input class="input" type="number" inputmode="decimal" data-f="w" value="${IC.units.show(l ? l.w : it.w)}" ${it.timed ? 'disabled' : ''}>
          <input class="input" type="number" inputmode="numeric" data-f="reps" value="${l ? l.reps : it.timed ? it.workSec : it.targetReps}">
          <button class="done-btn" data-act="m-log" data-set="${s}" aria-label="Log set ${s + 1}">✓</button>
        </div>`; }).join('')}</div>
      <button class="btn ghost small wide" data-act="m-addset">Add a set</button>
    </div>
    <div class="wo-foot">
      <button class="btn" data-act="m-prev" ${R.mIdx ? '' : 'disabled'}>Back</button>
      <button class="btn" data-act="m-info" data-id="${ex.id}">How to</button>
      <button class="btn" data-act="gd-swap">Swap</button>
      <button class="btn primary grow" data-act="m-next">${last ? 'Finish' : 'Next'}</button>
    </div>`;
  this.playAnim(ex.anim);
  this.bind(ov);
},

manualRest(sec){
  const R = this.run;
  IC.audio.tone('rest');
  const box = document.createElement('div');
  box.className = 'rest-overlay ph-rest';
  box.innerHTML = `
    <div class="gd-label">Rest</div>
    <div class="gd-dial">
      <button class="dial-btn" data-a="-15">−15</button>
      <div class="rest-ring"><svg viewBox="0 0 210 210"><circle class="rc-bg" cx="105" cy="105" r="92" fill="none" stroke-width="12"/>
        <circle class="rc-fg" cx="105" cy="105" r="92" fill="none" stroke-width="12" stroke-dasharray="${RING}"/></svg>
        <div class="rest-count"><span>${fmtT(sec)}</span></div></div>
      <button class="dial-btn" data-a="15">+15</button>
    </div>
    <div class="rest-tipbox"><b>Belly-fat hint</b> ${IC.rand(IC.BELLY_TIPS)}</div>
    <button class="btn primary" data-a="skip">Skip rest</button>`;
  document.getElementById('workout-overlay').appendChild(box);
  let total = sec, last = Date.now(); const fired = {};
  R.restLeft = sec;
  const end = () => { clearInterval(R.restTimer); R.restLeft = 0; box.remove(); };
  R.restTimer = setInterval(() => {
    const now = Date.now(); R.restLeft -= (now - last) / 1000; last = now;
    const r = Math.ceil(R.restLeft);
    if (r <= 3 && r >= 1 && !fired[r]){ fired[r] = 1; IC.audio.tone('tick'); }
    if (R.restLeft <= 0){ end(); IC.audio.tone('start'); IC.audio.speak(IC.rand(IC.CUES.restOver).replace('{name}', R.state.profile.name || '')); return; }
    box.querySelector('.rest-count span').textContent = fmtT(r);
    box.querySelector('.rc-fg').style.strokeDashoffset = RING * (1 - Math.min(1, R.restLeft / total));
  }, 250);
  box.onclick = e => {
    const a = e.target.dataset.a; if (!a) return;
    e.stopPropagation();
    if (a === 'skip') return end();
    R.restLeft = Math.max(1, R.restLeft + +a); total = Math.max(total, R.restLeft);
  };
},

/* ---------------- swap an exercise mid-session ---------------- */
swap(ii, exId){
  const R = this.run, old = R.plan.items[ii], ex = IC.exById(exId);
  const done = R.rec.items[ii].sets.filter(Boolean).length;
  const it = this.makeItem(ex, R.state, R.plan.minutes || 45, { sets: ex.time && ex.g === 'cardio' && ex.met < 9 ? 1 : Math.max(1, old.sets - done), finisher: old.finisher });
  if (done){                                           // keep what was already lifted as its own entry
    old.sets = done;
    R.plan.items.splice(ii + 1, 0, it); R.rec.items.splice(ii + 1, 0, this.newRec(it)); ii++;
  } else { R.plan.items[ii] = it; R.rec.items[ii] = this.newRec(it); }
  R.q = this.buildQueue(R.plan); R.mIdx = ii;
  if (R.guided){ R.qi = -1; this.enterPhase(R.q.findIndex(p => p.ii === ii && p.type === 'ready')); }
  else { this.persist(); this.renderManual(); }
},

/* ---------------- event wiring ---------------- */
exit(){
  const R = this.run; if (!R) return;
  this.saveRestInputs();
  const logged = R.rec.items.some(i => i.sets.some(Boolean));
  if (confirm(logged ? 'End the session and save what you logged?' : 'Leave the session? Nothing was logged yet.')){
    if (logged) this.finish(); else this.close();
  }
},
bind(ov){
  ov.onclick = e => {
    const btn = e.target.closest('[data-act]'), R = this.run; if (!btn || !R) return;
    const act = btn.dataset.act, ph = R.q[R.qi];
    switch(act){
      case 'wo-exit': return this.exit();
      case 'm-info': return IC.app.exerciseModal(btn.dataset.id, true);
      case 'gd-pause': this.saveRestInputs(); R.paused = !R.paused; IC.platform.hush(); return this.renderGuided();
      case 'gd-plus': return this.addTime(15);
      case 'gd-minus': return this.addTime(-15);
      case 'gd-skip':
        R.paused = false;
        if (ph.type === 'work'){
          const it = R.plan.items[ph.ii];
          this.logSet(ph, it.timed ? Math.max(1, Math.round(ph.dur - R.remain)) : undefined);
          IC.audio.tone('stop');
        }
        return this.enterPhase(R.qi + 1);
      case 'gd-rpe': {
        this.saveRestInputs();
        const it = R.plan.items[ph.ii], rec = R.rec.items[ph.ii], w = rec.sets[ph.set - 1].w;
        rec.rpe = btn.dataset.v;
        const step = IC.units.lb ? 5 / LB : 2.5;
        if (w > 0) it.w = rec.rpe === 'easy' ? w + step : rec.rpe === 'hard' ? Math.max(step, w - step) : w;
        this.persist(); this.renderGuided();
        if (w > 0 && ph.set < it.sets && rec.rpe !== 'good') IC.app.toast(`Next set: ${IC.units.show(it.w)} ${IC.units.name}`);
        return;
      }
      case 'gd-swap': {
        const ii = !R.guided ? R.mIdx : ph.type === 'rest' ? ph.nextIi : ph.ii;
        return IC.app.swapSheet(R.plan.items[ii].exId, R.plan.items.map(i => i.exId), id => { this.saveRestInputs(); this.swap(ii, id); });
      }
      case 'gd-manual':
        this.saveRestInputs(); R.guided = false; R.paused = false;
        R.mIdx = ph.ii ?? (ph.type === 'cool' ? R.plan.items.length - 1 : 0);
        this.persist(); return this.renderManual();
      case 'gd-guided': {
        const done = R.rec.items[R.mIdx].sets.filter(Boolean).length, n = R.plan.items[R.mIdx].sets;
        clearInterval(R.restTimer);
        R.qi = -1; R.guided = true;
        let qi = R.q.findIndex(p => p.ii === R.mIdx && (done && done < n ? p.type === 'work' && p.set === done + 1 : p.type === 'ready'));
        if (done >= n) qi = R.q.findIndex(p => p.ii === R.mIdx && p.type === 'rest' && p.set === n);
        return this.enterPhase(qi);
      }
      case 'm-log': {
        const s = +btn.dataset.set, row = btn.closest('.setrow'), rIt = R.rec.items[R.mIdx], it = R.plan.items[R.mIdx];
        const isNew = !rIt.sets[s];
        rIt.sets[s] = { w: IC.units.read(row.querySelector('[data-f="w"]').value), reps: Math.max(0, parseFloat(row.querySelector('[data-f="reps"]').value) || 0) };
        row.classList.add('done');
        this.persist();
        if (isNew){
          IC.audio.tone('stop');
          const all = R.mIdx === R.plan.items.length - 1 && rIt.sets.filter(Boolean).length >= it.sets;
          if (all) IC.audio.speak('Last set done. Finish when you are ready.'); else this.manualRest(it.rest);
        } else IC.app.toast('Set updated');
        return;
      }
      case 'm-addset': R.plan.items[R.mIdx].sets++; R.q = this.buildQueue(R.plan); this.persist(); return this.renderManual();
      case 'm-next':
        if (R.mIdx >= R.plan.items.length - 1) return this.exitManual();
        R.mIdx++; this.persist(); return this.renderManual();
      case 'm-prev': if (R.mIdx > 0){ R.mIdx--; this.persist(); this.renderManual(); } return;
    }
  };
},
exitManual(){ if (this.run.rec.items.some(i => i.sets.some(Boolean))) this.finish(); else this.exit(); },

saveRestInputs(){
  const R = this.run; if (!R || !R.guided) return;
  const ph = R.q[R.qi], w = document.getElementById('gd-w'), r = document.getElementById('gd-r');
  if (!ph || ph.type !== 'rest' || !w || !r) return;
  const set = R.rec.items[ph.ii].sets[ph.set - 1]; if (!set) return;
  if (+w.value !== IC.units.show(set.w)){ set.w = IC.units.read(w.value); R.plan.items[ph.ii].w = set.w; }
  set.reps = Math.max(0, parseFloat(r.value) || 0);
},

/* leaving the app during a rest: have the system call the user back */
onHide(){
  const R = this.run; if (!R || R.paused) return;
  const ph = R.q[R.qi];
  const left = R.guided ? (ph.type === 'rest' && ph.nextIi != null ? R.remain : 0) : (R.restLeft || 0);
  if (left > 4){ IC.platform.restAlarm(left, 'Rest is over. Back to work!'); R.alarm = true; }
},
onShow(){ if (this.run && this.run.alarm){ this.run.alarm = false; IC.platform.clearRestAlarm(); } },

/* ---------------- finish & summary ---------------- */
computeStats(rec, state){
  let vol = 0, kcal = 0, setCount = 0;
  const bw = state.profile.weight || 75;
  for (const it of rec.items){
    const ex = IC.exById(it.exId); if (!ex) continue;
    for (const s of it.sets){
      setCount++;
      if (!ex.time) vol += (s.w > 0 ? s.w : bw * 0.35) * s.reps;
      const secs = ex.time ? s.reps : s.reps * 3;
      kcal += ex.met * 3.5 * bw / 200 * (secs / 60) * 2.2;   // work + elevated rest
    }
  }
  rec.volume = Math.round(vol); rec.kcal = Math.round(kcal); rec.setCount = setCount;
},

finish(){
  const R = this.run; if (!R) return;
  this.saveRestInputs();
  clearInterval(R.timer); clearInterval(R.restTimer);
  IC.anim.stopAll();
  const before = this.records(R.state);
  R.rec.durationSec = Math.round(R.active);
  R.rec.items.forEach(i => { i.sets = i.sets.filter(Boolean); });
  R.rec.items = R.rec.items.filter(i => i.sets.length);
  this.computeStats(R.rec, R.state);
  const now = this.records({ sessions: [R.rec] });
  R.rec.prs = Object.keys(now).filter(id => before[id] && now[id].e > before[id].e * 1.001);

  IC.app.recordSession(R.rec);                         // saved before the summary shows, so closing the app loses nothing
  this.discard();
  R.over = true;
  IC.audio.tone('win');
  IC.audio.speak((R.rec.prs.length ? 'New personal record! ' : '') + IC.rand(IC.CUES.done).replace('{name}', R.state.profile.name || ''));

  const ov = document.getElementById('workout-overlay');
  ov.className = 'ph-done';
  ov.innerHTML = `
    <div class="wo-body sum">
      <div class="sum-hero"><div class="big">Session<br>complete</div><div class="sum-sub">${R.rec.title}</div></div>
      <div class="sum-grid">
        <div class="kpi"><b>${fmtT(R.rec.durationSec)}</b><span>time</span></div>
        <div class="kpi"><b>${R.rec.setCount}</b><span>sets</span></div>
        <div class="kpi"><b>${IC.units.vol(R.rec.volume).toLocaleString()}</b><span>${IC.units.name} moved</span></div>
        <div class="kpi"><b>~${R.rec.kcal}</b><span>kcal burned</span></div>
      </div>
      ${R.rec.prs.length ? `<div class="pr-card"><b>New personal record${R.rec.prs.length > 1 ? 's' : ''}</b>${R.rec.prs.map(id =>
        `<div><span>${IC.exById(id).n}</span><em>${IC.units.show(now[id].w)} ${IC.units.name} × ${now[id].reps}</em></div>`).join('')}</div>` : ''}
      <div class="rest-tipbox"><b>Belly-fat hint</b> ${IC.tipOfDay()}</div>
    </div>
    <div class="wo-foot"><button class="btn primary grow" id="sum-close">Done</button></div>`;
  ov.onclick = null;
  document.getElementById('sum-close').onclick = () => { this.close(); IC.app.go('progress'); };
},

close(){
  const R = this.run;
  if (R){ clearInterval(R.timer); clearInterval(R.restTimer); }
  this.run = null;
  this.discard();
  IC.platform.keepAwake(false); IC.platform.hush();
  IC.anim.stopAll();
  const ov = document.getElementById('workout-overlay');
  ov.hidden = true; ov.innerHTML = ''; ov.className = '';
  document.getElementById('app').style.display = '';
},
};
})();
