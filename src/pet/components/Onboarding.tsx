import { useState } from 'react';
import { usePet } from '../store';
import { SPECIES } from '../data';
import type { Species } from '../types';
import PetSprite from './PetSprite';
import { sfx, unlockAudio } from '../audio';

export default function Onboarding() {
  const adopt = usePet((s) => s.adopt);
  const [sel, setSel] = useState<Species>('cat');
  const [name, setName] = useState('');
  const def = SPECIES.find((x) => x.id === sel)!;
  const placeholder = def.suggestedNames[0];

  return (
    <div className="onboard">
      <div className="onboard-card">
        <h1 className="onboard-title">My Little Pet 🐣</h1>
        <p className="onboard-sub">Choose a friend to share your cozy little room with.</p>

        <div className="onboard-preview">
          <PetSprite species={sel} mood="happy" size={190} />
          <div className="onboard-blurb">
            <strong>{def.personalityLabel}</strong>
            <span>{def.blurb}</span>
          </div>
        </div>

        <div className="species-row">
          {SPECIES.map((sp) => (
            <button
              key={sp.id}
              className={`species-chip ${sel === sp.id ? 'active' : ''}`}
              onClick={() => {
                unlockAudio();
                sfx.tap();
                setSel(sp.id);
              }}
              aria-pressed={sel === sp.id}
            >
              <span className="species-emoji">{sp.emoji}</span>
              <span className="species-name">{sp.name}</span>
            </button>
          ))}
        </div>

        <label className="name-field">
          <span>Name your pet</span>
          <input
            type="text"
            value={name}
            maxLength={16}
            placeholder={placeholder}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <div className="name-suggest">
          {def.suggestedNames.map((n) => (
            <button key={n} className="suggest-chip" onClick={() => setName(n)}>{n}</button>
          ))}
        </div>

        <button
          className="btn-primary adopt-btn"
          onClick={() => {
            unlockAudio();
            sfx.happy();
            adopt(sel, name || placeholder);
          }}
        >
          Adopt {name || placeholder} 💗
        </button>
      </div>
    </div>
  );
}
