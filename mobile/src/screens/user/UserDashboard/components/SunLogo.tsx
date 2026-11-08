import React from 'react';
import Svg, { Circle, Path, G } from 'react-native-svg';

interface SunLogoProps {
  size?: number;
  color?: string;
}

export default function SunLogo({ size = 32, color = '#D99426' }: SunLogoProps): React.JSX.Element {
  const rays = [];
  const numRays = 16;
  const radius = 13;
  const rayLen = 5;

  for (let i = 0; i < numRays; i++) {
    const angle = (i * 2 * Math.PI) / numRays;
    const x1 = 18 + Math.cos(angle) * (radius - 1);
    const y1 = 18 + Math.sin(angle) * (radius - 1);
    const x2 = 18 + Math.cos(angle + 0.1) * (radius + rayLen);
    const y2 = 18 + Math.sin(angle + 0.1) * (radius + rayLen);
    const x3 = 18 + Math.cos(angle + 0.2) * (radius);
    const y3 = 18 + Math.sin(angle + 0.2) * (radius);

    rays.push(
      <Path
        key={i}
        d={`M ${x1} ${y1} Q ${x2} ${y2} ${x3} ${y3}`}
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 36 36">
      <G>
        {rays}
        <Circle cx="18" cy="18" r="10.5" stroke={color} strokeWidth="1.2" fill="none" />
        <Circle cx="18" cy="18" r="7.5" stroke={color} strokeWidth="1" fill="none" />
        <Circle cx="18" cy="18" r="4" fill={color} />
      </G>
    </Svg>
  );
}
