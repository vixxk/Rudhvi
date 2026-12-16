import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, WebViewNavigation } from 'react-native-webview';
import { useResponsive } from '../../theme/useResponsive';
import { handleInAppWebViewNavigationRequest } from '../../utils/inAppWebViewUtils';

interface InAppWebViewModalProps {
  visible: boolean;
  url: string | null;
  title?: string;
  onClose: () => void;
}

export const InAppWebViewModal: React.FC<InAppWebViewModalProps> = ({
  visible,
  url,
  title = 'Rudhvi',
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const webViewRef = useRef<React.ElementRef<typeof WebView> | null>(null);

  const [activeUrl, setActiveUrl] = useState<string>('');
  const [canGoBack, setCanGoBack] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (visible && url) {
      setActiveUrl(url);
      setCanGoBack(false);
      setLoading(true);
    } else if (!visible) {
      setActiveUrl('');
      setCanGoBack(false);
    }
  }, [visible, url]);

  const handleBack = () => {
    if (canGoBack) {
      webViewRef.current?.goBack();
    } else {
      onClose();
    }
  };

  return (
    <Modal
      visible={visible && Boolean(activeUrl)}
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={handleBack}
    >
      <View
        style={[
          styles.container,
          {
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
          },
        ]}
      >
        <View
          style={[
            styles.header,
            {
              paddingHorizontal: scaleWidth(14),
              paddingVertical: scaleHeight(10),
            },
          ]}
        >
          <TouchableOpacity
            onPress={handleBack}
            style={[styles.iconBtn, { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) }]}
            activeOpacity={0.75}
          >
            <Ionicons name={canGoBack ? 'chevron-back' : 'shield-checkmark'} size={scaleFont(19)} color="#800000" />
          </TouchableOpacity>

          <Text style={[styles.headerTitle, { fontSize: scaleFont(15), marginHorizontal: scaleWidth(10) }]} numberOfLines={1}>
            {title}
          </Text>

          <View style={styles.rightActions}>
            <TouchableOpacity
              onPress={() => webViewRef.current?.reload()}
              style={[styles.iconBtn, { width: scaleWidth(34), height: scaleWidth(34), borderRadius: scaleWidth(17), marginRight: scaleWidth(6) }]}
              activeOpacity={0.75}
            >
              <Ionicons name="refresh" size={scaleFont(17)} color="#6E5A5A" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.iconBtn, { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) }]}
              activeOpacity={0.75}
            >
              <Ionicons name="close" size={scaleFont(20)} color="#800000" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.webContainer}>
          {Boolean(activeUrl) && (
            <WebView
              ref={webViewRef}
              source={{ uri: activeUrl }}
              javaScriptEnabled
              domStorageEnabled
              thirdPartyCookiesEnabled
              sharedCookiesEnabled
              setSupportMultipleWindows={false}
              javaScriptCanOpenWindowsAutomatically
              mixedContentMode="compatibility"
              originWhitelist={['*']}
              onShouldStartLoadWithRequest={(request) =>
                handleInAppWebViewNavigationRequest({
                  url: request.url,
                  onFallbackHttpUrl: (fb) => setActiveUrl(fb),
                })
              }
              onOpenWindow={(event) => {
                const targetUrl = String(event?.nativeEvent?.targetUrl || '').trim();
                if (/^https?:\/\//i.test(targetUrl)) {
                  setActiveUrl(targetUrl);
                }
              }}
              onNavigationStateChange={(navState: WebViewNavigation) => {
                setCanGoBack(Boolean(navState.canGoBack));
              }}
              onLoadProgress={({ nativeEvent }) => {
                if (nativeEvent.progress >= 0.85) setLoading(false);
              }}
              onLoadEnd={() => setLoading(false)}
              renderError={() => (
                <View style={[styles.errorContainer, { padding: scaleWidth(24) }]}>
                  <Ionicons name="cloud-offline-outline" size={scaleFont(42)} color="#9E1B22" />
                  <Text style={[styles.errorText, { fontSize: scaleFont(14), marginTop: scaleHeight(10) }]}>
                    Unable to load page right now.
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      setLoading(true);
                      webViewRef.current?.reload();
                    }}
                    style={[
                      styles.retryBtn,
                      {
                        marginTop: scaleHeight(14),
                        paddingHorizontal: scaleWidth(20),
                        paddingVertical: scaleHeight(10),
                        borderRadius: scaleWidth(10),
                      },
                    ]}
                  >
                    <Text style={[styles.retryBtnText, { fontSize: scaleFont(13) }]}>Retry</Text>
                  </TouchableOpacity>
                </View>
              )}
            />
          )}

          {loading && (
            <View style={styles.loadingOverlay} pointerEvents="none">
              <ActivityIndicator size="large" color="#9E1B22" />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FCFAF7',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FCFAF7',
    borderBottomWidth: 1,
    borderBottomColor: '#EFE4D8',
  },
  iconBtn: {
    backgroundColor: '#FAF5EA',
    borderWidth: 1,
    borderColor: '#EADCCF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontWeight: '700',
    color: '#800000',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  webContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(252, 250, 247, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FCFAF7',
  },
  errorText: {
    color: '#4A3636',
    fontWeight: '600',
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: '#9E1B22',
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

export default InAppWebViewModal;
