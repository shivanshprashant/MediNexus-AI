import { useState, useCallback } from 'react';

export type LocationStatus = 'idle' | 'detecting' | 'detected' | 'denied' | 'unavailable' | 'timeout' | 'insecure';

export interface LocationData {
  latitude: number | null;
  longitude: number | null;
  status: LocationStatus;
  errorMsg: string | null;
}

export function usePatientLocation() {
  const [location, setLocation] = useState<LocationData>({
    latitude: null,
    longitude: null,
    status: 'idle',
    errorMsg: null,
  });

  const requestLocation = useCallback(() => {
    setLocation(prev => ({ ...prev, status: 'detecting', errorMsg: null }));

    if (window.isSecureContext === false) {
      setLocation({ latitude: null, longitude: null, status: 'insecure', errorMsg: 'Geolocation requires a secure context (HTTPS or localhost). If you are accessing via LAN IP, please use HTTPS.' });
      return;
    }

    if (!navigator.geolocation) {
      setLocation({ latitude: null, longitude: null, status: 'unavailable', errorMsg: 'Geolocation is not supported by your browser.' });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          status: 'detected',
          errorMsg: null,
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
        setLocation({ latitude: null, longitude: null, status, errorMsg });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  }, []);

  return { location, requestLocation, setLocation };
}
