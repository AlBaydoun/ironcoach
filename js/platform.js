/* ================================================================
   IRONCOACH PLATFORM — one API over the browser and the Android app.
   window.ICNative is only present inside the Android build.
   ================================================================ */
(function(){
const N = window.ICNative || null;
const VIBES = { start:[180], stop:[90,70,90], rest:[60], tick:[25], half:[50,60,50], win:[90,60,90,60,260], tap:[12] };
let wake = null, wantWake = false;

async function webWake(){
  try { if (navigator.wakeLock && wantWake && !wake){
    wake = await navigator.wakeLock.request('screen');
    wake.addEventListener('release', () => { wake = null; });
  } } catch(e){}
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && !N) webWake(); });

IC.platform = {
  native: !!N,
  speak(text){
    if (N) return N.speak(text);
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.03; u.lang = 'en-US';
      speechSynthesis.speak(u);
    } catch(e){}
  },
  hush(){ if (N) return N.hush(); try { speechSynthesis.cancel(); } catch(e){} },
  buzz(name){
    if (IC.app && IC.app.state.settings.haptics === false) return;
    if (navigator.vibrate && VIBES[name]) try { navigator.vibrate(VIBES[name]); } catch(e){}
  },
  keepAwake(on){
    wantWake = on;
    if (N) return N.keepAwake(on);
    if (on) webWake(); else if (wake){ wake.release().catch(()=>{}); wake = null; }
  },
  async saveFile(name, text){
    if (N) return N.saveFile(name, text);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type:'application/json' }));
    a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  /* days: 0=Sunday … 6=Saturday. Resolves false when notifications are refused. */
  async setReminders(days, time, title, body){
    return N ? N.setReminders(days, time, title, body) : false;
  },
  restAlarm(sec, text){ if (N) N.restAlarm(sec, text); },
  clearRestAlarm(){ if (N) N.clearRestAlarm(); },
};
})();
