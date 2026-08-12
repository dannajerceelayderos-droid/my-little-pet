import type { Weather, TimeOfDay } from '../types';

/** The view out the window — sky, sun/moon, weather, gently animated. */
export default function WindowView({
  weather,
  tod,
  reduced,
}: {
  weather: Weather;
  tod: TimeOfDay;
  reduced: boolean;
}) {
  const sky = skyGradient(weather, tod);
  return (
    <g>
      {/* frame */}
      <rect x={66} y={70} width={168} height={188} rx={10} fill="#f7ecd6" stroke="#c9a06a" strokeWidth={6} />
      <clipPath id="winclip">
        <rect x={74} y={78} width={152} height={172} rx={6} />
      </clipPath>
      <g clipPath="url(#winclip)">
        <rect x={74} y={78} width={152} height={172} fill={`url(#${sky.id})`} />
        {sky.def}

        {/* sun / moon */}
        {tod === 'night' || weather === 'stars' ? (
          <g>
            <circle cx={190} cy={112} r={20} fill="#f4ecc9" />
            <circle cx={182} cy={106} r={20} fill={sky.top} opacity={0.9} />
          </g>
        ) : weather !== 'storm' ? (
          <circle cx={190} cy={112} r={22} fill={weather === 'sunny' ? '#ffe08a' : '#ffe9b0'} opacity={weather === 'cloudy' ? 0.7 : 1}>
            {!reduced && <animate attributeName="opacity" values="1;0.85;1" dur="4s" repeatCount="indefinite" />}
          </circle>
        ) : null}

        {/* stars */}
        {weather === 'stars' &&
          STARS.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff">
              {!reduced && <animate attributeName="opacity" values="0.3;1;0.3" dur={`${2 + (i % 3)}s`} repeatCount="indefinite" begin={`${i * 0.3}s`} />}
            </circle>
          ))}

        {/* distant hills */}
        <path d="M 74 222 q 40 -34 78 0 q 40 -30 76 6 v 30 h -154 Z" fill={tod === 'night' ? '#3f4a5e' : '#a9c98f'} opacity={0.85} />
        <path d="M 74 236 q 50 -24 90 4 q 34 -22 62 2 v 12 h -152 Z" fill={tod === 'night' ? '#333c4e' : '#8fb977'} />

        {/* clouds */}
        {(weather === 'cloudy' || weather === 'rain' || weather === 'storm' || weather === 'snow') &&
          CLOUDS.map((c, i) => (
            <g key={i} className={reduced ? '' : 'win-cloud'} style={{ animationDelay: `${i * 3}s` }} opacity={weather === 'storm' ? 0.9 : 0.85}>
              <ellipse cx={c.x} cy={c.y} rx={22} ry={12} fill={weather === 'storm' ? '#8b8ea3' : '#ffffff'} />
              <ellipse cx={c.x + 16} cy={c.y + 3} rx={16} ry={10} fill={weather === 'storm' ? '#7d8196' : '#f4f4fa'} />
            </g>
          ))}

        {/* rain / storm streaks */}
        {(weather === 'rain' || weather === 'storm') &&
          !reduced &&
          RAIN.map((r, i) => (
            <line key={i} x1={r.x} y1={r.y} x2={r.x - 4} y2={r.y + 12} stroke="#bcd6e8" strokeWidth={1.6} strokeLinecap="round" className="win-rain" style={{ animationDelay: `${(i % 6) * 0.15}s` }} />
          ))}

        {/* lightning */}
        {weather === 'storm' && !reduced && (
          <path d="M 150 90 l -10 26 h 10 l -8 24 l 24 -34 h -12 l 10 -16 Z" fill="#fff6c4" className="win-flash" />
        )}

        {/* snow */}
        {weather === 'snow' &&
          !reduced &&
          SNOW.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" className="win-snow" style={{ animationDelay: `${(i % 8) * 0.4}s` }} />
          ))}
      </g>

      {/* mullion */}
      <line x1={150} y1={78} x2={150} y2={250} stroke="#c9a06a" strokeWidth={5} />
      <line x1={74} y1={164} x2={226} y2={164} stroke="#c9a06a" strokeWidth={5} />
      {/* sill */}
      <rect x={58} y={252} width={184} height={12} rx={4} fill="#e0bd88" stroke="#c9a06a" strokeWidth={2} />
    </g>
  );
}

const STARS = [
  { x: 96, y: 96, r: 1.6 }, { x: 120, y: 112, r: 1.2 }, { x: 140, y: 92, r: 1.8 },
  { x: 170, y: 130, r: 1.3 }, { x: 205, y: 150, r: 1.5 }, { x: 88, y: 140, r: 1.1 },
  { x: 210, y: 100, r: 1.4 }, { x: 132, y: 150, r: 1.2 },
];
const CLOUDS = [ { x: 100, y: 108 }, { x: 176, y: 96 }, { x: 130, y: 140 } ];
const RAIN = Array.from({ length: 14 }, (_, i) => ({ x: 82 + (i * 11) % 140, y: 90 + (i * 17) % 120 }));
const SNOW = Array.from({ length: 12 }, (_, i) => ({ x: 82 + (i * 13) % 140, y: 84 + (i * 19) % 130, r: 1.5 + (i % 3) * 0.6 }));

function skyGradient(weather: Weather, tod: TimeOfDay) {
  const night = tod === 'night' || weather === 'stars';
  let top = '#bfe0f2';
  let bot = '#eaf6f2';
  if (night) { top = '#2b3358'; bot = '#54507a'; }
  else if (weather === 'storm') { top = '#6b7086'; bot = '#9aa0b4'; }
  else if (weather === 'rain') { top = '#9db6c9'; bot = '#cddde6'; }
  else if (weather === 'cloudy') { top = '#b6c8d6'; bot = '#dfe9ee'; }
  else if (weather === 'snow') { top = '#c8d4de'; bot = '#eef3f6'; }
  else if (tod === 'evening') { top = '#f4b58a'; bot = '#f8ddc0'; }
  else if (tod === 'morning') { top = '#cfe9f4'; bot = '#fdf1dd'; }
  const id = 'sky-grad';
  return {
    id,
    top,
    def: (
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bot} />
        </linearGradient>
      </defs>
    ),
  };
}
