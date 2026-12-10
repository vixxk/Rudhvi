export type RouteName =
  | 'user_login'
  | 'user_signup'
  | 'dashboard'
  | 'profile'
  | 'settings'
  | 'verified_astrologers'
  | 'ai_astrologers'
  | 'ai_chat'
  | 'palm_reading'
  | 'shop'
  | 'puja_booking'
  | 'chadhava'
  | 'subscriptions'
  | 'kundli'
  | 'saved_kundlis'
  | 'rashifal'
  | 'astrologer_landing'
  | 'astrologer_login'
  | 'astrologer_registration'
  | 'astrologer_application_status'
  | 'astrologer_dashboard'
  | 'astrologer_chat_history'
  | 'astrologer_settings'
  | 'astrologer_notifications'
  | 'astrologer_audio_call'
  | 'astrologer_video_call'
  | 'astrologer_support'
  | 'consultation_chat'
  | 'transaction_history'
  | 'recharge'
  | 'notifications';

export interface RouteItem {
  name: RouteName;
  params?: Record<string, any>;
  key: string;
}

export interface NavigationContextValue {
  currentRoute: RouteItem;
  routeHistory: RouteItem[];
  canGoBack: boolean;
  navigate: (name: RouteName, params?: Record<string, any>) => void;
  goBack: () => boolean;
  replace: (name: RouteName, params?: Record<string, any>) => void;
  reset: (name?: RouteName, params?: Record<string, any>) => void;
}
