/* ================================================================
   IRONCOACH — AI COACH
   Local intent engine (works offline) + optional Claude API mode.
   ================================================================ */
(function(){

const GROUP_WORDS = {
  chest:     ['chest','pec','pecs','bench day','push day'],
  back:      ['back','lat','lats','pull day','rows'],
  shoulders: ['shoulder','shoulders','delt','delts'],
  arms:      ['arm','arms','bicep','biceps','tricep','triceps'],
  legs:      ['leg','legs','quad','quads','glute','glutes','lower body','squat day'],
  core:      ['abs','core','belly','stomach','six pack','sixpack','waist'],
  cardio:    ['cardio','conditioning','hiit','endurance'],
};

const YES = /\b(yes|yeah|yep|ok|okay|sure|go|start|approve|approved|perfect|good|deal|let'?s go|lets go)\b/i;
const NO  = /\b(no|nah|nope|another|different|change it|don'?t like|refuse|regenerate|something else|new plan|other plan|again)\b/i;

const GROUP_RX = Object.fromEntries(Object.entries(GROUP_WORDS).map(([g, ws]) => [g, new RegExp(`\\b(${ws.join('|')})\\b`, 'i')]));
const findGroups = t => Object.keys(GROUP_RX).filter(g => GROUP_RX[g].test(t));
function findMinutes(t){
  if (/hour and a half/.test(t)) return 90;
  if (/half an hour|half hour/.test(t)) return 30;
  let m = t.match(/(\d+(?:[.,]\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/);
  if (m) return Math.round(parseFloat(m[1].replace(',', '.')) * 60);
  m = t.match(/(\d+)\s*-?\s*(?:min|mins|minute|minutes|m)\b/);
  if (m) return +m[1];
  return /\b(an|one) hour\b/.test(t) ? 60 : null;
}
const clampMin = m => Math.min(180, Math.max(15, m));
const isQuestion = t => /\?\s*$/.test(t) || /^(how|what|why|when|which|should|can|could|is|are|do|does|did|will|tell me|explain)\b/.test(t);
const wantsBuild = t => /\b(build|make|give|create|plan|start|today|now|session for)\b/.test(t) || findMinutes(t) !== null;
const kbHit = t => IC.KNOWLEDGE.find(k => k.k.some(w => t.includes(w)));

const TIME_CHIPS = ['30 minutes','45 minutes','60 minutes','90 minutes'];
const HOME_CHIPS = ['Chest today, 45 min','Back day, 60 min','Leg day','Burn belly fat','How do I lose belly fat?','20 min session','How am I doing?'];

IC.coach = {
  ctx: { pending: null, groups: null, minutes: null, seed: 0 },

  reset(){ this.ctx = { pending: null, groups: null, minutes: null, seed: 0 }; },

  /* main entry — returns { msgs:[{html, plan?}], chips:[], action? } */
  async handle(raw, state){
    const t = raw.toLowerCase().trim();
    const c = this.ctx;
    const name = IC.esc(state.profile.name || 'champ');
    const goal = IC.GOALS[state.profile.goal];
    const say = (html, chips, extra) => Object.assign({ msgs: [{ html }], chips: chips || HOME_CHIPS }, extra);
    const question = isQuestion(t) && !wantsBuild(t);

    /* pain always wins over every other intent */
    if (IC.KNOWLEDGE[0].k.some(w => t.includes(w))) return say(IC.KNOWLEDGE[0].a.replace(/\n/g, '<br>'), ['Build me a session']);

    if (c.pending === 'time' && !question){
      const mins = findMinutes(t) || (/^\d+$/.test(t) ? +t : null);
      if (mins) return this.propose(findGroups(t).length ? findGroups(t) : c.groups, clampMin(mins), state);
      if (!findGroups(t).length) return say(`Just give me a number, ${name}. How many minutes do you have?`, TIME_CHIPS);
    }

    if (c.pending === 'plan' && !question){
      if (/\btime\b|shorter|longer/.test(t) && !findMinutes(t)){
        c.pending = 'time';
        return say('Sure. How long do you have?', TIME_CHIPS);
      }
      if (!findGroups(t).length){
        const mins = findMinutes(t);
        if (mins) return this.propose(c.groups, clampMin(mins), state);
        if (NO.test(t)){ c.seed++; return this.propose(c.groups, c.minutes, state, true); }
        if (YES.test(t)){
          c.pending = null;
          return say(`<b>Let's go!</b> I'll run the clock and call every start, stop and rest.`, [], { action: 'start' });
        }
      }
    }

    if (/how am i doing|my progress|my stats|my records?|summary/.test(t)) return say(this.report(state), ['Build me a session','Belly-fat tip']);

    if (/\btips?\b|\bhints?\b/.test(t)) return say(IC.rand(IC.BELLY_TIPS), ['Another tip','Build me a session']);

    if (question){
      const a = await this.answer(raw, t, state);
      if (a) return say(a, ['Build me a session','Belly-fat tip']);
    }

    const groups = findGroups(t);
    if (/full.?body|everything|whole body/.test(t)) groups.splice(0, 9, 'legs', 'chest', 'back');
    if (/burn|fat/.test(t) && groups.length === 1 && groups[0] === 'core') groups.push('cardio');
    if (groups.length){
      c.seed = 0;
      return this.propose(groups, clampMin(findMinutes(t) || state.profile.sessionLen || 45), state);
    }
    if (/\b(train|workout|session|plan|build|program|today|gym|quick)\b/.test(t)){
      const sug = IC.workout.suggestGroup(state), mins = findMinutes(t);
      if (mins) { c.seed = 0; return this.propose([sug], clampMin(mins), state); }
      c.pending = null;
      return say(`What are we training today? From your history I'd pick <b>${IC.GROUPS[sug].name}</b>.`, [IC.GROUPS[sug].name, ...Object.keys(IC.GROUPS).filter(g => g !== sug).map(g => IC.GROUPS[g].name), 'Full body']);
    }

    if (/^(hi|hey|hello|yo|sup|good (morning|evening|afternoon))\b/.test(t))
      return say(`Hey ${name}! Tell me what you want to train and how long you've got, and I'll build it. Your goal right now: <b>${goal.name}</b>.`);
    if (/thank|thx|great|awesome|nice/.test(t)) return say(`Anytime, ${name}. What's next?`);

    const a = await this.answer(raw, t, state);
    return say(a || `I know training, belly fat, food and recovery best, ${name}. Try one of these, or connect Claude in Settings to ask me anything at all.`);
  },

  async answer(raw, t, state){
    const hit = kbHit(t), local = hit && hit.a.replace(/\n/g, '<br>');
    if (!state.settings.apiKey) return local;
    try { return await this.askClaude(state); }
    catch(err){ return `${local ? local + '<br><br>' : ''}<small>Claude didn't answer: ${IC.esc(err.message || err)}</small>`; }
  },

  report(state){
    const n = state.sessions.length;
    if (!n) return 'No sessions logged yet. Finish one and I\'ll have numbers for you.';
    const since = Date.now() - 28 * 864e5, recent = state.sessions.filter(s => s.date > since);
    const waist = state.body.filter(b => b.waist), rec = Object.entries(IC.workout.records(state)).sort((a, b) => b[1].date - a[1].date).slice(0, 3);
    const d = waist.length > 1 ? waist[waist.length - 1].waist - waist[0].waist : null;
    return `<b>Last 4 weeks:</b> ${recent.length} sessions, ${IC.units.vol(recent.reduce((a, s) => a + (s.volume || 0), 0)).toLocaleString()} ${IC.units.name} moved.`
      + (d !== null ? `<br><b>Waist:</b> ${d > 0 ? '+' : ''}${d.toFixed(1)} cm since you started.` : '<br>Log your waist in Progress so I can track the belly.')
      + (rec.length ? '<br><b>Latest bests:</b><br>' + rec.map(([id, r]) => { const e = IC.exById(id); return e ? `• ${e.n}: ${IC.units.show(r.w)} ${IC.units.name} × ${r.reps}` : ''; }).filter(Boolean).join('<br>') : '');
  },

  /* build & present a plan */
  propose(groups, minutes, state, isRetry){
    const c = this.ctx;
    c.pending = 'plan'; c.groups = groups; c.minutes = minutes;
    const plan = IC.workout.buildSession(groups, minutes, state, c.seed);
    c.plan = plan;
    const name = IC.esc(state.profile.name || 'champ');
    const goal = IC.GOALS[state.profile.goal];
    const intro = isRetry
      ? IC.rand([`No problem, scrapped it. Here's a fresh one:`,
                 `That one's gone. Try this instead:`,
                 `I've got plenty more. Version ${c.seed + 1}:`])
      : IC.rand([`Here's what I'd run for <b>${plan.title}</b> in <b>${minutes} min</b>, tuned for ${goal.icon} <i>${goal.name}</i>:`,
                 `${name}, this is your <b>${minutes}-minute ${plan.title}</b> session — built around your gym's machines:`]);
    return { msgs: [{ html: intro, plan }], chips: [] };
  },

  /* ---------- Claude API (optional, key in Settings) ---------- */
  async askClaude(state){
    const p = state.profile;
    const eq = IC.EQUIPMENT.filter(e => state.equipment[e.id]).map(e => e.name).join(', ') || 'bodyweight only';
    const recent = state.sessions.slice(-5).map(s =>
      `${new Date(s.date).toLocaleDateString()}: ${s.title} (${Math.round(s.volume)} kg volume${s.prs && s.prs.length ? ', new record' : ''})`).join('; ') || 'none yet';
    const system = `You are IronCoach, an elite, motivating personal trainer inside a gym app. Keep answers under 150 words, warm but direct, with concrete numbers. The user's #1 goal is losing belly fat — weave in relevant hints when natural. For sharp pain, injury or medical symptoms, tell them to stop and see a professional. Use plain text with short bullets.
User: ${p.name}, ${p.sex}, age ${p.age}, ${p.weight} kg, ${p.height} cm. Goal: ${IC.GOALS[p.goal].name}. Level: ${IC.LEVELS[p.level].name}. Trains ${p.days}x/week, ~${p.sessionLen} min.
Available equipment: ${eq}.
Recent sessions: ${recent}.
The app itself builds workout plans and runs guided timers — if the user asks for a plan, tell them to name a muscle group and time so the app can build it.`;

    /* the chat already ends with the question being asked; turns must alternate and open with the user */
    const history = [];
    for (const m of state.chat.slice(-14)){
      const role = m.role === 'coach' ? 'assistant' : 'user', content = (m.text || '').trim() || (m.plan ? `[plan: ${m.plan.title}]` : '');
      if (!content || (!history.length && role === 'assistant')) continue;
      const prev = history[history.length - 1];
      if (prev && prev.role === role) prev.content += '\n' + content; else history.push({ role, content });
    }

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': state.settings.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({ model: state.settings.model,
        max_tokens: 4000, output_config: { effort: 'low' }, system, messages: history }),
    });
    if (!res.ok){
      const e = await res.json().catch(() => ({}));
      throw new Error((e.error && e.error.message) || `HTTP ${res.status}`);
    }
    const data = await res.json();
    if (data.stop_reason === 'refusal') throw new Error('it declined that question');
    const text = data.content.filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
    if (!text) throw new Error('the reply was empty');
    return IC.esc(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^[-*] /gm, '• ').replace(/^#+ (.+)$/gm, '<b>$1</b>').replace(/\n/g, '<br>');
  },
};
})();
