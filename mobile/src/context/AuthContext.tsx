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

export function buildFormattedUserSession(userData: Partial<UserSession> & Record<string, any>): UserSession {
  const cleanDigits = String(userData.mobileNumber || '').replace(/[^0-9]/g, '');
  const resolvedMobile = String(userData.mobileNumber || '').trim() || cleanDigits;
  return {
    ...(userData as UserSession),
    mobileNumber: resolvedMobile,
    userId: userData.userId || `user_${cleanDigits || 'guest'}`,
    fullName: userData.fullName || 'Devotee',
    isMobileVerified: userData.isMobileVerified ?? true,
    token: userData.token || `rudhvi_token_${Date.now()}`,
  };
}

export function buildFormattedAstrologerSession(
  astrologerData: Partial<AstrologerSession> & Record<string, any>
): AstrologerSession {
  const resolvedPhoto =
    astrologerData.profilePhoto ||
    astrologerData.avatarUrl ||
    astrologerData.profilePhotoUri ||
    astrologerData.photo ||
    astrologerData.image;

  return {
    ...(astrologerData as AstrologerSession),
    _id: astrologerData._id || `astro_${Date.now()}`,
    name: astrologerData.name || 'Acharya Rajesh Sharma',
    displayName: astrologerData.displayName || astrologerData.name || 'Acharya Rajesh Sharma',
    profilePhoto: resolvedPhoto,
    avatarUrl: resolvedPhoto,
    email: astrologerData.email || 'acharya@rudhvi.in',
    isVerified: astrologerData.isVerified ?? true,
    token: astrologerData.token || `rudhvi_astro_token_${Date.now()}`,
  };
}

export async function persistPendingUserSession(userData: Partial<UserSession> & Record<string, any>): Promise<UserSession> {
  const formattedUser = buildFormattedUserSession(userData);
  await Promise.all([
    AsyncStorage.setItem(STORAGE_KEY_USER_SESSION, JSON.stringify(formattedUser)),
    AsyncStorage.removeItem(STORAGE_KEY_ASTROLOGER_SESSION),
  ]);
  return formattedUser;
}

export async function persistPendingAstrologerSession(
  astrologerData: Partial<AstrologerSession> & Record<string, any>
): Promise<AstrologerSession> {
  const formattedAstro = buildFormattedAstrologerSession(astrologerData);
  await Promise.all([
    AsyncStorage.setItem(STORAGE_KEY_ASTROLOGER_SESSION, JSON.stringify(formattedAstro)),
    AsyncStorage.removeItem(STORAGE_KEY_USER_SESSION),
    formattedAstro.profilePhoto
      ? AsyncStorage.setItem('@rudhvi_astrologer_avatar', formattedAstro.profilePhoto)
      : Promise.resolve(),
  ]);
  return formattedAstro;
}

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
        // Bound AsyncStorage wait in case native storage ever stalls, without rushing valid reads
        const timeoutPromise = new Promise<[string | null, string | null]>((resolve) =>
          setTimeout(() => resolve([null, null]), 4000)
        );
        const [storedUserJson, storedAstroJson] = await Promise.race([
          Promise.all([
            AsyncStorage.getItem(STORAGE_KEY_USER_SESSION),
            AsyncStorage.getItem(STORAGE_KEY_ASTROLOGER_SESSION),
          ]),
          timeoutPromise,
        ]);

        if (isMounted) {
          // Devotee Session
          let hasRestoredUser = false;
          if (storedUserJson) {
            try {
              const parsedUser: UserSession = JSON.parse(storedUserJson);
              if (parsedUser && (parsedUser.userId || parsedUser.mobileNumber)) {
                const normalizedUser = buildFormattedUserSession(parsedUser);
                setUser(normalizedUser);
                setIsAuthenticated(true);
                setSessionToken(normalizedUser.token || null);
                hasRestoredUser = true;
              }
            } catch (err) {
              console.warn('Failed parsing stored devotee session:', err);
            }
          }

          // Astrologer Session
          if (storedAstroJson && !hasRestoredUser) {
            try {
              const parsedAstro: AstrologerSession = JSON.parse(storedAstroJson);
              if (parsedAstro && (parsedAstro.email || parsedAstro.phone || parsedAstro._id)) {
                setAstrologer(parsedAstro);
                setIsAstrologerAuthenticated(true);
                if (parsedAstro.token) {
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
      const formattedUser = buildFormattedUserSession(userData);

      setUser(formattedUser);
      setIsAuthenticated(true);
      setAstrologer(null);
      setIsAstrologerAuthenticated(false);
      setSessionToken(formattedUser.token || null);

      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEY_USER_SESSION, JSON.stringify(formattedUser)),
        AsyncStorage.removeItem(STORAGE_KEY_ASTROLOGER_SESSION),
      ]);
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
      const formattedAstro = buildFormattedAstrologerSession(astrologerData);

      setAstrologer(formattedAstro);
      setIsAstrologerAuthenticated(true);
      setUser(null);
      setIsAuthenticated(false);
      setSessionToken(formattedAstro.token || null);

      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEY_ASTROLOGER_SESSION, JSON.stringify(formattedAstro)),
        AsyncStorage.removeItem(STORAGE_KEY_USER_SESSION),
        formattedAstro.profilePhoto
          ? AsyncStorage.setItem('@rudhvi_astrologer_avatar', formattedAstro.profilePhoto)
          : Promise.resolve(),
      ]);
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
