import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import Svg, { Path, Circle, G, Rect } from 'react-native-svg';

interface ZodiacVectorIconProps {
  id: string;
  size?: number;
  color?: string;
}

export const ZodiacVectorIcon: React.FC<ZodiacVectorIconProps> = ({
  id,
  size = 28,
  color = '#FFFFFF',
}) => {
  switch (id) {
    case 'cancer':
      // Crab icon matching screenshot circular avatar and chip
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
          {/* Main Crab Body */}
          <Circle cx="50" cy="56" r="22" fill={color} />
          {/* Crab Claws */}
          <Path
            d="M 32 46 C 24 38 18 24 28 16 C 36 10 44 22 38 32 C 34 38 30 42 32 46 Z"
            fill={color}
          />
          <Path
            d="M 68 46 C 76 38 82 24 72 16 C 64 10 56 22 62 32 C 66 38 70 42 68 46 Z"
            fill={color}
          />
          {/* Crab Legs - Left */}
          <Path
            d="M 28 58 Q 12 56 16 68 Q 22 68 30 64"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <Path
            d="M 28 66 Q 14 70 18 80 Q 24 78 32 72"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <Path
            d="M 30 74 Q 18 84 22 92 Q 28 90 34 80"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Crab Legs - Right */}
          <Path
            d="M 72 58 Q 88 56 84 68 Q 78 68 70 64"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <Path
            d="M 72 66 Q 86 70 82 80 Q 76 78 68 72"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <Path
            d="M 70 74 Q 82 84 78 92 Q 72 90 66 80"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Crab Eyes */}
          <Circle cx="44" cy="38" r="3.5" fill={color} />
          <Circle cx="56" cy="38" r="3.5" fill={color} />
          <Path d="M 44 42 L 44 48" stroke={color} strokeWidth="3" />
          <Path d="M 56 42 L 56 48" stroke={color} strokeWidth="3" />
        </Svg>
      );

    case 'capricorn':
      // Mountain Sea-Goat
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
          {/* Horns */}
          <Path
            d="M 38 42 C 34 24 40 12 56 14 C 48 20 44 32 46 44"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M 46 40 C 44 20 54 10 70 12 C 60 18 56 30 54 44"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          {/* Head & Muzzle */}
          <Path
            d="M 36 44 L 54 46 L 50 62 L 40 68 L 30 58 Z"
            fill={color}
          />
          {/* Beard */}
          <Path d="M 36 68 L 32 78 L 42 72 Z" fill={color} />
          {/* Sea-goat Body & Tail */}
          <Path
            d="M 48 54 C 62 52 74 60 76 74 C 78 86 64 92 56 86 C 48 82 52 74 62 76"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          {/* Legs */}
          <Path d="M 40 66 L 36 86" stroke={color} strokeWidth="5" strokeLinecap="round" />
        </Svg>
      );

    case 'scorpio':
      // Scorpion with claws & arched stinger
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
          {/* Body Segments */}
          <Circle cx="50" cy="54" r="14" fill={color} />
          <Circle cx="50" cy="40" r="11" fill={color} />
          {/* Claws */}
          <Path
            d="M 40 38 Q 24 30 20 18 Q 30 18 36 28"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M 60 38 Q 76 30 80 18 Q 70 18 64 28"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
          {/* Tail & Stinger */}
          <Path
            d="M 50 68 C 50 82 66 88 74 78 C 80 70 76 56 68 54 C 62 52 64 62 68 62"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
          <Path d="M 66 54 L 62 48" stroke={color} strokeWidth="5" strokeLinecap="round" />
          {/* Legs */}
          <Path d="M 36 50 L 22 52 M 36 56 L 20 62 M 38 62 L 24 70" stroke={color} strokeWidth="4" strokeLinecap="round" />
          <Path d="M 64 50 L 78 52 M 64 56 L 80 62 M 62 62 L 76 70" stroke={color} strokeWidth="4" strokeLinecap="round" />
        </Svg>
      );

    case 'aquarius':
      // Water-bearer urn pouring streams of water
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
          {/* Pitcher / Urn */}
          <Path
            d="M 56 22 L 68 28 L 62 34 C 70 42 74 54 66 66 C 58 76 42 74 38 60 C 36 50 42 40 48 34 Z"
            fill={color}
          />
          <Path
            d="M 64 36 C 76 40 76 56 66 58"
            stroke={color}
            strokeWidth="4"
            fill="none"
          />
          {/* Pouring Water Waves */}
          <Path
            d="M 44 38 Q 32 46 36 56 Q 40 66 26 74 Q 18 80 24 90"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M 38 48 Q 24 58 30 68 Q 34 78 20 86"
            stroke={color}
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      );

    case 'pisces':
      // Two mystical swimming fish connected by celestial arc
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
          {/* Upper Fish */}
          <Path
            d="M 22 34 C 36 18 64 22 74 36 C 60 44 36 40 22 34 Z"
            fill={color}
          />
          <Path d="M 22 34 L 14 26 L 16 42 Z" fill={color} />
          {/* Lower Fish */}
          <Path
            d="M 78 66 C 64 82 36 78 26 64 C 40 56 64 60 78 66 Z"
            fill={color}
          />
          <Path d="M 78 66 L 86 58 L 84 74 Z" fill={color} />
          {/* Connecting Celestial Thread */}
          <Path
            d="M 48 34 C 54 48 54 54 48 66"
            stroke={color}
            strokeWidth="4"
            strokeDasharray="4 3"
            strokeLinecap="round"
          />
        </Svg>
      );

    case 'taurus':
      // Noble Bull with horns
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
          {/* Large Arc Horns */}
          <Path
            d="M 24 26 C 26 14 42 16 46 38"
            stroke={color}
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M 76 26 C 74 14 58 16 54 38"
            stroke={color}
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
          />
          {/* Head & Snout */}
          <Path
            d="M 38 38 L 62 38 L 58 64 L 50 74 L 42 64 Z"
            fill={color}
          />
          {/* Ears */}
          <Path d="M 36 42 L 20 46 L 34 50 Z" fill={color} />
          <Path d="M 64 42 L 80 46 L 66 50 Z" fill={color} />
          {/* Nostrils */}
          <Circle cx="46" cy="68" r="2" fill="#1E3A8A" />
          <Circle cx="54" cy="68" r="2" fill="#1E3A8A" />
        </Svg>
      );

    case 'aries':
      // The Ram with curling horns
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
          <Path
            d="M 48 42 C 40 22 20 22 18 38 C 16 48 28 54 34 46"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M 52 42 C 60 22 80 22 82 38 C 84 48 72 54 66 46"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          <Path d="M 44 42 L 56 42 L 50 78 Z" fill={color} />
        </Svg>
      );

    case 'gemini':
      // The Celestial Twins / Dual Pillar
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
          <Path d="M 26 22 Q 50 16 74 22" stroke={color} strokeWidth="6" strokeLinecap="round" />
          <Path d="M 26 78 Q 50 84 74 78" stroke={color} strokeWidth="6" strokeLinecap="round" />
          <Path d="M 40 22 L 40 78" stroke={color} strokeWidth="7" strokeLinecap="round" />
          <Path d="M 60 22 L 60 78" stroke={color} strokeWidth="7" strokeLinecap="round" />
        </Svg>
      );

    case 'leo':
      // The Majestic Lion
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
          <Circle cx="50" cy="50" r="18" fill={color} />
          {/* Lion Mane Rays */}
          <Path
            d="M 50 18 L 50 26 M 72 28 L 66 34 M 82 50 L 74 50 M 72 72 L 66 66 M 50 82 L 50 74 M 28 72 L 34 66 M 18 50 L 26 50 M 28 28 L 34 34"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
          />
        </Svg>
      );

    case 'virgo':
      // The Maiden / Sheaf of Wheat
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
          <Path
            d="M 28 32 L 28 72 M 42 32 L 42 72 M 56 32 L 56 72"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
          />
          <Path
            d="M 56 46 C 70 42 80 56 76 72 C 74 80 62 82 58 74"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      );

    case 'libra':
      // The Balance Scales
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
          {/* Top Beam */}
          <Path d="M 20 38 L 80 38" stroke={color} strokeWidth="6" strokeLinecap="round" />
          {/* Base */}
          <Path d="M 16 80 L 84 80" stroke={color} strokeWidth="6" strokeLinecap="round" />
          {/* Center Post */}
          <Path d="M 50 24 L 50 80" stroke={color} strokeWidth="6" strokeLinecap="round" />
          {/* Left Pan */}
          <Path d="M 30 38 L 22 58 L 38 58 Z" stroke={color} strokeWidth="4" fill="none" />
          {/* Right Pan */}
          <Path d="M 70 38 L 62 58 L 78 58 Z" stroke={color} strokeWidth="4" fill="none" />
        </Svg>
      );

    case 'sagittarius':
      // The Archer Bow & Arrow
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
          {/* Arrow */}
          <Path d="M 24 76 L 76 24" stroke={color} strokeWidth="6" strokeLinecap="round" />
          <Path d="M 56 24 L 76 24 L 76 44" stroke={color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          {/* Bow Arc */}
          <Path
            d="M 40 28 C 66 34 72 60 52 76"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
          {/* Crossbar */}
          <Path d="M 44 48 L 56 60" stroke={color} strokeWidth="5" strokeLinecap="round" />
        </Svg>
      );

    default:
      return (
        <Text style={{ fontSize: size * 0.75, color, textAlign: 'center' }}>
          ★
        </Text>
      );
  }
};

