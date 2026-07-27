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

function findGroups(t){
  const found = [];
  for (const g in GROUP_WORDS)
    if (GROUP_WORDS[g].some(w => t.includes(w))) found.push(g);
  return found;
}
function findMinutes(t){
  let m = t.match(/(\d+)\s*(?:min|mins|minute|minutes|m\b)/);
  if (m) return +m[1];
  m = t.match(/(\d+(?:\.\d+)?)\s*(?:h\b|hr|hour|hours)/);
  if (m) return Math.round(+m[1] * 60);
  if (/hour and a half|1\.5 h/.test(t)) return 90;
  if (/half an hour/.test(t)) return 30;
  return null;
}

const TIME_CHIPS = ['30 minutes','45 minutes','60 minutes','90 minutes'];
const HOME_CHIPS = ['Train chest today 💥','Back day, 60 min','Leg day 🦵','Burn belly fat 🔥','How do I lose belly fat?','Quick 20-min session'];

IC.coach = {
  ctx: { pending: null, groups: null, minutes: null, seed: 0 },

  reset(){ this.ctx = { pending: null, groups: null, minutes: null, seed: 0 }; },

  /* main entry — returns { msgs:[{html, plan?}], chips:[], action? } */
  async handle(raw, state){
    const t = raw.toLowerCase().trim();
    const c = this.ctx;
    const name = state.profile.name || 'champ';
    const goal = IC.GOALS[state.profile.goal];

    /* --- waiting for a duration --- */
    if (c.pending === 'time'){
      const mins = findMinutes(t) || ((/^\d+$/.test(t)) ? +t : null);
      if (mins) return this.propose(c.groups, Math.min(180, Math.max(15, mins)), state);
      if (!NO.test(t) && findGroups(t).length === 0)
        return { msgs: [{ html: `Just tell me a number, ${name} — how many minutes do you have? ⏱` }], chips: TIME_CHIPS };
    }

    /* --- a plan is on the table --- */
    if (c.pending === 'plan'){
      if (YES.test(t) && !NO.test(t))
        return { msgs: [{ html: `<b>Let's go!</b> 🔥 Guided mode is on — I'll run the clock, sound the tones and count your rests. Just follow my lead.` }], action: 'start' };
      if (NO.test(t)){
        c.seed++;
        return this.propose(c.groups, c.minutes, state, true);
      }
      const newMins = findMinutes(t);
      if (newMins){ return this.propose(c.groups, newMins, state); }
    }

    /* --- new training request --- */
    const groups = findGroups(t);
    const wantsTraining = /\b(train|workout|session|plan|build|program|today|gym)\b/.test(t) || groups.length > 0;
    if (groups.length && wantsTraining){
      const mins = findMinutes(t) || (state.profile.sessionLen || null);
      if (mins) return this.propose(groups, mins, state);
      c.pending = 'time'; c.groups = groups;
      const label = groups.map(g => IC.GROUPS[g].name).join(' + ');
      return { msgs: [{ html: `<b>${label}</b> — great choice, ${name}! 💪<br>How much time do you have in the gym today?` }], chips: TIME_CHIPS };
    }
    if (wantsTraining && !groups.length){
      c.pending = null;
      const sug = IC.workout.suggestGroup(state);
      return { msgs: [{ html: `Ready when you are! What are we hitting today?<br><small style="color:var(--ink2)">My suggestion based on your history: <b>${IC.GROUPS[sug].name}</b></small>` }],
               chips: Object.keys(IC.GROUPS).map(g => `${IC.GROUPS[g].name}`) };
    }

    /* --- knowledge base --- */
    const hit = IC.KNOWLEDGE.find(k => k.k.some(w => t.includes(w)));
    if (hit) return { msgs: [{ html: hit.a.replace(/\n/g, '<br>') }], chips: ['Build me a session','More belly-fat tips','What should I eat?'] };

    if (/belly.*tip|tip.*belly|more tip/.test(t))
      return { msgs: [{ html: `🔥 <b>Belly-fat hint:</b><br>${IC.rand(IC.BELLY_TIPS)}` }], chips: ['Another tip','Burn belly fat 🔥','Build me a session'] };
    if (/another tip/.test(t))
      return { msgs: [{ html: `🔥 ${IC.rand(IC.BELLY_TIPS)}` }], chips: ['Another tip','Build me a session'] };

    /* --- greetings / small talk --- */
    if (/^(hi|hey|hello|yo|sup|good (morning|evening|afternoon))\b/.test(t))
      return { msgs: [{ html: `Hey ${name}! 👊 I'm your coach. Tell me what you want to train and how long you've got — I'll build the session, run the timers and call the shots. <br><br>Current goal: <b>${goal.icon} ${goal.name}</b>. ${goal.coach}` }], chips: HOME_CHIPS };

    if (/thank|thx|great|awesome|nice/.test(t))
      return { msgs: [{ html: `Anytime, ${name}. That belly fat should be worried. 😤 What's next?` }], chips: HOME_CHIPS };

    /* --- Claude API mode --- */
    if (state.settings.apiKey){
      try {
        const answer = await this.askClaude(raw, state);
        return { msgs: [{ html: answer.replace(/\n/g, '<br>') }], chips: ['Build me a session','Belly-fat tips 🔥'] };
      } catch (err){
        return { msgs: [{ html: `⚠️ Claude API error: <i>${(err && err.message) || err}</i><br>Falling back to my built-in brain — ask me about training, diet, belly fat, recovery… or tell me what to train!` }], chips: HOME_CHIPS };
      }
    }

    /* --- fallback --- */
    return { msgs: [{ html: `I'm your training coach, ${name} — I'm sharpest on workouts, belly fat, diet and recovery. Try one of these, or connect the Claude API in Settings ⚙ to unlock full open conversation.` }], chips: HOME_CHIPS };
  },

  /* build & present a plan */
  propose(groups, minutes, state, isRetry){
    const c = this.ctx;
    c.pending = 'plan'; c.groups = groups; c.minutes = minutes;
    const plan = IC.workout.buildSession(groups, minutes, state, c.seed);
    c.plan = plan;
    const name = state.profile.name || 'champ';
    const goal = IC.GOALS[state.profile.goal];
    const intro = isRetry
      ? IC.rand([`No problem — scrapped it. Fresh plan, same firepower: 🔄`,
                 `Fine, that one's gone. Try this angle instead:`,
                 `Coach never runs out of plans. Version ${c.seed + 1}:`])
      : IC.rand([`Here's what I'd run for <b>${plan.title}</b> in <b>${minutes} min</b>, tuned for ${goal.icon} <i>${goal.name}</i>:`,
                 `${name}, this is your <b>${minutes}-minute ${plan.title}</b> session — built around your gym's machines:`]);
    return { msgs: [{ html: intro, plan }], chips: [] };
  },

  /* ---------- Claude API (optional, key in Settings) ---------- */
  async askClaude(text, state){
    const p = state.profile;
    const eq = IC.EQUIPMENT.filter(e => state.equipment[e.id]).map(e => e.name).join(', ') || 'bodyweight only';
    const recent = state.sessions.slice(-5).map(s =>
      `${new Date(s.date).toLocaleDateString()}: ${s.title} (${Math.round(s.volume)} kg volume)`).join('; ') || 'none yet';
    const system = `You are IronCoach, an elite, motivating personal trainer inside a gym app. Keep answers under 150 words, warm but direct, with concrete numbers. The user's #1 goal is losing belly fat — weave in relevant hints when natural.
User: ${p.name}, ${p.sex}, age ${p.age}, ${p.weight} kg, ${p.height} cm. Goal: ${IC.GOALS[p.goal].name}. Level: ${IC.LEVELS[p.level].name}. Trains ${p.days}x/week, ~${p.sessionLen} min.
Available equipment: ${eq}.
Recent sessions: ${recent}.
The app itself builds workout plans and runs guided timers — if the user asks for a plan, tell them to name a muscle group and time so the app can build it.`;

    const history = (state.chat || []).slice(-10).map(m => ({ role: m.role === 'coach' ? 'assistant' : 'user', content: m.text || '…' }));
    history.push({ role: 'user', content: text });

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': state.settings.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({ model: state.settings.model || 'claude-haiku-4-5-20251001',
        max_tokens: 500, system, messages: history }),
    });
    if (!res.ok){
      const e = await res.json().catch(() => ({}));
      throw new Error((e.error && e.error.message) || `HTTP ${res.status}`);
    }
    const data = await res.json();
    return data.content.filter(b => b.type === 'text').map(b => b.text).join('\n');
  },
};
})();
