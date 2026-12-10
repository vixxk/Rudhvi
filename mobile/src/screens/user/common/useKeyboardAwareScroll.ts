import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  ScrollView,
  Keyboard,
  Platform,
  LayoutChangeEvent,
  NativeSyntheticEvent,
  NativeScrollEvent,
  useWindowDimensions,
} from 'react-native';

export type KeyboardTargetViewRef = React.RefObject<React.ComponentRef<typeof View> | null>;

/**
 * Coordinates ScrollView bottom padding and auto-scrolling so focused inputs
 * (such as Coupon Code and PIN Code boxes) stay visible above the software keyboard
 * across all phone screen sizes and Android/iOS keyboard modes.
 */
export function useKeyboardAwareScroll() {
  const { height: windowHeight } = useWindowDimensions();
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [rootHeight, setRootHeight] = useState(0);
  const [baselineHeight, setBaselineHeight] = useState(0);

  const keyboardHeightRef = useRef(0);
  const baselineHeightRef = useRef(0);
  const scrollYRef = useRef(0);
  const pendingTargetRef = useRef<KeyboardTargetViewRef | null>(null);
  const adjustTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollTargetIntoView = useCallback(
    (targetRef: KeyboardTargetViewRef | null, kbHeight: number) => {
      if (!targetRef?.current || kbHeight <= 0) return;

      const node = targetRef.current as unknown as {
        measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void;
      };
      node.measureInWindow?.((_x, cardY, _w, cardH) => {
        if (!cardH && !cardY) return;
        const keyboardTopY = windowHeight - kbHeight;
        const margin = 18;
        const cardBottom = cardY + cardH;

        const scroller = scrollViewRef.current as unknown as {
          scrollTo?: (opts: { y: number; animated?: boolean }) => void;
        } | null;

        if (cardBottom > keyboardTopY - margin) {
          const delta = cardBottom - (keyboardTopY - margin);
          scroller?.scrollTo?.({
            y: Math.max(0, scrollYRef.current + delta),
            animated: true,
          });
        } else if (cardY < 72) {
          const deltaUp = 72 - cardY;
          scroller?.scrollTo?.({
            y: Math.max(0, scrollYRef.current - deltaUp),
            animated: true,
          });
        }
      });
    },
    [windowHeight]
  );

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (e: { endCoordinates?: { height?: number } }) => {
      const nextHeight = e?.endCoordinates?.height ?? 0;
      if (nextHeight <= 0) return;
      keyboardHeightRef.current = nextHeight;
      setKeyboardHeight(nextHeight);

      if (pendingTargetRef.current) {
        if (adjustTimerRef.current) clearTimeout(adjustTimerRef.current);
        adjustTimerRef.current = setTimeout(() => {
          scrollTargetIntoView(pendingTargetRef.current, nextHeight);
        }, 90);
      }
    };

    const onHide = () => {
      keyboardHeightRef.current = 0;
      setKeyboardHeight(0);
      pendingTargetRef.current = null;
      if (adjustTimerRef.current) {
        clearTimeout(adjustTimerRef.current);
        adjustTimerRef.current = null;
      }
    };

    const showSub = Keyboard.addListener(showEvent, onShow);
    const hideSub = Keyboard.addListener(hideEvent, onHide);
    const didShowSub =
      Platform.OS === 'ios' ? Keyboard.addListener('keyboardDidShow', onShow) : null;

    return () => {
      showSub.remove();
      hideSub.remove();
      didShowSub?.remove();
      if (adjustTimerRef.current) clearTimeout(adjustTimerRef.current);
    };
  }, [scrollTargetIntoView]);

  const onRootLayout = useCallback((e: LayoutChangeEvent) => {
    const h = e?.nativeEvent?.layout?.height ?? 0;
    if (h <= 0) return;
    setRootHeight(h);
    if (keyboardHeightRef.current === 0 || h > baselineHeightRef.current) {
      baselineHeightRef.current = h;
      setBaselineHeight(h);
    }
  }, []);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollYRef.current = e.nativeEvent.contentOffset.y;
  }, []);

  const keepElementAboveKeyboard = useCallback(
    (targetRef: KeyboardTargetViewRef) => {
      pendingTargetRef.current = targetRef;
      const kbH = keyboardHeightRef.current;
      if (kbH > 0) {
        if (adjustTimerRef.current) clearTimeout(adjustTimerRef.current);
        adjustTimerRef.current = setTimeout(() => {
          scrollTargetIntoView(targetRef, kbH);
        }, 60);
      }
    },
    [scrollTargetIntoView]
  );

  // Detect whether Android resized the underlying Activity window already
  let osShrunk = 0;
  if (keyboardHeight > 0 && rootHeight > 0 && baselineHeight > 0) {
    osShrunk = Math.max(0, baselineHeight - rootHeight);
  }

  const effectiveKeyboardPadding =
    keyboardHeight > 0 ? Math.max(0, keyboardHeight - osShrunk) + 16 : 0;

  return {
    scrollViewRef,
    isKeyboardVisible: keyboardHeight > 0,
    keyboardHeight,
    effectiveKeyboardPadding,
    onRootLayout,
    onScroll,
    keepElementAboveKeyboard,
  };
}
