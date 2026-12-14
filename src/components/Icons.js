import React from 'react';
import Svg, { Path } from 'react-native-svg';
import ICONS from '../icons.json';

export function Icon({ id, size = 20, color }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={ICONS[id]} fill={color} /></Svg>;
}

const GLYPH = {
  home: 'M3 11 12 3l9 8v10h-6v-6H9v6H3z',
  mark: 'M6 3h12v18l-6-4-6 4z',
  chart: 'M4 20V10h4v10zm6 0V4h4v16zm6 0v-7h4v7z',
  user: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm-9 9c0-4 4-7 9-7s9 3 9 7z',
  search: 'M10 2a8 8 0 0 1 6.3 12.9l5.4 5.4-1.4 1.4-5.4-5.4A8 8 0 1 1 10 2zm0 2a6 6 0 1 0 0 12 6 6 0 0 0 0-12z',
  check: 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z',
  back: 'M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z',
  note: 'M4 4h16v12H7l-3 3V4zm3 4v2h10V8H7zm0 4v2h7v-2H7z',
  list: 'M4 6h16v2H4zm0 5h16v2H4zm0 5h10v2H4z',
};

export function Glyph({ name, size = 22, color, outline }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={GLYPH[name]} fill={outline ? 'none' : color} stroke={outline ? color : 'none'} strokeWidth={2} strokeLinejoin="round" />
    </Svg>
  );
}
