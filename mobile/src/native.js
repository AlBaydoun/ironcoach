import { App } from '@capacitor/app';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { KeepAwake } from '@capacitor-community/keep-awake';

const REST_ID = 900, REMIND_BASE = 100;
const quiet = p => p.catch(() => {});
const allDays = [0,1,2,3,4,5,6].map(d => ({ id: REMIND_BASE + d }));

async function allowed(){
  let p = await LocalNotifications.checkPermissions();
  if (p.display !== 'granted') p = await LocalNotifications.requestPermissions();
  return p.display === 'granted';
}

quiet(LocalNotifications.createChannel({ id:'rest', name:'Rest timer', importance:5, vibration:true }));
quiet(LocalNotifications.createChannel({ id:'remind', name:'Training reminders', importance:4, vibration:true }));

window.ICNative = {
  speak(text){ quiet(TextToSpeech.stop().catch(() => {}).then(() => TextToSpeech.speak({ text, lang:'en-US', rate:1.0 }))); },
  hush(){ quiet(TextToSpeech.stop()); },
  keepAwake(on){ quiet(on ? KeepAwake.keepAwake() : KeepAwake.allowSleep()); },
  async saveFile(name, data){
    const f = await Filesystem.writeFile({ path:name, data, directory:Directory.Cache, encoding:Encoding.UTF8 });
    await quiet(Share.share({ title:name, files:[f.uri], dialogTitle:'Save your IronCoach backup' }));
  },
  async setReminders(days, time, title, body){
    await quiet(LocalNotifications.cancel({ notifications: allDays }));
    if (!days.length) return true;
    if (!await allowed()) return false;
    const [hour, minute] = time.split(':').map(Number);
    await LocalNotifications.schedule({ notifications: days.map(d => ({
      id: REMIND_BASE + d, title, body, channelId:'remind',
      schedule: { on: { weekday: d + 1, hour, minute }, allowWhileIdle: true },
    })) });
    return true;
  },
  async restAlarm(sec, text){
    try {
      if ((await LocalNotifications.checkPermissions()).display !== 'granted') return;
      await LocalNotifications.schedule({ notifications: [{ id: REST_ID, title:'IronCoach', body:text,
        channelId:'rest', schedule:{ at:new Date(Date.now() + sec * 1000), allowWhileIdle:true } }] });
    } catch(e){}
  },
  clearRestAlarm(){
    quiet(LocalNotifications.cancel({ notifications:[{ id:REST_ID }] }));
    quiet(LocalNotifications.removeDeliveredNotifications({ notifications:[{ id:REST_ID, title:'', body:'' }] }));
  },
  askNotifications(){ return allowed().catch(() => false); },
};

App.addListener('backButton', () => { if (!window.IC?.app?.back()) App.minimizeApp(); });
