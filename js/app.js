/* ================================================================
   IRONCOACH APP SHELL — state, onboarding, screens, routing
   ================================================================ */
(function(){
const LS_KEY = 'ironcoach.v1';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = IC.esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const ICONS = {
  home:'<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>',
  coach:'<path d="M4 5h16v11H9l-5 4z"/>',
  library:'<path d="M2 12h20M6 7v10M18 7v10M3.5 9.5v5M20.5 9.5v5"/>',
  progress:'<path d="M4 20V11M10 20V4M16 20v-6M22 20H2"/>',
  gym:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
  x:'<path d="M5 5l14 14M19 5 5 19"/>', swap:'<path d="M4 8h15l-4-4M20 16H5l4 4"/>', send:'<path d="M4 12h15M13 6l6 6-6 6"/>',
  check:'<path d="M5 12.5 10 17.5 19.5 7"/>',
};
IC.icon = n => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;
const dayKey = d => { d = d ? new Date(d) : new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const HABITS = { steps:'8,000 steps', drinks:'No liquid calories', sleep:'7+ hours of sleep' };
const MODELS = { 'claude-haiku-5-5':'Haiku (fast)', 'claude-sonnet-5-6':'Sonnet (smart)', 'claude-opus-5-6':'Opus (best)' };

const DEFAULT_STATE = () => ({
  profile: null,
  equipment: {},
  custom: [],
  sessions: [],
  body: [],
  chat: [],
  daily: {},
  v: 2,
  settings: { units:'kg', voice:true, sound:true, haptics:true, warmup:true, restMult:1, apiKey:'', model:'claude-haiku-5-5',
    remind:false, remindTime:'18:00', remindDays:[1,3,5] },
});

const App = {
  state: DEFAULT_STATE(),
  screen: 'home',

  /* ---------------- storage ---------------- */
  load(){
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) this.state = this.migrate(JSON.parse(raw));
    } catch(e){}
    // custom machines → live catalog
    for (const c of this.state.custom) this.registerCustom(c, false);
  },
  /* accepts any older save or backup and returns a complete current state */
  migrate(old){
    const st = Object.assign(DEFAULT_STATE(), old);
    st.settings = Object.assign(DEFAULT_STATE().settings, old.settings);
    if (!MODELS[st.settings.model]) st.settings.model = /sonnet/.test(st.settings.model) ? 'claude-sonnet-5-6' : 'claude-haiku-5-5';
    const toKg = !(old.v >= 2) && st.settings.units === 'lb' ? 1 / 2.2046226 : 1;   // v1 stored whatever unit was on screen
    for (const s of st.sessions){
      for (const it of s.items){ it.sets = (it.sets || []).filter(Boolean); if (toKg !== 1) it.sets.forEach(x => { x.w *= toKg; }); }
      s.items = s.items.filter(it => it.sets.length);
      if (toKg !== 1) s.volume = Math.round((s.volume || 0) * toKg);
    }
    st.v = 2;
    return st;
  },
  save(){ localStorage.setItem(LS_KEY, JSON.stringify(this.state)); },

  registerCustom(c, persist){
    if (!IC.EQUIPMENT.some(e => e.id === c.id))
      IC.EQUIPMENT.push({ id: c.id, name: c.name, icon: 'custom', custom: true });
    const exId = 'cx-' + c.id;
    if (!IC.EXERCISES.some(e => e.id === exId)){
      const anims = { chest:'pressMachine', back:'rowSeated', shoulders:'ohp', arms:'curl', legs:'legpress', core:'crunch', cardio:'run' };
      IC.EXERCISES.push({ id: exId, n: esc(c.name), g: c.group, eq: [c.id], anim: anims[c.group] || 'pressMachine',
        cmp: true, lvl: 1, met: 5, pm: [IC.GROUPS[c.group].name], sm: [],
        steps: ['Adjust the machine to fit your body — seat height and pads aligned with the joint that moves.',
                'Choose a weight you can control for the full target rep range.',
                'Move through the full range of motion: 1–2 s up, squeeze, 2–3 s down.',
                'Keep tension on the muscle — never let the stack slam between reps.'],
        tip: 'Custom machine from your gym. Control and full range beat heavy and sloppy.',
        mistake: 'Using momentum instead of muscle.' });
    }
    if (persist !== false) this.save();
  },

  /* ---------------- boot ---------------- */
  init(){
    this.load();
    $$('[data-icon]').forEach(b => { b.innerHTML = IC.icon(b.dataset.icon); });
    setTimeout(() => {
      $('#splash').classList.add('out');
      setTimeout(() => $('#splash').remove(), 550);
      if (!this.state.profile) this.startOnboarding();
      else this.showApp();
    }, 900);
    if (!IC.platform.native && 'serviceWorker' in navigator && location.protocol !== 'file:')
      navigator.serviceWorker.register('sw.js').catch(()=>{});
    this.bindGlobal();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) IC.workout.onHide(); else { IC.workout.onShow(); if (this.screen === 'home' && !$('#app').hidden && !IC.workout.run) this.renderHome(); }
    });
  },
  /* Android back button; false means "nothing left to close" */
  back(){
    if (!$('#modal-root').hidden){ this.closeModal(); return true; }
    const R = IC.workout.run;
    if (R){ if (R.over) $('#sum-close').click(); else IC.workout.exit(); return true; }
    if (!$('#onboarding').hidden){ if (!this.ob.step) return false; this.ob.step--; this.renderOb(); return true; }
    if (this.screen !== 'home'){ this.go('home'); return true; }
    return false;
  },

  /* ================================================================
     ONBOARDING
     ================================================================ */
  ob: { step: 0, data: {} },
  startOnboarding(){
    this.ob = { step: 0, data: { sex:'male', goal:'cut', level:1, days:3, sessionLen:45, preset:'full' } };
    $('#onboarding').hidden = false;
    this.renderOb();
  },
  obSteps: [
    d => `
      <h2 class="ob-h">Welcome to <em>IronCoach</em></h2>
      <p class="ob-sub">Your AI personal trainer. I build your sessions, run the clock, call the tones, track every set — and I never forget the mission: <b style="color:var(--fire)">burning that belly fat</b>.<br><br>Let's set you up in 60 seconds.</p>
      <div class="field"><label>What should I call you?</label>
        <input class="input" id="ob-name" placeholder="Your name" value="${esc(d.name||'')}" maxlength="20"></div>
      <div class="field"><label>Body type for calorie math</label>
        <div class="seg" data-seg="sex">
          <button data-v="male" class="${d.sex==='male'?'on':''}">Male</button>
          <button data-v="female" class="${d.sex==='female'?'on':''}">Female</button>
        </div></div>`,
    d => `
      <h2 class="ob-h">Your <em>numbers</em></h2>
      <p class="ob-sub">I use these to calculate your daily calorie target and calories burned per workout.</p>
      <div class="num-row">
        <div class="field"><label>Age</label><input class="input" id="ob-age" type="number" inputmode="numeric" value="${d.age||30}"></div>
        <div class="field"><label>Height (cm)</label><input class="input" id="ob-height" type="number" inputmode="numeric" value="${d.height||178}"></div>
      </div>
      <div class="num-row">
        <div class="field"><label>Weight (kg)</label><input class="input" id="ob-weight" type="number" inputmode="decimal" value="${d.weight||85}"></div>
        <div class="field"><label>Waist (cm, optional)</label><input class="input" id="ob-waist" type="number" inputmode="decimal" value="${d.waist||''}" placeholder="—"></div>
      </div>
      <p class="ob-sub" style="margin-top:4px">Your waist is the best belly-fat tracker, better than any scale.</p>`,
    d => `
      <h2 class="ob-h">What's the <em>mission</em>?</h2>
      <p class="ob-sub">This tunes your reps, rest times, timers and calorie target. You can change it anytime.</p>
      <div class="goal-cards">${Object.entries(IC.GOALS).map(([k,g]) => `
        <button class="goal-card ${d.goal===k?'sel':''}" data-goal="${k}">
          <span class="gi">${g.icon}</span>
          <span><b>${g.name}</b><small>${g.desc}</small></span>
        </button>`).join('')}</div>`,
    d => `
      <h2 class="ob-h">Your <em>rhythm</em></h2>
      <div class="field"><label>Experience level</label>
        <div class="seg" data-seg="level">${[1,2,3].map(l => `<button data-v="${l}" class="${d.level===l?'on':''}">${IC.LEVELS[l].name}</button>`).join('')}</div></div>
      <div class="field"><label>Gym days per week</label>
        <div class="seg" data-seg="days">${[2,3,4,5,6].map(n => `<button data-v="${n}" class="${d.days===n?'on':''}">${n}</button>`).join('')}</div></div>
      <div class="field"><label>Usual session length</label>
        <div class="seg" data-seg="sessionLen">${[30,45,60,90].map(n => `<button data-v="${n}" class="${d.sessionLen===n?'on':''}">${n}m</button>`).join('')}</div></div>`,
    d => `
      <h2 class="ob-h">Your <em>gym</em></h2>
      <p class="ob-sub">Which machines do you have? Every plan I build uses only what's actually in your gym — and you can fine-tune the full list in the <b>My Gym</b> tab anytime.</p>
      <div class="goal-cards">
        <button class="goal-card ${d.preset==='full'?'sel':''}" data-preset="full"><span class="gi">🏢</span><span><b>Full commercial gym</b><small>Everything: machines, cables, free weights, cardio deck</small></span></button>
        <button class="goal-card ${d.preset==='home'?'sel':''}" data-preset="home"><span class="gi">🏠</span><span><b>Home setup</b><small>Dumbbells, bands, a bench, pull-up bar</small></span></button>
        <button class="goal-card ${d.preset==='none'?'sel':''}" data-preset="none"><span class="gi">🤸</span><span><b>Bodyweight only</b><small>No equipment — I'll work with gravity</small></span></button>
      </div>`,
  ],
  renderOb(){
    const step = this.ob.step;
    $('#ob-bar').style.width = ((step+1) / this.obSteps.length * 100) + '%';
    $('#ob-step').innerHTML = this.obSteps[step](this.ob.data) + `
      <div class="ob-nav">
        ${step > 0 ? '<button class="btn" id="ob-back">Back</button>' : ''}
        <button class="btn primary" id="ob-next">${step === this.obSteps.length-1 ? 'Start training' : 'Continue'}</button>
      </div>`;
    const d = this.ob.data;
    $$('#ob-step .seg').forEach(seg => seg.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      d[seg.dataset.seg] = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v;
      seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    });
    $$('#ob-step [data-goal]').forEach(b => b.onclick = () => { d.goal = b.dataset.goal; this.renderOb(); });
    $$('#ob-step [data-preset]').forEach(b => b.onclick = () => { d.preset = b.dataset.preset; this.renderOb(); });
    const back = $('#ob-back'); if (back) back.onclick = () => { this.ob.step--; this.renderOb(); };
    $('#ob-next').onclick = () => {
      if (step === 0){
        d.name = ($('#ob-name').value || 'Champ').trim();
      }
      if (step === 1){
        const clamp = (id, lo, hi, def) => { const v = parseFloat($(id).value); return v ? Math.min(hi, Math.max(lo, v)) : def; };
        d.age = clamp('#ob-age', 13, 100, 30); d.height = clamp('#ob-height', 120, 230, 175);
        d.weight = clamp('#ob-weight', 30, 300, 80); d.waist = clamp('#ob-waist', 40, 250, null);
      }
      if (step < this.obSteps.length - 1){ this.ob.step++; this.renderOb(); return; }
      this.finishOb();
    };
  },
  finishOb(){
    const d = this.ob.data;
    this.state.profile = { name: d.name, sex: d.sex, age: d.age, height: d.height, weight: d.weight,
      goal: d.goal, level: d.level, days: d.days, sessionLen: d.sessionLen };
    const eq = {};
    for (const id of IC.EQ_PRESETS[d.preset] || []) eq[id] = true;
    this.state.equipment = eq;
    if (d.weight) this.state.body.push({ date: Date.now(), weight: d.weight, waist: d.waist || null });
    this.state.chat = [{ role:'coach', html: `Welcome aboard, <b>${esc(d.name)}</b>! I'm your coach.<br><br>Tell me what you want to train and how long you've got — like <i>"chest today, 45 minutes"</i> — and I'll build your session, run the guided timers with sound cues, and log every set.<br><br>And remember our deal: <span class="flame">every session ends with a belly-fat finisher.</span>` }];
    this.save();
    $('#onboarding').hidden = true;
    this.showApp();
  },

  /* ================================================================
     APP CHROME
     ================================================================ */
  showApp(){
    $('#app').hidden = false;
    this.go('home');
  },
  go(screen){
    this.screen = screen;
    IC.anim.stopAll();
    $$('.screen').forEach(s => s.classList.toggle('on', s.id === 'screen-' + screen));
    $$('.tab').forEach(t => t.classList.toggle('on', t.dataset.screen === screen));
    const titles = { home:'IronCoach', coach:'Coach', library:'Exercise Library', progress:'Progress', gym:'My Gym', settings:'Settings' };
    $('#tb-title').textContent = titles[screen] || 'IronCoach';
    const r = { home:'renderHome', coach:'renderCoach', library:'renderLibrary', progress:'renderProgress', gym:'renderGym', settings:'renderSettings' }[screen];
    if (r) this[r]();
    this.updateStreak();
  },
  updateStreak(){
    const wk = this.sessionsThisWeek().length;
    $('#tb-streak').textContent = `${wk}/${this.state.profile ? this.state.profile.days : 3} this week`;
  },
  sessionsThisWeek(){
    const now = new Date();
    const mon = new Date(now); mon.setHours(0,0,0,0);
    mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    return this.state.sessions.filter(s => s.date >= +mon);
  },

  /* ---------------- calorie math ---------------- */
  tdee(){
    const p = this.state.profile;
    const bmr = 10*p.weight + 6.25*p.height - 5*p.age + (p.sex === 'male' ? 5 : -161);
    return Math.round(bmr * (1.35 + p.days * 0.02));
  },
  kcalTarget(){
    const floor = this.state.profile.sex === 'male' ? 1500 : 1200;   // never recommend a crash diet
    return Math.max(floor, Math.round(this.tdee() * (1 + IC.GOALS[this.state.profile.goal].kcalAdj) / 10) * 10);
  },

  /* ================================================================
     HOME
     ================================================================ */
  renderHome(){
    const p = this.state.profile;
    const goal = IC.GOALS[p.goal];
    const h = new Date().getHours();
    const greet = h < 11 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    const plan = IC.workout.suggestToday(this.state);
    this.homePlan = plan;
    const last = this.state.sessions[this.state.sessions.length - 1];

    const live = IC.workout.saved();
    $('#screen-home').innerHTML = `
      <div class="hero">
        <div class="hero-greet">${greet}</div>
        <div class="hero-name">${esc(p.name)}</div>
        <div class="hero-sub">${goal.coach}</div>
      </div>

      ${live ? `<div class="card resume-card">
        <div><b>${live.plan.title} session in progress</b><small>${live.rec.items.reduce((a, i) => a + i.sets.length, 0)} sets logged</small></div>
        <button class="btn small" data-act="live-discard">Discard</button><button class="btn small primary" data-act="live-resume">Resume</button></div>` : ''}

      <div class="card suggest-card">
        <div class="sc-cover" style="background-image:url('assets/${IC.GROUPS[plan.groups[0]].img}')">
          <div><div class="sc-title">${plan.title}</div><div class="sc-meta">${plan.estMin} min · ${plan.items.length} exercises · next in your rotation</div></div></div>
        <div class="sc-actions">
          <button class="btn primary grow" data-act="start-suggest">Start guided session</button>
          <button class="btn" data-act="start-manual">Log it myself</button>
        </div>
        <div class="plan-rows">${this.planRows(plan, 'home')}</div>
      </div>

      <div id="mission"></div>

      <div class="sec-title">Quick start</div>
      <div class="quick-grid">
        <button class="qa-btn" data-act="ask-coach"><b>Ask the coach</b><small>“chest today, 45 min”</small></button>
        <button class="qa-btn" data-act="quick-20"><b>20-minute blast</b><small>Short on time? Core included.</small></button>
      </div>

      <div class="sec-title">Train a muscle group</div>
      <div class="group-strip">${Object.entries(IC.GROUPS).map(([k,g]) => `
        <button class="gcard" data-group="${k}" style="background-image:url('assets/${g.img}')">
          <span>${g.name}</span>
          <span class="gc-n">${IC.EXERCISES.filter(e => e.g === k).length} moves</span>
        </button>`).join('')}</div>

      <div class="card chart-card" style="margin-top:16px">
        <h3>Weekly volume</h3>
        <div class="ch-sub">${last ? `${IC.units.name} lifted per week. Last session: ${IC.units.vol(last.volume).toLocaleString()} ${IC.units.name}` : 'Your first session fills this chart'}</div>
        <div id="home-chart"></div>
      </div>`;
    this.renderMission();
    IC.barChart($('#home-chart'), this.weeklyVolume(6), { unit: IC.units.name });
  },

  planRows(plan, ref){
    return plan.items.map((it, k) => {
      const ex = IC.exById(it.exId); if (!ex) return '';
      return `<div class="plan-ex-row ${it.finisher ? 'finisher' : ''}">
        <img src="assets/ex/${ex.id}.jpg" alt="" loading="lazy" onerror="this.onerror=null;this.src='assets/${IC.GROUPS[ex.g].img}'">
        <button class="pe-name" data-ex="${ex.id}">${ex.n}<small>${it.sets} × ${it.repsLabel}${it.w ? ` · ${IC.units.show(it.w)} ${IC.units.name}` : ''}${it.finisher ? ' · belly finisher' : ''}</small></button>
        ${ref !== null ? `<button class="swap-btn" data-act="plan-swap" data-ref="${ref}" data-k="${k}" aria-label="Swap ${ex.n}">${IC.icon('swap')}</button>` : ''}
      </div>`;
    }).join('');
  },

  /* ---------------- daily belly-fat mission ---------------- */
  today(){
    const k = dayKey();
    return this.state.daily[k] = Object.assign({ water:0, protein:0, habits:{} }, this.state.daily[k]);
  },
  missionGoals(){
    const p = this.state.profile;
    return { water: Math.round(p.weight * 0.035 * 4) * 250, protein: Math.round(p.weight * IC.GOALS[p.goal].protein / 5) * 5 };
  },
  missionScore(d){
    const g = this.missionGoals();
    return (d.water >= g.water) + (d.protein >= g.protein) + Object.keys(HABITS).filter(h => d.habits && d.habits[h]).length;
  },
  missionStreak(){
    let n = 0; const d = new Date();
    if (this.missionScore(this.today()) >= 4) n++;
    for (;;){ d.setDate(d.getDate() - 1); const x = this.state.daily[dayKey(d)]; if (!x || this.missionScore(x) < 4) return n; n++; }
  },
  missionDone(was, d){
    this.save(); this.renderMission(); IC.platform.buzz('tap');
    if (was < 5 && this.missionScore(d) === 5){ IC.platform.buzz('win'); this.toast('All 5 done. That\'s how the belly goes.'); }
  },
  renderMission(){
    const box = $('#mission'); if (!box) return;
    const d = this.today(), g = this.missionGoals(), score = this.missionScore(d), streak = this.missionStreak();
    const meter = (k, label, val, unit, steps) => `<div class="meter">
      <div class="mt-top"><b>${label}</b><span>${val} / ${g[k]} ${unit}</span></div>
      <div class="mt-bar"><i style="width:${Math.min(100, 100 * val / g[k])}%"></i></div>
      <div class="mt-btns">${steps.map(s => `<button data-act="mission-add" data-k="${k}" data-v="${s}">${s > 0 ? '+' : '−'}${Math.abs(s)} ${unit}</button>`).join('')}</div></div>`;
    box.innerHTML = `<div class="belly-card">
      <div class="bc-head"><span>Belly-fat mission</span><em>${score}/5 today${streak > 1 ? ` · ${streak}-day streak` : ''}</em></div>
      <div class="belly-tip">${IC.tipOfDay()}</div>
      ${meter('water', 'Water', d.water, 'ml', [-250, 250, 500])}
      ${meter('protein', 'Protein', d.protein, 'g', [-10, 10, 30])}
      <div class="habits">${Object.entries(HABITS).map(([k, l]) => `<button data-act="mission-habit" data-k="${k}" class="${d.habits[k] ? 'on' : ''}"><i>${IC.icon('check')}</i>${l}</button>`).join('')}</div>
      <div class="bc-foot">Eat about <b>${this.kcalTarget().toLocaleString()} kcal</b> today</div>
    </div>`;
  },

  weeklyVolume(n){
    const out = [];
    const now = new Date(); now.setHours(0,0,0,0);
    const mon = new Date(now); mon.setDate(mon.getDate() - ((mon.getDay()+6)%7));
    for (let i = n-1; i >= 0; i--){
      const start = new Date(mon); start.setDate(start.getDate() - 7*i);
      const end = new Date(start); end.setDate(end.getDate() + 7);
      const vol = this.state.sessions.filter(s => s.date >= +start && s.date < +end)
        .reduce((sum, s) => sum + (s.volume || 0), 0);
      out.push({ label: i === 0 ? 'now' : `-${i}w`, value: IC.units.vol(vol), hot: i === 0,
        hint: `${this.state.sessions.filter(s => s.date >= +start && s.date < +end).length} sessions` });
    }
    return out;
  },

  /* ================================================================
     COACH CHAT
     ================================================================ */
  renderCoach(){
    const sc = $('#screen-coach');
    sc.innerHTML = `
      <div class="chat-log" id="chat-log"></div>
      <div class="chips-row" id="chat-chips"></div>
      <div class="chat-input-row">
        <input class="input" id="chat-in" placeholder="e.g. chest today, 45 minutes…" autocomplete="off">
        <button class="send-btn" id="chat-send" aria-label="Send">${IC.icon('send')}</button>
      </div>`;
    this.renderChatLog();
    this.renderChips(this.lastChips || ['Chest today, 45 min','Back day, 60 min','Burn belly fat','How do I lose belly fat?','How am I doing?']);
    $('#chat-send').onclick = () => this.sendChat();
    $('#chat-in').onkeydown = e => { if (e.key === 'Enter') this.sendChat(); };
  },
  renderChatLog(){
    const log = $('#chat-log'); if (!log) return;
    log.innerHTML = this.state.chat.map((m, i) => this.msgHtml(m, i)).join('');
    log.scrollTop = log.scrollHeight + 999;
  },
  msgHtml(m, i){
    const av = m.role === 'coach' ? `<div class="avatar"></div>` : '';
    let planHtml = '';
    if (m.plan){
      const pl = m.plan;
      const on = m.active !== false;
      planHtml = `<div class="plan-card">
        <div class="plan-head">${pl.title} <small>about ${pl.estMin} min${pl.warm ? ', warm-up included' : ''}</small></div>
        ${this.planRows(pl, on ? i : null)}
        ${on ? `<div class="plan-actions">
          <button class="btn primary grow" data-act="plan-accept" data-msg="${i}">Let's go</button>
          <button class="btn" data-act="plan-again">Another</button>
          <button class="btn" data-act="plan-time">Time</button>
        </div>` : ''}
      </div>`;
    }
    return `<div class="msg ${m.role}">${av}<div class="bubble">${m.html || esc(m.text || '')}${planHtml}</div></div>`;
  },
  renderChips(chips){
    this.lastChips = chips;
    const row = $('#chat-chips'); if (!row) return;
    row.innerHTML = (chips || []).map(c => `<button class="chip" data-chip="${esc(c)}">${esc(c)}</button>`).join('');
  },
  async sendChat(forcedText){
    const inp = $('#chat-in');
    const text = (forcedText || (inp ? inp.value : '')).trim();
    if (!text) return;
    if (inp) inp.value = '';
    this.state.chat.push({ role:'user', text });
    this.renderChatLog();
    const log = $('#chat-log');
    log.insertAdjacentHTML('beforeend', `<div class="msg coach" id="typing"><div class="avatar"></div><div class="bubble"><span class="typing"><i></i><i></i><i></i></span></div></div>`);
    log.scrollTop = log.scrollHeight + 999;
    const t0 = Date.now();
    let res;
    try { res = await IC.coach.handle(text, this.state); }
    catch(e){ res = { msgs:[{ html: 'Hmm, something glitched — try again?' }], chips: [] }; }
    await new Promise(r => setTimeout(r, Math.max(0, 600 - (Date.now() - t0))));
    const ty = $('#typing'); if (ty) ty.remove();
    for (const m of res.msgs){
      if (m.plan || res.action === 'start') this.state.chat.forEach(c => { if (c.plan) c.active = false; });
      this.state.chat.push({ role:'coach', html: m.html, plan: m.plan || null, active: !!m.plan,
        text: m.html ? m.html.replace(/<[^>]+>/g, ' ') : '' });
    }
    if (this.state.chat.length > 60) this.state.chat = this.state.chat.slice(-60);
    this.save();
    this.renderChatLog();
    this.renderChips(res.chips || []);
    const open = [...this.state.chat].reverse().find(m => m.plan);
    if (res.action === 'start' && open){
      setTimeout(() => this.startWorkout(open.plan), 700);
    }
  },
  startWorkout(plan, manual){
    IC.audio.enabled = this.state.settings.sound;
    IC.audio.init();
    if (window.ICNative) ICNative.askNotifications();   // the rest-over alert needs it; Android only shows the dialog until it is answered
    IC.workout.start(plan, this.state, { guided: !manual });
  },
  swapSheet(exId, exclude, onPick){
    const alts = IC.workout.alternatives(this.state, exId, exclude).slice(0, 12);
    if (!alts.length) return this.toast('Nothing else for this muscle fits your equipment');
    this.openModal(`<div class="modal-title">Swap ${IC.exById(exId).n}</div><div class="ch-sub">Same muscle group, using what your gym has</div>
      <div class="plan-rows" style="margin-top:12px">${alts.map(e => `<button class="plan-ex-row" data-pick="${e.id}">
        <img src="assets/ex/${e.id}.jpg" alt="" loading="lazy" onerror="this.onerror=null;this.src='assets/${IC.GROUPS[e.g].img}'"><span class="pe-name">${e.n}<small>${e.pm.join(', ')}</small></span></button>`).join('')}</div>`, true);
    $('#modal-card').onclick = ev => { const b = ev.target.closest('[data-pick]'); if (!b) return; this.closeModal(); onPick(b.dataset.pick); };
  },

  /* ================================================================
     LIBRARY
     ================================================================ */
  libFilter: { q: '', g: null },
  renderLibrary(){
    const sc = $('#screen-library');
    sc.innerHTML = `
      <div class="lib-tools">
        <input class="search" id="lib-q" placeholder="Search ${IC.EXERCISES.length} exercises…" value="${esc(this.libFilter.q)}">
        <div class="chips" id="lib-chips">
          <button class="chip ${!this.libFilter.g ? 'on' : ''}" data-g="">All</button>
          ${Object.entries(IC.GROUPS).map(([k,g]) => `<button class="chip ${this.libFilter.g===k?'on':''}" data-g="${k}">${g.name}</button>`).join('')}
        </div>
      </div>
      <div class="ex-grid" id="lib-grid"></div>`;
    $('#lib-q').oninput = e => { this.libFilter.q = e.target.value; this.renderLibGrid(); };
    $('#lib-chips').onclick = e => {
      const b = e.target.closest('.chip'); if (!b) return;
      this.libFilter.g = b.dataset.g || null;
      $$('#lib-chips .chip').forEach(x => x.classList.toggle('on', x === b));
      this.renderLibGrid();
    };
    this.renderLibGrid();
  },
  renderLibGrid(){
    const f = this.libFilter;
    const q = f.q.toLowerCase();
    const list = IC.EXERCISES.filter(e =>
      (!f.g || e.g === f.g) &&
      (!q || e.n.toLowerCase().includes(q) || e.pm.join(' ').toLowerCase().includes(q)));
    const grid = $('#lib-grid');
    grid.innerHTML = list.map(e => {
      const ok = e.eq.every(id => this.state.equipment[id]);
      return `<button class="ex-card" data-ex="${e.id}" style="${ok ? '' : 'opacity:.5'}">
        <div class="ex-thumb"><div data-thumb="${e.id}"></div><img class="ex-photo" src="assets/ex/${e.id}.jpg" loading="lazy" alt="" onerror="this.remove()"><span class="gtag badge" style="border-color:${IC.GROUPS[e.g].color}66;color:${IC.GROUPS[e.g].color}">${IC.GROUPS[e.g].name}</span></div>
        <div class="ex-body">
          <div class="ex-name">${e.n}</div>
          <div class="ex-eq">${e.eq.length ? e.eq.map(id => { const eq = IC.EQUIPMENT.find(x => x.id === id); return `<span class="badge">${esc(eq ? eq.name : id)}</span>`; }).join('') : '<span class="badge">bodyweight</span>'}${ok ? '' : '<span class="badge" style="color:var(--bad)">not in your gym</span>'}</div>
        </div>
      </button>`;
    }).join('') || `<div class="empty" style="grid-column:1/-1">No exercise matches.</div>`;
    // draw static thumbs
    for (const e of list){
      const box = grid.querySelector(`[data-thumb="${e.id}"]`);
      if (box){ box.style.cssText = 'width:100%;height:104px'; IC.anim.still(box, e.anim); }
    }
  },

  /* ---------------- exercise detail modal ---------------- */
  exAnim: null,
  exerciseModal(id, elevated){
    const e = IC.exById(id); if (!e) return;
    if (this.exAnim){ this.exAnim.stop(); this.exAnim = null; }
    const goal = this.state.profile.goal;
    const best = IC.workout.records(this.state)[id], hist = IC.workout.history(this.state, id);
    this.openModal(`
      <div class="modal-title">${e.n}</div>
      <div class="muscle-tags">
        <span class="badge" style="border-color:${IC.GROUPS[e.g].color};color:${IC.GROUPS[e.g].color}">${IC.GROUPS[e.g].name}</span>
        ${e.cmp ? '<span class="badge">Compound</span>' : '<span class="badge">Isolation</span>'}
        <span class="badge">${IC.LEVELS[e.lvl].name}</span>
      </div>
      <img class="exd-photo" src="assets/ex/${id}.jpg" alt="" onerror="this.remove()">
      <div class="exd-anim"><div id="exd-anim-box"></div></div>
      <div class="exd-phase" id="exd-phase"></div>
      ${best ? `<div class="best-card"><div><b>${IC.units.show(best.w)} ${IC.units.name} × ${best.reps}</b><small>your best set</small></div><div><b>${IC.units.show(best.e)} ${IC.units.name}</b><small>estimated 1-rep max</small></div></div>${hist.length > 1 ? '<div id="exd-hist"></div>' : ''}` : ''}
      <div class="sec-title" style="margin-top:6px">How to do it</div>
      <ol class="exd-steps">${e.steps.map(s => `<li>${s}</li>`).join('')}</ol>
      <div class="tip-note"><b>Coach tip:</b> ${e.tip}</div>
      <div class="tip-note warn"><b>Common mistake:</b> ${e.mistake}</div>
      <div class="sec-title">Muscles</div>
      <div class="muscle-tags">${e.pm.map(m => `<span class="badge" style="border-color:var(--volt);color:var(--volt)">${m}</span>`).join('')}${e.sm.map(m => `<span class="badge">${m}</span>`).join('')}</div>
      <div class="sec-title">Sets & reps by goal</div>
      <table class="scheme-table">
        <tr><th>Goal</th><th>Sets × Reps</th><th>Rest</th></tr>
        ${Object.entries(IC.GOALS).map(([k,g]) => `<tr class="${k===goal?'cur':''}"><td>${g.icon} ${g.name}</td><td>${g.sets} × ${e.time ? (k==='strength'?'45 s':'30–45 s') : g.reps[0]+'–'+g.reps[1]}</td><td>${g.rest}s</td></tr>`).join('')}
      </table>
    `, elevated);
    if (hist.length > 1) IC.lineChart($('#exd-hist'), [{ name:'Estimated 1RM', color:'#D8FF3E', points: hist }], { unit: IC.units.name, h: 150 });
    const box = $('#exd-anim-box');
    this.exAnim = IC.anim.play(box, e.anim, p => { const el = $('#exd-phase'); if (el) el.textContent = p; });
  },

  /* ================================================================
     PROGRESS
     ================================================================ */
  renderProgress(){
    const s = this.state;
    const totalVol = s.sessions.reduce((a,b) => a + (b.volume||0), 0);
    const totalKcal = s.sessions.reduce((a,b) => a + (b.kcal||0), 0);
    const short = v => v >= 1000 ? (v/1000).toFixed(1) + 'k' : v;
    const recs = Object.entries(IC.workout.records(s)).filter(([id]) => IC.exById(id)).sort((a, b) => b[1].date - a[1].date).slice(0, 8);
    const split = {};
    const cutoff = Date.now() - 30 * 864e5;
    for (const ses of s.sessions.filter(x => x.date > cutoff))
      for (const it of ses.items){
        const ex = IC.exById(it.exId); if (!ex) continue;
        split[ex.g] = (split[ex.g] || 0) + it.sets.length;
      }
    $('#screen-progress').innerHTML = `
      <div class="kpi-row">
        <div class="kpi"><b>${s.sessions.length}</b><span>sessions</span></div>
        <div class="kpi"><b>${short(IC.units.vol(totalVol))}</b><span>${IC.units.name} lifted</span></div>
        <div class="kpi"><b>${short(totalKcal)}</b><span>kcal burned</span></div>
      </div>

      <div class="card chart-card">
        <h3>Training days</h3><div class="ch-sub">last 15 weeks, Monday at the top</div>
        ${this.calendarHtml(15)}
      </div>

      <div class="card chart-card">
        <h3>Weekly volume</h3><div class="ch-sub">${IC.units.name} per week, last 8 weeks</div>
        <div id="pg-vol"></div>
      </div>

      <div class="card chart-card">
        <h3>Weight and waist</h3><div class="ch-sub">Your belly-fat scoreboard. Measure in the morning, once a week.</div>
        <div id="pg-body"></div>
        <div class="legend"><span class="lg"><span class="gdot" style="background:#3987e5"></span>Weight kg</span><span class="lg"><span class="gdot" style="background:#FF7A3C"></span>Waist cm</span></div>
        <div class="body-form" style="margin-top:12px">
          <input class="input" id="bf-w" type="number" inputmode="decimal" placeholder="Weight kg">
          <input class="input" id="bf-waist" type="number" inputmode="decimal" placeholder="Waist cm">
          <button class="btn primary" data-act="body-add">Log</button>
        </div>
      </div>

      <div class="card chart-card">
        <h3>Muscle split</h3><div class="ch-sub">sets per muscle group, last 30 days</div>
        <div id="pg-split"></div>
      </div>

      ${recs.length ? `<div class="sec-title">Personal bests</div>
      <div class="card" style="padding:4px 14px">${recs.map(([id, r]) => `<button class="hist-item" data-ex="${id}">
        <img class="hist-ic" src="assets/ex/${id}.jpg" alt="" onerror="this.style.visibility='hidden'">
        <span><b>${IC.exById(id).n}</b><small>${new Date(r.date).toLocaleDateString()}</small></span>
        <span class="hv"><b>${IC.units.show(r.w)} ${IC.units.name} × ${r.reps}</b></span></button>`).join('')}</div>` : ''}

      <div class="sec-title">Session history</div>
      <div class="card" style="padding:4px 14px">
        ${s.sessions.length ? [...s.sessions].reverse().map(ses => `
          <button class="hist-item" data-session="${ses.id}">
            <span class="hist-ic" style="background-image:url('assets/${(IC.GROUPS[(ses.groups||[])[0]] || IC.GROUPS.chest).img}')"></span>
            <span><b>${ses.title}</b><small>${new Date(ses.date).toLocaleDateString(undefined, { weekday:'short', day:'numeric', month:'short' })} · ${Math.round(ses.durationSec/60)} min</small></span>
            <span class="hv">${ses.setCount || ses.items.reduce((a,b)=>a+b.sets.length,0)} sets<br>${ses.prs && ses.prs.length ? `<b>${ses.prs.length} PR</b>` : IC.units.vol(ses.volume||0).toLocaleString() + ' ' + IC.units.name}</span>
          </button>`).join('')
        : `<div class="empty">No sessions yet. Finish your first one and it shows up here.</div>`}
      </div>`;
    IC.barChart($('#pg-vol'), this.weeklyVolume(8), { unit: IC.units.name });
    const bodySeries = [];
    const wPts = s.body.filter(b => b.weight).map(b => ({ x: b.date, y: b.weight, label: new Date(b.date).toLocaleDateString() }));
    const waPts = s.body.filter(b => b.waist).map(b => ({ x: b.date, y: b.waist, label: new Date(b.date).toLocaleDateString() }));
    if (wPts.length) bodySeries.push({ name:'Weight kg', color:'#3987e5', points: wPts });
    if (waPts.length) bodySeries.push({ name:'Waist cm', color:'#FF7A3C', points: waPts });
    if (bodySeries.length) IC.lineChart($('#pg-body'), bodySeries, {});
    else $('#pg-body').innerHTML = '<div class="empty" style="padding:14px">Log your first weigh-in below</div>';
    const donutData = Object.entries(IC.GROUPS).map(([k,g]) => ({ label: g.name, value: Math.round(split[k] || 0), color: g.color }));
    if (donutData.some(d => d.value > 0))
      IC.donut($('#pg-split'), donutData, { center: String(donutData.reduce((a, d) => a + d.value, 0)), centerSub: 'sets', unit: 'sets' });
    else $('#pg-split').innerHTML = '<div class="empty" style="padding:14px">Your split appears after the first workout.</div>';
  },

  calendarHtml(weeks){
    const days = {}; for (const s of this.state.sessions) days[dayKey(s.date)] = (days[dayKey(s.date)] || 0) + (s.setCount || 1);
    const d = new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - 7 * (weeks - 1));
    const now = dayKey(); let h = '';
    for (let i = 0; i < weeks * 7; i++, d.setDate(d.getDate() + 1)){
      const k = dayKey(d), n = days[k] || 0;
      h += `<i class="${k > now ? 'fut' : n ? (n >= 15 ? 'hi' : 'mid') : ''} ${k === now ? 'now' : ''}" title="${k}${n ? ': ' + n + ' sets' : ''}"></i>`;
    }
    return `<div class="cal">${h}</div>`;
  },

  sessionModal(id){
    const ses = this.state.sessions.find(x => x.id === id); if (!ses) return;
    this.openModal(`
      <div class="modal-title">${ses.title}</div>
      <div class="ch-sub" style="color:var(--muted)">${new Date(ses.date).toLocaleString()} · ${Math.round(ses.durationSec/60)} min · ~${ses.kcal} kcal</div>
      ${ses.items.map(it => {
        const ex = IC.exById(it.exId);
        return `<div class="card" style="margin-top:12px;padding:12px 14px">
          <b>${ex ? ex.n : it.exId}</b>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
            ${it.sets.map((s, i) => `<span class="badge">S${i+1}: ${s.w > 0 ? IC.units.show(s.w) + ' × ' + s.reps : (ex && ex.time ? s.reps + 's' : '×' + s.reps)}</span>`).join('')}
          </div>
        </div>`;
      }).join('')}
      <button class="btn danger wide" style="margin-top:14px" data-act="session-del" data-id="${ses.id}">Delete this session</button>`);
  },

  /* ================================================================
     MY GYM
     ================================================================ */
  renderGym(){
    const eq = this.state.equipment;
    $('#screen-gym').innerHTML = `
      <div class="card" style="border-left:4px solid var(--volt)">
        <b>Your gym, your rules.</b>
        <div style="color:var(--ink2);font-size:.88rem;margin-top:5px;line-height:1.5">Toggle what's available where you train. Every plan the Coach builds uses <b>only</b> the machines switched on here.</div>
      </div>
      <div class="preset-row">
        <button class="chip" data-preset="full">Full gym</button>
        <button class="chip" data-preset="home">Home basics</button>
        <button class="chip" data-preset="none">Bodyweight only</button>
      </div>
      <div class="eq-grid">${IC.EQUIPMENT.map(e => `
        <button class="eq-tile ${eq[e.id] ? 'on' : ''}" data-eq="${e.id}">
          <span><b>${esc(e.name)}</b><small>${IC.EXERCISES.filter(x => x.eq.includes(e.id)).length} exercises${e.custom ? ' · custom' : ''}</small></span>
        </button>`).join('')}</div>

      <div class="sec-title">Add a machine that isn't listed</div>
      <div class="card">
        <div class="field"><label>Machine name</label><input class="input" id="cm-name" placeholder="e.g. Pendulum Squat" maxlength="30"></div>
        <div class="field"><label>Which muscle group does it train?</label>
          <select class="input" id="cm-group">${Object.entries(IC.GROUPS).map(([k,g]) => `<option value="${k}">${g.name}</option>`).join('')}</select></div>
        <button class="btn primary wide" data-act="custom-add">Add to my gym</button>
        ${this.state.custom.length ? `<div style="margin-top:12px">${this.state.custom.map(c => `<span class="badge" style="margin:2px">${esc(c.name)} <button data-act="custom-del" data-id="${c.id}" style="color:var(--bad);font-weight:900">✕</button></span>`).join('')}</div>` : ''}
      </div>`;
  },

  /* ================================================================
     SETTINGS
     ================================================================ */
  renderSettings(){
    const st = this.state.settings, p = this.state.profile;
    $('#screen-settings').innerHTML = `
      <div class="sec-title">Training goal</div>
      <div class="goal-cards">${Object.entries(IC.GOALS).map(([k,g]) => `
        <button class="goal-card ${p.goal===k?'sel':''}" data-setgoal="${k}">
          <span class="gi">${g.icon}</span><span><b>${g.name}</b><small>${g.sets} sets × ${g.reps[0]}–${g.reps[1]} reps · rest ${g.rest}s${g.cardioMin ? ' · +' + g.cardioMin + ' min cardio' : ''}</small></span>
        </button>`).join('')}</div>

      <div class="sec-title">Profile</div>
      <div class="card">
        <div class="num-row">
          <div class="field"><label>Weight (kg)</label><input class="input" id="set-weight" type="number" inputmode="decimal" value="${p.weight}"></div>
          <div class="field"><label>Session length (min)</label><input class="input" id="set-len" type="number" inputmode="numeric" value="${p.sessionLen}"></div>
        </div>
        <div class="field"><label>Days per week: <b id="set-days-l">${p.days}</b></label>
          <div class="seg" id="set-days">${[2,3,4,5,6].map(n => `<button data-v="${n}" class="${p.days===n?'on':''}">${n}</button>`).join('')}</div></div>
      </div>

      <div class="sec-title">Trainer behaviour</div>
      <div class="card">
        <div class="set-row"><span><b>Voice coach</b><small>spoken cues: “Go!”, “Rest over”, set counts</small></span>
          <label class="switch"><input type="checkbox" id="set-voice" ${st.voice?'checked':''}><i></i></label></div>
        <div class="set-row"><span><b>Sound tones</b><small>signature tones for start / stop / rest / countdown</small></span>
          <label class="switch"><input type="checkbox" id="set-sound" ${st.sound?'checked':''}><i></i></label></div>
        <div class="set-row"><span><b>Vibration</b><small>feel each start, stop and rest on your phone</small></span>
          <label class="switch"><input type="checkbox" id="set-haptics" ${st.haptics?'checked':''}><i></i></label></div>
        <div class="set-row"><span><b>Warm-up and cool-down</b><small>about 5 minutes, added to sessions of 25 min or more</small></span>
          <label class="switch"><input type="checkbox" id="set-warmup" ${st.warmup?'checked':''}><i></i></label></div>
        <div class="set-row col"><span><b>Rest length</b><small>scales all rest timers to your recovery needs</small></span>
          <div class="seg" id="set-rest">${[['0.75','−25%'],['1','normal'],['1.25','+25%'],['1.5','+50%']].map(([v,l]) => `<button data-v="${v}" class="${String(st.restMult)===v?'on':''}">${l}</button>`).join('')}</div></div>
        <div class="set-row"><span><b>Units</b><small>converts everything you've logged</small></span>
          <div class="seg" id="set-units"><button data-v="kg" class="${st.units==='kg'?'on':''}">kg</button><button data-v="lb" class="${st.units==='lb'?'on':''}">lb</button></div></div>
        <button class="btn small" data-act="test-sound" style="margin-top:12px">Test the tones</button>
      </div>

      ${IC.platform.native ? `<div class="sec-title">Reminders</div>
      <div class="card">
        <div class="set-row"><span><b>Remind me to train</b><small>a notification on the days you pick</small></span>
          <label class="switch"><input type="checkbox" id="set-remind" ${st.remind?'checked':''}><i></i></label></div>
        <div class="seg days" id="set-rdays">${['S','M','T','W','T','F','S'].map((l, i) => `<button data-v="${i}" class="${st.remindDays.includes(i)?'on':''}">${l}</button>`).join('')}</div>
        <input class="input" id="set-rtime" type="time" value="${st.remindTime}">
      </div>` : ''}

      <div class="sec-title">Claude AI brain (optional)</div>
      <div class="card">
        <div style="color:var(--ink2);font-size:.85rem;line-height:1.5;margin-bottom:10px">Plug in an Anthropic API key and the Coach answers <i>any</i> question with full AI power. Without it, the built-in coach brain still handles training, diet & belly-fat questions offline.</div>
        <div class="field"><label>API key</label><input class="input" id="set-key" type="password" placeholder="sk-ant-…" value="${esc(st.apiKey||'')}"></div>
        <div class="field"><label>Model</label>
          <div class="seg" id="set-model">
            ${Object.entries(MODELS).map(([k, l]) => `<button data-v="${k}" class="${st.model===k?'on':''}">${l}</button>`).join('')}
          </div></div>
      </div>

      <div class="sec-title">Data</div>
      <div class="card">
        <div class="set-row"><span><b>Export everything</b><small>sessions, body log and settings in one file (your API key is left out)</small></span><button class="btn small" data-act="export">Export</button></div>
        <div class="set-row"><span><b>Import backup</b><small>restore from an exported file</small></span><button class="btn small" data-act="import">Import</button></div>
        <div class="set-row" style="border:none"><span><b>Reset app</b><small>deletes ALL local data</small></span><button class="btn small danger" data-act="reset">Reset</button></div>
      </div>
      <div style="text-align:center;color:var(--muted);font-size:.75rem;padding:14px">IronCoach 2.0. Your data stays on this device.</div>`;

    $('#set-weight').onchange = e => { p.weight = +e.target.value || p.weight; this.save(); };
    $('#set-len').onchange = e => { p.sessionLen = Math.max(15, +e.target.value || 45); this.save(); };
    $('#set-voice').onchange = e => { st.voice = e.target.checked; this.save(); };
    $('#set-haptics').onchange = e => { st.haptics = e.target.checked; this.save(); IC.platform.buzz('start'); };
    $('#set-warmup').onchange = e => { st.warmup = e.target.checked; this.save(); };
    if ($('#set-remind')){
      $('#set-remind').onchange = e => { st.remind = e.target.checked; this.syncReminders(); };
      $('#set-rtime').onchange = e => { st.remindTime = e.target.value || '18:00'; this.syncReminders(); };
      $('#set-rdays').onclick = e => { const b = e.target.closest('button'); if (!b) return; const v = +b.dataset.v;
        st.remindDays = st.remindDays.includes(v) ? st.remindDays.filter(x => x !== v) : [...st.remindDays, v];
        b.classList.toggle('on'); this.syncReminders(); };
    }
    $('#set-sound').onchange = e => { st.sound = e.target.checked; IC.audio.enabled = st.sound; this.save(); };
    $('#set-key').onchange = e => { st.apiKey = e.target.value.trim(); this.save(); this.toast(st.apiKey ? 'Claude connected' : 'Claude key removed'); };
    const segBind = (id, fn) => { const el = $(id); if (el) el.onclick = e => { const b = e.target.closest('button'); if (!b) return; el.querySelectorAll('button').forEach(x => x.classList.toggle('on', x===b)); fn(b.dataset.v); this.save(); }; };
    segBind('#set-days', v => { p.days = +v; $('#set-days-l').textContent = v; this.updateStreak(); });
    segBind('#set-rest', v => { st.restMult = +v; });
    segBind('#set-units', v => { st.units = v; });
    segBind('#set-model', v => { st.model = v; });
  },

  /* ================================================================
     MODAL / TOAST
     ================================================================ */
  async syncReminders(){
    const st = this.state.settings; this.save();
    let ok = false;
    try { ok = await IC.platform.setReminders(st.remind ? st.remindDays : [], st.remindTime, 'Time to train', 'Your session is ready. Open IronCoach and press start.'); } catch(e){}
    if (st.remind && !ok){ st.remind = false; this.save(); const c = $('#set-remind'); if (c) c.checked = false; this.toast('Allow notifications for IronCoach first'); }
    else this.toast(st.remind ? `Reminders set for ${st.remindTime}` : 'Reminders off');
  },
  openModal(html, elevated){
    $('#modal-card').onclick = null;
    const root = $('#modal-root');
    root.hidden = false;
    root.style.zIndex = elevated ? 95 : 70;
    $('#modal-card').innerHTML = `<button class="modal-x icon-btn" data-act="modal-close" aria-label="Close">${IC.icon('x')}</button>` + html;
    $('#modal-card').scrollTop = 0;
  },
  closeModal(){
    if (this.exAnim){ this.exAnim.stop(); this.exAnim = null; }
    $('#modal-root').hidden = true;
    $('#modal-card').innerHTML = '';
  },
  toast(msg){
    const t = $('#toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => t.hidden = true, 2600);
  },

  /* ================================================================
     SESSION SAVE
     ================================================================ */
  recordSession(rec){
    this.state.sessions.push(rec);
    this.save();
    this.updateStreak();
  },

  /* ================================================================
     GLOBAL EVENTS
     ================================================================ */
  bindGlobal(){
    $('#tabbar').onclick = e => {
      const t = e.target.closest('.tab'); if (t) this.go(t.dataset.screen);
    };
    $('#btn-settings').onclick = () => this.go('settings');
    $('#modal-backdrop').onclick = () => this.closeModal();

    document.body.addEventListener('click', e => {
      const el = e.target.closest('[data-act],[data-group],[data-ex],[data-chip],[data-session],[data-eq],[data-preset],[data-setgoal]');
      if (!el) return;
      const act = el.dataset.act;
      const inRun = !!IC.workout.run && !el.closest('#modal-root');
      if (inRun) return;                               // the workout overlay wires its own buttons

      if (el.dataset.chip){ this.go('coach'); setTimeout(() => this.sendChat(el.dataset.chip), 50); return; }
      if (el.dataset.group !== undefined && el.classList.contains('gcard')){
        this.libFilter.g = el.dataset.group; this.libFilter.q = '';
        this.go('library'); return;
      }
      if (el.dataset.ex){ this.exerciseModal(el.dataset.ex, !!IC.workout.run); return; }
      if (el.dataset.session){ this.sessionModal(el.dataset.session); return; }
      if (el.dataset.eq){
        this.state.equipment[el.dataset.eq] = !this.state.equipment[el.dataset.eq];
        this.save(); this.renderGym(); return;
      }
      if (el.dataset.preset && this.screen === 'gym'){
        const eq = {};
        for (const id of IC.EQ_PRESETS[el.dataset.preset] || []) eq[id] = true;
        for (const c of this.state.custom) if (el.dataset.preset === 'full') eq[c.id] = true;
        this.state.equipment = eq; this.save(); this.renderGym();
        this.toast('Gym updated'); return;
      }
      if (el.dataset.setgoal){
        this.state.profile.goal = el.dataset.setgoal; this.save();
        this.renderSettings(); this.toast(`Goal set: ${IC.GOALS[el.dataset.setgoal].name}`);
        return;
      }
      if (!act) return;

      switch(act){
        case 'start-suggest': if (this.homePlan) this.startWorkout(this.homePlan); break;
        case 'ask-coach': this.go('coach'); break;
        case 'modal-close': this.closeModal(); break;
        case 'start-manual': if (this.homePlan) this.startWorkout(this.homePlan, true); break;
        case 'live-resume': IC.audio.enabled = this.state.settings.sound; IC.workout.resume(this.state); break;
        case 'live-discard': if (confirm('Discard the unfinished session?')){ IC.workout.discard(); this.renderHome(); } break;
        case 'mission-add': {
          const d = this.today(), k = el.dataset.k, was = this.missionScore(d);
          d[k] = Math.max(0, d[k] + +el.dataset.v);
          this.missionDone(was, d); break;
        }
        case 'mission-habit': {
          const d = this.today(), was = this.missionScore(d);
          d.habits[el.dataset.k] = !d.habits[el.dataset.k];
          this.missionDone(was, d); break;
        }
        case 'plan-swap': {
          const home = el.dataset.ref === 'home', plan = home ? this.homePlan : this.state.chat[+el.dataset.ref].plan;
          const old = plan.items[+el.dataset.k];
          this.swapSheet(old.exId, plan.items.map(i => i.exId), id => {
            plan.items[+el.dataset.k] = IC.workout.makeItem(IC.exById(id), this.state, plan.minutes, { sets: old.sets, finisher: old.finisher });
            if (home) $('#screen-home .plan-rows').innerHTML = this.planRows(plan, 'home');
            else { this.save(); this.renderChatLog(); }
          });
          break;
        }
        case 'quick-20': {
          const g = IC.workout.suggestGroup(this.state);
          const plan = IC.workout.buildSession(g === 'core' ? ['core'] : [g, 'core'], 20, this.state, Date.now() % 97);
          plan.title = '20-minute blast';
          this.startWorkout(plan);
          break;
        }
        case 'plan-accept': {
          const m = this.state.chat[+el.dataset.msg];
          if (m && m.plan){ IC.coach.ctx.pending = null; m.active = false; this.save(); this.startWorkout(m.plan); }
          break;
        }
        case 'plan-again': case 'plan-time': {
          const m = [...this.state.chat].reverse().find(x => x.plan), c = IC.coach.ctx;
          c.pending = 'plan'; c.groups = m.plan.groups; c.minutes = m.plan.minutes;   // survives an app restart
          this.sendChat(act === 'plan-again' ? 'Another plan please' : 'Change the time');
          break;
        }
        case 'body-add': {
          const w = parseFloat($('#bf-w').value) || null;
          const waist = parseFloat($('#bf-waist').value) || null;
          if (!w && !waist){ this.toast('Enter weight or waist'); break; }
          this.state.body.push({ date: Date.now(), weight: w, waist });
          if (w) this.state.profile.weight = w;
          this.save(); this.renderProgress(); this.toast('Logged');
          break;
        }
        case 'session-del': {
          if (confirm('Delete this session from history?')){
            this.state.sessions = this.state.sessions.filter(s => s.id !== el.dataset.id);
            this.save(); this.closeModal(); this.renderProgress();
          }
          break;
        }
        case 'custom-add': {
          const name = ($('#cm-name').value || '').trim();
          if (!name){ this.toast('Give the machine a name'); break; }
          const c = { id: 'cust-' + Date.now(), name, group: $('#cm-group').value };
          this.state.custom.push(c);
          this.state.equipment[c.id] = true;
          this.registerCustom(c);
          this.renderGym(); this.toast(`${name} added to your gym`);
          break;
        }
        case 'custom-del': {
          const id = el.dataset.id;
          this.state.custom = this.state.custom.filter(c => c.id !== id);
          delete this.state.equipment[id];
          const i = IC.EQUIPMENT.findIndex(x => x.id === id); if (i >= 0) IC.EQUIPMENT.splice(i, 1);
          const j = IC.EXERCISES.findIndex(x => x.id === 'cx-' + id); if (j >= 0) IC.EXERCISES.splice(j, 1);
          this.save(); this.renderGym();
          break;
        }
        case 'test-sound': {
          IC.audio.enabled = this.state.settings.sound;
          IC.audio.init();
          IC.audio.tone('ready');
          setTimeout(() => IC.audio.tone('start'), 900);
          setTimeout(() => IC.audio.tone('stop'), 2200);
          setTimeout(() => IC.audio.tone('rest'), 3300);
          setTimeout(() => IC.audio.tone('win'), 4600);
          IC.audio.speak('This is your coach. Ready to work?');
          this.toast('Ready, start, stop, rest, finished');
          break;
        }
        case 'export': {
          const copy = Object.assign({}, this.state, { settings: Object.assign({}, this.state.settings, { apiKey:'' }) });
          IC.platform.saveFile(`ironcoach-backup-${dayKey()}.json`, JSON.stringify(copy, null, 2)).catch(() => this.toast('Export failed'));
          break;
        }
        case 'import': {
          const inp = document.createElement('input');
          inp.type = 'file'; inp.accept = '.json,application/json';
          inp.onchange = () => {
            const f = inp.files[0]; if (!f) return;
            const r = new FileReader();
            r.onload = () => {
              try {
                const data = JSON.parse(r.result);
                if (!data.profile) throw new Error('not an IronCoach backup');
                const key = this.state.settings.apiKey;
                this.state = this.migrate(data);
                if (!this.state.settings.apiKey) this.state.settings.apiKey = key;
                this.save(); location.reload();
              } catch(err){ this.toast('Import failed: ' + err.message); }
            };
            r.readAsText(f);
          };
          inp.click();
          break;
        }
        case 'reset': {
          if (confirm('Delete ALL IronCoach data on this device? This cannot be undone.')){
            localStorage.removeItem(LS_KEY); location.reload();
          }
          break;
        }
      }
    });
  },
};

IC.app = App;
window.addEventListener('DOMContentLoaded', () => App.init());
})();
