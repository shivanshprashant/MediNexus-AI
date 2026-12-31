import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect } from 'react';

export type LocationStatus = 'idle' | 'detecting' | 'detected' | 'denied' | 'unavailable' | 'timeout' | 'insecure';

export interface LocationData {
  latitude: number | null;
  longitude: number | null;
  status: LocationStatus;
  errorMsg: string | null;
  timestamp: number | null;
}

export interface LocationContextValue {
  location: LocationData;
  requestLocation: () => void;
  setLocation: React.Dispatch<React.SetStateAction<LocationData>>;
}

const LocationContext = createContext<LocationContextValue | undefined>(undefined);

export const LocationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [location, setLocation] = useState<LocationData>({
    latitude: null,
    longitude: null,
    status: 'idle',
    errorMsg: null,
    timestamp: null,
  });

  const requestLocation = useCallback(() => {
    console.log('[LocationContext] requestLocation called. Current status:', location.status);
    setLocation(prev => ({ ...prev, status: 'detecting', errorMsg: null }));

    if (window.isSecureContext === false) {
      setLocation({ latitude: null, longitude: null, status: 'insecure', errorMsg: 'Geolocation requires a secure context (HTTPS or localhost). If you are accessing via LAN IP, please use HTTPS.', timestamp: null });
      return;
    }

    if (!navigator.geolocation) {
      setLocation({ latitude: null, longitude: null, status: 'unavailable', errorMsg: 'Geolocation is not supported by your browser.', timestamp: null });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          status: 'detected',
          errorMsg: null,
          timestamp: Date.now(),
        });
      },
      (error) => {
        let status: LocationStatus = 'unavailable';
        let errorMsg = 'Failed to retrieve location.';
        if (error.code === error.PERMISSION_DENIED) {
          status = 'denied';
          errorMsg = 'Location permission was denied. Please enable it in your browser settings.';
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          status = 'unavailable';
          errorMsg = 'Location information is unavailable right now.';
        } else if (error.code === error.TIMEOUT) {
          status = 'timeout';
          errorMsg = 'The request to get user location timed out.';
        }
        setLocation({ latitude: null, longitude: null, status, errorMsg, timestamp: null });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  }, []);

  return (
    <LocationContext.Provider value={{ location, requestLocation, setLocation }}>
      {children}
    </LocationContext.Provider>
  );
};

export function useLocationContext() {
  const context = useContext(LocationContext);
  if (context === undefined) {
    throw new Error('useLocationContext must be used within a LocationProvider');
  }
  return context;
}
