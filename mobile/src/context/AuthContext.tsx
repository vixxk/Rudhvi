import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setSessionToken } from '../api/apiClient';

export interface UserSession {
  userId: string;
  fullName: string;
  mobileNumber: string;
  isMobileVerified: boolean;
  gender?: string;
  dateOfBirth?: string;
  email?: string;
  preferredLanguage?: string;
  token?: string;
  avatarUrl?: string;
  birthTime?: string;
  birthPeriod?: 'AM' | 'PM';
  birthPlace?: {
    city: string;
    district?: string;
    state: string;
    pincode?: string;
    country?: string;
  };
  gotra?: string;
  maritalStatus?: string;
  occupation?: string;
  rashi?: string;
  nakshatra?: string;
  lagna?: string;
  manglikStatus?: string;
  primaryConcern?: string;
  deliveryAddress?: {
    fullName: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    district?: string;
    state: string;
    pincode: string;
    country?: string;
    phoneNumber?: string;
  };
}

export interface AstrologerSession {
  _id: string;
  name: string;
  displayName?: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  profilePhoto?: string;
  specialization?: string[];
  isVerified?: boolean;
  isOnline?: boolean;
  status?: string;
  rawStatus?: string;
  payoutUpiId?: string;
  primarySpecialization?: string;
  experience?: number;
  pricing?: {
    chatRate?: number;
    callRate?: number;
    videoRate?: number;
  };
  token?: string;
}

export interface AuthContextType {
  // Devotee Auth
  user: UserSession | null;
  isAuthenticated: boolean;
  login: (userData: UserSession) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (partial: Partial<UserSession>) => Promise<void>;

  // Astrologer Auth
  astrologer: AstrologerSession | null;
  isAstrologerAuthenticated: boolean;
  loginAstrologerSession: (astrologerData: AstrologerSession) => Promise<void>;
  logoutAstrologer: () => Promise<void>;
  updateAstrologer: (partial: Partial<AstrologerSession>) => Promise<void>;

  isLoading: boolean;
}

const STORAGE_KEY_USER_SESSION = '@rudhvi_auth_user_session';
const STORAGE_KEY_ASTROLOGER_SESSION = '@rudhvi_auth_astrologer_session';

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  login: async () => {},
  logout: async () => {},
  updateUser: async () => {},

  astrologer: null,
  isAstrologerAuthenticated: false,
  loginAstrologerSession: async () => {},
  logoutAstrologer: async () => {},
  updateAstrologer: async () => {},

  isLoading: true,
});

export function AuthProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [user, setUser] = useState<UserSession | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  const [astrologer, setAstrologer] = useState<AstrologerSession | null>(null);
  const [isAstrologerAuthenticated, setIsAstrologerAuthenticated] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Restore stored sessions on app launch
  useEffect(() => {
    let isMounted = true;

    const restoreAllSessions = async () => {
      try {
        const [storedUserJson, storedAstroJson] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY_USER_SESSION),
          AsyncStorage.getItem(STORAGE_KEY_ASTROLOGER_SESSION),
        ]);

        if (isMounted) {
          // Devotee Session
          if (storedUserJson) {
            try {
              const parsedUser: UserSession = JSON.parse(storedUserJson);
              if (parsedUser && parsedUser.mobileNumber) {
                setUser(parsedUser);
                setIsAuthenticated(true);
                setSessionToken(parsedUser.token || null);
              }
            } catch (err) {
              console.warn('Failed parsing stored devotee session:', err);
            }
          }

          // Astrologer Session
          if (storedAstroJson) {
            try {
              const parsedAstro: AstrologerSession = JSON.parse(storedAstroJson);
              if (parsedAstro && (parsedAstro.email || parsedAstro.phone || parsedAstro._id)) {
                setAstrologer(parsedAstro);
                setIsAstrologerAuthenticated(true);
                if (!storedUserJson && parsedAstro.token) {
                  setSessionToken(parsedAstro.token);
                }
              }
            } catch (err) {
              console.warn('Failed parsing stored astrologer session:', err);
            }
          }
        }
      } catch (error) {
        console.warn('Failed to restore auth sessions from storage:', error);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    restoreAllSessions();

    return () => {
      isMounted = false;
    };
  }, []);

  // --- Devotee Actions ---
  const login = useCallback(async (userData: UserSession) => {
    try {
      const formattedUser: UserSession = {
        ...userData,
        userId: userData.userId || `user_${userData.mobileNumber.replace(/[^0-9]/g, '')}`,
        isMobileVerified: true,
        token: userData.token || `rudhvi_token_${Date.now()}`,
      };

      setUser(formattedUser);
      setIsAuthenticated(true);
      setSessionToken(formattedUser.token || null);

      await AsyncStorage.setItem(STORAGE_KEY_USER_SESSION, JSON.stringify(formattedUser));
    } catch (error) {
      console.warn('Failed to save user session to storage:', error);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      setUser(null);
      setIsAuthenticated(false);
      setSessionToken(null);
      await AsyncStorage.removeItem(STORAGE_KEY_USER_SESSION);
    } catch (error) {
      console.warn('Failed to clear user session from storage:', error);
    }
  }, []);

  const updateUser = useCallback(async (partial: Partial<UserSession>) => {
    setUser((prev) => {
      if (!prev) return null;
      const updated = { ...prev, ...partial };
      AsyncStorage.setItem(STORAGE_KEY_USER_SESSION, JSON.stringify(updated)).catch((err) => {
        console.warn('Failed to update user session in storage:', err);
      });
      return updated;
    });
  }, []);

  // --- Astrologer Actions ---
  const loginAstrologerSession = useCallback(async (astrologerData: AstrologerSession) => {
    try {
      const resolvedPhoto =
        (astrologerData as any).profilePhoto ||
        (astrologerData as any).avatarUrl ||
        (astrologerData as any).profilePhotoUri ||
        (astrologerData as any).photo ||
        (astrologerData as any).image;

      const formattedAstro: AstrologerSession = {
        ...astrologerData,
        _id: astrologerData._id || `astro_${Date.now()}`,
        name: astrologerData.name || 'Acharya Rajesh Sharma',
        displayName: astrologerData.displayName || astrologerData.name || 'Acharya Rajesh Sharma',
        profilePhoto: resolvedPhoto,
        avatarUrl: resolvedPhoto,
        email: astrologerData.email || 'acharya@rudhvi.in',
        isVerified: astrologerData.isVerified ?? true,
        token: astrologerData.token || `rudhvi_astro_token_${Date.now()}`,
      };

      setAstrologer(formattedAstro);
      setIsAstrologerAuthenticated(true);
      setSessionToken(formattedAstro.token || null);

      await AsyncStorage.setItem(STORAGE_KEY_ASTROLOGER_SESSION, JSON.stringify(formattedAstro));
      if (resolvedPhoto) {
        await AsyncStorage.setItem('@rudhvi_astrologer_avatar', resolvedPhoto);
      }
    } catch (error) {
      console.warn('Failed to save astrologer session to storage:', error);
    }
  }, []);

  const logoutAstrologer = useCallback(async () => {
    try {
      setAstrologer(null);
      setIsAstrologerAuthenticated(false);
      await AsyncStorage.removeItem(STORAGE_KEY_ASTROLOGER_SESSION);
    } catch (error) {
      console.warn('Failed to clear astrologer session from storage:', error);
    }
  }, []);

  const updateAstrologer = useCallback(async (partial: Partial<AstrologerSession>) => {
    setAstrologer((prev) => {
      if (!prev) return null;
      const updated = { ...prev, ...partial };
      AsyncStorage.setItem(STORAGE_KEY_ASTROLOGER_SESSION, JSON.stringify(updated)).catch((err) => {
        console.warn('Failed to update astrologer session in storage:', err);
      });
      const resolvedPhoto = partial.profilePhoto || partial.avatarUrl || (partial as any).profilePhotoUri;
      if (resolvedPhoto) {
        AsyncStorage.setItem('@rudhvi_astrologer_avatar', resolvedPhoto).catch(() => {});
      }
      return updated;
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        login,
        logout,
        updateUser,

        astrologer,
        isAstrologerAuthenticated,
        loginAstrologerSession,
        logoutAstrologer,
        updateAstrologer,

        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
