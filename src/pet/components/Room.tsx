import { useEffect, useRef, useState, useCallback } from 'react';
import { usePet, deriveMood, deriveWeather, timeOfDay } from '../store';
import { speciesDef, WALLS, FLOORS } from '../data';
import type { Activity, Mood, Species } from '../types';
import { sfx, unlockAudio } from '../audio';
import PetSprite from './PetSprite';
import WindowView from './WindowView';

interface Heart {
  id: number;
  x: number;
  emoji: string;
}

/** Ambient memory cooldown so idle behaviour doesn't spam the diary. */
const AMBIENT_COOLDOWN = 3 * 60 * 1000;

export default function Room({ petSignal }: { petSignal: number }) {
  const s = usePet();
  if (!s.species) return null;
  const species = s.species as Species;
  const def = speciesDef(species);
  const reduced = s.settings.reducedMotion;

  const now = Date.now();
  const weather = deriveWeather(now);
  const tod = timeOfDay(now);
  const baseMood = deriveMood(s.stats, def.personality, now, weather);

  const [pose, setPose] = useState<Activity>('idle');
  const [posX, setPosX] = useState(46); // percentage
  const [facing, setFacing] = useState(1);
  const [blink, setBlink] = useState(false);
  const [hearts, setHearts] = useState<Heart[]>([]);
  const [notes, setNotes] = useState<Heart[]>([]);
  const [sparkles, setSparkles] = useState<Heart[]>([]);
  const [bug, setBug] = useState<{ x: number } | null>(null);

  const heartSeq = useRef(0);
  const lastAmbient = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const wall = WALLS[s.wall];
  const floor = FLOORS[s.floor];

  // ---- display mood (pose can override the derived mood) ----
  let mood: Mood = baseMood;
  if (pose === 'sleep' || pose === 'hide') mood = weather === 'storm' && pose === 'hide' ? 'scared' : 'asleep';
  if (pose === 'chase') mood = 'excited';
  if (pose === 'window') mood = 'content';

  // ---- blinking ----
  useEffect(() => {
    if (reduced) return;
    let alive = true;
    const loop = () => {
      if (!alive) return;
      setBlink(true);
      setTimeout(() => setBlink(false), 150);
      timerBlink = setTimeout(loop, 2600 + Math.random() * 3200);
    };
    let timerBlink = setTimeout(loop, 2000);
    return () => {
      alive = false;
      clearTimeout(timerBlink);
    };
  }, [reduced]);

  const ambientMemory = useCallback(
    (text: string, emoji: string) => {
      const t = Date.now();
      if (t - lastAmbient.current < AMBIENT_COOLDOWN) return;
      lastAmbient.current = t;
      usePet.getState().addDiary(text, emoji);
    },
    [],
  );

  // ---- idle behaviour state machine ----
  useEffect(() => {
    let alive = true;

    const spawnNotes = () => {
      const arr = [0, 1, 2].map((i) => ({ id: heartSeq.current++, x: 40 + i * 12, emoji: ['🎵', '♪', '♫'][i % 3] }));
      setNotes(arr);
      setTimeout(() => alive && setNotes([]), 2600);
    };
    const spawnSparkles = () => {
      const arr = [0, 1, 2].map((i) => ({ id: heartSeq.current++, x: 30 + i * 20, emoji: '✨' }));
      setSparkles(arr);
      setTimeout(() => alive && setSparkles([]), 2200);
    };

    const step = () => {
      if (!alive) return;
      const st = usePet.getState();
      const w = deriveWeather(Date.now());
      const m = deriveMood(st.stats, def.personality, Date.now(), w);
      let dur = 4000;

      // Storm → hide under the bed
      if (w === 'storm') {
        setPose('hide');
        setPosX(s.placed.bed ? 80 : 72);
        ambientMemory(`A storm rolled in and ${st.name} hid under the bed. ⛈️`, '⛈️');
        dur = 5000 + Math.random() * 3000;
      } else if (m === 'asleep') {
        setPose('sleep');
        setPosX(s.placed.bed ? 78 : posX);
        dur = 6000 + Math.random() * 5000;
      } else {
        // weighted action pick per personality
        const r = Math.random();
        const p = def.personality;
        const rainy = w === 'rain';

        if (rainy && r < 0.3) {
          setPose('window');
          setPosX(14);
          setFacing(-1);
          ambientMemory(`${st.name} watched the rain from the window for a while. 🌧️`, '🌧️');
          dur = 5000 + Math.random() * 3000;
        } else if (p === 'energetic' && r < 0.62) {
          setPose('chase');
          const bx = 20 + Math.random() * 60;
          setBug({ x: bx });
          setPosX(bx);
          setFacing(bx > posX ? 1 : -1);
          ambientMemory(`${st.name} chased a little bug around the room. 🐛`, '🐛');
          dur = 2600;
          setTimeout(() => alive && setBug(null), 2400);
        } else if (p === 'chaotic' && r < 0.4) {
          setPose('walk');
          const nx = 20 + Math.random() * 60;
          setPosX(nx);
          setFacing(nx > posX ? 1 : -1);
          ambientMemory(`${st.name} knocked something over. Nobody saw. 🙈`, '🙈');
          dur = 2400;
        } else if (p === 'lazy' && r < 0.75) {
          setPose('idle');
          dur = 6000 + Math.random() * 4000;
        } else if (p === 'sleepy' && r < 0.4) {
          setPose('sleep');
          dur = 5000 + Math.random() * 4000;
        } else if (r < 0.34) {
          setPose('walk');
          const nx = 16 + Math.random() * 66;
          setPosX(nx);
          setFacing(nx > posX ? 1 : -1);
          dur = 2200 + Math.random() * 800;
        } else if (r < 0.5) {
          setPose('hum');
          spawnNotes();
          dur = 3000;
        } else if (r < 0.64) {
          setPose('clean');
          spawnSparkles();
          dur = 3000;
        } else if (r < 0.78 && Math.random() < 0.5) {
          setPose('chase');
          const bx = 20 + Math.random() * 60;
          setBug({ x: bx });
          setPosX(bx);
          setFacing(bx > posX ? 1 : -1);
          dur = 2600;
          setTimeout(() => alive && setBug(null), 2400);
        } else {
          setPose('idle');
          dur = 3000 + Math.random() * 3000;
        }
      }
      timer.current = setTimeout(step, dur);
    };

    // Shy bunny hides on first arrival, then peeks out
    if (def.personality === 'shy' && Date.now() - s.lastSeen > 30000) {
      setPose('hide');
      setPosX(80);
      timer.current = setTimeout(step, 3200);
    } else {
      timer.current = setTimeout(step, 1500);
    }

    return () => {
      alive = false;
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [def.personality, s.placed.bed]);

  // ---- petting ----
  const doPet = useCallback(() => {
    unlockAudio();
    if (s.settings.sound) sfx.pat();
    usePet.getState().petPet();
    const emojis = ['💗', '💕', '💖', '✨'];
    const burst = [0, 1, 2].map((i) => ({
      id: heartSeq.current++,
      x: -14 + i * 14 + (Math.random() * 8 - 4),
      emoji: emojis[Math.floor(Math.random() * emojis.length)],
    }));
    setHearts((h) => [...h, ...burst]);
    setTimeout(() => setHearts((h) => h.slice(burst.length)), 1400);
  }, [s.settings.sound]);

  // external "Pet" button trigger
  const firstSignal = useRef(petSignal);
  useEffect(() => {
    if (petSignal !== firstSignal.current) doPet();
    firstSignal.current = petSignal;
  }, [petSignal, doPet]);

  const walking = pose === 'walk' || pose === 'chase';

  return (
    <div className={`room ${reduced ? 'reduced' : ''}`}>
      <svg className="room-bg" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice">
        {/* wall */}
        <rect x={0} y={0} width={800} height={372} fill={wall.wall} />
        <rect x={0} y={0} width={800} height={372} fill="url(#wallGrain)" opacity={0.5} />
        {/* wainscot */}
        <rect x={0} y={300} width={800} height={72} fill={wall.wallShade} opacity={0.55} />
        <rect x={0} y={296} width={800} height={6} fill={wall.wallShade} />
        {/* floor */}
        <rect x={0} y={366} width={800} height={134} fill={floor.floor} />
        <g stroke={floor.floorShade} strokeWidth={2} opacity={0.5}>
          {[120, 260, 400, 540, 680].map((x) => (
            <line key={x} x1={x} y1={366} x2={x} y2={500} />
          ))}
          <line x1={0} y1={366} x2={800} y2={366} strokeWidth={4} />
        </g>

        <defs>
          <pattern id="wallGrain" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(20)">
            <rect width="6" height="6" fill="none" />
            <circle cx="1" cy="1" r="0.6" fill="#00000010" />
          </pattern>
          <radialGradient id="roomVignette" cx="50%" cy="42%" r="72%">
            <stop offset="60%" stopColor="#000000" stopOpacity="0" />
            <stop offset="100%" stopColor="#4a3a2a" stopOpacity="0.16" />
          </radialGradient>
          <radialGradient id="sunPool" cx="30%" cy="30%" r="55%">
            <stop offset="0" stopColor="#fff3cf" stopOpacity="0.55" />
            <stop offset="1" stopColor="#fff3cf" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* warm light pooling from the window (daytime) */}
        {tod !== 'night' && weather !== 'storm' && (
          <polygon points="230,120 340,300 120,420 120,300" fill="url(#sunPool)" opacity={weather === 'sunny' ? 1 : 0.5} />
        )}

        <WindowView weather={weather} tod={tod} reduced={reduced} />

        {/* --- wall decor --- */}
        {s.placed.poster && <Poster id={s.placed.poster} />}
        {s.placed.shelf && <Shelf />}

        {/* --- floor decor (behind pet) --- */}
        {s.placed.rug && <Rug tint={floor.floorShade} />}
        {s.placed.plant && <Plant id={s.placed.plant} />}
        {s.placed.lamp && <Lamp id={s.placed.lamp} tod={tod} />}
        {s.placed.bed && <Bed />}

        {/* ambient dust motes on sunny days */}
        {!reduced && weather === 'sunny' && tod !== 'night' &&
          DUST.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#fff6d8" opacity={0.6} className="dust" style={{ animationDelay: `${i * 1.3}s` }} />
          ))}

        <rect x={0} y={0} width={800} height={500} fill="url(#roomVignette)" pointerEvents="none" />
      </svg>

      {/* --- pet stage (DOM overlay for easy positioning/animation) --- */}
      <div
        className={`pet-stage pose-${pose} ${walking ? 'walking' : ''}`}
        style={{ left: `${posX}%`, transform: `translateX(-50%) scaleX(${facing})` }}
      >
        <div className="pet-hop">
          <button className="pet-click" onClick={doPet} aria-label={`Pet ${s.name}`} title="Pet me!">
            <PetSprite species={species} mood={mood} outfit={s.outfit} blink={blink} size={168} />
          </button>
          {/* floating effects (un-mirror so text isn't reversed) */}
          <div className="pet-fx" style={{ transform: `scaleX(${facing})` }}>
            {hearts.map((h) => (
              <span key={h.id} className="fx-heart" style={{ left: `calc(50% + ${h.x}px)` }}>{h.emoji}</span>
            ))}
            {notes.map((h, i) => (
              <span key={h.id} className="fx-note" style={{ left: `${20 + i * 22}%` }}>{h.emoji}</span>
            ))}
            {sparkles.map((h, i) => (
              <span key={h.id} className="fx-spark" style={{ left: `${25 + i * 25}%` }}>{h.emoji}</span>
            ))}
            {mood === 'asleep' && <span className="fx-zzz">z z Z</span>}
          </div>
        </div>
      </div>

      {/* the bug the pet chases */}
      {bug && !reduced && (
        <div className="room-bug" style={{ left: `${bug.x}%` }}>🐛</div>
      )}

      {/* speech bubble */}
      <Speech name={s.name} mood={mood} weather={weather} tod={tod} pose={pose} />
    </div>
  );
}

// ============================================================
// Decor pieces (SVG)
// ============================================================
function Poster({ id }: { id: string }) {
  const moon = id === 'poster_moon';
  return (
    <g transform="translate(590 70)">
      <rect x={-4} y={-4} width={128} height={148} rx={6} fill="#e8d6b6" stroke="#c9a06a" strokeWidth={4} />
      <rect x={4} y={4} width={112} height={132} fill={moon ? '#3a416b' : '#fbf3e2'} />
      {moon ? (
        <g>
          <circle cx={60} cy={54} r={26} fill="#f4ecc9" />
          <circle cx={50} cy={48} r={26} fill="#3a416b" />
          <circle cx={30} cy={100} r={1.6} fill="#fff" />
          <circle cx={86} cy={90} r={1.6} fill="#fff" />
          <circle cx={70} cy={30} r={1.4} fill="#fff" />
        </g>
      ) : (
        <g>
          {['#e88a8a', '#f0b46b', '#f2d571', '#8fc98a', '#7fb4d8', '#a78fce'].map((c, i) => (
            <path key={i} d={`M 12 ${118 - i * 8} q 48 -70 96 0`} fill="none" stroke={c} strokeWidth={7} />
          ))}
        </g>
      )}
    </g>
  );
}

function Shelf() {
  return (
    <g transform="translate(392 120)">
      <rect x={0} y={64} width={150} height={10} rx={3} fill="#cda878" stroke="#b58d5c" strokeWidth={2} />
      {['#c76b6b', '#d99a54', '#e0c25c', '#7aa87a', '#6f9cc4'].map((c, i) => (
        <rect key={i} x={10 + i * 24} y={30} width={16} height={34} rx={2} fill={c} stroke="#00000022" strokeWidth={1} />
      ))}
      <rect x={128} y={40} width={14} height={24} rx={2} fill="#b58d5c" />
    </g>
  );
}

function Rug({ tint }: { tint: string }) {
  return (
    <g transform="translate(400 430)">
      <ellipse cx={0} cy={0} rx={170} ry={44} fill={tint} opacity={0.55} />
      <ellipse cx={0} cy={0} rx={140} ry={34} fill="#f3ddc0" opacity={0.7} />
      <ellipse cx={0} cy={0} rx={100} ry={24} fill={tint} opacity={0.4} />
    </g>
  );
}

function Plant({ id }: { id: string }) {
  const cactus = id === 'plant_cactus';
  return (
    <g transform="translate(690 300)">
      <path d="M -20 60 L -14 96 L 14 96 L 20 60 Z" fill="#c98b5e" stroke="#a9714a" strokeWidth={2} />
      <rect x={-22} y={54} width={44} height={12} rx={3} fill="#d99b6c" stroke="#a9714a" strokeWidth={2} />
      {cactus ? (
        <g fill="#7bb06a" stroke="#5f9152" strokeWidth={2}>
          <rect x={-8} y={4} width={16} height={54} rx={8} />
          <rect x={-24} y={20} width={12} height={26} rx={6} />
          <rect x={12} y={14} width={12} height={30} rx={6} />
          <circle cx={0} cy={6} r={3} fill="#f2c1d1" stroke="none" />
        </g>
      ) : (
        <g fill="#7bb06a">
          {[-40, -22, 0, 22, 40].map((a, i) => (
            <path key={i} d="M 0 56 q -8 -46 0 -56 q 8 46 0 56 Z" transform={`rotate(${a} 0 56)`} fill={i % 2 ? '#6ba15c' : '#83b96f'} />
          ))}
        </g>
      )}
    </g>
  );
}

function Lamp({ id, tod }: { id: string; tod: string }) {
  const on = tod === 'evening' || tod === 'night';
  return (
    <g transform="translate(110 300)">
      <rect x={-10} y={40} width={20} height={20} rx={4} fill="#b58d5c" />
      <rect x={-16} y={58} width={32} height={6} rx={3} fill="#a9714a" />
      <ellipse cx={0} cy={26} rx={22} ry={30} fill={on ? '#f6b8c8' : '#e6a8bb'} opacity={0.9}>
        {on && <animate attributeName="ry" values="30;33;30" dur="3s" repeatCount="indefinite" />}
      </ellipse>
      {on && <ellipse cx={0} cy={26} rx={40} ry={48} fill="#ffd9e4" opacity={0.28} />}
    </g>
  );
}

function Bed() {
  return (
    <g transform="translate(620 386)">
      <ellipse cx={0} cy={40} rx={110} ry={30} fill="#c98b8b" opacity={0.9} />
      <ellipse cx={0} cy={34} rx={92} ry={22} fill="#f0d3d0" />
      <ellipse cx={0} cy={30} rx={70} ry={15} fill="#e6b9b6" opacity={0.7} />
      <ellipse cx={-40} cy={22} rx={24} ry={12} fill="#fbeae7" />
    </g>
  );
}

const DUST = Array.from({ length: 10 }, (_, i) => ({ x: 140 + (i * 47) % 260, y: 150 + (i * 61) % 220, r: 1.4 + (i % 3) }));

// ============================================================
// Speech bubble
// ============================================================
function Speech({ name, mood, weather, tod, pose }: { name: string; mood: Mood; weather: string; tod: string; pose: Activity }) {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    const pick = () => {
      const lines: string[] = [];
      if (mood === 'hungry') lines.push('My tummy is rumbling… 🍎', 'Is it snack time yet?');
      else if (mood === 'asleep' || pose === 'sleep') lines.push('zzz…', '*soft snores*');
      else if (weather === 'storm') lines.push('The thunder is scary… ⛈️', '*hides*');
      else if (weather === 'rain' || pose === 'window') lines.push('The rain is pretty. 🌧️', 'Pitter-patter…');
      else if (mood === 'sad') lines.push('I feel a little lonely…', 'Play with me?');
      else if (mood === 'happy') lines.push('Best day ever! ✨', 'I love it here! 💗', 'Hehe~');
      else if (tod === 'morning') lines.push('Good morning! ☀️', 'A brand new day!');
      else if (tod === 'night') lines.push('The stars are out. 🌙', 'Getting sleepy…');
      else lines.push('La la la~ 🎵', 'What should we do?', `I'm so glad you're here.`);
      setMsg(lines[Math.floor(Math.random() * lines.length)]);
      setTimeout(() => setMsg(null), 3600);
    };
    const t = setTimeout(pick, 1200);
    const iv = setInterval(pick, 11000);
    return () => {
      clearTimeout(t);
      clearInterval(iv);
    };
  }, [mood, weather, tod, pose, name]);

  if (!msg) return null;
  return <div className="pet-speech">{msg}</div>;
}
