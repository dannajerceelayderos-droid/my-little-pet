import { useEffect, useRef, useState, useCallback } from 'react';
import { usePet } from '../store';
import { speciesDef } from '../data';
import { sfx, unlockAudio } from '../audio';
import PetSprite from './PetSprite';
import type { Species } from '../types';

interface Target {
  id: number;
  x: number; // %
  y: number; // %
  emoji: string;
  born: number;
}

const GAME_SEC = 20;
const TREATS = ['🍎', '🍓', '🍪', '⭐', '🫧', '🎈', '🦋'];

export default function PlayGame({ species, onClose }: { species: Species; onClose: () => void }) {
  const reward = usePet((s) => s.rewardPlay);
  const sound = usePet((s) => s.settings.sound);
  const reduced = usePet((s) => s.settings.reducedMotion);
  const name = usePet((s) => s.name);

  const [phase, setPhase] = useState<'ready' | 'play' | 'done'>('ready');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [time, setTime] = useState(GAME_SEC);
  const [targets, setTargets] = useState<Target[]>([]);
  const [pops, setPops] = useState<{ id: number; x: number; y: number }[]>([]);
  const seq = useRef(0);
  const spawnRef = useRef<ReturnType<typeof setInterval>>();
  const tickRef = useRef<ReturnType<typeof setInterval>>();
  const reapRef = useRef<ReturnType<typeof setInterval>>();

  const stop = useCallback(() => {
    clearInterval(spawnRef.current);
    clearInterval(tickRef.current);
    clearInterval(reapRef.current);
  }, []);

  const start = () => {
    unlockAudio();
    setScore(0);
    setCombo(0);
    setTime(GAME_SEC);
    setTargets([]);
    setPhase('play');
  };

  useEffect(() => {
    if (phase !== 'play') return;
    const lifetime = 1500;
    spawnRef.current = setInterval(() => {
      setTargets((t) => {
        if (t.length > 5) return t;
        return [
          ...t,
          {
            id: seq.current++,
            x: 8 + Math.random() * 84,
            y: 14 + Math.random() * 68,
            emoji: TREATS[Math.floor(Math.random() * TREATS.length)],
            born: Date.now(),
          },
        ];
      });
    }, 620);

    reapRef.current = setInterval(() => {
      const now = Date.now();
      setTargets((t) => {
        const expired = t.some((x) => now - x.born > lifetime);
        if (expired) setCombo(0);
        return t.filter((x) => now - x.born <= lifetime);
      });
    }, 120);

    tickRef.current = setInterval(() => {
      setTime((s) => {
        if (s <= 1) {
          return 0;
        }
        return s - 1;
      });
    }, 1000);

    return stop;
  }, [phase, stop]);

  // end of game
  useEffect(() => {
    if (phase === 'play' && time === 0) {
      stop();
      setTargets([]);
      const coins = Math.max(3, Math.round(score / 6));
      reward(coins, GAME_SEC / 60 + score / 40);
      if (sound) sfx.coin();
      setPhase('done');
    }
  }, [time, phase, score, reward, sound, stop]);

  const hit = (t: Target, e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    if (sound) sfx.pop();
    setTargets((arr) => arr.filter((x) => x.id !== t.id));
    setCombo((c) => c + 1);
    setScore((s) => s + 1 + Math.min(combo, 5));
    setPops((p) => [...p, { id: t.id, x: t.x, y: t.y }]);
    setTimeout(() => setPops((p) => p.filter((x) => x.id !== t.id)), 500);
  };

  const earned = Math.max(3, Math.round(score / 6));

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal play-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Playtime 🎮</h2>
          <button className="modal-x" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {phase === 'ready' && (
          <div className="play-intro">
            <PetSprite species={species} mood="excited" size={130} />
            <p>Tap the treats as fast as you can before they pop away! Build a combo for bonus points.</p>
            <button className="btn-primary" onClick={start}>Start! ✨</button>
          </div>
        )}

        {phase === 'play' && (
          <>
            <div className="play-hud">
              <span>⭐ {score}</span>
              <span className={combo > 2 ? 'combo hot' : 'combo'}>{combo > 1 ? `combo ×${combo}` : ' '}</span>
              <span>⏱️ {time}s</span>
            </div>
            <div className="play-field">
              {targets.map((t) => (
                <button
                  key={t.id}
                  className={`play-target ${reduced ? '' : 'pulse'}`}
                  style={{ left: `${t.x}%`, top: `${t.y}%` }}
                  onMouseDown={(e) => hit(t, e)}
                  onTouchStart={(e) => hit(t, e)}
                >
                  {t.emoji}
                </button>
              ))}
              {pops.map((p) => (
                <span key={p.id} className="play-pop" style={{ left: `${p.x}%`, top: `${p.y}%` }}>＋</span>
              ))}
            </div>
          </>
        )}

        {phase === 'done' && (
          <div className="play-intro">
            <PetSprite species={species} mood="happy" size={130} />
            <p className="play-result">
              {name} had so much fun! <br />
              <strong>⭐ {score} points</strong> · earned <strong>🪙 {earned}</strong>
            </p>
            <div className="play-actions">
              <button className="btn-ghost" onClick={() => setPhase('ready')}>Play again</button>
              <button className="btn-primary" onClick={onClose}>Done</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export const petLabel = (s: Species) => speciesDef(s).name;
