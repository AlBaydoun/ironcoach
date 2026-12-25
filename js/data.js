/* ================================================================
   IRONCOACH DATA — exercises, equipment, goals, coaching knowledge
   All content original. IC is the global app namespace.
   ================================================================ */
window.IC = {};

/* ---------- MUSCLE GROUPS (fixed identity colors, validated palette) ---------- */
IC.GROUPS = {
  chest:     { name:'Chest',      icon:'🫀', color:'#d95926', img:'g-chest.jpg' },
  back:      { name:'Back',       icon:'🦾', color:'#3987e5', img:'g-back.jpg' },
  shoulders: { name:'Shoulders',  icon:'🏔', color:'#c98500', img:'g-shoulders.jpg' },
  arms:      { name:'Arms',       icon:'💪', color:'#d55181', img:'g-arms.jpg' },
  legs:      { name:'Legs & Glutes', icon:'🦵', color:'#199e70', img:'g-legs.jpg' },
  core:      { name:'Core & Abs', icon:'🔥', color:'#9085e9', img:'g-core.jpg' },
  cardio:    { name:'Cardio',     icon:'❤', color:'#008300', img:'g-cardio.jpg' },
};

/* ---------- TRAINING GOALS ---------- */
IC.GOALS = {
  cut: {
    name:'Shred / Dry Out', icon:'🔥',
    desc:'Keep the muscle, strip the fat. High reps, short rests, heart rate up.',
    reps:[12,15], sets:3, rest:40, cardioMin:12, kcalAdj:-0.20, protein:2.0,
    coach:'We keep rests short and intensity high — your muscles stay, the fat goes.'
  },
  lose: {
    name:'Lose Weight', icon:'⚖️',
    desc:'Burn maximum calories per session. Circuits, big movements, steady cardio.',
    reps:[12,20], sets:3, rest:30, cardioMin:18, kcalAdj:-0.25, protein:1.8,
    coach:'Every session is a calorie furnace. Move fast, rest little, finish strong.'
  },
  recomp: {
    name:'Tone & Maintain', icon:'⚡',
    desc:'Build a little, burn a little. Balanced hypertrophy work.',
    reps:[8,12], sets:3, rest:75, cardioMin:8, kcalAdj:-0.10, protein:1.8,
    coach:'Balanced work: enough load to build, enough pace to stay lean.'
  },
  bulk: {
    name:'Gain Muscle', icon:'💪',
    desc:'Progressive overload, full rests, heavy compound lifts.',
    reps:[6,10], sets:4, rest:120, cardioMin:0, kcalAdj:0.10, protein:2.0,
    coach:'Heavy and controlled. Rest fully, then attack the next set.'
  },
  strength: {
    name:'Raw Strength', icon:'🛡',
    desc:'Low reps, long rests, maximum weight on the big lifts.',
    reps:[3,6], sets:5, rest:180, cardioMin:0, kcalAdj:0.05, protein:1.9,
    coach:'Strength lives in the big lifts. Long rests are part of the program.'
  },
};

/* ---------- EQUIPMENT CATALOG ---------- */
IC.EQUIPMENT = [
  { id:'barbell',      name:'Barbell & Plates',      icon:'🏋️' },
  { id:'dumbbells',    name:'Dumbbells',             icon:'🔩' },
  { id:'kettlebell',   name:'Kettlebells',           icon:'🫖' },
  { id:'ezbar',        name:'EZ-Curl Bar',           icon:'〰️' },
  { id:'flatbench',    name:'Flat Bench',            icon:'🛋' },
  { id:'inclinebench', name:'Incline Bench',         icon:'📐' },
  { id:'rack',         name:'Squat Rack',            icon:'🗼' },
  { id:'smith',        name:'Smith Machine',         icon:'🏗' },
  { id:'cable',        name:'Cable Station',         icon:'🪢' },
  { id:'crossover',    name:'Cable Crossover',       icon:'✂️' },
  { id:'latpulldown',  name:'Lat Pulldown',          icon:'⬇️' },
  { id:'seatedrow',    name:'Seated Row Machine',    icon:'🚣' },
  { id:'chestpress',   name:'Chest Press Machine',   icon:'🎛' },
  { id:'pecdeck',      name:'Pec Deck / Rear Fly',   icon:'🦋' },
  { id:'shoulderpress',name:'Shoulder Press Machine',icon:'🎚' },
  { id:'legpress',     name:'Leg Press',             icon:'🛞' },
  { id:'hacksquat',    name:'Hack Squat',            icon:'📏' },
  { id:'legext',       name:'Leg Extension',         icon:'🦿' },
  { id:'legcurl',      name:'Leg Curl',              icon:'🪝' },
  { id:'calfm',        name:'Calf Raise Machine',    icon:'🐐' },
  { id:'abmachine',    name:'Ab Crunch Machine',     icon:'🌀' },
  { id:'dipbar',       name:'Dip Station',           icon:'🥢' },
  { id:'pullupbar',    name:'Pull-Up Bar',           icon:'🚪' },
  { id:'preacher',     name:'Preacher Bench',        icon:'⛪' },
  { id:'tbar',         name:'T-Bar Row',             icon:'🚜' },
  { id:'treadmill',    name:'Treadmill',             icon:'🏃' },
  { id:'bike',         name:'Stationary Bike',       icon:'🚴' },
  { id:'elliptical',   name:'Elliptical',            icon:'🌊' },
  { id:'rower',        name:'Rowing Machine',        icon:'⛵' },
  { id:'stairs',       name:'Stair Climber',         icon:'🪜' },
  { id:'ropes',        name:'Battle Ropes',          icon:'🐍' },
  { id:'bands',        name:'Resistance Bands',      icon:'🎗' },
];

IC.EQ_PRESETS = {
  full: IC.EQUIPMENT.map(e => e.id),
  home: ['dumbbells','bands','pullupbar','flatbench','kettlebell'],
  none: [],
};

/* ---------- EXERCISE DATABASE ----------
   g:group  eq:required equipment (empty = bodyweight, always available)
   anim:animation id  cmp:compound  met:calorie intensity  lvl:1-3
---------------------------------------------------------------- */
IC.EXERCISES = [

/* ============ CHEST ============ */
{ id:'bench-press', n:'Barbell Bench Press', g:'chest', eq:['barbell','flatbench'], anim:'pressFlat', cmp:true, lvl:2, met:6,
  pm:['Pectoralis major'], sm:['Triceps','Front delts'],
  steps:['Lie on the bench, eyes under the bar, feet planted flat on the floor.','Grip slightly wider than shoulders, squeeze shoulder blades together, unrack.','Lower the bar to mid-chest in about 2 seconds, elbows at ~60° from your body.','Press the bar up and slightly back until arms lock out — exhale at the top.'],
  tip:'Keep your shoulder blades pinned back and down the entire set — your chest does the work, not your shoulders.',
  mistake:'Bouncing the bar off the chest. Touch it under control, then drive.' },

{ id:'incline-db-press', n:'Incline Dumbbell Press', g:'chest', eq:['dumbbells','inclinebench'], anim:'pressIncline', cmp:true, lvl:2, met:6,
  pm:['Upper chest'], sm:['Front delts','Triceps'],
  steps:['Set the bench to 30–45°. Sit with dumbbells on your thighs.','Kick them up one at a time as you lie back, palms facing forward.','Lower both dumbbells to the sides of your upper chest, elbows ~45°.','Press up and slightly inward until the dumbbells nearly touch overhead.'],
  tip:'The 30° angle targets your upper chest — the shelf that makes a chest look full in a shirt.',
  mistake:'Setting the bench too steep (60°+) turns this into a shoulder press.' },

{ id:'chest-press-machine', n:'Chest Press Machine', g:'chest', eq:['chestpress'], anim:'pressMachine', cmp:true, lvl:1, met:5,
  pm:['Pectoralis major'], sm:['Triceps','Front delts'],
  steps:['Adjust the seat so the handles line up with mid-chest.','Grab the handles, back flat against the pad, chest tall.','Press the handles forward until arms are almost straight — don\'t slam the lockout.','Return slowly over 2–3 seconds until you feel a stretch in the chest.'],
  tip:'Perfect first chest exercise — the machine controls the path so you can focus purely on squeezing the chest.',
  mistake:'Letting the weight stack crash down between reps. The slow return is half the exercise.' },

{ id:'pec-deck', n:'Pec Deck Fly', g:'chest', eq:['pecdeck'], anim:'flyMachine', cmp:false, lvl:1, met:4,
  pm:['Pectoralis major (inner)'], sm:['Front delts'],
  steps:['Set the seat so your elbows are at shoulder height on the pads.','Start with arms open, feeling a stretch across your chest.','Squeeze the pads together in front of you — imagine hugging a barrel.','Hold the squeeze 1 second, then open slowly back to the stretch.'],
  tip:'This isolates the chest completely — chase the squeeze, not the weight.',
  mistake:'Opening too far back. Stop where you feel a stretch, not pain in the shoulder.' },

{ id:'cable-crossover', n:'Cable Crossover', g:'chest', eq:['crossover'], anim:'crossover', cmp:false, lvl:2, met:4,
  pm:['Chest (inner & lower)'], sm:['Front delts'],
  steps:['Set both pulleys above shoulder height, take a handle in each hand.','Step forward into a staggered stance, slight lean, arms wide.','Pull both handles down and together in a hugging arc until hands meet.','Squeeze 1 second, then let your arms open back slowly.'],
  tip:'Cross your hands slightly at the bottom on alternate reps to hit the inner chest line.',
  mistake:'Turning it into a press by bending the elbows — keep a fixed, slight bend.' },

{ id:'db-fly', n:'Dumbbell Fly', g:'chest', eq:['dumbbells','flatbench'], anim:'flyFlat', cmp:false, lvl:2, met:4,
  pm:['Pectoralis major'], sm:['Front delts'],
  steps:['Lie flat with a light dumbbell in each hand above your chest, palms facing.','Keep a slight, fixed elbow bend for the whole set.','Open your arms wide in an arc until you feel a deep chest stretch.','Bring them back together on the same arc, like hugging a tree.'],
  tip:'Go lighter than you think — flys punish ego lifting and reward the stretch.',
  mistake:'Bending and extending the elbows turns it into a weak press.' },

{ id:'pushup', n:'Push-Up', g:'chest', eq:[], anim:'pushup', cmp:true, lvl:1, met:6,
  pm:['Chest'], sm:['Triceps','Front delts','Core'],
  steps:['Hands slightly wider than shoulders, body in one straight line.','Brace your abs and squeeze your glutes — no sagging hips.','Lower your chest to just above the floor, elbows ~45° from your body.','Push the floor away until your arms are straight.'],
  tip:'A push-up is a moving plank — the belly tension you hold here is direct core work.',
  mistake:'Flaring elbows out to 90° — that grinds the shoulders.' },

{ id:'dips-chest', n:'Chest Dips', g:'chest', eq:['dipbar'], anim:'dip', cmp:true, lvl:3, met:7,
  pm:['Lower chest'], sm:['Triceps','Front delts'],
  steps:['Grip the bars, jump up to straight arms, cross your ankles behind you.','Lean your torso forward ~30° — that shifts the work to your chest.','Lower until your upper arms are parallel to the floor.','Press back up without locking the elbows harshly.'],
  tip:'The forward lean is everything: upright = triceps, leaning = chest.',
  mistake:'Dropping too deep too soon. Build depth over weeks.' },

/* ============ BACK ============ */
{ id:'lat-pulldown', n:'Lat Pulldown', g:'back', eq:['latpulldown'], anim:'pulldown', cmp:true, lvl:1, met:5,
  pm:['Lats'], sm:['Biceps','Rear delts'],
  steps:['Grip the bar wider than shoulders, sit with thighs locked under the pads.','Lean back ~15°, chest proud.','Pull the bar to the top of your chest, driving your elbows down and back.','Control the bar all the way up until your arms are long and lats stretch.'],
  tip:'Think "elbows into your back pockets" — pull with the elbows, not the hands.',
  mistake:'Yanking the bar behind the neck or swinging the torso for momentum.' },

{ id:'pullup', n:'Pull-Up', g:'back', eq:['pullupbar'], anim:'pullup', cmp:true, lvl:3, met:8,
  pm:['Lats'], sm:['Biceps','Core','Rear delts'],
  steps:['Hang from the bar, hands just wider than shoulders, palms away.','Squeeze your shoulder blades down first — start the pull from the back.','Drive your chin over the bar, chest reaching toward it.','Lower yourself in 2–3 seconds to a full hang.'],
  tip:'Can\'t do one yet? Do slow negatives: jump up, lower down in 5 seconds. They build pull-ups fast.',
  mistake:'Kipping and half reps. One clean rep beats five swings.' },

{ id:'seated-row', n:'Seated Cable Row', g:'back', eq:['seatedrow'], anim:'rowSeated', cmp:true, lvl:1, met:5,
  pm:['Mid-back','Lats'], sm:['Biceps','Rear delts'],
  steps:['Sit tall, feet braced, knees slightly bent, grab the handle.','Start with arms long and shoulders stretched forward.','Pull the handle to your lower ribs, squeezing the shoulder blades together.','Let the weight pull your arms back out slowly — keep the torso upright.'],
  tip:'Finish every rep by pinching an imaginary pencil between your shoulder blades.',
  mistake:'Rocking back and forth like a rowing boat — the torso stays still.' },

{ id:'bent-row', n:'Barbell Bent-Over Row', g:'back', eq:['barbell'], anim:'rowBent', cmp:true, lvl:3, met:6,
  pm:['Lats','Mid-back'], sm:['Biceps','Lower back','Rear delts'],
  steps:['Hinge at the hips to ~45°, back flat, bar hanging at arm\'s length.','Brace your core hard — your torso is a table.','Row the bar to your lower ribs, elbows sweeping back.','Lower under control without letting your back round.'],
  tip:'The flat-back hinge position doubles as core training — brace like you\'re about to be punched in the stomach.',
  mistake:'Standing up as you pull. The hip angle should not change.' },

{ id:'db-row', n:'One-Arm Dumbbell Row', g:'back', eq:['dumbbells','flatbench'], anim:'rowBent', cmp:true, lvl:1, met:5,
  pm:['Lats'], sm:['Biceps','Rear delts'],
  steps:['Put your left knee and left hand on the bench, right foot on the floor.','Back flat, dumbbell hanging in the right hand.','Pull the dumbbell to your hip — elbow close to the body.','Lower slowly to a full stretch. Finish the set, then switch sides.'],
  tip:'Pull to the hip, not the shoulder — that\'s what lights up the lat.',
  mistake:'Rotating the torso open to lift more. Stay square to the floor.' },

{ id:'tbar-row', n:'T-Bar Row', g:'back', eq:['tbar'], anim:'rowBent', cmp:true, lvl:2, met:6,
  pm:['Mid-back','Lats'], sm:['Biceps','Lower back'],
  steps:['Straddle the bar, hinge to ~45°, grab the handles.','Chest up, back flat, core braced.','Pull the weight to your chest, squeezing the blades together at the top.','Lower in 2 seconds until arms are fully long.'],
  tip:'The chest-supported version (if your gym has it) removes lower-back fatigue entirely.',
  mistake:'Jerking the weight with the hips. Slow reps build the back thickness.' },

{ id:'straight-arm-pulldown', n:'Straight-Arm Pulldown', g:'back', eq:['cable'], anim:'pullover', cmp:false, lvl:1, met:4,
  pm:['Lats'], sm:['Triceps (long head)','Core'],
  steps:['Face a high cable, grab the bar with straight arms at shoulder height.','Hinge slightly forward, core tight.','Sweep the bar down to your thighs in a wide arc, arms staying long.','Let it rise back up slowly until you feel a deep lat stretch.'],
  tip:'The one back exercise where you feel the lats with zero biceps interference — great mind-muscle builder.',
  mistake:'Bending the elbows and turning it into a pushdown.' },

{ id:'deadlift', n:'Deadlift', g:'back', eq:['barbell'], anim:'deadlift', cmp:true, lvl:3, met:8,
  pm:['Entire posterior chain'], sm:['Glutes','Hamstrings','Traps','Core','Grip'],
  steps:['Bar over mid-foot, shins close. Hinge down and grip just outside your legs.','Flatten your back, chest up, pull the slack out of the bar.','Drive the floor away with your legs — bar drags up your shins.','Lock out tall with squeezed glutes, then lower with a controlled hinge.'],
  tip:'The biggest calorie-burner in the gym — one lift that trains your whole backside and torches energy.',
  mistake:'Rounding the lower back. If it rounds, the weight is too heavy. Period.' },

{ id:'back-extension', n:'Back Extension', g:'back', eq:[], anim:'backext', cmp:false, lvl:1, met:4,
  pm:['Lower back'], sm:['Glutes','Hamstrings'],
  steps:['Lie face down (on the floor or a 45° bench), hands at your temples.','Squeeze your glutes and lift your chest up smoothly.','Pause 1 second at the top — no jerking.','Lower back down with control and repeat.'],
  tip:'A strong lower back protects every other lift you do — never skip it.',
  mistake:'Hyperextending violently at the top. Lift to a straight line, not beyond.' },

/* ============ SHOULDERS ============ */
{ id:'ohp', n:'Overhead Barbell Press', g:'shoulders', eq:['barbell','rack'], anim:'ohp', cmp:true, lvl:3, met:6,
  pm:['Front & side delts'], sm:['Triceps','Upper chest','Core'],
  steps:['Bar at collarbone height, grip just outside shoulders, elbows under the bar.','Squeeze glutes and abs — your body is a pillar.','Press the bar straight up, moving your head back slightly to clear the chin.','Lock out overhead with biceps by your ears, then lower to the collarbone.'],
  tip:'Standing pressing braces your entire midsection — it is secretly a core exercise too.',
  mistake:'Leaning way back and turning it into an incline press — that hurts the lower back.' },

{ id:'db-shoulder-press', n:'Seated Dumbbell Shoulder Press', g:'shoulders', eq:['dumbbells','inclinebench'], anim:'ohp', cmp:true, lvl:2, met:5,
  pm:['Delts'], sm:['Triceps'],
  steps:['Bench upright, dumbbells at shoulder height, palms forward.','Back against the pad, feet planted.','Press both dumbbells up until they nearly touch overhead.','Lower in 2 seconds until they reach ear height.'],
  tip:'Stopping at ear height on the way down keeps constant tension on the delts.',
  mistake:'Arching off the backrest — keep your lower back against the pad.' },

{ id:'machine-shoulder-press', n:'Machine Shoulder Press', g:'shoulders', eq:['shoulderpress'], anim:'ohp', cmp:true, lvl:1, met:5,
  pm:['Delts'], sm:['Triceps'],
  steps:['Adjust the seat so the handles start at shoulder height.','Grip the handles, back flat against the pad.','Press up smoothly to almost-straight arms.','Lower with a 2-second count back to the start.'],
  tip:'Great for pushing close to failure safely — no balance needed, just effort.',
  mistake:'Half reps at the top. Full range grows full shoulders.' },

{ id:'lateral-raise', n:'Dumbbell Lateral Raise', g:'shoulders', eq:['dumbbells'], anim:'latraise', cmp:false, lvl:1, met:4,
  pm:['Side delts'], sm:['Traps'],
  steps:['Stand tall, light dumbbells at your sides, slight elbow bend.','Raise both arms out to the sides, leading with the elbows.','Stop at shoulder height — like pouring two jugs of water.','Lower in 2–3 slow seconds. The way down builds the shoulder.'],
  tip:'Side delts are what make shoulders look wide. Light weight, perfect form, lots of quality reps.',
  mistake:'Swinging heavy dumbbells with the hips. Nobody is impressed and nothing grows.' },

{ id:'cable-lateral', n:'Cable Lateral Raise', g:'shoulders', eq:['cable'], anim:'latraise', cmp:false, lvl:2, met:4,
  pm:['Side delts'], sm:[],
  steps:['Set the pulley to the lowest point, stand side-on, handle in the far hand.','Let the cable pull your arm across your body for a stretch.','Raise the arm out to shoulder height in a wide arc.','Lower slowly, fighting the cable the whole way.'],
  tip:'Unlike dumbbells, the cable keeps tension at the bottom — the hardest part of the rep is where dumbbells are easiest.',
  mistake:'Standing too upright and shrugging — tilt slightly away from the stack.' },

{ id:'front-raise', n:'Front Raise', g:'shoulders', eq:['dumbbells'], anim:'frontraise', cmp:false, lvl:1, met:3,
  pm:['Front delts'], sm:['Upper chest'],
  steps:['Stand with dumbbells resting on your thighs, palms down.','Raise one (or both) straight in front to eye height.','Pause briefly — no swing at the top.','Lower with control and repeat.'],
  tip:'If you press a lot, go easy on volume here — front delts get plenty of work already.',
  mistake:'Rocking the torso back to heave the weight up.' },

{ id:'rear-delt-fly', n:'Reverse Pec Deck / Rear Delt Fly', g:'shoulders', eq:['pecdeck'], anim:'rearfly', cmp:false, lvl:1, met:4,
  pm:['Rear delts'], sm:['Mid-back'],
  steps:['Sit facing the pad, handles in front at shoulder height.','Arms long with a soft elbow bend.','Sweep the handles out and back as far as your shoulder blades allow.','Return slowly — don\'t let the stack touch down between reps.'],
  tip:'Rear delts fix the hunched "desk posture" look and complete a 3-D shoulder.',
  mistake:'Using the traps by shrugging. Keep the shoulders down, sweep wide.' },

{ id:'shrug', n:'Dumbbell Shrug', g:'shoulders', eq:['dumbbells'], anim:'shrug', cmp:false, lvl:1, met:3,
  pm:['Traps'], sm:['Grip'],
  steps:['Stand tall with heavy dumbbells at your sides.','Shrug your shoulders straight up toward your ears.','Squeeze hard for 1 second at the top.','Lower all the way down to a full stretch.'],
  tip:'Straight up and down — like an elevator, not a merry-go-round.',
  mistake:'Rolling the shoulders in circles. It does nothing and irritates the joint.' },

/* ============ ARMS ============ */
{ id:'bb-curl', n:'Barbell Curl', g:'arms', eq:['barbell'], anim:'curl', cmp:false, lvl:1, met:4,
  pm:['Biceps'], sm:['Forearms'],
  steps:['Stand tall, shoulder-width grip, bar resting on your thighs.','Pin your elbows to your sides — they are the hinge and they do not move.','Curl the bar to shoulder height, squeezing the biceps.','Lower in 2–3 seconds to fully straight arms.'],
  tip:'Full straight arms at the bottom of every rep — half reps build half biceps.',
  mistake:'Swinging the hips and letting the elbows drift forward.' },

{ id:'db-curl', n:'Alternating Dumbbell Curl', g:'arms', eq:['dumbbells'], anim:'curl', cmp:false, lvl:1, met:4,
  pm:['Biceps'], sm:['Forearms'],
  steps:['Dumbbells at your sides, palms facing your body.','Curl one dumbbell, rotating the palm up as it rises (supination).','Squeeze at the top, lower slowly.','Alternate arms with strict form.'],
  tip:'The rotation (palm turning up) is what fully activates the biceps — it\'s a twist, not just a lift.',
  mistake:'Racing through alternating reps — each arm should work slowly.' },

{ id:'hammer-curl', n:'Hammer Curl', g:'arms', eq:['dumbbells'], anim:'curl', cmp:false, lvl:1, met:4,
  pm:['Brachialis','Biceps'], sm:['Forearms'],
  steps:['Hold dumbbells with palms facing each other, like holding hammers.','Elbows pinned, curl both dumbbells to shoulder height.','Keep the neutral grip the whole way.','Lower under control to straight arms.'],
  tip:'Hammers thicken the arm from the side view and build serious forearms.',
  mistake:'Leaning back as fatigue hits — brace the core, strict reps.' },

{ id:'preacher-curl', n:'Preacher Curl', g:'arms', eq:['preacher','ezbar'], anim:'preacher', cmp:false, lvl:2, met:3,
  pm:['Biceps (lower)'], sm:['Forearms'],
  steps:['Sit with your armpits snug over the top of the pad, EZ-bar in hand.','Start from almost fully straight arms.','Curl the bar up until forearms are vertical.','Lower slowly — the stretch at the bottom is the growth zone.'],
  tip:'The pad makes cheating impossible — this is the honesty machine for biceps.',
  mistake:'Bouncing out of the bottom stretch. That\'s how elbows get hurt.' },

{ id:'cable-curl', n:'Cable Curl', g:'arms', eq:['cable'], anim:'curl', cmp:false, lvl:1, met:3,
  pm:['Biceps'], sm:['Forearms'],
  steps:['Attach a straight bar to a low pulley, grip shoulder-width.','Stand a step back so there\'s tension at the bottom.','Curl to shoulder height, elbows pinned.','Lower slowly against the constant pull of the cable.'],
  tip:'Cables keep tension even at the bottom — perfect finisher after dumbbell work.',
  mistake:'Stepping too close to the stack and losing bottom tension.' },

{ id:'pushdown', n:'Triceps Rope Pushdown', g:'arms', eq:['cable'], anim:'pushdown', cmp:false, lvl:1, met:4,
  pm:['Triceps'], sm:[],
  steps:['Face a high pulley with a rope attachment, elbows pinned to your sides.','Start with forearms just above parallel.','Push the rope down and apart until your arms are straight.','Let it rise slowly to the start — elbows never leave your sides.'],
  tip:'Spread the rope ends apart at the bottom to hit the outer triceps head.',
  mistake:'Leaning over the cable and pressing with bodyweight.' },

{ id:'skull-crusher', n:'Skull Crusher (Lying Triceps Extension)', g:'arms', eq:['ezbar','flatbench'], anim:'skull', cmp:false, lvl:2, met:4,
  pm:['Triceps (long head)'], sm:[],
  steps:['Lie on a bench holding an EZ-bar above your chest.','Keep upper arms vertical and still — only the elbows bend.','Lower the bar toward your forehead in 2–3 seconds.','Extend back up to straight arms, squeezing the triceps.'],
  tip:'Lower the bar slightly behind your head for a deeper stretch and safer path.',
  mistake:'Letting the elbows flare wide — keep them tracking straight up.' },

{ id:'overhead-extension', n:'Overhead Dumbbell Extension', g:'arms', eq:['dumbbells'], anim:'ohext', cmp:false, lvl:1, met:4,
  pm:['Triceps (long head)'], sm:['Core'],
  steps:['Hold one dumbbell with both hands, press it overhead.','Keep elbows close to your ears.','Lower the dumbbell behind your head until you feel a deep stretch.','Extend back to straight arms without moving the upper arms.'],
  tip:'The long head of the triceps is the biggest part of your arm — this stretch position is where it grows.',
  mistake:'Flaring the elbows out wide like wings.' },

{ id:'close-grip-bench', n:'Close-Grip Bench Press', g:'arms', eq:['barbell','flatbench'], anim:'pressFlat', cmp:true, lvl:2, met:5,
  pm:['Triceps'], sm:['Chest','Front delts'],
  steps:['Lie on the bench, grip the bar at shoulder width (not narrower).','Lower the bar to your lower chest, elbows tucked close.','Keep forearms vertical throughout.','Press up powerfully, focusing on the triceps doing the push.'],
  tip:'The best mass-builder for triceps — heavy pressing with the elbows tucked.',
  mistake:'Gripping too narrow — that strains the wrists, not the triceps.' },

{ id:'bench-dip', n:'Bench Dips', g:'arms', eq:['flatbench'], anim:'benchdip', cmp:false, lvl:1, met:5,
  pm:['Triceps'], sm:['Front delts','Chest'],
  steps:['Sit on the bench edge, hands beside your hips, fingers forward.','Walk your feet out and slide your hips off the bench.','Bend the elbows to lower your hips toward the floor.','Press back up to straight arms — keep hips close to the bench.'],
  tip:'Feet further away = harder. Elevate them on a second bench when you\'re ready.',
  mistake:'Drifting away from the bench — that strains the front of the shoulder.' },

/* ============ LEGS ============ */
{ id:'squat', n:'Barbell Back Squat', g:'legs', eq:['barbell','rack'], anim:'squat', cmp:true, lvl:3, met:8,
  pm:['Quads','Glutes'], sm:['Hamstrings','Core','Lower back'],
  steps:['Bar on your upper traps, feet shoulder-width, toes slightly out.','Big breath, brace your core like a corset.','Sit down and back until thighs reach at least parallel.','Drive the floor apart and stand tall. Exhale at the top.'],
  tip:'The king of exercises — nothing burns more calories per rep or builds more total muscle.',
  mistake:'Knees caving inward on the way up. Push them out over your toes.' },

{ id:'leg-press', n:'Leg Press', g:'legs', eq:['legpress'], anim:'legpress', cmp:true, lvl:1, met:6,
  pm:['Quads','Glutes'], sm:['Hamstrings'],
  steps:['Sit in the machine, feet shoulder-width on the middle of the platform.','Release the safeties, lower the platform until knees reach ~90°.','Keep your lower back glued to the pad the whole time.','Press through your whole foot to just short of locked knees.'],
  tip:'Feet high on the platform = more glutes and hamstrings; feet low = more quads.',
  mistake:'Going so deep your hips curl off the pad — that\'s how backs get tweaked.' },

{ id:'hack-squat', n:'Hack Squat', g:'legs', eq:['hacksquat'], anim:'legpress', cmp:true, lvl:2, met:7,
  pm:['Quads'], sm:['Glutes'],
  steps:['Shoulders under the pads, feet shoulder-width on the platform.','Release the handles and lower under control.','Descend until thighs are at least parallel to the platform.','Drive up through mid-foot without locking the knees hard.'],
  tip:'All the quad growth of a squat with the balance handled by the machine — push hard here.',
  mistake:'Short bouncy reps at the top. Deep and controlled wins.' },

{ id:'leg-extension', n:'Leg Extension', g:'legs', eq:['legext'], anim:'legext', cmp:false, lvl:1, met:4,
  pm:['Quads'], sm:[],
  steps:['Adjust the pad to sit on your shins just above the ankles.','Sit back fully, grip the handles.','Extend both legs to straight, squeezing the quads hard at the top.','Lower in 2–3 seconds — don\'t let the stack slam.'],
  tip:'Pause 1 full second at the top of each rep — that squeeze is the entire point.',
  mistake:'Kicking the weight up with momentum and dropping it down.' },

{ id:'leg-curl', n:'Lying Leg Curl', g:'legs', eq:['legcurl'], anim:'legcurl', cmp:false, lvl:1, met:4,
  pm:['Hamstrings'], sm:['Calves'],
  steps:['Lie face down, pad against your lower calves.','Hips pressed into the bench — they stay down.','Curl your heels toward your glutes.','Lower slowly to almost-straight legs.'],
  tip:'Hamstrings are half your leg — training them balances the knee and prevents injuries.',
  mistake:'Lifting the hips off the pad to cheat the weight up.' },

{ id:'rdl', n:'Romanian Deadlift', g:'legs', eq:['barbell'], anim:'deadlift', cmp:true, lvl:2, met:6,
  pm:['Hamstrings','Glutes'], sm:['Lower back','Grip'],
  steps:['Hold the bar at your thighs, feet hip-width, soft knees.','Push your hips straight back — the bar slides down your legs.','Stop when you feel a strong hamstring stretch (usually mid-shin).','Drive your hips forward to stand tall, squeezing the glutes.'],
  tip:'It\'s a hip hinge, not a squat — knees stay softly bent, hips do all the travel.',
  mistake:'Rounding the back to go lower. Depth comes from hamstring flexibility.' },

{ id:'lunge', n:'Walking Lunge', g:'legs', eq:['dumbbells'], anim:'lunge', cmp:true, lvl:2, met:7,
  pm:['Quads','Glutes'], sm:['Hamstrings','Core','Balance'],
  steps:['Stand tall with a dumbbell in each hand.','Step forward and lower until both knees are at ~90°.','Back knee hovers just above the floor.','Push through the front heel to step through into the next lunge.'],
  tip:'One of the best fat-burning leg moves — big muscles, constant movement, high heart rate.',
  mistake:'Letting the front knee dive inward or the torso slump forward.' },

{ id:'goblet-squat', n:'Goblet Squat', g:'legs', eq:['dumbbells'], anim:'squat', cmp:true, lvl:1, met:6,
  pm:['Quads','Glutes'], sm:['Core'],
  steps:['Hold one dumbbell vertically against your chest like a goblet.','Feet shoulder-width, toes slightly out.','Squat down between your knees, elbows tracking inside them.','Stand tall, squeezing the glutes at the top.'],
  tip:'The safest way to learn perfect squat depth — the front weight balances you naturally.',
  mistake:'Letting the dumbbell drift away from the chest.' },

{ id:'calf-raise', n:'Standing Calf Raise', g:'legs', eq:['calfm'], anim:'calf', cmp:false, lvl:1, met:3,
  pm:['Calves'], sm:[],
  steps:['Shoulders under the pads, balls of your feet on the edge of the step.','Lower your heels for a deep 2-second stretch.','Drive up onto your tiptoes as high as possible.','Hold the top 1 second. No bouncing.'],
  tip:'Calves respond to the deep stretch and the pause — rushing turns this into an ankle bounce.',
  mistake:'Fast half-reps. Slow full range or nothing.' },

{ id:'hip-thrust', n:'Barbell Hip Thrust', g:'legs', eq:['barbell','flatbench'], anim:'hipthrust', cmp:true, lvl:2, met:6,
  pm:['Glutes'], sm:['Hamstrings','Core'],
  steps:['Upper back on a bench, barbell (with a pad) across your hips.','Feet planted hip-width, shins vertical at the top.','Drive your hips up until your body is a flat table, chin tucked.','Squeeze the glutes 2 seconds at the top, lower with control.'],
  tip:'The single best glute builder there is — strong glutes also flatten the look of your lower belly by fixing pelvic tilt.',
  mistake:'Arching the lower back at the top instead of squeezing the glutes.' },

{ id:'smith-squat', n:'Smith Machine Squat', g:'legs', eq:['smith'], anim:'squat', cmp:true, lvl:1, met:6,
  pm:['Quads','Glutes'], sm:['Hamstrings'],
  steps:['Bar on your upper traps, feet slightly in front of the bar line.','Unhook the bar with a twist of the wrists.','Squat to parallel, letting the rail guide the path.','Drive up and re-hook safely at the end of the set.'],
  tip:'Feet slightly forward lets you sit back safely — the machine holds your balance.',
  mistake:'Placing the feet directly under the bar — that grinds the knees.' },

/* ============ CORE & ABS ============ */
{ id:'plank', n:'Plank', g:'core', eq:[], anim:'plank', cmp:false, lvl:1, met:4, time:true,
  pm:['Deep core','Abs'], sm:['Shoulders','Glutes'],
  steps:['Forearms on the floor, elbows under shoulders, body in one line.','Squeeze your glutes and pull your belly button toward your spine.','Breathe steadily — don\'t hold your breath.','Hold the line. The moment your hips sag, the set is over.'],
  tip:'The plank trains the muscle that acts like a natural corset around your waist — key for a flat belly.',
  mistake:'Hips too high (resting) or sagging low (hurting the back).' },

{ id:'crunch', n:'Crunch', g:'core', eq:[], anim:'crunch', cmp:false, lvl:1, met:4,
  pm:['Upper abs'], sm:[],
  steps:['Lie on your back, knees bent, hands lightly at your temples.','Press your lower back into the floor.','Curl your ribs toward your hips — shoulder blades just leave the floor.','Exhale hard at the top, lower slowly.'],
  tip:'Exhale ALL your air at the top — that contracts the deepest ab layer, the one that pulls the belly in.',
  mistake:'Yanking the neck with the hands. The abs lift you, not the arms.' },

{ id:'hanging-knee-raise', n:'Hanging Knee Raise', g:'core', eq:['pullupbar'], anim:'kneeraise', cmp:false, lvl:2, met:5,
  pm:['Lower abs','Hip flexors'], sm:['Grip','Lats'],
  steps:['Hang from the bar with straight arms.','Tilt your pelvis back slightly — this activates the lower abs.','Raise your knees to chest height in a curling motion.','Lower slowly without swinging.'],
  tip:'The lower-ab region — right where belly fat sits last — works hardest in hanging raises. A cornerstone move for your goal.',
  mistake:'Swinging like a pendulum. Slow reps, zero momentum.' },

{ id:'cable-crunch', n:'Cable Crunch', g:'core', eq:['cable'], anim:'cablecrunch', cmp:false, lvl:2, met:4,
  pm:['Abs (weighted)'], sm:[],
  steps:['Kneel below a high pulley holding a rope at your temples.','Hips stay still — they are locked in place.','Crunch your ribs down toward your pelvis, rounding the spine.','Return slowly until the abs are fully stretched.'],
  tip:'Abs are a muscle: to make them show, they need weighted work plus the fat-loss deficit — this is the weighted half.',
  mistake:'Bowing with the hips instead of curling the spine.' },

{ id:'russian-twist', n:'Russian Twist', g:'core', eq:[], anim:'twist', cmp:false, lvl:1, met:5,
  pm:['Obliques'], sm:['Abs','Hip flexors'],
  steps:['Sit on the floor, knees bent, lean back to ~45°.','Clasp your hands (or hold a weight) in front of your chest.','Rotate your torso to touch the floor beside your hip.','Rotate to the other side. That\'s one rep.'],
  tip:'Obliques frame the waist — training them tightens the sides of your belly.',
  mistake:'Only swinging the arms. The shoulders and ribs must rotate.' },

{ id:'ab-machine', n:'Ab Crunch Machine', g:'core', eq:['abmachine'], anim:'cablecrunch', cmp:false, lvl:1, met:4,
  pm:['Abs'], sm:[],
  steps:['Set the seat so the pads sit on your upper chest.','Grip the handles, feet hooked under the rollers.','Crunch forward, pulling ribs toward hips.','Return slowly — keep tension, don\'t let the stack rest.'],
  tip:'Progressively add weight here week by week like any other lift — abs grow with overload.',
  mistake:'Pulling with the arms instead of curling with the abs.' },

{ id:'bicycle-crunch', n:'Bicycle Crunch', g:'core', eq:[], anim:'bicycle', cmp:false, lvl:1, met:6,
  pm:['Abs','Obliques'], sm:['Hip flexors'],
  steps:['Lie on your back, hands at temples, legs raised, knees bent.','Bring your right elbow toward your left knee while extending the right leg.','Switch sides in a smooth pedaling rhythm.','Keep your shoulder blades off the floor the whole set.'],
  tip:'One of the highest ab-activation moves ever measured — and it doubles as cardio when done fast.',
  mistake:'Flapping the elbows. Rotate the torso, elbow to knee.' },

{ id:'mountain-climber', n:'Mountain Climbers', g:'core', eq:[], anim:'climber', cmp:true, lvl:1, met:8, time:true,
  pm:['Core'], sm:['Shoulders','Legs','Heart & lungs'],
  steps:['Start in a push-up position, body straight.','Drive one knee toward your chest.','Switch legs explosively, like running horizontally.','Keep hips low and core braced throughout.'],
  tip:'Core + cardio in one — this is a belly-fat double hit and a perfect finisher.',
  mistake:'Bouncing the hips up and down. Stay flat like a plank.' },

{ id:'leg-raise', n:'Lying Leg Raise', g:'core', eq:[], anim:'legraise', cmp:false, lvl:1, met:4,
  pm:['Lower abs'], sm:['Hip flexors'],
  steps:['Lie flat, hands under your hips for support.','Keep legs straight (or slightly bent) and raise them to vertical.','Lower them slowly toward the floor.','Stop just above the floor — don\'t let your lower back arch.'],
  tip:'The slow lowering phase is where the lower abs — your belly\'s stubborn zone — work hardest.',
  mistake:'Arching the lower back off the floor as the legs descend.' },

{ id:'side-plank', n:'Side Plank', g:'core', eq:[], anim:'sideplank', cmp:false, lvl:2, met:4, time:true,
  pm:['Obliques','Deep core'], sm:['Shoulders','Glutes'],
  steps:['Lie on your side, elbow under your shoulder.','Lift your hips so your body forms one straight line.','Stack or stagger your feet, top hand on hip or reaching up.','Hold, breathing steadily, then switch sides.'],
  tip:'Side planks cinch the waist from the sides — the forgotten half of a flat midsection.',
  mistake:'Letting the hips drop. The line is the exercise.' },

/* ============ CARDIO ============ */
{ id:'treadmill-hiit', n:'Treadmill Intervals (HIIT)', g:'cardio', eq:['treadmill'], anim:'run', cmp:true, lvl:2, met:11, time:true,
  pm:['Heart & lungs'], sm:['Legs','Core'],
  steps:['Warm up 3 minutes at an easy pace.','Sprint or run hard for 30 seconds.','Walk for 60–90 seconds to recover.','Repeat 6–10 rounds, then cool down 2 minutes.'],
  tip:'HIIT keeps burning calories for hours after you leave the gym — the afterburn effect is a belly-fat weapon.',
  mistake:'Sprinting all-out on round one and dying by round three. Pace the first rounds at 85%.' },

{ id:'incline-walk', n:'Incline Treadmill Walk', g:'cardio', eq:['treadmill'], anim:'run', cmp:false, lvl:1, met:6, time:true,
  pm:['Heart & lungs'], sm:['Glutes','Calves'],
  steps:['Set the incline to 10–15% and speed to a brisk walk (5–6 km/h).','Do not hold the handrails — swing your arms.','Keep an upright posture, drive through the heels.','Maintain 15–30 minutes at a pace where talking is possible but not easy.'],
  tip:'The most underrated fat-burner: easy on the joints, brutal on calories, and you can do it every day.',
  mistake:'Death-gripping the rails — it cuts the calorie burn nearly in half.' },

{ id:'bike-hiit', n:'Bike Sprints', g:'cardio', eq:['bike'], anim:'bike', cmp:true, lvl:1, met:10, time:true,
  pm:['Heart & lungs'], sm:['Quads','Glutes'],
  steps:['Warm up 3 minutes of easy spinning.','Crank the resistance up and sprint 20–30 seconds.','Spin easy for 60–90 seconds.','Repeat 6–10 rounds. Cool down 2 minutes.'],
  tip:'Zero impact on the knees — the perfect HIIT if running feels rough.',
  mistake:'Sprinting with low resistance and bouncing in the saddle.' },

{ id:'rowing', n:'Rowing Machine', g:'cardio', eq:['rower'], anim:'rowerg', cmp:true, lvl:2, met:9, time:true,
  pm:['Heart & lungs'], sm:['Back','Legs','Core','Arms'],
  steps:['Strap in. Sequence is: legs push → body leans back → arms pull.','Return in reverse: arms out → body forward → knees bend.','Drive hard with the legs — rowing is 60% legs.','Keep a smooth rhythm around 22–28 strokes per minute.'],
  tip:'Works 85% of your muscles at once — the biggest full-body calorie burn per minute in the gym.',
  mistake:'Pulling with the arms first. Legs start every stroke.' },

{ id:'elliptical', n:'Elliptical Steady State', g:'cardio', eq:['elliptical'], anim:'run', cmp:false, lvl:1, met:7, time:true,
  pm:['Heart & lungs'], sm:['Legs','Arms'],
  steps:['Set moderate resistance, grip the moving handles.','Push and pull with the arms as you stride.','Keep a pace where you breathe hard but can speak short sentences.','Hold it steady for 15–30 minutes.'],
  tip:'Great "active recovery" cardio the day after heavy legs.',
  mistake:'Leaning your weight on the handles and coasting.' },

{ id:'stair-climber', n:'Stair Climber', g:'cardio', eq:['stairs'], anim:'run', cmp:false, lvl:2, met:9, time:true,
  pm:['Heart & lungs'], sm:['Glutes','Quads','Calves'],
  steps:['Step on and find a steady, sustainable pace.','Stand tall — fingertips on the rails for balance only.','Drive through the whole foot on each step.','Climb 10–20 minutes.'],
  tip:'Burns like running but builds your glutes at the same time — two goals, one machine.',
  mistake:'Hunching over the console and supporting yourself on locked arms.' },

{ id:'battle-ropes', n:'Battle Ropes', g:'cardio', eq:['ropes'], anim:'ropes', cmp:true, lvl:2, met:10, time:true,
  pm:['Heart & lungs'], sm:['Shoulders','Arms','Core'],
  steps:['Hold a rope end in each hand, slight squat, core braced.','Whip the ropes in fast alternating waves.','Keep the waves going all the way to the anchor.','Work 20–30 seconds on, 30 seconds off, 6–10 rounds.'],
  tip:'All the intensity of sprinting with zero impact — and your abs brace the whole time.',
  mistake:'Standing tall with straight legs — sit into it like a quarter squat.' },

{ id:'jump-rope', n:'Jump Rope', g:'cardio', eq:[], anim:'jumprope', cmp:true, lvl:2, met:11, time:true,
  pm:['Heart & lungs'], sm:['Calves','Shoulders','Coordination'],
  steps:['Elbows close to your ribs, spin the rope from the wrists.','Jump just 2–3 cm off the floor on the balls of your feet.','Keep a light bounce rhythm — soft knees.','Go in rounds: 60 seconds on, 30 seconds off.'],
  tip:'Ten minutes of rope ≈ 30 minutes of jogging for calories — the ultimate time-saver finisher.',
  mistake:'Jumping high and swinging from the shoulders. Small hops, wrist spins.' },

/* ============ BODYWEIGHT (keeps every muscle group trainable without a gym) ============ */
{ id:'bw-squat', n:'Bodyweight Squat', g:'legs', eq:[], anim:'bwsquat', cmp:true, lvl:1, met:5, bw:true,
  pm:['Quads','Glutes'], sm:['Core'],
  steps:['Feet shoulder-width, toes slightly out, arms forward for balance.','Sit back and down until your thighs are level with the floor.','Pause one second at the bottom, chest tall.','Drive through the whole foot and squeeze the glutes at the top.'],
  tip:'Too easy? Take 4 seconds on the way down.', mistake:'Heels lifting. Keep your weight over the middle of the foot.' },
{ id:'bw-lunge', n:'Reverse Lunge', g:'legs', eq:[], anim:'bwlunge', cmp:true, lvl:1, met:5, bw:true,
  pm:['Quads','Glutes'], sm:['Hamstrings','Core'],
  steps:['Stand tall, hands on hips.','Step one foot straight back and lower until both knees reach about 90°.','Keep the front shin close to vertical.','Push through the front heel to stand, then switch legs.'],
  tip:'Count the reps on each leg, not in total.', mistake:'A short step that pushes the front knee far past the toes.' },
{ id:'glute-bridge', n:'Glute Bridge', g:'legs', eq:[], anim:'bwbridge', cmp:false, lvl:1, met:4, bw:true,
  pm:['Glutes'], sm:['Hamstrings','Core'],
  steps:['Lie on your back, knees bent, heels close to your hips.','Flatten your lower back into the floor.','Drive the hips up until shoulders, hips and knees line up.','Squeeze for two seconds, then lower slowly.'],
  tip:'Do it one leg at a time when two legs feel light.', mistake:'Arching the lower back instead of squeezing the glutes.' },
{ id:'bw-calf', n:'Bodyweight Calf Raise', g:'legs', eq:[], anim:'bwcalf', cmp:false, lvl:1, met:3, bw:true,
  pm:['Calves'], sm:[],
  steps:['Stand on a step or the floor, balls of the feet planted.','Lower the heels as far as they go.','Rise as high as you can.','Hold the top for a full second.'],
  tip:'Single-leg reps double the load for free.', mistake:'Bouncing through half reps.' },
{ id:'pike-pushup', n:'Pike Push-Up', g:'shoulders', eq:[], anim:'pushup', cmp:true, lvl:2, met:6, bw:true,
  pm:['Front delts'], sm:['Triceps','Upper chest'],
  steps:['Start in a push-up position and walk your feet in until your hips are high.','Keep your head between your arms, legs nearly straight.','Lower the crown of your head toward the floor.','Press back up to the inverted V.'],
  tip:'Put your feet on a chair to make it harder.', mistake:'Letting the hips drop, which turns it into a normal push-up.' },
{ id:'plank-tap', n:'Plank Shoulder Taps', g:'shoulders', eq:[], anim:'plank', cmp:false, lvl:1, met:5, bw:true,
  pm:['Shoulders'], sm:['Core'],
  steps:['Hold a high plank with your feet wide.','Lift one hand and tap the opposite shoulder.','Place it back with control and switch sides.','Keep your hips level the whole time.'],
  tip:'The slower you tap, the harder your shoulders and abs work.', mistake:'Rocking the hips from side to side.' },
{ id:'diamond-pushup', n:'Diamond Push-Up', g:'arms', eq:[], anim:'pushup', cmp:true, lvl:2, met:6, bw:true,
  pm:['Triceps'], sm:['Inner chest','Front delts'],
  steps:['Set your hands under your chest, thumbs and index fingers touching.','Brace your abs, body in one straight line.','Lower your chest to your hands, elbows close to the ribs.','Press up until your arms are straight.'],
  tip:'Do them on your knees to get full depth from day one.', mistake:'Elbows flaring wide, which shifts the work to the shoulders.' },
{ id:'chair-dip', n:'Chair Dips', g:'arms', eq:[], anim:'benchdip', cmp:true, lvl:1, met:5, bw:true,
  pm:['Triceps'], sm:['Front delts','Chest'],
  steps:['Sit on the edge of a stable chair, hands beside your hips.','Slide forward so your hips clear the edge.','Lower until your elbows reach about 90°.','Press up without locking the elbows hard.'],
  tip:'Push the chair against a wall so it cannot slide.', mistake:'Going so deep that the shoulders roll forward.' },
{ id:'superman', n:'Superman Hold', g:'back', eq:[], anim:'backext', cmp:false, lvl:1, met:3, time:true, bw:true,
  pm:['Lower back'], sm:['Glutes','Upper back'],
  steps:['Lie face down, arms reaching forward.','Lift your arms, chest and legs a few centimetres off the floor.','Look at the floor to keep your neck long.','Breathe steadily while you hold.'],
  tip:'Reach long rather than high.', mistake:'Cranking the neck up to look forward.' },
];

/* ---------- BELLY-FAT HINTS (the main mission) ---------- */
IC.BELLY_TIPS = [
  'You can\'t out-crunch a bad diet: belly fat drops when you eat in a calorie deficit. Aim for your daily target below.',
  'Protein first at every meal — it keeps you full and protects muscle while the belly shrinks.',
  'Liquid calories are belly fat in disguise. Swap juice and soda for water or zero-sugar drinks and save 300+ kcal a day.',
  'The fat over your abs is lost in the kitchen; the muscle under it is built right here in the gym. Do both.',
  'Walk 8,000–10,000 steps daily — low-effort steps quietly burn more weekly calories than any single gym session.',
  'Sleep 7–8 hours. Short sleep raises cortisol, and cortisol loves storing fat right at the waistline.',
  'Alcohol pauses fat-burning while your body processes it — and it targets the belly. Keep it rare during your cut.',
  'Big compound lifts (squats, deadlifts, rows) burn 2–3× the calories of isolation moves. That\'s why your plans start with them.',
  'Spot reduction is a myth — but training abs builds the muscle that shows the moment the fat layer thins.',
  'Do your HIIT finisher: 10 hard minutes after weights burns fat for hours afterwards (the afterburn effect).',
  'Eat slowly. Your fullness signal takes ~20 minutes — fast eaters overshoot by hundreds of calories.',
  'Fill half your plate with vegetables: huge volume, tiny calories, and the fiber keeps insulin steady.',
  'A 300–500 kcal daily deficit melts roughly 0.5 kg of fat per week — steady wins; crash diets rebound.',
  'Stress belly is real: chronic stress raises cortisol which parks fat on the waist. Your workouts are also stress therapy.',
  'Water before meals: 500 ml about 30 minutes before eating naturally cuts intake by ~10%.',
  'Sugar spikes → insulin spikes → fat storage mode. Keep added sugar under 30 g a day and the belly responds first.',
  'Muscle is your metabolism: every kilo of muscle you add burns extra calories 24/7 — even while you sleep.',
  'Never skip the core finisher — a strong deep core (transverse abdominis) holds your belly in like a built-in belt.',
  'Weigh yourself in the morning 2–3× a week and watch the weekly average, not the daily noise.',
  'Late-night snacking is rarely hunger — it\'s habit. Brush your teeth after dinner; it works surprisingly well.',
  'Track your waist every week in the Progress tab — the tape measure shows belly progress before the mirror does.',
  'White bread, white rice, pastries: fast carbs that leave you hungry in an hour. Swap for oats, rice, potatoes, whole grain.',
  'Your NEAT (walking, stairs, fidgeting) can burn 300–800 kcal/day. Take stairs. Park far. Pace during calls.',
  'Cheat MEALS, not cheat DAYS. One meal off-plan is a blip; a whole day can erase the week\'s deficit.',
  'Caffeine before cardio slightly boosts fat oxidation — a black coffee before your session is a legal edge.',
  'The last 2 reps of every set — the hard ones — are the ones that change your body. Don\'t rack early.',
  'Visceral fat (the deep belly fat) responds FASTEST to exercise of all fat. Every session is directly attacking it.',
  'Don\'t starve: eating under 1,200–1,500 kcal makes your body cling to fat and burn muscle. The deficit is moderate, always.',
  'Fiber is the belly\'s best friend: 30 g a day (veggies, oats, beans) keeps insulin low and hunger quiet.',
  'Consistency beats intensity: 3 average workouts every week beat 6 perfect ones every other week.',
  'After a bad eating day, don\'t punish yourself with extra hours of cardio — just return to the plan. The average wins.',
  'Standing burns ~50 kcal/hour more than sitting. A standing desk quietly pays for a weekly treat.',
  'Cold water, spicy food, green tea — tiny metabolic boosts. Fun, but the deficit does 95% of the work.',
  'Take progress photos every 2 weeks, same light, same pose. The belly changes before the scale admits it.',
  'Abs are made visible below ~15% body fat for men, ~23% for women. The plan gets you there — trust the process.',
  'Your body loses fat everywhere at once, belly last for most people. That\'s normal. It\'s coming off — keep going.',
];

/* ---------- TRAINER VOICE CUES ---------- */
IC.CUES = {
  setDone:   ['Nice set, {name}!','Clean work — log it and breathe.','That\'s how it\'s done!','Strong! Shake it out.','Good set. Recovery time.'],
  lastSet:   ['Last set — empty the tank!','Final set, make it count!','One more. Everything you\'ve got.'],
  restOver:  ['Rest over — let\'s go!','Back to work, {name}!','Time! Next set.','Go time. Attack it.'],
  nextEx:    ['Next up: {ex}.','Moving on — {ex}.','New station: {ex}.'],
  halfway:   ['Halfway there — looking strong.','Half done. The best half is ahead.'],
  done:      ['Session complete — beast mode, {name}!','Done! That belly fat never stood a chance.','Workout crushed. See you next time, champion.'],
  start:     ['Let\'s build. First up: {ex}.','Session started — warm up, then attack {ex}.'],
};

/* ---------- COACH KNOWLEDGE BASE ---------- */
IC.KNOWLEDGE = [
  { k:['injur','sharp pain','hurts','hurt ','joint pain','chest pain','dizzy','faint'],
    a:'<b>Stop that exercise now.</b> Muscle burn is fine; sharp, joint or chest pain is not.\n\n• Pick a different movement with <b>Swap</b>, or end the session.\n• If the pain is still there after a few days, or the joint is swollen or unstable, see a doctor or physiotherapist.\n• Chest pain, fainting or trouble breathing: get emergency help right away.\n\nI can plan around a sore area, but I can\'t diagnose it.' },
  { k:['belly','stomach','tummy','abs show','six pack','sixpack','waist','love handle'],
    a:'Here\'s the honest formula for losing belly fat 🔥:\n\n1. <b>Calorie deficit</b> — eat ~300–500 kcal under your daily target (check your target on the Home screen). This is 80% of the result.\n2. <b>Lift weights 3–4× a week</b> — muscle keeps your metabolism high so the loss is fat, not muscle.\n3. <b>Core finisher every session</b> — I add one to every plan automatically. It builds the muscle that shows when the fat thins.\n4. <b>10k steps + 1–2 HIIT finishers weekly</b> — the afterburn attacks visceral fat first.\n5. <b>Sleep 7–8 h</b> — poor sleep = cortisol = belly storage.\n\nSpot reduction is a myth, but belly fat responds fast to this combo. Want me to build a fat-burning session right now?' },
  { k:['protein','how much protein','eiweiss'],
    a:'Aim for <b>1.8–2.2 g of protein per kg of bodyweight</b> daily — I\'ve set your exact number in the Belly-Fat Mission card on Home. Spread it over 3–5 meals. Best sources: chicken, fish, lean beef, eggs, Greek yogurt, cottage cheese, whey. Protein keeps you full, protects muscle in a deficit, and costs your body calories to digest.' },
  { k:['diet','nutrition','what to eat',' eat','calorie','food','meal','eating'],
    a:'Keep nutrition simple:\n\n• <b>Calories</b>: your daily target is on the Home screen — it already includes your goal adjustment.\n• <b>Protein</b>: hit your daily gram target, every day.\n• <b>Plate rule</b>: ½ vegetables, ¼ protein, ¼ carbs (rice, potatoes, oats).\n• <b>Cut liquid calories</b> and keep added sugar under 30 g.\n• One cheat <i>meal</i> per week, not a cheat day.\n\nNo forbidden foods — just a budget. Consistency beats perfection.' },
  { k:['cardio','how much cardio','running','treadmill advice'],
    a:'For your goal, the sweet spot: <b>2–3 short HIIT finishers</b> (10–12 min after lifting) plus <b>1–2 longer easy sessions</b> (20–30 min incline walk or bike). More is not better — too much cardio eats recovery and muscle. Lifting stays the priority; cardio is the accelerator.' },
  { k:['rest day','recover','recovery','sore','soreness','pain muscle','doms'],
    a:'Soreness (DOMS) peaks 24–48 h after training and is normal, especially for new movements. Train a different muscle group meanwhile — that\'s why I rotate your plans. Real recovery rules: 7–8 h sleep, protein target hit, light walking on rest days. ⚠️ Sharp joint pain is different from muscle soreness — that\'s a stop signal.' },
  { k:['how often','how many days','frequency','per week'],
    a:'For most people, <b>3–5 sessions per week</b> is the sweet spot — enough stimulus, enough recovery. With your current setting I rotate muscle groups so nothing gets hit two days in a row. More important than the perfect number: a number you can repeat every single week.' },
  { k:['water','hydration','drink'],
    a:'Target <b>30–40 ml per kg of bodyweight</b> daily — more on training days. Even 2% dehydration measurably drops strength. Pro move for fat loss: 500 ml of water 30 min before each meal naturally reduces how much you eat.' },
  { k:['sleep','tired','fatigue','energy'],
    a:'Sleep is when muscle is built and fat regulation happens. Under 7 hours: hunger hormone (ghrelin) up, fullness hormone (leptin) down, cortisol up — a perfect storm for belly fat. Fix the basics: same bedtime daily, dark cool room, no screens 30 min before, caffeine cutoff 8 h before bed.' },
  { k:['supplement','creatine','whey','fat burner','pills'],
    a:'Only a few supplements actually work:\n\n• <b>Whey protein</b> — convenient way to hit your protein target.\n• <b>Creatine monohydrate</b> — 5 g daily, the most proven supplement in existence (+strength, +muscle).\n• <b>Caffeine</b> — pre-workout performance boost.\n\n"Fat burners" are marketing — your calorie deficit is the only fat burner that works. Save the money.' },
  { k:['motivation','lazy','dont feel','give up','quit','hard'],
    a:'Motivation is unreliable — systems win. My rules when it gets hard:\n\n1. Never miss twice. One skipped workout is life; two is a pattern.\n2. Do the 10-minute version — showing up badly beats not showing up. Tell me "I only have 20 minutes" and I\'ll build a short session.\n3. Progress photos + the waist tape don\'t lie. Check your Progress tab — you\'re further than you feel.\n\nYou don\'t need to feel like it. You just need to walk in. I\'ll handle the rest. 💪' },
  { k:['weight not','scale not','plateau','stuck','not losing'],
    a:'Plateaus are normal — here\'s the checklist:\n\n1. <b>Weigh the weekly average</b>, not single days (water swings ±2 kg).\n2. Still stuck after 2–3 weeks? Drop ~150–200 kcal or add 2,000 daily steps.\n3. Check the sneaky calories: oils, sauces, "just a bite", weekend drinks.\n4. Keep protein high and keep lifting — the scale can stall while the waist shrinks. Measure your waist weekly in Progress!' },
  { k:['warm up','warmup','stretch'],
    a:'Before lifting: 3–5 min light cardio, then 1–2 light "feeder" sets of your first exercise (about 50% weight). That\'s it — long static stretching before lifting actually reduces strength. Save deep stretches for after the session or rest days.' },
  { k:['form','technique','how to','proper'],
    a:'Every exercise in my Library has step-by-step instructions with an animated demonstration, the #1 tip, and the most common mistake. Open the <b>Exercises</b> tab and tap any movement. During workouts I show the animation and cues automatically. Which exercise do you want to check?' },
  { k:['bulk','gain muscle','mass','bigger'],
    a:'To build muscle: eat ~10% over maintenance, hit your protein target, and progressively overload — I\'ll suggest weight increases automatically whenever you complete all target reps. Want me to switch your goal to <b>Gain Muscle</b> in Settings? Rests get longer, reps get heavier.' },
  { k:['dry','shred','definition','cutting','lean'],
    a:'Shredding = keep the muscle, drop the fat: moderate deficit (–20%), protein at 2 g/kg, heavy-enough lifting to keep strength, short rests, HIIT finishers. Your plans will keep intensity high so the body has every reason to hold muscle. Set your goal to <b>Shred / Dry Out</b> in Settings if it isn\'t already.' },
  { k:['how long','result','when will','see change'],
    a:'Realistic timeline with consistency:\n\n• <b>Week 2–3</b>: strength up, energy up, clothes fit differently.\n• <b>Week 4–6</b>: visible in photos, waist tape moving.\n• <b>Week 8–12</b>: other people start commenting.\n\nFat loss: ~0.5 kg/week is the sustainable pace. Take photos every 2 weeks and log your waist — the data will keep you honest and motivated.' },
  { k:['machine','equipment','gym setup'],
    a:'You can tell me exactly which machines your gym has in the <b>My Gym</b> tab — toggle anything on or off and every plan I build will only use what\'s available. Moving to a new gym? Change it there once and I adapt everything.' },
  { k:['timer','rest time','how long rest'],
    a:'Rest is programmed by your goal: shredding/weight loss = 30–45 s (heart rate stays up), muscle gain = 90–150 s (full power each set), strength = 3 min. During workouts my timer runs automatically after each logged set — you can add or remove 15 s on the fly, or change the multiplier in Settings.' },
];

/* ---------- LEVELS ---------- */
IC.LEVELS = {
  1:{ name:'Beginner',  desc:'New or returning after a long break' },
  2:{ name:'Intermediate', desc:'Training consistently for 6+ months' },
  3:{ name:'Advanced',  desc:'Years of serious training' },
};

/* ---------- helpers ---------- */
IC.exById = id => IC.EXERCISES.find(e => e.id === id);
IC.rand = arr => arr[Math.floor(Math.random() * arr.length)];
IC.tipOfDay = () => IC.BELLY_TIPS[Math.floor(Date.now() / 864e5) % IC.BELLY_TIPS.length];
