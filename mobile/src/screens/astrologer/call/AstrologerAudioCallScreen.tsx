import React from 'react';
import AstrologerCallHistoryView from './AstrologerCallHistoryView';

export interface AstrologerAudioCallScreenProps {
  onBackPress: () => void;
  sessionId?: string;
  devoteeName?: string;
  ratePerMin?: number;
  currentLanguage?: string;
  astrologerData?: any;
}

export const AstrologerAudioCallScreen: React.FC<AstrologerAudioCallScreenProps> = (props) => (
  <AstrologerCallHistoryView channel="audio" {...props} />
);

export default AstrologerAudioCallScreen;
