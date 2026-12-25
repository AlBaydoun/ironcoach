/* Drives the debug app on a connected device over the WebView debugger.
   node tests/device.mjs <adb> <serial> <screenshot dir> */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const [adb, serial, out] = process.argv.slice(2), A = (...a) => execFileSync(adb, ['-s', serial, ...a], { maxBuffer: 5e7 });
const sleep = ms => new Promise(r => setTimeout(r, ms));
A('shell', 'pm', 'clear', 'com.albaydoun.ironcoach');
A('shell', 'am', 'start', '-n', 'com.albaydoun.ironcoach/.MainActivity');
let ws, id = 0; const wait = {}, errors = [];
export async function connect(){
  for (let i = 0; i < 40; i++){ await sleep(500);
    try {
      const pid = A('shell', 'pidof', 'com.albaydoun.ironcoach').toString().trim();
      A('forward', 'tcp:9333', 'localabstract:webview_devtools_remote_' + pid);
      const t = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => x.url.includes('localhost'));
      if (!t) continue;
      ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); break;
    } catch(e){ if (i === 39) throw e; } }
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) wait[d.id]?.(d);
    if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map(a => a.value || a.description).join(' '));
    if (d.method === 'Page.javascriptDialogOpening') cmd('Page.handleJavaScriptDialog', { accept: true }); };
  await cmd('Runtime.enable'); await cmd('Page.enable');
}
const cmd = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const js = async e => { const r = await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.result.exceptionDetails) throw new Error(e.slice(0, 90) + ' → ' + r.result.exceptionDetails.exception.description); return r.result.result.value; };
const tap = s => js(`(()=>{const e=document.querySelector(${JSON.stringify(s)}); if(!e) throw new Error('missing'); e.click();})()`);
const shot = async n => { await sleep(1100); writeFileSync(`${out}/${n}.png`, A('exec-out', 'screencap', '-p')); };
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const overflow = async n => { const w = await js(`[...document.querySelectorAll('.screen.on *, #workout-overlay *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('.chips,.chips-row,svg')).map(e=>e.className||e.tagName).slice(0,4).join()`); ok(!w, n + ' fits the width ' + w); };

await connect(); await sleep(2500);
ok(await js('IC.platform.native'), 'native bridge is present');
await shot('01-onboarding');
await js(`document.querySelector('#ob-name').value='Al'`); for (let i = 0; i < 5; i++) await tap('#ob-next');
await sleep(2500); await shot('02-home'); await overflow('home');
await js(`document.querySelector('#screen-home').scrollTop=720`); await tap('[data-act=mission-add][data-v="500"]'); await tap('[data-act=mission-habit]'); await shot('03-mission');
ok(await js('IC.app.today().water') === 500, 'water logged');
await tap('[data-screen=coach]'); await js(`IC.app.sendChat('i want to train chest today, 45 minutes')`); await shot('04-coach'); await overflow('coach');
await tap('.plan-card [data-act=plan-swap]'); await shot('05-swap');
const before = await js('IC.app.state.chat.at(-1).plan.items[0].exId'); await tap('[data-pick]');
ok(before !== await js('IC.app.state.chat.at(-1).plan.items[0].exId'), 'plan exercise swapped');
await tap('[data-act=plan-accept]'); await sleep(600); await shot('06-warmup'); await overflow('warm-up');
for (let i = 0; i < 9 && await js('IC.workout.run.q[IC.workout.run.qi].type') !== 'work'; i++) await tap('[data-act=gd-skip]');
await sleep(1200); await shot('07-work'); await overflow('work');
await tap('[data-act=gd-skip]'); await js(`document.querySelector('#gd-w').value=40`); await tap('[data-act=gd-rpe][data-v=easy]'); await shot('08-rest'); await overflow('rest');
ok(await js('IC.workout.run.rec.items[0].sets[0].w===40 && IC.workout.run.plan.items[0].w===42.5'), 'weight edit kept and next set raised');
// kill mid-session and resume. WebView flushes localStorage to disk within ~2 s, so a kill inside that window can lose the last tap
await sleep(2500);
A('shell', 'am', 'force-stop', 'com.albaydoun.ironcoach'); ws.close(); A('shell', 'am', 'start', '-n', 'com.albaydoun.ironcoach/.MainActivity');
await connect(); await sleep(2500); await shot('09-resume'); await tap('[data-act=live-resume]');
ok(await js('IC.workout.run.rec.items[0].sets[0].w') === 40, 'session survives the app being killed');
await tap('[data-act=gd-pause]'); const t1 = await js('IC.workout.run.active'); await sleep(900); ok(await js('IC.workout.run.active') === t1, 'pause stops the clock'); await tap('[data-act=gd-pause]');
await tap('[data-act=gd-manual]'); await shot('10-manual'); await overflow('manual'); await tap('[data-act=gd-guided]');
const total = await js('IC.workout.run.plan.items.reduce((a,i)=>a+i.sets,0)');
for (let i = 0; i < 200 && !await js('!!IC.workout.run.over'); i++) await tap('[data-act=gd-skip]');
await shot('11-summary'); ok(await js('IC.app.state.sessions.at(-1).setCount') === total, `all ${total} sets saved`);
await tap('#sum-close');
// history so charts have content
await js(`(()=>{const s=IC.app.state, b=s.sessions[0]; for(let i=1;i<14;i++){const c=JSON.parse(JSON.stringify(b)); c.id+='-'+i; c.date-=i*3*864e5; c.items.forEach(x=>x.sets.forEach(y=>y.w=Math.max(0,y.w-i*1.25))); IC.workout.computeStats(c,s); s.sessions.unshift(c);} for(let i=6;i>=0;i--) s.body.unshift({date:Date.now()-i*7*864e5-1e6,weight:85+i*.6,waist:96+i*.8}); IC.app.go('progress')})()`);
await shot('12-progress'); await overflow('progress'); await js(`document.querySelector('#screen-progress').scrollTop=780`); await shot('13-progress2');
await tap('[data-screen=library]'); await sleep(500); await shot('14-library'); await overflow('library');
await tap('[data-ex=bench-press]'); await shot('15-exercise');
A('shell', 'input', 'keyevent', '4'); await sleep(500); ok(await js(`document.querySelector('#modal-root').hidden`), 'back button closes the sheet');
A('shell', 'input', 'keyevent', '4'); await sleep(500); ok(await js('IC.app.screen') === 'home', 'back button returns home');
await tap('[data-screen=gym]'); await shot('16-gym'); await overflow('gym'); await tap('#btn-settings'); await js(`document.querySelector('#screen-settings').scrollTop=620`); await shot('17-settings'); await overflow('settings');
A('shell', 'pm', 'grant', 'com.albaydoun.ironcoach', 'android.permission.POST_NOTIFICATIONS');
await js(`IC.app.state.settings.remind=true; IC.app.syncReminders()`); await sleep(600);
ok((A('shell', 'dumpsys', 'alarm').toString().match(/com\.albaydoun\.ironcoach/g) || []).length > 0, 'reminders are scheduled with Android');
await js(`IC.app.startWorkout(IC.workout.buildSession(['legs'],20,IC.app.state,1))`); await tap('[data-act=gd-skip]'); await tap('[data-act=gd-skip]');
ok(/KEEP_SCREEN_ON/.test(A('shell', 'dumpsys', 'window', 'windows').toString()), 'screen stays on during a workout');
await js('IC.workout.run.remain = 8'); A('shell', 'input', 'keyevent', '3'); await sleep(14000);
ok(/Rest is over/.test(A('shell', 'dumpsys', 'notification', '--noredact').toString()), 'rest-over notification arrives in the background');
A('shell', 'am', 'start', '-n', 'com.albaydoun.ironcoach/.MainActivity'); await sleep(1500);
ok(!await js(`navigator.serviceWorker && navigator.serviceWorker.controller`), 'no service worker inside the app');
await js('IC.workout.close()'); js(`IC.app.go('settings'); document.querySelector('[data-act=export]').click()`); await sleep(2500); await shot('18-export');
ok(!errors.length, 'no script errors ' + errors.join(' | ')); process.exit();
