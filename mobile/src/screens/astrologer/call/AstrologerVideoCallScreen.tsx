import React from 'react';
import AstrologerCallHistoryView from './AstrologerCallHistoryView';

export interface AstrologerVideoCallScreenProps {
  onBackPress: () => void;
  sessionId?: string;
  devoteeName?: string;
  ratePerMin?: number;
  currentLanguage?: string;
  astrologerData?: any;
}

export const AstrologerVideoCallScreen: React.FC<AstrologerVideoCallScreenProps> = (props) => (
  <AstrologerCallHistoryView channel="video" {...props} />
);

export default AstrologerVideoCallScreen;
