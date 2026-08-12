import { useEffect, useRef, useState } from 'react';
import { usePet, deriveWeather, timeOfDay, xpForLevel } from './store';
import { speciesDef, shopItem } from './data';
import { setSound, sfx, unlockAudio } from './audio';
import Onboarding from './components/Onboarding';
import Room from './components/Room';
import Panel, { type PanelId } from './components/Panels';
import PlayGame from './components/PlayGame';
import type { Species } from './types';

const WEATHER_LABEL: Record<string, string> = {
  sunny: '☀️ Sunny', cloudy: '☁️ Cloudy', rain: '🌧️ Rainy', storm: '⛈️ Storm', snow: '🌨️ Snowy', stars: '🌙 Clear night',
};
const TOD_LABEL: Record<string, string> = {
  morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', night: 'Night',
};

export default function PetApp({ onExit }: { onExit?: () => void }) {
  const s = usePet();
  const [panel, setPanel] = useState<PanelId | null>(null);
  const [playing, setPlaying] = useState(false);
  const [petSignal, setPetSignal] = useState(0);
  const [welcome, setWelcome] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [, forceRender] = useState(0);
  const booted = useRef(false);

  // audio pref
  useEffect(() => {
    setSound(s.settings.sound);
  }, [s.settings.sound]);

  // ---- boot: offline decay + welcome-back + tick loop ----
  useEffect(() => {
    if (!s.species || booted.current) return;
    booted.current = true;
    const elapsedMin = (Date.now() - s.lastSeen) / 60000;
    usePet.getState().tick();

    if (elapsedMin > 3) {
      const name = usePet.getState().name;
      const msgs = [
        `You're back!! 🥺 ${name} missed you.`,
        `${name} has been waiting for you… 💗`,
        `Welcome home! ${name} perked right up. ✨`,
      ];
      setWelcome(msgs[Math.floor(Math.random() * msgs.length)]);
      if (elapsedMin > 25) {
        usePet.getState().spawnGift();
        setTimeout(() => setWelcome(`I found something while you were gone… 🎁`), 10);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.species]);

  // live simulation tick
  useEffect(() => {
    if (!s.species) return;
    const iv = setInterval(() => {
      usePet.getState().tick();
      forceRender((n) => n + 1);
    }, 12000);
    // occasional surprise package
    const giftIv = setInterval(() => {
      if (Math.random() < 0.25) usePet.getState().spawnGift();
    }, 5 * 60 * 1000);
    return () => {
      clearInterval(iv);
      clearInterval(giftIv);
    };
  }, [s.species]);

  // apply reduced-motion body class
  useEffect(() => {
    document.body.classList.toggle('pet-reduced', s.settings.reducedMotion);
  }, [s.settings.reducedMotion]);

  if (!s.species) return <Onboarding />;
  const species = s.species as Species;
  const def = speciesDef(species);
  const now = Date.now();
  const weather = deriveWeather(now);
  const tod = timeOfDay(now);

  const act = (fn: () => void) => {
    unlockAudio();
    fn();
  };

  const petNow = () => {
    setPetSignal((n) => n + 1);
  };
  const sleepNow = () => {
    if (s.settings.sound) sfx.sleep();
    usePet.getState().nap();
    forceRender((n) => n + 1);
  };

  const gift = s.gift;
  const giftItem = gift ? shopItem(gift.itemId) : null;

  return (
    <div className="pet-app">
      {/* ---------- top HUD ---------- */}
      <header className="hud">
        <div className="hud-id">
          <div className="hud-name">{s.name}</div>
          <div className="hud-sub">{def.personalityLabel} · Day {s.day}</div>
        </div>

        <div className="hud-env" title={`${TOD_LABEL[tod]} · ${WEATHER_LABEL[weather]}`}>
          <span>{WEATHER_LABEL[weather]}</span>
          <span className="hud-tod">{TOD_LABEL[tod]}</span>
        </div>

        <div className="hud-right">
          <div className="hud-coins">🪙 {s.coins}</div>
          <button className="hud-gear" onClick={() => setSettingsOpen((o) => !o)} aria-label="Settings">⚙️</button>
          {settingsOpen && (
            <div className="settings-pop" onMouseLeave={() => setSettingsOpen(false)}>
              <button onClick={() => usePet.getState().toggleSound()}>{s.settings.sound ? '🔊 Sound on' : '🔇 Sound off'}</button>
              <button onClick={() => usePet.getState().toggleReducedMotion()}>{s.settings.reducedMotion ? '🎞️ Motion off' : '🎞️ Motion on'}</button>
              {onExit && <button onClick={onExit}>🏠 Back to games</button>}
              <button
                className="danger"
                onClick={() => {
                  if (confirm('Start over with a new pet? This clears this pet forever.')) {
                    usePet.getState().reset();
                    booted.current = false;
                  }
                }}
              >
                🗑️ New pet
              </button>
            </div>
          )}
        </div>
      </header>

      {/* level + stats */}
      <div className="stat-strip">
        <div className="level-badge" title={`${s.xp}/${xpForLevel(s.level)} XP`}>
          <span className="lvl-num">Lv.{s.level}</span>
          <span className="xp-bar"><span className="xp-fill" style={{ width: `${Math.min(100, (s.xp / xpForLevel(s.level)) * 100)}%` }} /></span>
        </div>
        <Stat icon="❤️" label="Happy" value={s.stats.happiness} color="#e78aa0" />
        <Stat icon="🍗" label="Full" value={s.stats.hunger} color="#e2a35a" />
        <Stat icon="⚡" label="Energy" value={s.stats.energy} color="#7bb7d8" />
      </div>

      {/* ---------- the room ---------- */}
      <main className="room-wrap">
        <Room petSignal={petSignal} />
      </main>

      {/* ---------- actions ---------- */}
      <nav className="action-bar">
        <ActBtn icon="🍎" label="Feed" onClick={() => act(() => setPanel('feed'))} />
        <ActBtn icon="🎮" label="Play" onClick={() => act(() => setPlaying(true))} />
        <ActBtn icon="💗" label="Pet" onClick={() => act(petNow)} />
        <ActBtn icon="💤" label="Sleep" onClick={() => act(sleepNow)} />
        <ActBtn icon="🛍️" label="Shop" onClick={() => act(() => setPanel('shop'))} />
        <ActBtn icon="👕" label="Dress" onClick={() => act(() => setPanel('dress'))} />
        <ActBtn icon="🏠" label="Decorate" onClick={() => act(() => setPanel('decorate'))} />
        <ActBtn icon="📖" label="Diary" onClick={() => act(() => setPanel('diary'))} />
      </nav>

      {/* ---------- overlays ---------- */}
      {panel && <Panel id={panel} onClose={() => setPanel(null)} />}
      {playing && <PlayGame species={species} onClose={() => setPlaying(false)} />}

      {welcome && (
        <div className="welcome-toast" onClick={() => setWelcome(null)}>
          <span>{welcome}</span>
          <small>tap to dismiss</small>
        </div>
      )}

      {gift && giftItem && (
        <button
          className="gift-package"
          onClick={() => {
            if (s.settings.sound) sfx.gift();
            usePet.getState().openGift();
            setWelcome(`A gift! It's a ${giftItem.name} ${giftItem.emoji}`);
            setTimeout(() => setWelcome(null), 3200);
          }}
          title={gift.reason}
        >
          <span className="gift-box">🎁</span>
          <span className="gift-label">A package!</span>
        </button>
      )}
    </div>
  );
}

function Stat({ icon, label, value, color }: { icon: string; label: string; value: number; color: string }) {
  const v = Math.round(value);
  const low = v < 25;
  return (
    <div className={`stat ${low ? 'low' : ''}`} title={`${label}: ${v}%`}>
      <span className="stat-icon">{icon}</span>
      <div className="stat-bar">
        <span className="stat-fill" style={{ width: `${v}%`, background: color }} />
      </div>
      <span className="stat-val">{v}</span>
    </div>
  );
}

function ActBtn({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  return (
    <button className="act-btn" onClick={onClick}>
      <span className="act-icon">{icon}</span>
      <span className="act-label">{label}</span>
    </button>
  );
}
