/**
 * app/discovery-map/page.tsx
 * Location discovery page with map
 */

'use client';

import { useEffect, useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useGeolocation, LocationData } from '@/hooks/useGeolocation';

// Dynamically import Leaflet map (prevents SSR issues)
const MapComponent = dynamic(() => import('@/components/LocationMapdefault'), {
  ssr: false,
  loading: () => <div style={styles.mapPlaceholder}>Loading map...</div>,
});

interface NearbyUser {
  user_id: string;
  username: string;
  distance_km: number;
  latitude: number;
  longitude: number;
  profile_picture_url: string | null;
}

export default function DiscoveryMapPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [radius, setRadius] = useState(5);
  const [nearbyUsers, setNearbyUsers] = useState<NearbyUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isSavingLocation, setIsSavingLocation] = useState(false);
  const updateIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Get current user on mount
  useEffect(() => {
    async function getCurrentUser() {
      try {
        const response = await fetch('/api/auth/session');
        const data = await response.json();

        if (data.authenticated && data.user) {
          setCurrentUser(data.user);
        } else {
          router.push('/auth/login');
        }
      } catch (err) {
        console.error('Error getting current user:', err);
        router.push('/auth/login');
      }
    }

    getCurrentUser();
  }, [router]);

  // Geolocation hook
  const {
    location,
    error: locationError,
    loading: locationLoading,
    isWatching,
  } = useGeolocation({
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 0,
    autoStart: true,
  });

  // Save location to database
  const saveLocation = async (loc: LocationData) => {
    if (!currentUser) return;

    try {
      console.log('Saving location to database:', loc);
      setIsSavingLocation(true);

      const response = await fetch('/api/location/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: currentUser.id,
          latitude: loc.latitude,
          longitude: loc.longitude,
          accuracy: loc.accuracy,
          altitude: loc.altitude,
          heading: loc.heading,
          speed: loc.speed,
        }),
      });

      const data = await response.json();

      if (!data.success) {
        console.error('Failed to save location:', data.error);
        setError(data.error || 'Failed to save location');
        return;
      }

      console.log('Location saved successfully');
    } catch (err: any) {
      console.error('Save location error:', err);
      setError(err.message || 'Failed to save location');
    } finally {
      setIsSavingLocation(false);
    }
  };

   const fetchNearbyUsers = async (loc: LocationData) => {
  if (!currentUser) return;

  try {
    console.log('Fetching nearby users:', {
      latitude: loc.latitude,
      longitude: loc.longitude,
      radius,
    });

    setLoading(true);
    setError('');

    const response = await fetch(
      `/api/location/nearby?latitude=${loc.latitude}&longitude=${loc.longitude}&radius=${radius}&user_id=${currentUser.id}`
    );

    const data = await response.json();

    if (!data.success) {
      console.error('Failed to fetch nearby users:', data.error);
      setError(data.error || 'Failed to fetch nearby users');
      setNearbyUsers([]);
      return;
    }

    console.log('Nearby users fetched:', data.count, data.users);
    
    // Remove duplicates - keep only unique user_ids
    const uniqueUsers = Array.from(
      new Map(
        (data.users || []).map((user: any) => [user.user_id, user])
      ).values()
    );
    
    setNearbyUsers(uniqueUsers);
  } catch (err: any) {
    console.error('Failed to fetch nearby users:', err.message);
    setError(err.message || 'Failed to fetch nearby users');
    setNearbyUsers([]);
  } finally {
    setLoading(false);
  }
};
 
  // When location updates, save it and fetch nearby users
  useEffect(() => {
    if (location && currentUser) {
      saveLocation(location);
      fetchNearbyUsers(location);
    }
  }, [location, currentUser]);

  // Handle radius change
  const handleRadiusChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newRadius = parseInt(e.target.value);
    setRadius(newRadius);

    if (location && currentUser) {
      fetchNearbyUsers(location);
    }
  };

  // Manual refresh
  const handleRefresh = () => {
    if (location && currentUser) {
      fetchNearbyUsers(location);
    }
  };

  // Back to dashboard
  const handleBack = () => {
    router.push('/dashboard');
  };

  return (
    <div style={styles.page}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerContent}>
          <h1 style={styles.title}>Location Discovery Map</h1>
          <button onClick={handleBack} style={styles.backBtn}>
            Back to Dashboard
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main style={styles.main}>
        {/* Status Section */}
        <div style={styles.statusSection}>
          {/* Location Status */}
          <div style={styles.statusCard}>
            <div style={styles.statusLabel}>Location Status</div>
            <div style={styles.statusValue}>
              {locationLoading && 'Requesting location...'}
              {locationError && <span style={{ color: '#c33' }}>Error: {locationError}</span>}
              {location && !locationLoading && (
                <span style={{ color: '#3c3' }}>
                  {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
                  {location.accuracy && ` (±${location.accuracy.toFixed(0)}m)`}
                </span>
              )}
              {isWatching && <span style={{ color: '#3c3', marginLeft: '8px' }}>Watching</span>}
            </div>
          </div>

          {/* Database Status */}
          <div style={styles.statusCard}>
            <div style={styles.statusLabel}>Database</div>
            <div style={styles.statusValue}>
              {isSavingLocation && 'Saving...'}
              {!isSavingLocation && <span style={{ color: '#3c3' }}>Connected</span>}
            </div>
          </div>

          {/* Users Found */}
          <div style={styles.statusCard}>
            <div style={styles.statusLabel}>Nearby Users</div>
            <div style={styles.statusValue}>
              {loading ? 'Loading...' : `${nearbyUsers.length} found`}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div style={styles.controlsSection}>
          <div style={styles.controlGroup}>
            <label htmlFor="radius" style={styles.label}>
              Discovery Radius: {radius} km
            </label>
            <input
              id="radius"
              type="range"
              min="1"
              max="50"
              value={radius}
              onChange={handleRadiusChange}
              style={styles.slider}
            />
          </div>

          <button onClick={handleRefresh} style={styles.refreshBtn} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {/* Error Message */}
        {error && <div style={styles.errorBox}>{error}</div>}

        {/* Map */}
        {location ? (
          <div style={styles.mapContainer}>
            <MapComponent
              userLocation={{
                latitude: location.latitude,
                longitude: location.longitude,
              } as any}
              nearbyUsers={nearbyUsers}
              zoom={14}
            />
          </div>
        ) : (
          <div style={styles.placeholderBox}>
            {locationLoading ? (
              <div>Waiting for your location...</div>
            ) : (
              <div>
                Unable to get location. Please check permissions and ensure:
                <br />
                1. Location services are enabled
                <br />
                2. Browser has permission to access location
                <br />
                3. Using HTTPS or localhost
              </div>
            )}
          </div>
        )}

        {/* Nearby Users List */}
        {nearbyUsers.length > 0 && (
          <div style={styles.usersList}>
            <h2 style={styles.usersListTitle}>Nearby Users ({nearbyUsers.length})</h2>
            <div style={styles.usersGrid}>
              {nearbyUsers.map(user => (
                <div key={user.user_id} style={styles.userCard}>
                  <div style={styles.userHeader}>
                    <div style={styles.userName}>{user.username}</div>
                    <div style={styles.userDistance}>{user.distance_km.toFixed(1)} km</div>
                  </div>
                  <div style={styles.userCoords}>
                    {user.latitude.toFixed(4)}, {user.longitude.toFixed(4)}
                  </div>
                  <button style={styles.connectBtn}>Connect</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {nearbyUsers.length === 0 && !loading && location && (
          <div style={styles.emptyBox}>
            No users found within {radius} km. Try increasing the radius or wait for others to join.
          </div>
        )}
      </main>
    </div>
  );
}

// Styles
const styles: { [key: string]: React.CSSProperties } = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#f5f5f5',
    fontFamily: 'Arial, sans-serif',
  } as React.CSSProperties,
  header: {
    backgroundColor: '#1f4e78',
    color: 'white',
    padding: '16px 0',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
  } as React.CSSProperties,
  headerContent: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '0 20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  } as React.CSSProperties,
  title: {
    margin: '0',
    fontSize: '24px',
    fontWeight: 'bold',
  } as React.CSSProperties,
  backBtn: {
    padding: '8px 16px',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
  } as React.CSSProperties,
  main: {
    flex: 1,
    padding: '20px',
    maxWidth: '1200px',
    margin: '0 auto',
    width: '100%',
  } as React.CSSProperties,
  statusSection: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '12px',
    marginBottom: '20px',
  } as React.CSSProperties,
  statusCard: {
    backgroundColor: 'white',
    padding: '12px',
    borderRadius: '6px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  } as React.CSSProperties,
  statusLabel: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#666',
    marginBottom: '4px',
  } as React.CSSProperties,
  statusValue: {
    fontSize: '13px',
    color: '#333',
  } as React.CSSProperties,
  controlsSection: {
    display: 'flex',
    gap: '12px',
    marginBottom: '20px',
    alignItems: 'flex-end',
  } as React.CSSProperties,
  controlGroup: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  } as React.CSSProperties,
  label: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#333',
  } as React.CSSProperties,
  slider: {
    width: '100%',
    height: '6px',
    borderRadius: '3px',
    outline: 'none',
    cursor: 'pointer',
  } as React.CSSProperties,
  refreshBtn: {
    padding: '10px 16px',
    backgroundColor: '#1f4e78',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px',
  } as React.CSSProperties,
  errorBox: {
    padding: '12px',
    backgroundColor: '#fee',
    color: '#c33',
    borderRadius: '4px',
    marginBottom: '20px',
    fontSize: '14px',
    border: '1px solid #fcc',
  } as React.CSSProperties,
  mapContainer: {
    height: '500px',
    borderRadius: '8px',
    overflow: 'hidden',
    marginBottom: '20px',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
  } as React.CSSProperties,
  mapPlaceholder: {
    height: '500px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: '8px',
  } as React.CSSProperties,
  placeholderBox: {
    height: '500px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: '8px',
    marginBottom: '20px',
    fontSize: '16px',
    color: '#666',
    padding: '20px',
    textAlign: 'center',
  } as React.CSSProperties,
  usersList: {
    marginTop: '20px',
  } as React.CSSProperties,
  usersListTitle: {
    margin: '0 0 16px 0',
    fontSize: '18px',
    fontWeight: '600',
    color: '#333',
  } as React.CSSProperties,
  usersGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: '12px',
  } as React.CSSProperties,
  userCard: {
    backgroundColor: 'white',
    padding: '12px',
    borderRadius: '6px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  } as React.CSSProperties,
  userHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '8px',
  } as React.CSSProperties,
  userName: {
    fontWeight: '600',
    color: '#333',
    fontSize: '14px',
  } as React.CSSProperties,
  userDistance: {
    color: '#1f4e78',
    fontWeight: '600',
    fontSize: '14px',
  } as React.CSSProperties,
  userCoords: {
    fontSize: '12px',
    color: '#888',
    marginBottom: '8px',
  } as React.CSSProperties,
  connectBtn: {
    width: '100%',
    padding: '8px',
    backgroundColor: '#1f4e78',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '13px',
  } as React.CSSProperties,
  emptyBox: {
    padding: '20px',
    backgroundColor: 'white',
    borderRadius: '6px',
    textAlign: 'center',
    color: '#666',
    fontSize: '14px',
  } as React.CSSProperties,
};