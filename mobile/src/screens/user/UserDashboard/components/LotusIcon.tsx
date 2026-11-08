import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface LotusIconProps {
  size?: number;
  color?: string;
}

export default function LotusIcon({ size = 24, color = '#8E8E93' }: LotusIconProps): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 4C10.5 7 10.5 11 12 14C13.5 11 13.5 7 12 4Z"
        stroke={color}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <Path
        d="M9.5 7.5C7.5 9.5 7 12 9.5 14C10.5 12 11 9.5 9.5 7.5Z"
        stroke={color}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <Path
        d="M14.5 7.5C16.5 9.5 17 12 14.5 14C13.5 12 13 9.5 14.5 7.5Z"
        stroke={color}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <Path
        d="M4.5 14C6 16.5 10 17 12 17C14 17 18 16.5 19.5 14"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <Path
        d="M2.5 11.5C4 13.5 7.5 14.5 10 14"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <Path
        d="M21.5 11.5C20 13.5 16.5 14.5 14 14"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </Svg>
  );
}
