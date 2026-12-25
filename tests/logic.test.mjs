/* node tests/logic.test.mjs — engine and coach checks without a browser */
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const el = () => new Proxy(function(){}, { get:(t,k)=> k===Symbol.toPrimitive ? ()=>'' : el(), set:()=>true, apply:()=>el() });
globalThis.window = globalThis; const store = {};
globalThis.localStorage = { getItem:k=>store[k]??null, setItem:(k,v)=>{store[k]=v}, removeItem:k=>{delete store[k]} };
globalThis.document = { getElementById:()=>null, addEventListener(){}, querySelector:()=>null, querySelectorAll:()=>[], createElementNS:el, hidden:false };
globalThis.addEventListener = () => {}; globalThis.requestAnimationFrame = () => 0; globalThis.cancelAnimationFrame = () => {};
for (const f of ['data','platform','anim','charts','coach','workout','app'])
  (0, eval)(readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8').replaceAll('window.IC = {}', 'globalThis.IC = {}'));
const App = IC.app, W = IC.workout;
const fresh = (goal='cut', preset='full', level=1) => {
  App.state = App.migrate({ v:2, profile:{ name:'T', sex:'male', age:30, height:178, weight:85, goal, level, days:3, sessionLen:45 },
    equipment:Object.fromEntries(IC.EQ_PRESETS[preset].map(i=>[i,true])), sessions:[], body:[], chat:[], custom:[] });
  IC.coach.reset(); return App.state; };
let n = 0; const test = async (name, f) => { try { await f(); n++; } catch(e){ console.log('FAIL', name, '\n  ', e.message); process.exitCode = 1; } };

await test('every exercise has a real animation and unique id', () => {
  for (const e of IC.EXERCISES) assert.ok(IC.ANIMS[e.anim], e.id);
  assert.equal(new Set(IC.EXERCISES.map(e=>e.id)).size, IC.EXERCISES.length); });
await test('plans: every goal × gym × group × length is non-empty and near its time', () => {
  for (const goal in IC.GOALS) for (const pre in IC.EQ_PRESETS) for (const g in IC.GROUPS) for (const m of [15,20,30,45,60,90]) for (const seed of [0,3]){
    const st = fresh(goal, pre), p = W.buildSession([g], m, st, seed), tag = [goal,pre,g,m].join('/');
    assert.ok(p.items.length, tag + ' empty');
    assert.ok(p.items.every(i => i.sets>0 && i.workSec>0 && i.rest>0 && i.w>=0), tag);
    assert.ok(p.items.every(i => IC.exById(i.exId).eq.every(q => st.equipment[q])), tag + ' unavailable equipment');
    if (m >= 45) assert.ok(p.estMin <= m + 5, `${tag} runs ${p.estMin}`); } });
await test('a guided session logs every set including the very last', () => {
  const st = fresh(); const p = W.buildSession(['chest'], 45, st, 0);
  const real = { r:W.renderGuided, f:W.finish }; let done = false; W.renderGuided = () => {}; W.finish = () => { done = true; };
  document.getElementById = () => ({ style:{}, set innerHTML(v){} });
  W.run = { plan:p, rec:{ items:p.items.map(W.newRec) }, state:st, guided:true, q:W.buildQueue(p), mIdx:0, active:0 };
  document.getElementById = () => null;
  for (let i=0; !done; i++) W.enterPhase(i);
  W.run.rec.items.forEach((r,i) => assert.equal(r.sets.length, p.items[i].sets));
  assert.ok(W.saved()); W.run = null; W.discard(); Object.assign(W, { renderGuided:real.r, finish:real.f }); });
const done = (exId, w, reps, rpe) => ({ id:'x'+Math.random(), date:Date.now(), title:'t', groups:['chest'], items:[{ exId, targetReps:10, targetSets:3, rpe, sets:[1,2,3].map(()=>({w,reps})) }] });
await test('progression follows reps and effort', () => {
  const ex = IC.exById('bench-press'), go = (r, e) => { const s = fresh(); s.sessions = [done('bench-press', 60, r, e)]; return W.suggestWeight(s, ex); };
  assert.equal(go(10), 62.5); assert.equal(go(10,'easy'), 65); assert.equal(go(10,'hard'), 60); assert.equal(go(7), 60); assert.equal(go(7,'hard'), 57.5); });
await test('beginner starting weights are sane', () => { const w = id => W.suggestWeight(fresh(), IC.exById(id));
  for (const id of ['dips-chest','pullup','bench-dip','hanging-knee-raise','push-up']) if (IC.exById(id)) assert.equal(w(id), 0, id);
  assert.equal(w('bench-press'), 20); assert.ok(w('ohp') >= 20); assert.ok(w('incline-db-press') <= 10); });
await test('pounds round to real plates and convert back', () => {
  const s = fresh(); s.settings.units='lb'; s.sessions=[done('bench-press', 60, 10)];
  const w = IC.units.show(W.suggestWeight(s, IC.exById('bench-press'))); assert.equal(w % 5, 0); assert.ok(w > 132);
  assert.ok(Math.abs(IC.units.read(135) - 61.23) < .01); });
await test('v1 saves migrate: lb to kg, null sets dropped, retired model replaced', () => {
  const s = App.migrate({ settings:{ units:'lb', model:'claude-sonnet-5' }, sessions:[{ items:[{ exId:'squat', sets:[null,{w:220.46226,reps:5}] }], volume:1000 }] });
  assert.ok(Math.abs(s.sessions[0].items[0].sets[0].w - 100) < .01); assert.equal(s.settings.model, 'claude-sonnet-5-6'); assert.equal(s.settings.voice, true); });
const ask = async (t, st) => { st.chat.push({ role:'user', text:t }); return IC.coach.handle(t, st); };
await test('coach intents', async () => {
  const st = fresh(); let r;
  r = await ask('How do I lose belly fat?', st); assert.ok(!r.msgs[0].plan && /deficit/i.test(r.msgs[0].html));
  r = await ask('What should I eat?', st); assert.ok(/plate rule/i.test(r.msgs[0].html));
  r = await ask('today i want to train chest or shoulders', st); assert.deepEqual(r.msgs[0].plan.groups, ['chest','shoulders']);
  r = await ask('chest today, 1.5 hours', st); assert.equal(r.msgs[0].plan.minutes, 90);
  const a = JSON.stringify(r.msgs[0].plan.items); r = await ask('no, another one', st); assert.notEqual(JSON.stringify(r.msgs[0].plan.items), a);
  r = await ask('Change the time', st); assert.ok(!r.msgs[0].plan); r = await ask('30', st); assert.equal(r.msgs[0].plan.minutes, 30);
  r = await ask("let's go", st); assert.equal(r.action, 'start');
  r = await ask('can you build me a leg session for half an hour?', st); assert.deepEqual([r.msgs[0].plan.groups[0], r.msgs[0].plan.minutes], ['legs',30]);
  r = await ask('my shoulder hurts when I press', st); assert.ok(/stop/i.test(r.msgs[0].html));
  r = await ask('warm up later', st); assert.ok(!r.msgs[0].plan);
  r = await ask('How am I doing?', st); assert.ok(r.msgs[0].html); });
await test('Claude request is valid and its reply is escaped', async () => {
  const st = fresh(); st.settings.apiKey = 'k'; st.chat = [{ role:'coach', text:'welcome' }]; let body;
  globalThis.fetch = async (u, o) => { body = JSON.parse(o.body); return { ok:true, json:async()=>({ stop_reason:'end_turn', content:[{type:'thinking'},{type:'text',text:'**Hi** <img src=x onerror=1>'}] }) }; };
  const r = await ask('Is oatmeal better than eggs?', st);
  assert.equal(body.messages[0].role, 'user'); assert.equal(body.messages.length, 1); assert.equal(body.model, 'claude-haiku-5-5');
  assert.ok(r.msgs[0].html.startsWith('<b>Hi</b> &lt;img')); });
await test('calorie target never drops to a crash diet', () => { const s = fresh('lose'); Object.assign(s.profile,{ sex:'female', weight:45, height:150, age:60 }); assert.ok(App.kcalTarget() >= 1200); });
console.log(n + ' passed'); process.exit();
