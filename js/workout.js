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
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.03; u.pitch = 1.0; u.lang = 'en-US';
      speechSynthesis.speak(u);
    } catch(e){}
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
      const best = it.sets.reduce((a,b) => (b.w*b.reps > a.w*a.reps ? b : a), it.sets[0]);
      const allHit = it.sets.every(s => s.reps >= (it.targetReps || 8));
      return { w: best.w, reps: best.reps, allHit, date: state.sessions[i].date };
    }
  }
  return null;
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

suggestWeight(state, ex, scheme){
  const p = lastPerf(state, ex.id);
  if (!ex.eq.length) return 0;                       // bodyweight
  if (!p){
    // conservative starting suggestions by group
    const base = { chest:20, back:25, shoulders:10, arms:10, legs:40, core:10, cardio:0 }[ex.g] || 10;
    return ex.cmp ? base : Math.round(base * 0.6);
  }
  if (p.allHit) return p.w + (ex.cmp ? (ex.g === 'legs' ? 5 : 2.5) : 1.25);
  return p.w;
},

/* ---------------- SESSION BUILDER ---------------- */
buildSession(groups, minutes, state, seed){
  seed = seed || 0;
  const goal = IC.GOALS[state.profile.goal];
  const level = state.profile.level || 1;
  const restMult = state.settings.restMult || 1;
  const rest = Math.round(goal.rest * restMult);
  const isCardioOnly = groups.length === 1 && groups[0] === 'cardio';
  const hasCore = groups.includes('core');

  const pool = g => {
    let list = IC.EXERCISES.filter(e => e.g === g && available(state, e) && e.lvl <= level + 1);
    if (!list.length) list = IC.EXERCISES.filter(e => e.g === g && !e.eq.length);   // bodyweight fallback
    const comp = seededShuffle(list.filter(e => e.cmp), seed + g.length);
    const iso  = seededShuffle(list.filter(e => !e.cmp), seed * 7 + g.length);
    return [...comp, ...iso];
  };

  const mkItem = (ex, opts) => {
    const o = opts || {};
    const timed = !!ex.time;
    let sets = o.sets || goal.sets;
    let workSec, repsLabel, targetReps = 0;
    if (timed){
      if (ex.g === 'cardio'){
        if (ex.met >= 9){ sets = o.finisher ? 4 : 6; workSec = 30; repsLabel = '30 s hard'; }
        else { sets = 1; workSec = o.finisher ? goal.cardioMin * 60 : Math.min(900, minutes * 30); repsLabel = fmtT(workSec); }
      } else {
        workSec = 25 + level * 10;                    // plank & friends
        sets = o.sets || 3; repsLabel = `${workSec} s hold`;
      }
    } else {
      targetReps = state.profile.goal === 'cut' || state.profile.goal === 'lose' ? goal.reps[1] : Math.round((goal.reps[0]+goal.reps[1])/2);
      workSec = Math.round(targetReps * 3);
      repsLabel = `${goal.reps[0]}–${goal.reps[1]} reps`;
    }
    const r = ex.g === 'cardio' && ex.met >= 9 ? 60 : rest;
    return { exId: ex.id, sets, targetReps, repsLabel, workSec, rest: r,
             timed, finisher: !!o.finisher, w: IC.workout.suggestWeight(state, ex, goal) };
  };
  const itemTime = it => it.sets * (it.workSec + it.rest) + 45;

  let budget = minutes * 60;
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
      cardioFin = mkItem(cpool[seed % cpool.length], { finisher: true });
      budget -= goal.cardioMin * 60;
      cardioFin.sets = Math.max(3, Math.round(goal.cardioMin * 60 / 90));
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
      const it = mkItem(ex, isCardioOnly ? {} : undefined);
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

  const est = Math.round(items.reduce((s, it) => s + itemTime(it), 0) / 60);
  const title = groups.map(g => IC.GROUPS[g].name).join(' + ');
  return { title, groups, minutes, items, estMin: Math.min(est, minutes) };
},

suggestToday(state){
  const g = this.suggestGroup(state);
  return this.buildSession([g], state.profile.sessionLen || 45, state, new Date().getDate());
},

/* ================================================================
   LIVE GUIDED WORKOUT
   ================================================================ */
run: null,

start(plan, state, opts){
  IC.audio.init();
  const guided = !opts || opts.guided !== false;
  const rec = {
    id: 'w' + Date.now(), date: Date.now(), title: plan.title, groups: plan.groups,
    items: plan.items.map(it => ({ exId: it.exId, targetReps: it.targetReps, targetSets: it.sets,
      repsLabel: it.repsLabel, sets: [] })),
    durationSec: 0, volume: 0, kcal: 0,
  };

  /* build the guided phase queue */
  const q = [];
  plan.items.forEach((it, ii) => {
    q.push({ type:'ready', dur: 12, ii, set: 1 });
    for (let s = 1; s <= it.sets; s++){
      q.push({ type:'work', dur: it.workSec, ii, set: s });
      const lastOfAll = ii === plan.items.length - 1 && s === it.sets;
      if (!lastOfAll) q.push({ type:'rest', dur: it.rest + (s === it.sets ? 20 : 0), ii, set: s,
                               nextIi: s === it.sets ? ii + 1 : ii, nextSet: s === it.sets ? 1 : s + 1 });
    }
  });

  this.run = { plan, rec, state, guided, q, qi: 0, remain: 0, paused: false,
               t0: Date.now(), anim: null, timer: null, wake: null, mIdx: 0 };

  const ov = document.getElementById('workout-overlay');
  ov.hidden = false;
  document.getElementById('app').style.display = 'none';

  try { navigator.wakeLock && navigator.wakeLock.request('screen').then(w => this.run.wake = w).catch(()=>{}); } catch(e){}

  const first = IC.exById(plan.items[0].exId);
  IC.audio.speak(IC.rand(IC.CUES.start).replace('{ex}', first.n).replace('{name}', state.profile.name));

  if (guided) this.enterPhase(0); else this.renderManual();
  this.run.timer = setInterval(() => this.tick(), 250);
  this.run.lastTick = Date.now();
},

/* ---------------- phase machine (guided) ---------------- */
enterPhase(qi){
  const R = this.run; if (!R) return;
  this.saveRestInputs();          // keep any weight/rep edits made during the rest screen
  R.qi = qi;
  if (qi >= R.q.length) return this.finish();
  const ph = R.q[qi];
  R.remain = ph.dur; R.phaseDone = {};
  const it = R.plan.items[ph.ii];
  const ex = IC.exById(it.exId);

  if (ph.type === 'ready'){
    IC.audio.tone('ready');
    IC.audio.speak(`Get ready. ${ex.n}. ${it.timed ? it.repsLabel : 'Aim for ' + it.repsLabel}.`);
  } else if (ph.type === 'work'){
    IC.audio.tone('start');
    const isLast = ph.set === it.sets;
    IC.audio.speak(isLast && it.sets > 1 ? IC.rand(IC.CUES.lastSet) : 'Go!');
  } else if (ph.type === 'rest'){
    IC.audio.tone('rest');
    // auto-log the set that just finished
    const w = it.timed ? 0 : (R.rec.items[ph.ii].sets[ph.set-1] ? R.rec.items[ph.ii].sets[ph.set-1].w : it.w);
    if (!R.rec.items[ph.ii].sets[ph.set - 1])
      R.rec.items[ph.ii].sets[ph.set - 1] = { w: it.timed ? 0 : it.w, reps: it.timed ? it.workSec : it.targetReps, auto: true };
    IC.audio.speak(IC.rand(IC.CUES.setDone).replace('{name}', R.state.profile.name || ''));
  }
  this.renderGuided();
},

tick(){
  const R = this.run; if (!R) return;
  const now = Date.now();
  const dt = (now - R.lastTick) / 1000;
  R.lastTick = now;
  if (R.paused) return;

  // total clock
  const el = document.getElementById('wo-clock');
  if (el) el.textContent = fmtT((now - R.t0) / 1000);

  if (!R.guided) return;

  R.remain -= dt;
  const ph = R.q[R.qi];
  const D = R.phaseDone;

  if (ph.type === 'work' && ph.dur >= 60 && R.remain <= ph.dur/2 && !D.half){
    D.half = true; IC.audio.tone('half'); IC.audio.speak(IC.rand(IC.CUES.halfway));
  }
  const rInt = Math.ceil(R.remain);
  if (rInt <= 3 && rInt >= 1 && D['t'+rInt] === undefined){
    D['t'+rInt] = 1; IC.audio.tone('tick');
  }
  if (R.remain <= 0){
    if (ph.type === 'work') IC.audio.tone('stop');
    if (ph.type === 'rest'){ IC.audio.speak(IC.rand(IC.CUES.restOver).replace('{name}', R.state.profile.name || '')); }
    return this.enterPhase(R.qi + 1);
  }
  // live numbers
  const cnt = document.getElementById('gd-count');
  if (cnt) cnt.firstChild.textContent = fmtT(Math.max(0, R.remain));
  const ring = document.getElementById('gd-ring-fg');
  if (ring){
    const C = 2 * Math.PI * 88;
    ring.style.strokeDashoffset = C * (1 - Math.max(0, R.remain) / ph.dur);
  }
},

/* ---------------- guided UI ---------------- */
renderGuided(){
  const R = this.run, ph = R.q[R.qi];
  const it = R.plan.items[ph.ii], ex = IC.exById(it.exId);
  const doneWork = R.q.slice(0, R.qi).filter(p => p.type === 'work').length;
  const totalWork = R.q.filter(p => p.type === 'work').length;
  const C = 2 * Math.PI * 88;
  const label = { ready: 'GET READY', work: 'WORK', rest: 'REST' }[ph.type];
  const col = { ready: 'var(--fire)', work: 'var(--volt)', rest: '#3987e5' }[ph.type];
  const nx = ph.type === 'rest' ? R.plan.items[ph.nextIi] : null;
  const nxEx = nx ? IC.exById(nx.exId) : null;

  const ov = document.getElementById('workout-overlay');
  if (IC.anim.stopAll) IC.anim.stopAll();
  ov.innerHTML = `
    <div class="wo-top">
      <button class="icon-btn" data-act="wo-exit">✕</button>
      <div class="wo-name">${R.plan.title} · ${IC.GOALS[R.state.profile.goal].icon}</div>
      <div class="wo-clock" id="wo-clock">${fmtT((Date.now()-R.t0)/1000)}</div>
    </div>
    <div class="wo-prog"><i style="width:${Math.round(100*doneWork/totalWork)}%"></i></div>
    <div class="wo-body" style="display:flex;flex-direction:column;align-items:center;text-align:center">
      <div style="letter-spacing:.3em;font-weight:900;color:${col};margin:8px 0 2px">${label}</div>
      <div class="wo-exname">${ph.type==='rest' && nxEx && ph.nextIi!==ph.ii ? 'Next: ' + nxEx.n : ex.n}</div>
      <div class="wo-target">Set <b>${ph.type==='rest' ? (ph.nextIi===ph.ii ? ph.nextSet : 1) : ph.set}/${ph.type==='rest' && ph.nextIi!==ph.ii ? nx.sets : it.sets}</b>
        · ${ph.type==='rest' && nxEx && ph.nextIi!==ph.ii ? nx.repsLabel : it.repsLabel}
        ${!it.timed && ph.type!=='rest' && it.w ? ` · <b>${it.w} ${R.state.settings.units}</b>` : ''}</div>

      <div class="rest-ring">
        <svg width="210" height="210" viewBox="0 0 210 210">
          <circle class="rc-bg" cx="105" cy="105" r="88" fill="none" stroke-width="10"/>
          <circle class="rc-fg" id="gd-ring-fg" cx="105" cy="105" r="88" fill="none" stroke-width="10"
            stroke="${col}" stroke-dasharray="${C}" stroke-dashoffset="0" stroke-linecap="round"/>
        </svg>
        <div class="rest-count" id="gd-count">${fmtT(Math.max(0,R.remain))}<small>${label}</small></div>
      </div>

      <img class="wo-photo" src="assets/ex/${(ph.type === 'rest' && nxEx && ph.nextIi !== ph.ii ? nxEx : ex).id}.jpg" alt="" onerror="this.remove()">
      <div class="wo-anim" style="width:100%;max-width:420px"><div id="gd-anim"></div></div>
      <div class="wo-cue" id="gd-cue"></div>

      ${ph.type === 'rest' && !it.timed ? `
        <div style="width:100%;max-width:420px;text-align:left">
          <div class="set-cols"><span>SET</span><span>${R.state.settings.units.toUpperCase()}</span><span>REPS</span><span>OK</span></div>
          <div class="setrow done">
            <span class="sn">${ph.set}</span>
            <input class="input" type="number" inputmode="decimal" id="gd-w" value="${R.rec.items[ph.ii].sets[ph.set-1].w}">
            <input class="input" type="number" inputmode="numeric" id="gd-r" value="${R.rec.items[ph.ii].sets[ph.set-1].reps}">
            <button class="done-btn">✓</button>
          </div>
          <div class="ghost-prev">logged automatically — correct it if needed</div>
        </div>` : ''}

      ${ph.type === 'rest' ? `<div class="rest-tipbox"><b>🔥 Belly-fat hint:</b> ${IC.rand(IC.BELLY_TIPS)}</div>` : ''}

      <div class="rest-btns">
        <button class="btn small" data-act="gd-minus">−15 s</button>
        <button class="btn small ${R.paused?'primary':''}" data-act="gd-pause">${R.paused ? '▶ Resume' : '⏸ Pause'}</button>
        <button class="btn small" data-act="gd-plus">+15 s</button>
        <button class="btn small" data-act="gd-skip">Skip ⏭</button>
      </div>
      <button class="btn ghost small" data-act="gd-manual" style="margin-top:10px;color:var(--muted)">switch to manual logging</button>
    </div>`;

  const animBox = document.getElementById('gd-anim');
  const showEx = ph.type === 'rest' && nxEx && ph.nextIi !== ph.ii ? nxEx : ex;
  R.anim = IC.anim.play(animBox, showEx.anim, p => {
    const c = document.getElementById('gd-cue'); if (c) c.textContent = p;
  });
  this.bind(ov);
},

/* ---------------- manual UI ---------------- */
renderManual(){
  const R = this.run;
  const it = R.plan.items[R.mIdx], ex = IC.exById(it.exId), rIt = R.rec.items[R.mIdx];
  const prev = lastPerf(R.state, it.exId);
  const ov = document.getElementById('workout-overlay');
  if (IC.anim.stopAll) IC.anim.stopAll();

  let rows = '';
  for (let s = 0; s < it.sets; s++){
    const logged = rIt.sets[s];
    rows += `
      <div class="setrow ${logged ? 'done' : ''}" data-set="${s}">
        <span class="sn">${s+1}</span>
        <input class="input" type="number" inputmode="decimal" data-f="w" value="${logged ? logged.w : (it.timed ? 0 : it.w)}" ${it.timed?'disabled':''}>
        <input class="input" type="number" inputmode="numeric" data-f="reps" value="${logged ? logged.reps : (it.timed ? it.workSec : it.targetReps)}">
        <button class="done-btn" data-act="m-log" data-set="${s}">✓</button>
      </div>`;
  }
  ov.innerHTML = `
    <div class="wo-top">
      <button class="icon-btn" data-act="wo-exit">✕</button>
      <div class="wo-name">${R.plan.title}</div>
      <div class="wo-clock" id="wo-clock">${fmtT((Date.now()-R.t0)/1000)}</div>
    </div>
    <div class="wo-prog"><i style="width:${Math.round(100*R.mIdx/R.plan.items.length)}%"></i></div>
    <div class="wo-body">
      <div class="wo-exhead">
        <span class="gdot" style="background:${IC.GROUPS[ex.g].color}"></span>
        <div class="wo-exname">${ex.n}</div>
        <span class="badge">${R.mIdx+1}/${R.plan.items.length}</span>
      </div>
      <div class="wo-target">${it.sets} × <b>${it.repsLabel}</b> · rest <b>${it.rest}s</b>${it.finisher ? ' · <span style="color:var(--fire)">🔥 belly finisher</span>' : ''}</div>
      <img class="wo-photo" src="assets/ex/${ex.id}.jpg" alt="" onerror="this.remove()">
      <div class="wo-anim"><div id="m-anim"></div></div>
      <div class="wo-cue" id="m-cue"></div>
      ${prev ? `<div class="ghost-prev">last time: ${prev.w} ${R.state.settings.units} × ${prev.reps}${prev.allHit ? ' → 📈 I raised your target' : ''}</div>` : ''}
      <div class="set-cols"><span>SET</span><span>${R.state.settings.units.toUpperCase()}</span><span>${it.timed?'SECONDS':'REPS'}</span><span>LOG</span></div>
      <div class="wo-sets">${rows}</div>
      <div class="wo-acts">
        <button class="btn small" data-act="m-info">ℹ How-to</button>
        <button class="btn small" data-act="m-swap">🔄 Swap</button>
        <button class="btn small" data-act="m-prev" ${R.mIdx===0?'disabled':''}>←</button>
        <button class="btn small primary" data-act="m-next">${R.mIdx===R.plan.items.length-1 ? 'Finish ✔' : 'Next →'}</button>
      </div>
      <button class="btn ghost small wide" data-act="gd-guided" style="margin-top:12px;color:var(--muted)">▶ switch to guided trainer mode</button>
    </div>`;
  R.anim = IC.anim.play(document.getElementById('m-anim'), ex.anim, p => {
    const c = document.getElementById('m-cue'); if (c) c.textContent = p;
  });
  this.bind(ov);
},

/* manual rest overlay */
manualRest(sec, done){
  const R = this.run;
  IC.audio.tone('rest');
  const ov = document.getElementById('workout-overlay');
  const box = document.createElement('div');
  box.className = 'rest-overlay';
  const C = 2 * Math.PI * 88;
  box.innerHTML = `
    <div class="rest-label">REST</div>
    <div class="rest-ring">
      <svg width="210" height="210" viewBox="0 0 210 210">
        <circle class="rc-bg" cx="105" cy="105" r="88" fill="none" stroke-width="10"/>
        <circle class="rc-fg" id="mr-fg" cx="105" cy="105" r="88" fill="none" stroke-width="10"
          stroke-dasharray="${C}" stroke-dashoffset="0"/>
      </svg>
      <div class="rest-count" id="mr-count">${fmtT(sec)}<small>NEXT SET</small></div>
    </div>
    <div class="rest-tipbox"><b>🔥 Belly-fat hint:</b> ${IC.rand(IC.BELLY_TIPS)}</div>
    <div class="rest-btns">
      <button class="btn small" data-a="-15">−15 s</button>
      <button class="btn small primary" data-a="skip">Skip ⏭</button>
      <button class="btn small" data-a="+15">+15 s</button>
    </div>`;
  ov.appendChild(box);
  let remain = sec, last = Date.now(), fired = {};
  const iv = setInterval(() => {
    const now = Date.now(); remain -= (now - last)/1000; last = now;
    const r = Math.ceil(remain);
    if (r <= 3 && r >= 1 && !fired[r]){ fired[r] = 1; IC.audio.tone('tick'); }
    if (remain <= 0){ clearInterval(iv); box.remove(); IC.audio.tone('start');
      IC.audio.speak(IC.rand(IC.CUES.restOver).replace('{name}', R.state.profile.name || '')); if (done) done(); return; }
    const c = document.getElementById('mr-count'); if (c) c.firstChild.textContent = fmtT(remain);
    const f = document.getElementById('mr-fg'); if (f) f.style.strokeDashoffset = C * (1 - remain / sec);
  }, 250);
  box.addEventListener('click', e => {
    const a = e.target.dataset && e.target.dataset.a;
    if (!a) return;
    if (a === 'skip'){ clearInterval(iv); box.remove(); if (done) done(); }
    if (a === '-15') remain = Math.max(1, remain - 15);
    if (a === '+15') remain += 15;
  });
},

/* ---------------- event wiring ---------------- */
bind(ov){
  const R = this.run;
  ov.onclick = e => {
    const btn = e.target.closest('[data-act]'); if (!btn) return;
    const act = btn.dataset.act;
    const ph = R.q[R.qi];

    if (act === 'wo-exit'){
      const logged = R.rec.items.some(i => i.sets.length);
      if (confirm(logged ? 'End the session and save what you logged?' : 'Leave the session? Nothing was logged yet.')){
        if (logged) this.finish(); else this.abort();
      }
      return;
    }
    if (act === 'gd-pause'){ R.paused = !R.paused; this.renderGuided(); return; }
    if (act === 'gd-plus'){ R.remain += 15; return; }
    if (act === 'gd-minus'){ R.remain = Math.max(1, R.remain - 15); return; }
    if (act === 'gd-skip'){
      this.saveRestInputs();
      if (ph && ph.type === 'work' && !R.rec.items[ph.ii].sets[ph.set-1])
        R.rec.items[ph.ii].sets[ph.set-1] = { w: R.plan.items[ph.ii].timed ? 0 : R.plan.items[ph.ii].w, reps: R.plan.items[ph.ii].timed ? Math.round(ph.dur - R.remain) : R.plan.items[ph.ii].targetReps, auto: true };
      this.enterPhase(R.qi + 1); return;
    }
    if (act === 'gd-manual'){ this.saveRestInputs(); R.guided = false; R.mIdx = ph ? ph.ii : 0; this.renderManual(); return; }
    if (act === 'gd-guided'){
      R.guided = true;
      let qi = R.q.findIndex(p => p.ii === R.mIdx && p.type === 'ready');
      if (qi < 0) qi = 0;
      this.enterPhase(qi); return;
    }

    /* manual mode */
    if (act === 'm-log'){
      const s = +btn.dataset.set;
      const row = ov.querySelector(`.setrow[data-set="${s}"]`);
      const w = parseFloat(row.querySelector('[data-f="w"]').value) || 0;
      const reps = parseFloat(row.querySelector('[data-f="reps"]').value) || 0;
      const rIt = R.rec.items[R.mIdx];
      const wasLogged = !!rIt.sets[s];
      rIt.sets[s] = { w, reps };
      row.classList.add('done');
      if (!wasLogged){
        IC.audio.tone('stop');
        const it = R.plan.items[R.mIdx];
        const isLastSet = s === it.sets - 1;
        if (!isLastSet || R.mIdx < R.plan.items.length - 1)
          this.manualRest(it.rest, null);
        else IC.audio.speak('Last set done. Hit finish when ready!');
      }
      return;
    }
    if (act === 'm-next'){
      if (R.mIdx >= R.plan.items.length - 1) return this.finish();
      R.mIdx++; this.renderManual(); return;
    }
    if (act === 'm-prev'){ if (R.mIdx > 0){ R.mIdx--; this.renderManual(); } return; }
    if (act === 'm-info'){ IC.app.exerciseModal(R.plan.items[R.mIdx].exId, true); return; }
    if (act === 'm-swap'){
      const it = R.plan.items[R.mIdx];
      const cur = IC.exById(it.exId);
      const alts = IC.EXERCISES.filter(x => x.g === cur.g && x.id !== cur.id && available(R.state, x));
      if (!alts.length){ IC.app.toast('No alternative available for this muscle group'); return; }
      const nx = alts[Math.floor(Math.random() * alts.length)];
      it.exId = nx.id; it.w = IC.workout.suggestWeight(R.state, nx, IC.GOALS[R.state.profile.goal]);
      it.timed = !!nx.time;
      R.rec.items[R.mIdx].exId = nx.id; R.rec.items[R.mIdx].sets = [];
      IC.app.toast('Swapped to ' + nx.n);
      this.renderManual(); return;
    }
  };
},

saveRestInputs(){
  const R = this.run; if (!R || !R.guided) return;
  const ph = R.q[R.qi];
  if (ph && ph.type === 'rest'){
    const w = document.getElementById('gd-w'), r = document.getElementById('gd-r');
    if (w && r && R.rec.items[ph.ii].sets[ph.set-1]){
      R.rec.items[ph.ii].sets[ph.set-1].w = parseFloat(w.value) || 0;
      R.rec.items[ph.ii].sets[ph.set-1].reps = parseFloat(r.value) || 0;
    }
  }
},

/* ---------------- finish & summary ---------------- */
computeStats(rec, state){
  let vol = 0, kcal = 0, setCount = 0;
  const bw = state.profile.weight || 75;
  for (const it of rec.items){
    const ex = IC.exById(it.exId); if (!ex) continue;
    for (const s of it.sets){
      setCount++;
      vol += (s.w > 0 ? s.w : bw * 0.35) * (ex.time ? 1 : s.reps);
      const secs = ex.time ? s.reps : s.reps * 3;
      kcal += ex.met * 3.5 * bw / 200 * (secs / 60) * 2.2;   // work + elevated rest
    }
  }
  rec.volume = Math.round(vol); rec.kcal = Math.round(kcal); rec.setCount = setCount;
},

finish(){
  const R = this.run; if (!R) return;
  this.saveRestInputs();
  clearInterval(R.timer);
  if (R.anim) R.anim.stop();
  R.rec.durationSec = Math.round((Date.now() - R.t0) / 1000);
  R.rec.items = R.rec.items.filter(i => i.sets.length);
  this.computeStats(R.rec, R.state);
  IC.audio.tone('win');
  IC.audio.speak(IC.rand(IC.CUES.done).replace('{name}', R.state.profile.name || ''));

  const ov = document.getElementById('workout-overlay');
  ov.innerHTML = `
    <div class="wo-body" style="display:flex;flex-direction:column;justify-content:center;min-height:100%">
      <div class="sum-hero">
        <div style="font-size:3rem">🏆</div>
        <div class="big">SESSION COMPLETE</div>
        <div style="color:var(--ink2)">${R.rec.title} · ${new Date().toLocaleDateString()}</div>
      </div>
      <div class="sum-grid">
        <div class="kpi"><b>${fmtT(R.rec.durationSec)}</b><span>duration</span></div>
        <div class="kpi"><b>${R.rec.setCount}</b><span>sets done</span></div>
        <div class="kpi"><b>${R.rec.volume.toLocaleString()}<em> kg</em></b><span>total volume</span></div>
        <div class="kpi"><b>~${R.rec.kcal}<em> kcal</em></b><span>burned 🔥</span></div>
      </div>
      <div class="rest-tipbox" style="max-width:none"><b>🔥 Belly-fat hint:</b> ${IC.tipOfDay()}</div>
      <button class="btn primary wide" style="margin-top:16px" id="sum-close">Save & Continue</button>
    </div>`;
  document.getElementById('sum-close').onclick = () => {
    IC.app.finishSession(R.rec);
    this.close();
  };
},

abort(){ const R = this.run; if (R){ clearInterval(R.timer); if (R.anim) R.anim.stop(); } this.close(); },

close(){
  const R = this.run;
  if (R && R.wake){ try { R.wake.release(); } catch(e){} }
  if (IC.anim.stopAll) IC.anim.stopAll();
  document.getElementById('workout-overlay').hidden = true;
  document.getElementById('workout-overlay').innerHTML = '';
  document.getElementById('app').style.display = '';
  this.run = null;
  try { speechSynthesis.cancel(); } catch(e){}
},
};
})();
