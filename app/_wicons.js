// Weather icons (flat, brand palette): sun orange, clouds warm grey, water soft blue.
const SUN = '#E8592B', SUN2 = '#F0A030', CLOUD = '#cfc6b8', CLOUD2 = '#8a7f70', WATER = '#6f9ac2', SNOW = '#e8e2d8', MOON = '#e6d7b0';

export function kind(code) {
  if (code == null) return 'na';
  if (code === 0) return 'clear';
  if (code <= 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'cloudy';
}

const Sun = ({ x = 32, y = 32, r = 11 }) => (
  <g>
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <line key={a} x1={x + Math.cos(a * Math.PI / 180) * (r + 4)} y1={y + Math.sin(a * Math.PI / 180) * (r + 4)} x2={x + Math.cos(a * Math.PI / 180) * (r + 9)} y2={y + Math.sin(a * Math.PI / 180) * (r + 9)} stroke={SUN2} strokeWidth="3" strokeLinecap="round" />)}
    <circle cx={x} cy={y} r={r} fill={SUN} />
  </g>
);
const Moon = ({ x = 30, y = 28 }) => <path d={`M${x + 6} ${y - 12}a13 13 0 1 0 10 18a10 10 0 0 1 -10 -18z`} fill={MOON} />;
const Cloud = ({ dx = 0, dy = 0, fill = CLOUD }) => <path transform={`translate(${dx} ${dy})`} d="M18 48h30a10 10 0 0 0 0-20a14 14 0 0 0-27-3a9 9 0 0 0-3 23z" fill={fill} />;

export function WIcon({ code, day = true, size = 48 }) {
  const k = kind(code);
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      {k === 'clear' && (day ? <Sun /> : <Moon x={28} y={34} />)}
      {k === 'partly' && <>{day ? <Sun x={24} y={24} r={9} /> : <Moon x={20} y={24} />}<Cloud dx={4} dy={6} /></>}
      {k === 'cloudy' && <><Cloud dx={-8} dy={-6} fill={CLOUD2} /><Cloud dx={2} dy={2} /></>}
      {k === 'fog' && <><Cloud dx={0} dy={-6} fill={CLOUD2} />{[46, 53].map((y) => <line key={y} x1="12" y1={y} x2="52" y2={y} stroke={CLOUD} strokeWidth="3" strokeLinecap="round" />)}</>}
      {k === 'rain' && <><Cloud dx={0} dy={-8} />{[22, 32, 42].map((x) => <line key={x} x1={x} y1="46" x2={x - 4} y2="56" stroke={WATER} strokeWidth="3" strokeLinecap="round" />)}</>}
      {k === 'snow' && <><Cloud dx={0} dy={-8} />{[22, 32, 42].map((x, i) => <circle key={x} cx={x} cy={i % 2 ? 54 : 49} r="2.6" fill={SNOW} />)}</>}
      {k === 'storm' && <><Cloud dx={0} dy={-8} fill={CLOUD2} /><path d="M33 42l-7 10h6l-3 9l9-12h-6l4-7z" fill={SUN2} /></>}
      {k === 'na' && <Cloud />}
    </svg>
  );
}

// small line icons for tiles
const S = (p) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p} />;
export const I = {
  temp: <S stroke={SUN}><path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z" /></S>,
  cloud: <S stroke={CLOUD}><path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z" /></S>,
  rain: <S stroke={WATER}><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" /></S>,
  sun: <S stroke={SUN}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></S>,
  wind: <S stroke={CLOUD}><path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8" /></S>,
  hum: <S stroke={WATER}><path d="M7 15a5 5 0 0 0 10 0c0-3-5-9-5-9s-5 6-5 9z" /></S>,
  rise: <S stroke={SUN2}><path d="M17 18a5 5 0 0 0-10 0M12 9V3M8 7l4-4 4 4M3 18h2M19 18h2M2 22h20" /></S>,
};
