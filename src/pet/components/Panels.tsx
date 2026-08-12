import { useState } from 'react';
import { usePet } from '../store';
import { SHOP, WALLS, FLOORS, speciesDef, shopItem } from '../data';
import type { ItemKind, DecorSlot, WallTheme, FloorTheme, Species } from '../types';
import { sfx, unlockAudio } from '../audio';
import PetSprite from './PetSprite';

export type PanelId = 'feed' | 'shop' | 'dress' | 'decorate' | 'diary';

const TITLES: Record<PanelId, string> = {
  feed: 'Feed 🍎',
  shop: 'Shop 🛍️',
  dress: 'Dress up 👕',
  decorate: 'Decorate 🏠',
  diary: 'Pet Memories 📖',
};

export default function Panel({ id, onClose }: { id: PanelId; onClose: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{TITLES[id]}</h2>
          <button className="modal-x" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {id === 'feed' && <Feed />}
        {id === 'shop' && <Shop />}
        {id === 'dress' && <Dress />}
        {id === 'decorate' && <Decorate />}
        {id === 'diary' && <Diary />}
      </div>
    </div>
  );
}

function CoinTag() {
  const coins = usePet((s) => s.coins);
  return <div className="coin-tag">🪙 {coins}</div>;
}

// ------------------------------------------------------------
function Feed() {
  const owned = usePet((s) => s.owned);
  const feed = usePet((s) => s.feed);
  const sound = usePet((s) => s.settings.sound);
  const foods = SHOP.filter((i) => i.kind === 'food' && (owned[i.id] ?? 0) > 0);

  return (
    <div className="panel-body">
      {foods.length === 0 ? (
        <p className="empty-note">The pantry is empty! Visit the 🛍️ Shop to buy some snacks.</p>
      ) : (
        <div className="item-grid">
          {foods.map((f) => (
            <button
              key={f.id}
              className="item-card"
              onClick={() => {
                unlockAudio();
                if (sound) sfx.eat();
                feed(f.id);
              }}
            >
              <span className="item-emoji">{f.emoji}</span>
              <span className="item-name">{f.name}</span>
              <span className="item-meta">×{owned[f.id]} · +{f.hunger}🍗</span>
            </button>
          ))}
        </div>
      )}
      <p className="hint-note">Tap a snack to feed your pet.</p>
    </div>
  );
}

// ------------------------------------------------------------
function Shop() {
  const [kind, setKind] = useState<ItemKind>('food');
  const level = usePet((s) => s.level);
  const coins = usePet((s) => s.coins);
  const owned = usePet((s) => s.owned);
  const buy = usePet((s) => s.buy);
  const sound = usePet((s) => s.settings.sound);
  const items = SHOP.filter((i) => i.kind === kind);

  return (
    <div className="panel-body">
      <CoinTag />
      <div className="tab-row">
        {(['food', 'toy', 'outfit', 'decor'] as ItemKind[]).map((k) => (
          <button key={k} className={`tab ${kind === k ? 'active' : ''}`} onClick={() => setKind(k)}>
            {k === 'food' ? '🍎 Food' : k === 'toy' ? '🧸 Toys' : k === 'outfit' ? '👕 Outfits' : '🪴 Decor'}
          </button>
        ))}
      </div>
      <div className="item-grid">
        {items.map((i) => {
          const locked = !!i.unlockLevel && level < i.unlockLevel;
          const canAfford = coins >= i.price;
          const ownedCount = owned[i.id] ?? 0;
          const single = i.kind !== 'food';
          return (
            <div key={i.id} className={`item-card shop-card ${locked ? 'locked' : ''}`}>
              <span className="item-emoji">{i.emoji}</span>
              <span className="item-name">{i.name}</span>
              <span className="item-desc">{i.desc}</span>
              {locked ? (
                <span className="item-lock">🔒 Lv.{i.unlockLevel}</span>
              ) : single && ownedCount > 0 ? (
                <span className="item-owned">Owned ✓</span>
              ) : (
                <button
                  className="buy-btn"
                  disabled={!canAfford}
                  onClick={() => {
                    unlockAudio();
                    if (buy(i.id) && sound) sfx.coin();
                  }}
                >
                  🪙 {i.price}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ------------------------------------------------------------
function Dress() {
  const owned = usePet((s) => s.owned);
  const outfit = usePet((s) => s.outfit);
  const equip = usePet((s) => s.equipOutfit);
  const species = usePet((s) => s.species) as Species;
  const sound = usePet((s) => s.settings.sound);
  const outfits = SHOP.filter((i) => i.kind === 'outfit' && (owned[i.id] ?? 0) > 0);

  return (
    <div className="panel-body">
      <div className="dress-preview">
        <PetSprite species={species} mood="happy" outfit={outfit} size={150} />
      </div>
      {outfits.length === 0 ? (
        <p className="empty-note">No outfits yet — grab some from the 🛍️ Shop!</p>
      ) : (
        <div className="item-grid">
          <button className={`item-card ${!outfit ? 'active' : ''}`} onClick={() => equip(null)}>
            <span className="item-emoji">🚫</span>
            <span className="item-name">None</span>
          </button>
          {outfits.map((o) => (
            <button
              key={o.id}
              className={`item-card ${outfit === o.id ? 'active' : ''}`}
              onClick={() => {
                unlockAudio();
                if (sound) sfx.tap();
                equip(o.id);
              }}
            >
              <span className="item-emoji">{o.emoji}</span>
              <span className="item-name">{o.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------
const SLOT_LABELS: Record<DecorSlot, string> = {
  rug: '🟤 Rug',
  plant: '🪴 Plant',
  poster: '🖼️ Poster',
  lamp: '💡 Lamp',
  shelf: '📚 Shelf',
  bed: '🛏️ Bed',
};

function Decorate() {
  const owned = usePet((s) => s.owned);
  const placed = usePet((s) => s.placed);
  const place = usePet((s) => s.placeDecor);
  const wall = usePet((s) => s.wall);
  const floor = usePet((s) => s.floor);
  const setWall = usePet((s) => s.setWall);
  const setFloor = usePet((s) => s.setFloor);

  const slots: DecorSlot[] = ['rug', 'plant', 'poster', 'lamp', 'shelf', 'bed'];

  return (
    <div className="panel-body">
      <h3 className="section-title">Walls</h3>
      <div className="swatch-row">
        {(Object.keys(WALLS) as WallTheme[]).map((w) => (
          <button
            key={w}
            className={`swatch ${wall === w ? 'active' : ''}`}
            style={{ background: WALLS[w].wall }}
            onClick={() => setWall(w)}
            title={WALLS[w].name}
            aria-label={WALLS[w].name}
          />
        ))}
      </div>

      <h3 className="section-title">Floor</h3>
      <div className="swatch-row">
        {(Object.keys(FLOORS) as FloorTheme[]).map((f) => (
          <button
            key={f}
            className={`swatch ${floor === f ? 'active' : ''}`}
            style={{ background: FLOORS[f].floor }}
            onClick={() => setFloor(f)}
            title={FLOORS[f].name}
            aria-label={FLOORS[f].name}
          />
        ))}
      </div>

      <h3 className="section-title">Furniture</h3>
      {slots.map((slot) => {
        const options = SHOP.filter((i) => i.kind === 'decor' && i.slot === slot && (owned[i.id] ?? 0) > 0);
        if (options.length === 0) return null;
        return (
          <div key={slot} className="slot-row">
            <span className="slot-label">{SLOT_LABELS[slot]}</span>
            <div className="slot-options">
              <button className={`slot-opt ${!placed[slot] ? 'active' : ''}`} onClick={() => place(slot, null)}>none</button>
              {options.map((o) => (
                <button
                  key={o.id}
                  className={`slot-opt ${placed[slot] === o.id ? 'active' : ''}`}
                  onClick={() => place(slot, o.id)}
                >
                  {o.emoji} {o.name}
                </button>
              ))}
            </div>
          </div>
        );
      })}
      <p className="hint-note">Buy more furniture in the 🛍️ Shop to fill your room.</p>
    </div>
  );
}

// ------------------------------------------------------------
function Diary() {
  const diary = usePet((s) => s.diary);
  const name = usePet((s) => s.name);
  const species = usePet((s) => s.species) as Species;
  if (diary.length === 0) {
    return <p className="empty-note">{name}'s story starts today. Come back to see their memories fill up. 📖</p>;
  }
  return (
    <div className="panel-body diary-body">
      <div className="diary-head">
        <PetSprite species={species} mood="content" size={72} />
        <p>The little life of <strong>{name}</strong>, {speciesDef(species).personalityLabel.toLowerCase()}.</p>
      </div>
      <ul className="diary-list">
        {diary.map((d) => (
          <li key={d.id} className="diary-entry">
            <span className="diary-emoji">{d.emoji}</span>
            <div>
              <span className="diary-date">Day {d.day} · {d.date}</span>
              <p>{d.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
