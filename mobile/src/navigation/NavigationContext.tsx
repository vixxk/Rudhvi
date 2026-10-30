import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { BackHandler } from 'react-native';
import { RouteName, RouteItem, NavigationContextValue } from './types';

const NavigationContext = createContext<NavigationContextValue | null>(null);

let routeCounter = 0;
const createRoute = (name: RouteName, params?: Record<string, any>): RouteItem => {
  routeCounter += 1;
  return {
    name,
    params,
    key: `${name}_${Date.now()}_${routeCounter}`,
  };
};

export const NavigationProvider: React.FC<{
  initialRoute?: RouteName;
  children: React.ReactNode;
}> = ({ initialRoute = 'dashboard', children }) => {
  const [history, setHistory] = useState<RouteItem[]>([createRoute(initialRoute)]);

  const historyRef = useRef(history);
  historyRef.current = history;

  const currentRoute = history[history.length - 1] || createRoute('dashboard');
  const canGoBack = history.length > 1;

  const navigate = useCallback((name: RouteName, params?: Record<string, any>) => {
    setHistory((prev) => {
      const top = prev[prev.length - 1];
      // Avoid pushing exact same route with same params back-to-back
      if (
        top &&
        top.name === name &&
        JSON.stringify(top.params || {}) === JSON.stringify(params || {})
      ) {
        return prev;
      }
      return [...prev, createRoute(name, params)];
    });
  }, []);

  const goBack = useCallback((): boolean => {
    let handled = false;
    setHistory((prev) => {
      if (prev.length > 1) {
        handled = true;
        return prev.slice(0, -1);
      }
      return prev;
    });
    return handled;
  }, []);

  const replace = useCallback((name: RouteName, params?: Record<string, any>) => {
    setHistory((prev) => {
      const newRoute = createRoute(name, params);
      if (prev.length <= 1) {
        return [newRoute];
      }
      return [...prev.slice(0, -1), newRoute];
    });
  }, []);

  const reset = useCallback((name: RouteName = 'dashboard', params?: Record<string, any>) => {
    setHistory([createRoute(name, params)]);
  }, []);

  // Mobile device hardware/gesture back button handling
  useEffect(() => {
    const onHardwareBackPress = () => {
      if (historyRef.current.length > 1) {
        goBack();
        return true;
      }
      return false;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', onHardwareBackPress);
    return () => backSub.remove();
  }, [goBack]);

  const value: NavigationContextValue = {
    currentRoute,
    routeHistory: history,
    canGoBack,
    navigate,
    goBack,
    replace,
    reset,
  };

  return (
    <NavigationContext.Provider value={value}>
      {children}
    </NavigationContext.Provider>
  );
};

export function useAppNavigation(): NavigationContextValue {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error('useAppNavigation must be used within a NavigationProvider');
  }
  return context;
}
