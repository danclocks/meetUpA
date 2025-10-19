/**
 * app/dashboard/discovery/page.tsx
 * Location discovery page with map - USING REAL AUTH USER ID
 */

'use client';

import { useEffect, useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useGeolocation, LocationData } from '@/hooks/useGeolocation';

// Dynamically import Leaflet map (prevents SSR issues)
const MapComponent = dynamic(() => import('@/components/LocationMap'), {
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

export default function DiscoveryPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [radius, setRadius] = useState(50);
  const [nearbyUsers, setNearbyUsers] = useState<NearbyUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isSavingLocation, setIsSavingLocation] = useState(false);
  const [authError, setAuthError] = useState('');

  // Get authenticated user ID from session
  useEffect(() => {
    async function getAuthenticatedUserId() {
      try {
        console.log('🔵 Fetching authenticated user ID...');
        
        const response = await fetch('/api/auth/session');
        const data = await response.json();

        if (data.authenticated && data.user?.id) {
          console.log('✅ User authenticated:', data.user.id);
          setUserId(data.user.id);
        } else {
          console.error('❌ User not authenticated');
          setAuthError('Please login first');
          setTimeout(() => router.push('/auth/login'), 2000);
        }
      } catch (err: any) {
        console.error('❌ Error fetching user ID:', err);
        setAuthError('Failed to verify authentication');
      }
    }

    getAuthenticatedUserId();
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
    if (!userId) {
      console.log('Waiting for user ID before saving location');
      return;
    }

    try {
      console.log('💾 Saving location to database:', loc);
      setIsSavingLocation(true);

      const response = await fetch('/api/location/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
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
        console.error('❌ Failed to save location:', data.error);
        setError(data.error || 'Failed to save location');
        return;
      }

      console.log('✅ Location saved successfully');
    } catch (err: any) {
      console.error('❌ Save location error:', err);
      setError(err.message || 'Failed to save location');
    } finally {
      setIsSavingLocation(false);
    }
  };

  // Fetch nearby users
  const fetchNearbyUsers = async (loc: LocationData) => {
    if (!userId) {
      console.log('Waiting for user ID before fetching nearby users');
      return;
    }

    try {
      console.log('👥 Fetching nearby users:', {
        latitude: loc.latitude,
        longitude: loc.longitude,
        radius,
        user_id: userId,
      });

      setLoading(true);
      setError('');

      const response = await fetch(
        `/api/location/nearby?latitude=${loc.latitude}&longitude=${loc.longitude}&radius=${radius}&user_id=${userId}`
      );

      const data = await response.json();

      if (!data.success) {
        console.error('❌ Failed to fetch nearby users:', data.error);
        setError(data.error || 'Failed to fetch nearby users');
        setNearbyUsers([]);
        return;
      }

      console.log('✅ Nearby users fetched:', data.count, data.users);

      // Deduplicate users by user_id
      const uniqueUsers = Array.from(
        new Map(
          (data.users || []).map((user: NearbyUser) => [user.user_id, user])
        ).values()
      );

      setNearbyUsers(uniqueUsers);
    } catch (err: any) {
      console.error('❌ Fetch nearby users error:', err);
      setError(err.message || 'Failed to fetch nearby users');
      setNearbyUsers([]);
    } finally {
      setLoading(false);
    }
  };

  // When location updates, save it and fetch nearby users
  useEffect(() => {
    if (location && userId) {
      saveLocation(location);
      fetchNearbyUsers(location);
    }
  }, [location, userId]);

  // Handle radius change
  const handleRadiusChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newRadius = parseInt(e.target.value);
    setRadius(newRadius);

    if (location && userId) {
      fetchNearbyUsers(location);
    }
  };

  // Manual refresh
  const handleRefresh = () => {
    if (location && userId) {
      fetchNearbyUsers(location);
    }
  };

  // Show auth error
  if (authError) {
    return (
      <div style={styles.page}>
        <header style={styles.header}>
          <h1 style={styles.title}>🗺️ Discovery Map</h1>
        </header>
        <main style={styles.main}>
          <div style={styles.errorBox}>
            {authError}
            <div style={{ marginTop: '16px', fontSize: '12px' }}>
              Redirecting to login...
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Show loading while fetching user ID
  if (!userId) {
    return (
      <div style={styles.page}>
        <header style={styles.header}>
          <h1 style={styles.title}>🗺️ Discovery Map</h1>
        </header>
        <main style={styles.main}>
          <div style={styles.loadingBox}>Initializing...</div>
        </main>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      {/* Header */}
      <header style={styles.header}>
        <h1 style={styles.title}>🗺️ Discovery Map</h1>
      </header>

      {/* Main Content */}
      <main style={styles.main}>
        {/* Status Section */}
        <div style={styles.statusSection}>
          {/* Location Status */}
          <div style={styles.statusCard}>
            <div style={styles.statusLabel}>📍 Location Status</div>
            <div style={styles.statusValue}>
              {locationLoading && 'Requesting location...'}
              {locationError && <span style={{ color: '#c33' }}>Error: {locationError}</span>}
              {location && !locationLoading && (
                <span style={{ color: '#3c3' }}>
                  ✓ {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
                  {location.accuracy && ` (±${location.accuracy.toFixed(0)}m)`}
                </span>
              )}
              {isWatching && <span style={{ color: '#3c3', marginLeft: '8px' }}>🔴 Watching</span>}
            </div>
          </div>

          {/* Database Status */}
          <div style={styles.statusCard}>
            <div style={styles.statusLabel}>💾 Database</div>
            <div style={styles.statusValue}>
              {isSavingLocation && 'Saving...'}
              {!isSavingLocation && <span style={{ color: '#3c3' }}>✓ Connected</span>}
            </div>
          </div>

          {/* Users Found */}
          <div style={styles.statusCard}>
            <div style={styles.statusLabel}>👥 Nearby Users</div>
            <div style={styles.statusValue}>
              {loading ? 'Loading...' : `${nearbyUsers.length} found`}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div style={styles.controlsSection}>
          <div style={styles.controlGroup}>
            <label htmlFor="radius" style={styles.label}>
              Discovery Radius: {radius} m
            </label>
            <input
              id="radius"
              type="range"
              min="5"
              max="200"
              value={radius}
              onChange={handleRadiusChange}
              style={styles.slider}
            />
          </div>

          <button onClick={handleRefresh} style={styles.refreshBtn} disabled={loading || !userId}>
            {loading ? 'Refreshing...' : '🔄 Refresh'}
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
              <div>Unable to get location. Please check permissions.</div>
            )}
          </div>
        )}

        {/* Nearby Users List */}
        {nearbyUsers.length > 0 && (
          <div style={styles.usersList}>
            <h2 style={styles.usersListTitle}>Nearby Users</h2>
            <div style={styles.usersGrid}>
              {nearbyUsers.map(user => (
                <div key={user.user_id} style={styles.userCard}>
                  <div style={styles.userHeader}>
                    <div style={styles.userName}>{user.username}</div>
                    <div style={styles.userDistance}>{user.distance_km.toFixed(1)} m</div>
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
            No users found within {radius} m. Try increasing the radius.
          </div>
        )}
      </main>
    </div>
  );
}

// Styles (same as before)
const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column' as const,
    backgroundColor: '#f5f5f5',
    fontFamily: 'Arial, sans-serif',
  },
  header: {
    backgroundColor: '#1f4e78',
    color: 'white',
    padding: '20px',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
  },
  title: {
    margin: '0',
    fontSize: '24px',
    fontWeight: 'bold',
  },
  main: {
    flex: 1,
    padding: '20px',
  },
  statusSection: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '12px',
    marginBottom: '20px',
  },
  statusCard: {
    backgroundColor: 'white',
    padding: '12px',
    borderRadius: '6px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  statusLabel: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#666',
    marginBottom: '4px',
  },
  statusValue: {
    fontSize: '13px',
    color: '#333',
  },
  controlsSection: {
    display: 'flex',
    gap: '12px',
    marginBottom: '20px',
    alignItems: 'flex-end',
  },
  controlGroup: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '8px',
  },
  label: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#333',
  },
  slider: {
    width: '100%',
    height: '6px',
    borderRadius: '3px',
    outline: 'none',
  },
  refreshBtn: {
    padding: '10px 16px',
    backgroundColor: '#1f4e78',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '14px',
  },
  errorBox: {
    padding: '12px',
    backgroundColor: '#fee',
    color: '#c33',
    borderRadius: '4px',
    marginBottom: '20px',
    fontSize: '14px',
    border: '1px solid #fcc',
  },
  loadingBox: {
    padding: '40px',
    textAlign: 'center' as const,
    color: '#666',
    fontSize: '16px',
  },
  mapContainer: {
    height: '500px',
    borderRadius: '8px',
    overflow: 'hidden',
    marginBottom: '20px',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
  },
  mapPlaceholder: {
    height: '500px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: '8px',
  },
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
  },
  usersList: {
    marginTop: '20px',
  },
  usersListTitle: {
    margin: '0 0 16px 0',
    fontSize: '18px',
    fontWeight: '600',
    color: '#333',
  },
  usersGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: '12px',
  },
  userCard: {
    backgroundColor: 'white',
    padding: '12px',
    borderRadius: '6px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  userHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '8px',
  },
  userName: {
    fontWeight: '600',
    color: '#333',
    fontSize: '14px',
  },
  userDistance: {
    color: '#1f4e78',
    fontWeight: '600',
    fontSize: '14px',
  },
  userCoords: {
    fontSize: '12px',
    color: '#888',
    marginBottom: '8px',
  },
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
  },
  emptyBox: {
    padding: '20px',
    backgroundColor: 'white',
    borderRadius: '6px',
    textAlign: 'center' as const,
    color: '#666',
    fontSize: '14px',
  },
};