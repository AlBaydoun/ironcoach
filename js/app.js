/* ================================================================
   IRONCOACH APP SHELL — state, onboarding, screens, routing
   ================================================================ */
(function(){
const LS_KEY = 'ironcoach.v1';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const DEFAULT_STATE = () => ({
  profile: null,
  equipment: {},
  custom: [],
  sessions: [],
  body: [],
  chat: [],
  settings: { units:'kg', voice:true, sound:true, restMult:1, apiKey:'', model:'claude-haiku-4-5-20251001' },
});

const App = {
  state: DEFAULT_STATE(),
  screen: 'home',

  /* ---------------- storage ---------------- */
  load(){
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) this.state = Object.assign(DEFAULT_STATE(), JSON.parse(raw));
    } catch(e){}
    // custom machines → live catalog
    for (const c of this.state.custom) this.registerCustom(c, false);
  },
  save(){ localStorage.setItem(LS_KEY, JSON.stringify(this.state)); },

  registerCustom(c, persist){
    if (!IC.EQUIPMENT.some(e => e.id === c.id))
      IC.EQUIPMENT.push({ id: c.id, name: c.name, icon: '🛠', custom: true });
    const exId = 'cx-' + c.id;
    if (!IC.EXERCISES.some(e => e.id === exId)){
      const anims = { chest:'pressMachine', back:'rowSeated', shoulders:'ohp', arms:'curl', legs:'legpress', core:'crunch', cardio:'run' };
      IC.EXERCISES.push({ id: exId, n: c.name, g: c.group, eq: [c.id], anim: anims[c.group] || 'pressMachine',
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
    setTimeout(() => {
      $('#splash').classList.add('out');
      setTimeout(() => $('#splash').remove(), 550);
      if (!this.state.profile) this.startOnboarding();
      else this.showApp();
    }, 900);
    if ('serviceWorker' in navigator && location.protocol !== 'file:')
      navigator.serviceWorker.register('sw.js').catch(()=>{});
    this.bindGlobal();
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
      <h2 class="ob-h">Welcome to <em>IronCoach</em> 🏋️</h2>
      <p class="ob-sub">Your AI personal trainer. I build your sessions, run the clock, call the tones, track every set — and I never forget the mission: <b style="color:var(--fire)">burning that belly fat</b>.<br><br>Let's set you up in 60 seconds.</p>
      <div class="field"><label>What should I call you?</label>
        <input class="input" id="ob-name" placeholder="Your name" value="${esc(d.name||'')}" maxlength="20"></div>
      <div class="field"><label>Body type for calorie math</label>
        <div class="seg" data-seg="sex">
          <button data-v="male" class="${d.sex==='male'?'on':''}">Male</button>
          <button data-v="female" class="${d.sex==='female'?'on':''}">Female</button>
        </div></div>`,
    d => `
      <h2 class="ob-h">Your <em>numbers</em> 📏</h2>
      <p class="ob-sub">I use these to calculate your daily calorie target and calories burned per workout.</p>
      <div class="num-row">
        <div class="field"><label>Age</label><input class="input" id="ob-age" type="number" inputmode="numeric" value="${d.age||30}"></div>
        <div class="field"><label>Height (cm)</label><input class="input" id="ob-height" type="number" inputmode="numeric" value="${d.height||178}"></div>
      </div>
      <div class="num-row">
        <div class="field"><label>Weight (kg)</label><input class="input" id="ob-weight" type="number" inputmode="decimal" value="${d.weight||85}"></div>
        <div class="field"><label>Waist (cm, optional)</label><input class="input" id="ob-waist" type="number" inputmode="decimal" value="${d.waist||''}" placeholder="—"></div>
      </div>
      <p class="ob-sub" style="margin-top:4px">💡 The waist measurement is the truest belly-fat tracker — better than any scale.</p>`,
    d => `
      <h2 class="ob-h">What's the <em>mission</em>?</h2>
      <p class="ob-sub">This tunes your reps, rest times, timers and calorie target. You can change it anytime.</p>
      <div class="goal-cards">${Object.entries(IC.GOALS).map(([k,g]) => `
        <button class="goal-card ${d.goal===k?'sel':''}" data-goal="${k}">
          <span class="gi">${g.icon}</span>
          <span><b>${g.name}</b><small>${g.desc}</small></span>
        </button>`).join('')}</div>`,
    d => `
      <h2 class="ob-h">Your <em>rhythm</em> 🗓</h2>
      <div class="field"><label>Experience level</label>
        <div class="seg" data-seg="level">${[1,2,3].map(l => `<button data-v="${l}" class="${d.level===l?'on':''}">${IC.LEVELS[l].name}</button>`).join('')}</div></div>
      <div class="field"><label>Gym days per week</label>
        <div class="seg" data-seg="days">${[2,3,4,5,6].map(n => `<button data-v="${n}" class="${d.days===n?'on':''}">${n}</button>`).join('')}</div></div>
      <div class="field"><label>Usual session length</label>
        <div class="seg" data-seg="sessionLen">${[30,45,60,90].map(n => `<button data-v="${n}" class="${d.sessionLen===n?'on':''}">${n}m</button>`).join('')}</div></div>`,
    d => `
      <h2 class="ob-h">Your <em>gym</em> ⚙</h2>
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
        ${step > 0 ? '<button class="btn" id="ob-back">← Back</button>' : ''}
        <button class="btn primary" id="ob-next">${step === this.obSteps.length-1 ? 'Start training 🔥' : 'Continue →'}</button>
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
        d.age = +$('#ob-age').value || 30; d.height = +$('#ob-height').value || 175;
        d.weight = +$('#ob-weight').value || 80; d.waist = +$('#ob-waist').value || null;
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
    this.state.chat = [{ role:'coach', html: `Welcome aboard, <b>${esc(d.name)}</b>! 👊 I'm your coach.<br><br>Tell me what you want to train and how long you've got — like <i>"chest today, 45 minutes"</i> — and I'll build your session, run the guided timers with sound cues, and log every set.<br><br>And remember our deal: <span class="flame">every session ends with a belly-fat finisher.</span> 🔥` }];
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
    $('#tb-streak').textContent = `🔥 ${wk}/${this.state.profile ? this.state.profile.days : 3}`;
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
    return Math.round(this.tdee() * (1 + IC.GOALS[this.state.profile.goal].kcalAdj) / 10) * 10;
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
    const wk = this.sessionsThisWeek();
    const last = this.state.sessions[this.state.sessions.length - 1];
    const lastWaist = [...this.state.body].reverse().find(b => b.waist);
    const firstWaist = this.state.body.find(b => b.waist);
    const waistDelta = lastWaist && firstWaist && lastWaist !== firstWaist ? (lastWaist.waist - firstWaist.waist) : null;

    $('#screen-home').innerHTML = `
      <div class="hero">
        <div class="hero-greet">${greet}</div>
        <div class="hero-name">${esc(p.name)} 👊</div>
        <div class="hero-sub">${goal.icon} ${goal.name} · ${goal.coach}</div>
      </div>

      <div class="kpi-row">
        <div class="kpi"><b>${wk.length}<em>/${p.days}</em></b><span>this week</span></div>
        <div class="kpi"><b>${this.state.sessions.length}</b><span>sessions</span></div>
        <div class="kpi"><b>${last ? (last.volume >= 1000 ? (last.volume/1000).toFixed(1)+'k' : last.volume) : '—'}</b><span>last volume kg</span></div>
      </div>

      <div class="card suggest-card">
        <div class="sc-eyebrow">🤖 Coach suggests today</div>
        <div class="sc-title">${plan.title} Day</div>
        <div class="sc-meta">~${plan.estMin} min · ${plan.items.length} exercises · rests tuned for ${goal.name}</div>
        <div class="sc-exlist">${plan.items.map(it => {
          const ex = IC.exById(it.exId);
          return `<span class="badge" style="border-color:${IC.GROUPS[ex.g].color}55">${it.finisher ? '🔥 ' : ''}${ex.n}</span>`;
        }).join('')}</div>
        <div class="sc-actions">
          <button class="btn primary" data-act="start-suggest">▶ Start guided</button>
          <button class="btn" data-act="ask-coach">💬 Change it</button>
        </div>
      </div>

      <div class="belly-card">
        <div class="bc-head">🔥 Belly-Fat Mission</div>
        <div class="belly-tip">${IC.tipOfDay()}</div>
        <div class="belly-meta">
          <div class="bm"><b>${this.kcalTarget()} kcal</b>daily target</div>
          <div class="bm"><b>${Math.round(p.weight * goal.protein)} g</b>protein / day</div>
          ${lastWaist ? `<div class="bm"><b>${lastWaist.waist} cm ${waistDelta !== null && waistDelta !== 0 ? `<span style="color:${waistDelta < 0 ? 'var(--good)' : 'var(--bad)'}">(${waistDelta > 0 ? '+' : ''}${waistDelta.toFixed(1)})</span>` : ''}</b>waist</div>` :
            `<div class="bm"><b>+ log waist</b>in Progress tab</div>`}
        </div>
      </div>

      <div class="sec-title">Quick start</div>
      <div class="quick-grid">
        <button class="qa-btn" data-act="ask-coach"><span class="qi">💬</span><b>Talk to Coach</b><small>“chest today, 45 min”</small></button>
        <button class="qa-btn" data-act="quick-20"><span class="qi">⚡</span><b>20-min Blast</b><small>short on time? full-body burn</small></button>
        <button class="qa-btn" data-act="go-library"><span class="qi">📚</span><b>Exercise Library</b><small>${IC.EXERCISES.length} moves, all animated</small></button>
        <button class="qa-btn" data-act="go-progress"><span class="qi">📈</span><b>My Progress</b><small>volume, weight, waist</small></button>
      </div>

      <div class="sec-title">Train a muscle group</div>
      <div class="group-strip">${Object.entries(IC.GROUPS).map(([k,g]) => `
        <button class="gcard" data-group="${k}" style="background-image:linear-gradient(180deg, ${g.color}26, rgba(7,9,13,.5)), url('assets/${g.img}');background-color:#101724">
          <span>${g.icon} ${g.name}</span>
          <span class="gc-n">${IC.EXERCISES.filter(e => e.g === k).length} moves</span>
        </button>`).join('')}</div>

      <div class="card chart-card" style="margin-top:16px">
        <h3>Weekly volume</h3>
        <div class="ch-sub">total kg lifted per week — keep the bars climbing</div>
        <div id="home-chart"></div>
      </div>`;
    IC.barChart($('#home-chart'), this.weeklyVolume(6), { unit: 'kg volume' });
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
      out.push({ label: i === 0 ? 'now' : `-${i}w`, value: vol, hot: i === 0,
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
        <button class="send-btn" id="chat-send">➤</button>
      </div>`;
    this.renderChatLog();
    this.renderChips(this.lastChips || ['Train chest today 💥','Back day, 60 min','Burn belly fat 🔥','How do I lose belly fat?']);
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
      planHtml = `<div class="plan-card">
        <div class="plan-head">${pl.title} · ${pl.minutes} min <small>~${pl.estMin} min actual</small></div>
        ${pl.items.map(it => {
          const ex = IC.exById(it.exId);
          return `<div class="plan-ex-row ${it.finisher ? 'finisher' : ''}">
            <span class="gdot" style="background:${IC.GROUPS[ex.g].color}"></span>
            <span class="pe-name">${it.finisher ? '🔥 ' : ''}${ex.n}</span>
            <span class="pe-scheme">${it.sets} × ${it.repsLabel} · ⏸${it.rest}s</span>
          </div>`;
        }).join('')}
        ${m.active !== false ? `<div class="plan-actions">
          <button class="btn primary" data-act="plan-accept" data-msg="${i}">✅ Let's go</button>
          <button class="btn" data-act="plan-again">🔄 Another</button>
          <button class="btn" data-act="plan-time">⏱ Time</button>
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
      // deactivate older plan cards
      this.state.chat.forEach(c => { if (c.plan) c.active = false; });
      this.state.chat.push({ role:'coach', html: m.html, plan: m.plan || null, active: !!m.plan,
        text: m.html ? m.html.replace(/<[^>]+>/g, ' ') : '' });
    }
    if (this.state.chat.length > 60) this.state.chat = this.state.chat.slice(-60);
    this.save();
    this.renderChatLog();
    this.renderChips(res.chips || []);
    if (res.action === 'start' && IC.coach.ctx.plan){
      setTimeout(() => this.startWorkout(IC.coach.ctx.plan), 700);
    }
  },
  startWorkout(plan, manual){
    IC.audio.enabled = this.state.settings.sound;
    IC.audio.init();
    IC.workout.start(plan, this.state, { guided: !manual });
  },

  /* ================================================================
     LIBRARY
     ================================================================ */
  libFilter: { q: '', g: null },
  renderLibrary(){
    const sc = $('#screen-library');
    sc.innerHTML = `
      <div class="lib-tools">
        <input class="search" id="lib-q" placeholder="🔍 Search ${IC.EXERCISES.length} exercises…" value="${esc(this.libFilter.q)}">
        <div class="chips" id="lib-chips">
          <button class="chip ${!this.libFilter.g ? 'on' : ''}" data-g="">All</button>
          ${Object.entries(IC.GROUPS).map(([k,g]) => `<button class="chip ${this.libFilter.g===k?'on':''}" data-g="${k}">${g.icon} ${g.name}</button>`).join('')}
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
          <div class="ex-eq">${e.eq.length ? e.eq.map(id => { const eq = IC.EQUIPMENT.find(x => x.id === id); return `<span class="badge">${eq ? eq.name : id}</span>`; }).join('') : '<span class="badge">bodyweight</span>'}${ok ? '' : '<span class="badge" style="color:var(--bad)">not in your gym</span>'}</div>
        </div>
      </button>`;
    }).join('') || `<div class="empty" style="grid-column:1/-1"><span class="ei">🔍</span>No exercise matches.</div>`;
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
    const goal = this.state.profile.goal;
    const prev = (() => {
      for (let i = this.state.sessions.length - 1; i >= 0; i--){
        const it = this.state.sessions[i].items.find(x => x.exId === id);
        if (it && it.sets.length) return { d: this.state.sessions[i].date, best: it.sets.reduce((a,b) => b.w > a.w ? b : a, it.sets[0]) };
      }
      return null;
    })();
    this.openModal(`
      <div class="modal-title">${e.n}</div>
      <div class="muscle-tags">
        <span class="badge" style="border-color:${IC.GROUPS[e.g].color};color:${IC.GROUPS[e.g].color}">${IC.GROUPS[e.g].icon} ${IC.GROUPS[e.g].name}</span>
        ${e.cmp ? '<span class="badge">COMPOUND</span>' : '<span class="badge">ISOLATION</span>'}
        <span class="badge">${IC.LEVELS[e.lvl].name}</span>
      </div>
      <img class="exd-photo" src="assets/ex/${id}.jpg" alt="" onerror="this.remove()">
      <div class="exd-anim"><div id="exd-anim-box"></div></div>
      <div class="exd-phase" id="exd-phase"></div>
      <div class="sec-title" style="margin-top:6px">How to do it</div>
      <ol class="exd-steps">${e.steps.map(s => `<li>${s}</li>`).join('')}</ol>
      <div class="tip-note"><b>💡 Coach tip:</b> ${e.tip}</div>
      <div class="tip-note warn"><b>⚠️ Common mistake:</b> ${e.mistake}</div>
      <div class="sec-title">Muscles</div>
      <div class="muscle-tags">${e.pm.map(m => `<span class="badge" style="border-color:var(--volt);color:var(--volt)">${m}</span>`).join('')}${e.sm.map(m => `<span class="badge">${m}</span>`).join('')}</div>
      <div class="sec-title">Sets & reps by goal</div>
      <table class="scheme-table">
        <tr><th>Goal</th><th>Sets × Reps</th><th>Rest</th></tr>
        ${Object.entries(IC.GOALS).map(([k,g]) => `<tr class="${k===goal?'cur':''}"><td>${g.icon} ${g.name}</td><td>${g.sets} × ${e.time ? (k==='strength'?'45 s':'30–45 s') : g.reps[0]+'–'+g.reps[1]}</td><td>${g.rest}s</td></tr>`).join('')}
      </table>
      ${prev ? `<div class="tip-note"><b>📊 Your record:</b> ${prev.best.w} ${this.state.settings.units} × ${prev.best.reps} (${new Date(prev.d).toLocaleDateString()})</div>` : ''}
    `, elevated);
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
    const split = {};
    const cutoff = Date.now() - 30 * 864e5;
    for (const ses of s.sessions.filter(x => x.date > cutoff))
      for (const it of ses.items){
        const ex = IC.exById(it.exId); if (!ex) continue;
        const v = it.sets.reduce((a,b) => a + (b.w > 0 ? b.w : (s.profile.weight||75)*0.35) * b.reps, 0);
        split[ex.g] = (split[ex.g] || 0) + v;
      }
    $('#screen-progress').innerHTML = `
      <div class="kpi-row">
        <div class="kpi"><b>${s.sessions.length}</b><span>sessions</span></div>
        <div class="kpi"><b>${totalVol >= 1000 ? (totalVol/1000).toFixed(1)+'k' : totalVol}</b><span>kg lifted</span></div>
        <div class="kpi"><b>${totalKcal >= 1000 ? (totalKcal/1000).toFixed(1)+'k' : totalKcal}</b><span>kcal burned</span></div>
      </div>

      <div class="card chart-card">
        <h3>Weekly volume</h3><div class="ch-sub">total kg per week (last 8 weeks)</div>
        <div id="pg-vol"></div>
      </div>

      <div class="card chart-card">
        <h3>Body — the belly-fat scoreboard 🔥</h3><div class="ch-sub">weight & waist over time · log after your morning weigh-in</div>
        <div id="pg-body"></div>
        <div class="legend"><span class="lg"><span class="gdot" style="background:#3987e5"></span>Weight kg</span><span class="lg"><span class="gdot" style="background:#FF7A3C"></span>Waist cm</span></div>
        <div class="body-form" style="margin-top:12px">
          <input class="input" id="bf-w" type="number" inputmode="decimal" placeholder="Weight kg">
          <input class="input" id="bf-waist" type="number" inputmode="decimal" placeholder="Waist cm">
          <button class="btn primary" data-act="body-add">Log</button>
        </div>
      </div>

      <div class="card chart-card">
        <h3>Muscle split</h3><div class="ch-sub">where your last 30 days of work went</div>
        <div id="pg-split"></div>
      </div>

      <div class="sec-title">Session history</div>
      <div class="card" style="padding:4px 14px">
        ${s.sessions.length ? [...s.sessions].reverse().map(ses => `
          <button class="hist-item" data-session="${ses.id}" style="width:100%;text-align:left;background:none;border:none;border-bottom:1px solid var(--line)">
            <span class="hist-ic" style="background:${IC.GROUPS[(ses.groups||[])[0]] ? IC.GROUPS[ses.groups[0]].color + '22' : 'var(--card2)'}">${IC.GROUPS[(ses.groups||[])[0]] ? IC.GROUPS[ses.groups[0]].icon : '🏋️'}</span>
            <span><b>${ses.title}</b><small>${new Date(ses.date).toLocaleDateString(undefined, { weekday:'short', day:'numeric', month:'short' })} · ${Math.round(ses.durationSec/60)} min</small></span>
            <span class="hv">${ses.setCount || ses.items.reduce((a,b)=>a+b.sets.length,0)} sets<br>${(ses.volume||0).toLocaleString()} kg</span>
          </button>`).join('')
        : `<div class="empty"><span class="ei">📭</span>No sessions yet.<br>Talk to your Coach and start the first one — the belly fat won't burn itself.</div>`}
      </div>`;
    IC.barChart($('#pg-vol'), this.weeklyVolume(8), { unit: 'kg volume' });
    const bodySeries = [];
    const wPts = s.body.filter(b => b.weight).map(b => ({ x: b.date, y: b.weight, label: new Date(b.date).toLocaleDateString() }));
    const waPts = s.body.filter(b => b.waist).map(b => ({ x: b.date, y: b.waist, label: new Date(b.date).toLocaleDateString() }));
    if (wPts.length) bodySeries.push({ name:'Weight kg', color:'#3987e5', points: wPts });
    if (waPts.length) bodySeries.push({ name:'Waist cm', color:'#FF7A3C', points: waPts });
    if (bodySeries.length) IC.lineChart($('#pg-body'), bodySeries, {});
    else $('#pg-body').innerHTML = '<div class="empty" style="padding:14px">Log your first weigh-in below 👇</div>';
    const donutData = Object.entries(IC.GROUPS).map(([k,g]) => ({ label: g.name, value: Math.round(split[k] || 0), color: g.color }));
    if (donutData.some(d => d.value > 0))
      IC.donut($('#pg-split'), donutData, { center: (totalVol >= 1000 ? (totalVol/1000).toFixed(1)+'k' : totalVol) + '', centerSub: 'kg total' });
    else $('#pg-split').innerHTML = '<div class="empty" style="padding:14px">Your split appears after the first workout.</div>';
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
            ${it.sets.map((s, i) => `<span class="badge">S${i+1}: ${s.w > 0 ? s.w + '×' + s.reps : (ex && ex.time ? s.reps + 's' : '×' + s.reps)}</span>`).join('')}
          </div>
        </div>`;
      }).join('')}
      <button class="btn danger wide" style="margin-top:14px" data-act="session-del" data-id="${ses.id}">🗑 Delete this session</button>`);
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
        <button class="chip" data-preset="full">🏢 Full gym</button>
        <button class="chip" data-preset="home">🏠 Home basics</button>
        <button class="chip" data-preset="none">🚫 Clear all</button>
      </div>
      <div class="eq-grid">${IC.EQUIPMENT.map(e => `
        <button class="eq-tile ${eq[e.id] ? 'on' : ''}" data-eq="${e.id}">
          <span class="ei">${e.icon}</span>
          <span><b>${esc(e.name)}</b><small>${IC.EXERCISES.filter(x => x.eq.includes(e.id)).length} exercises${e.custom ? ' · custom' : ''}</small></span>
        </button>`).join('')}</div>

      <div class="sec-title">Add a machine I don't have listed</div>
      <div class="card">
        <div class="field"><label>Machine name</label><input class="input" id="cm-name" placeholder="e.g. Pendulum Squat" maxlength="30"></div>
        <div class="field"><label>Which muscle group does it train?</label>
          <select class="input" id="cm-group">${Object.entries(IC.GROUPS).map(([k,g]) => `<option value="${k}">${g.icon} ${g.name}</option>`).join('')}</select></div>
        <button class="btn primary wide" data-act="custom-add">＋ Add to my gym</button>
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
        <div class="set-row"><span><b>Voice coach 🗣</b><small>spoken cues: “Go!”, “Rest over”, set counts</small></span>
          <label class="switch"><input type="checkbox" id="set-voice" ${st.voice?'checked':''}><i></i></label></div>
        <div class="set-row"><span><b>Sound tones 🔔</b><small>signature tones for start / stop / rest / countdown</small></span>
          <label class="switch"><input type="checkbox" id="set-sound" ${st.sound?'checked':''}><i></i></label></div>
        <div class="set-row"><span><b>Rest length</b><small>scales all rest timers to your recovery needs</small></span>
          <div class="seg" id="set-rest">${[['0.75','−25%'],['1','normal'],['1.25','+25%'],['1.5','+50%']].map(([v,l]) => `<button data-v="${v}" class="${String(st.restMult)===v?'on':''}">${l}</button>`).join('')}</div></div>
        <div class="set-row"><span><b>Units</b><small>display for logged weights</small></span>
          <div class="seg" id="set-units"><button data-v="kg" class="${st.units==='kg'?'on':''}">kg</button><button data-v="lb" class="${st.units==='lb'?'on':''}">lb</button></div></div>
        <button class="btn small" data-act="test-sound" style="margin-top:12px">🔊 Test the tones</button>
      </div>

      <div class="sec-title">Claude AI brain (optional)</div>
      <div class="card">
        <div style="color:var(--ink2);font-size:.85rem;line-height:1.5;margin-bottom:10px">Plug in an Anthropic API key and the Coach answers <i>any</i> question with full AI power. Without it, the built-in coach brain still handles training, diet & belly-fat questions offline.</div>
        <div class="field"><label>API key</label><input class="input" id="set-key" type="password" placeholder="sk-ant-…" value="${esc(st.apiKey||'')}"></div>
        <div class="field"><label>Model</label>
          <div class="seg" id="set-model">
            <button data-v="claude-haiku-4-5-20251001" class="${st.model!=='claude-sonnet-5'?'on':''}">Haiku (fast)</button>
            <button data-v="claude-sonnet-5" class="${st.model==='claude-sonnet-5'?'on':''}">Sonnet (smart)</button>
          </div></div>
      </div>

      <div class="sec-title">Data</div>
      <div class="card">
        <div class="set-row"><span><b>Export everything</b><small>sessions, body log, settings → JSON file</small></span><button class="btn small" data-act="export">⬇ Export</button></div>
        <div class="set-row"><span><b>Import backup</b><small>restore from an exported file</small></span><button class="btn small" data-act="import">⬆ Import</button></div>
        <div class="set-row" style="border:none"><span><b>Reset app</b><small>deletes ALL local data</small></span><button class="btn small danger" data-act="reset">Reset</button></div>
      </div>
      <div style="text-align:center;color:var(--muted);font-size:.75rem;padding:14px">IronCoach · your data never leaves this device</div>`;

    $('#set-weight').onchange = e => { p.weight = +e.target.value || p.weight; this.save(); };
    $('#set-len').onchange = e => { p.sessionLen = Math.max(15, +e.target.value || 45); this.save(); };
    $('#set-voice').onchange = e => { st.voice = e.target.checked; this.save(); };
    $('#set-sound').onchange = e => { st.sound = e.target.checked; IC.audio.enabled = st.sound; this.save(); };
    $('#set-key').onchange = e => { st.apiKey = e.target.value.trim(); this.save(); this.toast(st.apiKey ? 'Claude brain connected 🧠' : 'Claude key removed'); };
    const segBind = (id, fn) => { const el = $(id); if (el) el.onclick = e => { const b = e.target.closest('button'); if (!b) return; el.querySelectorAll('button').forEach(x => x.classList.toggle('on', x===b)); fn(b.dataset.v); this.save(); }; };
    segBind('#set-days', v => { p.days = +v; $('#set-days-l').textContent = v; this.updateStreak(); });
    segBind('#set-rest', v => { st.restMult = +v; });
    segBind('#set-units', v => { st.units = v; });
    segBind('#set-model', v => { st.model = v; });
  },

  /* ================================================================
     MODAL / TOAST
     ================================================================ */
  openModal(html, elevated){
    const root = $('#modal-root');
    root.hidden = false;
    root.style.zIndex = elevated ? 95 : 70;
    $('#modal-card').innerHTML = `<div class="sheet-grab"></div>` + html;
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
  finishSession(rec){
    this.state.sessions.push(rec);
    // remember target reps for progression checks
    this.save();
    this.updateStreak();
    this.toast(`Session saved — ${rec.volume.toLocaleString()} kg moved 💪`);
    this.go('progress');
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

      if (el.dataset.chip){ this.go('coach'); setTimeout(() => this.sendChat(el.dataset.chip), 50); return; }
      if (el.dataset.group !== undefined && el.classList.contains('gcard')){
        this.libFilter.g = el.dataset.group; this.libFilter.q = '';
        this.go('library'); return;
      }
      if (el.dataset.ex){ this.exerciseModal(el.dataset.ex); return; }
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
        case 'go-library': this.go('library'); break;
        case 'go-progress': this.go('progress'); break;
        case 'quick-20': {
          const g = IC.workout.suggestGroup(this.state);
          const plan = IC.workout.buildSession([g, 'core'], 20, this.state, Date.now() % 97);
          plan.title = '⚡ 20-min Blast';
          this.startWorkout(plan);
          break;
        }
        case 'plan-accept': {
          const plan = IC.coach.ctx.plan;
          if (plan){ IC.coach.ctx.pending = null; this.startWorkout(plan); }
          break;
        }
        case 'plan-again': this.sendChat('another plan please'); break;
        case 'plan-time': this.sendChat('change the time'); IC.coach.ctx.pending = 'time'; break;
        case 'body-add': {
          const w = parseFloat($('#bf-w').value) || null;
          const waist = parseFloat($('#bf-waist').value) || null;
          if (!w && !waist){ this.toast('Enter weight or waist'); break; }
          this.state.body.push({ date: Date.now(), weight: w, waist });
          if (w) this.state.profile.weight = w;
          this.save(); this.renderProgress(); this.toast('Logged ✔ — the tape doesn\'t lie');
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
          this.renderGym(); this.toast(`${name} added — the Coach can now program it 💪`);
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
          this.toast('ready → start → stop → rest → victory');
          break;
        }
        case 'export': {
          const blob = new Blob([JSON.stringify(this.state, null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `ironcoach-backup-${new Date().toISOString().slice(0,10)}.json`;
          a.click(); URL.revokeObjectURL(a.href);
          break;
        }
        case 'import': {
          const inp = document.createElement('input');
          inp.type = 'file'; inp.accept = '.json';
          inp.onchange = () => {
            const f = inp.files[0]; if (!f) return;
            const r = new FileReader();
            r.onload = () => {
              try {
                const data = JSON.parse(r.result);
                if (!data.profile) throw new Error('not an IronCoach backup');
                this.state = Object.assign(DEFAULT_STATE(), data);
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
