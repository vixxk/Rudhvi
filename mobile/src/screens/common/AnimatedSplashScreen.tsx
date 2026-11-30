import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Easing,
  StatusBar,
  Keyboard,
} from 'react-native';
import Svg, { Circle, Line, G } from 'react-native-svg';
import SunLogo from '../user/UserDashboard/components/SunLogo';
import { colors } from '../../theme/colors';
import { useResponsive } from '../../theme/useResponsive';

interface AnimatedSplashScreenProps {
  /** True once fonts and initial auth state are ready */
  isReady: boolean;
  /** True once custom fonts are loaded so PlayfairDisplay can be used */
  fontsLoaded?: boolean;
  onFinish: () => void;
}

/**
 * Themed Vedic cosmic splash screen for Rudhvi.
 * Animates concentric rotating mandala rings, a luminous SunLogo reveal,
 * twinkling nakshatra accents, and the Rudhvi brand name.
 */
export default function AnimatedSplashScreen({
  isReady,
  onFinish,
}: AnimatedSplashScreenProps): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  const [minTimeDone, setMinTimeDone] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const exitStarted = useRef(false);
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  // Core animation values
  const containerOpacity = useRef(new Animated.Value(1)).current;
  const containerScale = useRef(new Animated.Value(1)).current;

  const haloScale = useRef(new Animated.Value(0.55)).current;
  const haloOpacity = useRef(new Animated.Value(0)).current;
  const outerRotate = useRef(new Animated.Value(0)).current;
  const innerRotate = useRef(new Animated.Value(0)).current;

  const sunScale = useRef(new Animated.Value(0.3)).current;
  const sunOpacity = useRef(new Animated.Value(0)).current;
  const sunSettleRotate = useRef(new Animated.Value(0)).current;
  const glowPulse = useRef(new Animated.Value(0.85)).current;

  const star1 = useRef(new Animated.Value(0.25)).current;
  const star2 = useRef(new Animated.Value(0.25)).current;

  const finishSplash = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinishRef.current();
  };

  const triggerExit = () => {
    if (exitStarted.current) return;
    exitStarted.current = true;
    setIsExiting(true);

    // Guarantee exit even if native animation callback is dropped
    const fallbackDone = setTimeout(finishSplash, 480);

    Animated.parallel([
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(containerScale, {
        toValue: 1.05,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      clearTimeout(fallbackDone);
      finishSplash();
    });
  };

  useEffect(() => {
    // Keep keyboard closed while splash screen is visible
    Keyboard.dismiss();
    const kbDidShowSub = Keyboard.addListener('keyboardDidShow', () => {
      if (!exitStarted.current) Keyboard.dismiss();
    });
    const kbWillShowSub = Keyboard.addListener('keyboardWillShow', () => {
      if (!exitStarted.current) Keyboard.dismiss();
    });

    // 1. Entrance choreography
    Animated.parallel([
      Animated.timing(haloOpacity, {
        toValue: 1,
        duration: 550,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(haloScale, {
        toValue: 1,
        friction: 7,
        tension: 45,
        useNativeDriver: true,
      }),
      Animated.timing(sunOpacity, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(sunScale, {
        toValue: 1,
        friction: 6,
        tension: 55,
        useNativeDriver: true,
      }),
      Animated.timing(sunSettleRotate, {
        toValue: 1,
        duration: 850,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    // 2. Continuous celestial rotations
    const outerLoop = Animated.loop(
      Animated.timing(outerRotate, {
        toValue: 1,
        duration: 24000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const innerLoop = Animated.loop(
      Animated.timing(innerRotate, {
        toValue: 1,
        duration: 18000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, {
          toValue: 1.08,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glowPulse, {
          toValue: 0.88,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const starLoop1 = Animated.loop(
      Animated.sequence([
        Animated.timing(star1, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(star1, {
          toValue: 0.25,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    const starLoop2 = Animated.loop(
      Animated.sequence([
        Animated.delay(400),
        Animated.timing(star2, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(star2, {
          toValue: 0.25,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );

    outerLoop.start();
    innerLoop.start();
    pulseLoop.start();
    starLoop1.start();
    starLoop2.start();

    // 3. Minimum showcase duration before exiting
    const timer = setTimeout(() => {
      setMinTimeDone(true);
    }, 1800);

    // 4. Hard safety cap so splash never hangs even if readiness stalls
    const maxCapTimer = setTimeout(() => {
      triggerExit();
    }, 4500);

    return () => {
      kbDidShowSub.remove();
      kbWillShowSub.remove();
      clearTimeout(timer);
      clearTimeout(maxCapTimer);
      outerLoop.stop();
      innerLoop.stop();
      pulseLoop.stop();
      starLoop1.stop();
      starLoop2.stop();
    };
  }, []);

  // Trigger exit once BOTH minimum showcase time elapsed AND app is ready
  useEffect(() => {
    if (isReady && minTimeDone) {
      triggerExit();
    }
  }, [isReady, minTimeDone]);

  const outerSpin = outerRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const innerSpin = innerRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-360deg'],
  });
  const sunSpin = sunSettleRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['-24deg', '0deg'],
  });

  const ringSize = Math.round(scaleWidth(210));
  const innerRingSize = Math.round(scaleWidth(156));
  const sunSize = Math.round(scaleWidth(78));

  // 12 zodiac-inspired radial ticks on the outer celestial ring
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const angle = (i * 2 * Math.PI) / 12;
    const rOuter = 98;
    const rInner = i % 3 === 0 ? 88 : 92;
    return {
      x1: 105 + Math.cos(angle) * rInner,
      y1: 105 + Math.sin(angle) * rInner,
      x2: 105 + Math.cos(angle) * rOuter,
      y2: 105 + Math.sin(angle) * rOuter,
      major: i % 3 === 0,
    };
  });

  return (
    <Animated.View
      pointerEvents={isExiting ? 'none' : 'auto'}
      style={[
        styles.root,
        {
          opacity: containerOpacity,
          transform: [{ scale: containerScale }],
        },
      ]}
    >
      <StatusBar barStyle="dark-content" />

      {/* Center Mandala & SunLogo */}
      <View style={[styles.centerCluster, { width: ringSize, height: ringSize }]}>
        {/* Ambient Pulsing Glow */}
        <Animated.View
          style={[
            styles.ambientGlow,
            {
              width: Math.round(scaleWidth(128)),
              height: Math.round(scaleWidth(128)),
              borderRadius: Math.round(scaleWidth(64)),
              transform: [{ scale: glowPulse }],
            },
          ]}
        />

        {/* Twinkling Nakshatra Accents */}
        <Animated.View
          style={[
            styles.starDot,
            {
              top: scaleHeight(14),
              right: scaleWidth(18),
              opacity: star1,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.starDot,
            {
              bottom: scaleHeight(18),
              left: scaleWidth(16),
              opacity: star2,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.starDotSmall,
            {
              top: scaleHeight(34),
              left: scaleWidth(10),
              opacity: star2,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.starDotSmall,
            {
              bottom: scaleHeight(30),
              right: scaleWidth(12),
              opacity: star1,
            },
          ]}
        />

        {/* Outer Celestial Mandala Ring */}
        <Animated.View
          style={[
            styles.ringLayer,
            {
              opacity: haloOpacity,
              transform: [{ scale: haloScale }, { rotate: outerSpin }],
            },
          ]}
        >
          <Svg width={ringSize} height={ringSize} viewBox="0 0 210 210">
            <Circle
              cx="105"
              cy="105"
              r="98"
              stroke="rgba(217, 148, 38, 0.32)"
              strokeWidth="1.2"
              strokeDasharray="4 5"
              fill="none"
            />
            <Circle
              cx="105"
              cy="105"
              r="86"
              stroke="rgba(158, 27, 34, 0.16)"
              strokeWidth="1"
              fill="none"
            />
            <G>
              {ticks.map((t, idx) => (
                <Line
                  key={idx}
                  x1={t.x1}
                  y1={t.y1}
                  x2={t.x2}
                  y2={t.y2}
                  stroke={t.major ? colors.primary : colors.gold}
                  strokeWidth={t.major ? '1.8' : '1.2'}
                  strokeLinecap="round"
                  opacity={t.major ? 0.55 : 0.45}
                />
              ))}
            </G>
          </Svg>
        </Animated.View>

        {/* Inner Counter-Rotating Sacred Ring */}
        <Animated.View
          style={[
            styles.ringLayer,
            {
              opacity: haloOpacity,
              transform: [{ scale: haloScale }, { rotate: innerSpin }],
            },
          ]}
        >
          <Svg width={innerRingSize} height={innerRingSize} viewBox="0 0 156 156">
            <Circle
              cx="78"
              cy="78"
              r="72"
              stroke="rgba(217, 148, 38, 0.45)"
              strokeWidth="1.4"
              strokeDasharray="10 6 2 6"
              fill="none"
            />
          </Svg>
        </Animated.View>

        {/* Center SunLogo */}
        <Animated.View
          style={{
            opacity: sunOpacity,
            transform: [{ scale: sunScale }, { rotate: sunSpin }],
          }}
        >
          <SunLogo size={sunSize} color={colors.gold} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FAF8F5',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    elevation: 20,
  },
  centerCluster: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ambientGlow: {
    position: 'absolute',
    backgroundColor: 'rgba(217, 148, 38, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(217, 148, 38, 0.22)',
  },
  ringLayer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  starDot: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.gold,
  },
  starDotSmall: {
    position: 'absolute',
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
    backgroundColor: colors.primary,
  },
});
