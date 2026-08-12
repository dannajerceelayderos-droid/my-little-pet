import type { Species, Mood } from '../types';
import { speciesDef } from '../data';

interface Props {
  species: Species;
  mood: Mood;
  outfit?: string | null;
  blink?: boolean;
  size?: number;
}

// ------------------------------------------------------------
// Eyes + mouth per mood (shared across species)
// ------------------------------------------------------------
function Face({ mood, blink, detail, cheek }: { mood: Mood; blink: boolean; detail: string; cheek: string }) {
  const closed = mood === 'asleep' || (blink && mood !== 'scared');
  const lx = 49;
  const rx = 71;
  const ey = 60;

  const eye = (cx: number) => {
    if (closed) {
      return <path d={`M ${cx - 6} ${ey} q 6 6 12 0`} fill="none" stroke={detail} strokeWidth={2.6} strokeLinecap="round" />;
    }
    if (mood === 'happy' || mood === 'excited' || mood === 'playing') {
      // upside-down U — smiling eyes
      return <path d={`M ${cx - 6} ${ey + 2} q 6 -8 12 0`} fill="none" stroke={detail} strokeWidth={2.8} strokeLinecap="round" />;
    }
    if (mood === 'scared') {
      return (
        <g>
          <ellipse cx={cx} cy={ey} rx={6} ry={7} fill="#fff" stroke={detail} strokeWidth={1.5} />
          <circle cx={cx} cy={ey + 1} r={2.4} fill={detail} />
        </g>
      );
    }
    // default open eye with highlight
    const droop = mood === 'sad' || mood === 'sleepy' || mood === 'hungry' ? 1 : 0;
    return (
      <g>
        <ellipse cx={cx} cy={ey} rx={5} ry={droop ? 4.5 : 6} fill={detail} />
        <circle cx={cx - 1.6} cy={ey - 2} r={1.8} fill="#fff" />
      </g>
    );
  };

  const mouth = () => {
    if (mood === 'happy' || mood === 'excited' || mood === 'playing')
      return <path d="M 54 71 q 6 7 12 0" fill="none" stroke={detail} strokeWidth={2.4} strokeLinecap="round" />;
    if (mood === 'sad')
      return <path d="M 54 74 q 6 -5 12 0" fill="none" stroke={detail} strokeWidth={2.4} strokeLinecap="round" />;
    if (mood === 'hungry')
      return (
        <g>
          <ellipse cx={60} cy={72} rx={4} ry={3.4} fill={detail} />
          <path d="M 66 70 q 3 5 0 9" fill="none" stroke="#8fd0e8" strokeWidth={2} strokeLinecap="round" />
        </g>
      );
    if (mood === 'scared')
      return <ellipse cx={60} cy={73} rx={3.4} ry={4.2} fill={detail} />;
    if (mood === 'asleep')
      return <text x={78} y={44} fontSize={12} fill={detail} opacity={0.7}>z</text>;
    // content
    return <path d="M 56 71 q 4 3 8 0" fill="none" stroke={detail} strokeWidth={2.2} strokeLinecap="round" />;
  };

  const showBlush = mood === 'happy' || mood === 'content' || mood === 'excited' || mood === 'playing' || mood === 'asleep';

  return (
    <g>
      {showBlush && (
        <g opacity={0.7}>
          <ellipse cx={40} cy={68} rx={6.5} ry={4} fill={cheek} />
          <ellipse cx={80} cy={68} rx={6.5} ry={4} fill={cheek} />
        </g>
      )}
      {eye(lx)}
      {eye(rx)}
      {mouth()}
    </g>
  );
}

// ------------------------------------------------------------
// Species-specific ears / extras (behind + in front of body)
// ------------------------------------------------------------
function EarsBehind({ species, p }: { species: Species; p: ReturnType<typeof speciesDef>['palette'] }) {
  switch (species) {
    case 'bunny':
      return (
        <g>
          <g transform="rotate(-8 48 30)">
            <ellipse cx={48} cy={20} rx={7.5} ry={22} fill={p.body} stroke={p.bodyShade} strokeWidth={1} />
            <ellipse cx={48} cy={22} rx={3.5} ry={15} fill={p.ear} />
          </g>
          <g transform="rotate(8 72 30)">
            <ellipse cx={72} cy={20} rx={7.5} ry={22} fill={p.body} stroke={p.bodyShade} strokeWidth={1} />
            <ellipse cx={72} cy={22} rx={3.5} ry={15} fill={p.ear} />
          </g>
        </g>
      );
    case 'cat':
      return (
        <g>
          <path d="M 34 40 L 38 16 L 54 34 Z" fill={p.body} stroke={p.bodyShade} strokeWidth={1} />
          <path d="M 86 40 L 82 16 L 66 34 Z" fill={p.body} stroke={p.bodyShade} strokeWidth={1} />
          <path d="M 38 36 L 40 24 L 48 33 Z" fill={p.ear} />
          <path d="M 82 36 L 80 24 L 72 33 Z" fill={p.ear} />
        </g>
      );
    case 'hamster':
      return (
        <g>
          <circle cx={40} cy={30} r={9} fill={p.body} stroke={p.bodyShade} strokeWidth={1} />
          <circle cx={80} cy={30} r={9} fill={p.body} stroke={p.bodyShade} strokeWidth={1} />
          <circle cx={40} cy={31} r={4.5} fill={p.ear} />
          <circle cx={80} cy={31} r={4.5} fill={p.ear} />
        </g>
      );
    case 'puppy':
      return (
        <g>
          <ellipse cx={30} cy={52} rx={11} ry={20} fill={p.ear} stroke={p.bodyShade} strokeWidth={1} />
          <ellipse cx={90} cy={52} rx={11} ry={20} fill={p.ear} stroke={p.bodyShade} strokeWidth={1} />
        </g>
      );
    case 'chick':
      return (
        <g stroke={p.ear} strokeWidth={3} strokeLinecap="round">
          <line x1={60} y1={24} x2={60} y2={12} />
          <line x1={53} y1={25} x2={49} y2={15} />
          <line x1={67} y1={25} x2={71} y2={15} />
        </g>
      );
  }
}

/** Nose / beak drawn on the face. */
function Nose({ species, detail }: { species: Species; detail: string }) {
  if (species === 'chick') {
    return <path d="M 55 67 L 65 67 L 60 74 Z" fill="#f0a53a" stroke="#dc8f21" strokeWidth={0.8} />;
  }
  return <path d="M 56 66 L 64 66 L 60 71 Z" fill={detail} />;
}

/** Little side wings / paws. */
function Limbs({ species, p }: { species: Species; p: ReturnType<typeof speciesDef>['palette'] }) {
  if (species === 'chick') {
    return (
      <g>
        <ellipse cx={26} cy={78} rx={8} ry={13} fill={p.bodyShade} transform="rotate(12 26 78)" />
        <ellipse cx={94} cy={78} rx={8} ry={13} fill={p.bodyShade} transform="rotate(-12 94 78)" />
        <path d="M 50 104 l -5 8 M 55 104 l 0 8 M 60 104 l 5 8" stroke="#f0a53a" strokeWidth={2.4} strokeLinecap="round" fill="none" />
        <path d="M 62 104 l -5 8 M 67 104 l 0 8 M 72 104 l 5 8" stroke="#f0a53a" strokeWidth={2.4} strokeLinecap="round" fill="none" />
      </g>
    );
  }
  return (
    <g>
      <ellipse cx={27} cy={80} rx={8} ry={11} fill={p.body} stroke={p.bodyShade} strokeWidth={1} />
      <ellipse cx={93} cy={80} rx={8} ry={11} fill={p.body} stroke={p.bodyShade} strokeWidth={1} />
      <ellipse cx={48} cy={104} rx={9} ry={6} fill={p.body} stroke={p.bodyShade} strokeWidth={1} />
      <ellipse cx={72} cy={104} rx={9} ry={6} fill={p.body} stroke={p.bodyShade} strokeWidth={1} />
    </g>
  );
}

/** Tail for cat / puppy. */
function Tail({ species, p }: { species: Species; p: ReturnType<typeof speciesDef>['palette'] }) {
  if (species === 'cat')
    return <path d="M 92 90 q 26 -2 18 -30 q -3 -10 -10 -8 q 6 4 3 14 q -4 14 -18 16 Z" fill={p.body} stroke={p.bodyShade} strokeWidth={1} className="pet-tail" />;
  if (species === 'puppy')
    return <path d="M 94 92 q 18 4 16 -12 q -6 6 -14 2 Z" fill={p.body} stroke={p.bodyShade} strokeWidth={1} className="pet-tail" />;
  return null;
}

// ------------------------------------------------------------
// Outfit accessories (emoji glyphs anchored to the head/body)
// ------------------------------------------------------------
function Outfit({ outfit, species }: { outfit: string; species: Species }) {
  const glyph: Record<string, { e: string; x: number; y: number; s: number }> = {
    bow: { e: '🎀', x: 60, y: species === 'bunny' ? 40 : 30, s: 22 },
    hat: { e: '🎉', x: 60, y: 22, s: 26 },
    crown: { e: '👑', x: 60, y: 26, s: 24 },
    scarf: { e: '🧣', x: 60, y: 92, s: 26 },
    glasses: { e: '🕶️', x: 60, y: 62, s: 26 },
  };
  const g = glyph[outfit];
  if (!g) return null;
  return (
    <text x={g.x} y={g.y} fontSize={g.s} textAnchor="middle" dominantBaseline="middle">
      {g.e}
    </text>
  );
}

export default function PetSprite({ species, mood, outfit, blink = false, size = 160 }: Props) {
  const p = speciesDef(species).palette;
  return (
    <svg
      className={`pet-svg mood-${mood}`}
      width={size}
      height={size}
      viewBox="0 0 120 124"
      role="img"
      aria-label={`${speciesDef(species).name} looking ${mood}`}
    >
      {/* soft ground shadow */}
      <ellipse cx={60} cy={112} rx={34} ry={7} fill="#00000022" className="pet-shadow" />
      <Tail species={species} p={p} />
      <EarsBehind species={species} p={p} />
      {/* body */}
      <ellipse cx={60} cy={64} rx={37} ry={40} fill={p.body} stroke={p.bodyShade} strokeWidth={1.5} />
      <ellipse cx={60} cy={76} rx={23} ry={25} fill={p.belly} opacity={0.85} />
      <Limbs species={species} p={p} />
      <Nose species={species} detail={p.detail} />
      <Face mood={mood} blink={blink} detail={p.detail} cheek={p.cheek} />
      {outfit && <Outfit outfit={outfit} species={species} />}
    </svg>
  );
}
