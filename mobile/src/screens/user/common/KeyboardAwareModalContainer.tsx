import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Modal,
  View,
  Keyboard,
  Platform,
  StyleSheet,
  TouchableOpacity,
  LayoutChangeEvent,
  useWindowDimensions,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../theme/useResponsive';

export interface KeyboardModalMetrics {
  /** Raw keyboard height reported by RN Keyboard events (0 when closed) */
  keyboardHeight: number;
  /** Bottom padding required to sit cleanly above the keyboard without double-offsetting */
  bottomOffset: number;
  /** Whether keyboard is currently open */
  isKeyboardVisible: boolean;
  /** Maximum safe height available for the modal card/sheet above keyboard & safe area */
  maxCardHeight: number;
  /** Attach to the full-screen modal root View to detect OEM/OS Dialog resize behavior */
  onOverlayLayout: (e: LayoutChangeEvent) => void;
}

/**
 * Tracks keyboard height relative to the actual Modal container height.
 * Automatically adapts to Android OEMs/API levels where transparent Modal windows
 * stay full-screen behind the keyboard vs devices that natively resize the Modal Dialog,
 * as well as iOS devices and tablets.
 */
export function useKeyboardModalMetrics(
  visible: boolean,
  variant: 'sheet' | 'center' = 'sheet',
  maxHeightRatio?: number
): KeyboardModalMetrics {
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { scaleHeight } = useResponsive();

  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [overlayHeight, setOverlayHeight] = useState(0);
  const baselineHeightRef = useRef(0);
  const [baselineHeight, setBaselineHeight] = useState(0);
  const keyboardHeightRef = useRef(0);

  useEffect(() => {
    if (!visible) {
      keyboardHeightRef.current = 0;
      setKeyboardHeight(0);
      baselineHeightRef.current = 0;
      setBaselineHeight(0);
      setOverlayHeight(0);
      return;
    }

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (e: { endCoordinates?: { height?: number } }) => {
      const nextHeight = e?.endCoordinates?.height ?? 0;
      if (nextHeight > 0) {
        keyboardHeightRef.current = nextHeight;
        setKeyboardHeight(nextHeight);
      }
    };

    const onHide = () => {
      keyboardHeightRef.current = 0;
      setKeyboardHeight(0);
    };

    const showSub = Keyboard.addListener(showEvent, onShow);
    const hideSub = Keyboard.addListener(hideEvent, onHide);
    // Catch orientation / predictive-bar resize changes while keyboard remains open
    const didShowSub =
      Platform.OS === 'ios' ? Keyboard.addListener('keyboardDidShow', onShow) : null;

    return () => {
      showSub.remove();
      hideSub.remove();
      didShowSub?.remove();
    };
  }, [visible]);

  const onOverlayLayout = useCallback((e: LayoutChangeEvent) => {
    const h = e?.nativeEvent?.layout?.height ?? 0;
    if (h <= 0) return;
    setOverlayHeight(h);
    // Update unshrunk baseline whenever keyboard is closed or when overlay grows larger
    if (keyboardHeightRef.current === 0 || h > baselineHeightRef.current) {
      baselineHeightRef.current = h;
      setBaselineHeight(h);
    }
  }, []);

  const viewportHeight = overlayHeight > 0 ? overlayHeight : windowHeight;

  let osShrunk = 0;
  if (keyboardHeight > 0 && overlayHeight > 0) {
    if (baselineHeight > 0) {
      osShrunk = Math.max(0, baselineHeight - overlayHeight);
    } else if (overlayHeight < windowHeight - Math.min(120, keyboardHeight * 0.45)) {
      // AutoFocus modal opened while OS already shrank window
      osShrunk = Math.max(0, windowHeight - overlayHeight);
    }
  }

  const effectiveOffset = keyboardHeight > 0 ? Math.max(0, keyboardHeight - osShrunk) : 0;
  const breathingGap =
    keyboardHeight > 0
      ? variant === 'center'
        ? scaleHeight(8)
        : effectiveOffset > 0
        ? scaleHeight(4)
        : 0
      : 0;
  const bottomOffset = effectiveOffset + breathingGap;

  const topClearance = Math.max(insets.top, scaleHeight(16)) + scaleHeight(10);
  const availableAboveKeyboard = Math.max(200, viewportHeight - bottomOffset - topClearance);

  const ratio = maxHeightRatio ?? (variant === 'sheet' ? 0.9 : 0.85);
  const idleMaxHeight = Math.max(240, Math.min(viewportHeight * ratio, viewportHeight - topClearance));
  const maxCardHeight = keyboardHeight > 0 ? availableAboveKeyboard : idleMaxHeight;

  return {
    keyboardHeight,
    bottomOffset,
    isKeyboardVisible: keyboardHeight > 0,
    maxCardHeight,
    onOverlayLayout,
  };
}

export interface KeyboardAwareModalOverlayProps {
  visible: boolean;
  variant?: 'sheet' | 'center';
  maxHeightRatio?: number;
  backdropColor?: string;
  onBackdropPress?: () => void;
  overlayStyle?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode | ((metrics: KeyboardModalMetrics) => React.ReactNode);
}

/**
 * Drop-in container rendered inside `<Modal>` that measures viewport & IME height,
 * keeping bottom sheets and centered popups safely positioned above the keyboard
 * across Android OEMs, iOS devices, phones, and tablets.
 */
export function KeyboardAwareModalOverlay({
  visible,
  variant = 'sheet',
  maxHeightRatio,
  backdropColor = 'rgba(0, 0, 0, 0.52)',
  onBackdropPress,
  overlayStyle,
  contentContainerStyle,
  children,
}: KeyboardAwareModalOverlayProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleHeight } = useResponsive();
  const metrics = useKeyboardModalMetrics(visible, variant, maxHeightRatio);

  const handleBackdrop = () => {
    Keyboard.dismiss();
    onBackdropPress?.();
  };

  return (
    <View
      onLayout={metrics.onOverlayLayout}
      style={[
        styles.overlayBase,
        variant === 'center' ? styles.centerAlign : styles.sheetAlign,
        {
          backgroundColor: backdropColor,
          paddingTop: metrics.isKeyboardVisible
            ? Math.max(insets.top, scaleHeight(12)) + scaleHeight(6)
            : variant === 'center'
            ? Math.max(insets.top, scaleHeight(16))
            : Math.max(insets.top, scaleHeight(16)),
          paddingBottom:
            metrics.bottomOffset > 0
              ? metrics.bottomOffset
              : variant === 'center'
              ? Math.max(insets.bottom, scaleHeight(16))
              : 0,
        },
        overlayStyle,
      ]}
    >
      <TouchableOpacity
        style={StyleSheet.absoluteFill}
        activeOpacity={1}
        onPress={handleBackdrop}
        accessibilityLabel="Close popup"
      />
      <View
        style={[
          variant === 'center' ? styles.centerWrapper : styles.sheetWrapper,
          contentContainerStyle,
        ]}
        pointerEvents="box-none"
      >
        {typeof children === 'function' ? children(metrics) : children}
      </View>
    </View>
  );
}

export interface KeyboardAwareModalProps extends KeyboardAwareModalOverlayProps {
  onRequestClose: () => void;
  animationType?: 'none' | 'slide' | 'fade';
  /** Extra modals (e.g., confirmation dialogs) mounted sibling inside the Modal tree */
  extraContent?: React.ReactNode;
}

/**
 * Full `<Modal>` + adaptive keyboard avoidance container for devotee app popups.
 */
export function KeyboardAwareModal({
  visible,
  onRequestClose,
  animationType,
  variant = 'sheet',
  onBackdropPress,
  extraContent,
  ...rest
}: KeyboardAwareModalProps): React.JSX.Element {
  const handleClose = () => {
    Keyboard.dismiss();
    onRequestClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType={animationType ?? (variant === 'center' ? 'fade' : 'slide')}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={handleClose}
    >
      <KeyboardAwareModalOverlay
        visible={visible}
        variant={variant}
        onBackdropPress={onBackdropPress ?? handleClose}
        {...rest}
      />
      {extraContent}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlayBase: {
    flex: 1,
    width: '100%',
  },
  sheetAlign: {
    justifyContent: 'flex-end',
  },
  centerAlign: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetWrapper: {
    width: '100%',
    justifyContent: 'flex-end',
  },
  centerWrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default KeyboardAwareModal;
