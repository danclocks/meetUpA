/**
 * app/dashboard/page.tsx
 * User dashboard page (after login)
 */

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface User {
  id: string;
  email: string;
}

interface Profile {
  id: string;
  username: string;
  full_name: string | null;
  bio: string | null;
  age: number | null;
  gender: string | null;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function checkSession() {
      try {
        const response = await fetch('/api/auth/session');
        const data = await response.json();

        if (data.authenticated) {
          setUser(data.user);
          setProfile(data.profile);
        } else {
          // Not authenticated, redirect to login
          router.push('/auth/login');
        }
      } catch (err: any) {
        setError(err.message || 'Failed to check session');
      } finally {
        setLoading(false);
      }
    }

    checkSession();
  }, [router]);

  // Handle logout
  async function handleLogout() {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
      });

      if (response.ok) {
        router.push('/auth/login');
      }
    } catch (err: any) {
      setError(err.message || 'Logout failed');
    }
  }

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingBox}>Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.errorBox}>{error}</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div style={styles.container}>
        <div style={styles.errorBox}>Not authenticated</div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerContent}>
          <h1 style={styles.logo}>🗺️ MeetUp</h1>
          <button style={styles.logoutBtn} onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main style={styles.main}>
        <div style={styles.container}>
          {/* Welcome Section */}
          <section style={styles.card}>
            <h2 style={styles.cardTitle}>Welcome to MeetUp! 🎉</h2>
            <p style={styles.cardText}>
              You're successfully logged in! This is your dashboard.
            </p>
          </section>

          {/* User Info Section */}
          <section style={styles.card}>
            <h3 style={styles.sectionTitle}>Your Account</h3>
            <div style={styles.infoBox}>
              <div style={styles.infoRow}>
                <span style={styles.label}>Email:</span>
                <span style={styles.value}>{user.email}</span>
              </div>
              {profile && (
                <>
                  <div style={styles.infoRow}>
                    <span style={styles.label}>Username:</span>
                    <span style={styles.value}>{profile.username}</span>
                  </div>
                  {profile.full_name && (
                    <div style={styles.infoRow}>
                      <span style={styles.label}>Name:</span>
                      <span style={styles.value}>{profile.full_name}</span>
                    </div>
                  )}
                  {profile.age && (
                    <div style={styles.infoRow}>
                      <span style={styles.label}>Age:</span>
                      <span style={styles.value}>{profile.age}</span>
                    </div>
                  )}
                  {profile.gender && (
                    <div style={styles.infoRow}>
                      <span style={styles.label}>Gender:</span>
                      <span style={styles.value}>{profile.gender}</span>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>

          {/* Next Steps */}
          <section style={styles.card}>
            <h3 style={styles.sectionTitle}>What's Next? 🚀</h3>
            <ul style={styles.list}>
              <li>
                <strong>Complete Your Profile:</strong> Add a profile picture, bio, and interests
              </li>
              <li>
                <strong>Enable Location:</strong> Allow the app to access your location to discover nearby patrons
              </li>
              <li>
                <strong>Find Matches:</strong> Browse users nearby and connect with them
              </li>
              <li>
                <strong>Start Messaging:</strong> Send and receive messages from matches
              </li>
            </ul>
          </section>

          {/* Quick Actions */}
          <section style={styles.card}>
            <h3 style={styles.sectionTitle}>Quick Actions</h3>
            <div style={styles.buttonGroup}>
              <Link href="/profile" style={{ ...styles.actionBtn, ...styles.primaryBtn }}>
                👤 Edit Profile
              </Link>
              <Link href="/discovery" style={{ ...styles.actionBtn, ...styles.secondaryBtn }}>
                🗺️ Discover Users
              </Link>
              <Link href="/messages" style={{ ...styles.actionBtn, ...styles.secondaryBtn }}>
                💬 Messages
              </Link>
            </div>
          </section>

          {/* System Info */}
          <section style={styles.card}>
            <h3 style={styles.sectionTitle}>System Information</h3>
            <div style={styles.infoBox}>
              <div style={styles.infoRow}>
                <span style={styles.label}>User ID:</span>
                <span style={{ ...styles.value, fontSize: '12px', wordBreak: 'break-all' }}>
                  {user.id}
                </span>
              </div>
              <div style={styles.infoRow}>
                <span style={styles.label}>Authentication:</span>
                <span style={{ ...styles.value, color: '#3c3' }}>
                  ✓ Active
                </span>
              </div>
              <div style={styles.infoRow}>
                <span style={styles.label}>Database:</span>
                <span style={{ ...styles.value, color: '#3c3' }}>
                  ✓ Connected
                </span>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer style={styles.footer}>
        <p>
          © 2025 MeetUp - Location-Based Discovery Platform
        </p>
      </footer>
    </div>
  );
}

// Inline styles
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
    padding: '16px 0',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
  },
  headerContent: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '0 20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  logo: {
    margin: '0',
    fontSize: '24px',
    fontWeight: 'bold',
  },
  logoutBtn: {
    padding: '8px 16px',
    backgroundColor: '#c33',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
  },
  main: {
    flex: 1,
    padding: '40px 20px',
  },
  container: {
    maxWidth: '1000px',
    margin: '0 auto',
  },
  card: {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '24px',
    marginBottom: '24px',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
  },
  cardTitle: {
    margin: '0 0 12px 0',
    fontSize: '24px',
    color: '#1f4e78',
  },
  cardText: {
    margin: '0',
    color: '#666',
    fontSize: '14px',
  },
  sectionTitle: {
    margin: '0 0 16px 0',
    fontSize: '18px',
    fontWeight: '600',
    color: '#333',
  },
  infoBox: {
    backgroundColor: '#f9f9f9',
    padding: '16px',
    borderRadius: '4px',
    border: '1px solid #eee',
  },
  infoRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '8px 0',
    borderBottom: '1px solid #eee',
  },
  label: {
    fontWeight: '600',
    color: '#333',
    fontSize: '14px',
  },
  value: {
    color: '#666',
    fontSize: '14px',
    textAlign: 'right' as const,
  },
  list: {
    margin: '0',
    paddingLeft: '20px',
    color: '#666',
    fontSize: '14px',
  },
  buttonGroup: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '12px',
  },
  actionBtn: {
    padding: '12px 16px',
    borderRadius: '4px',
    textDecoration: 'none',
    fontWeight: '600',
    fontSize: '14px',
    textAlign: 'center' as const,
    cursor: 'pointer',
    border: 'none',
    transition: 'opacity 0.2s',
  },
  primaryBtn: {
    backgroundColor: '#1f4e78',
    color: 'white',
  },
  secondaryBtn: {
    backgroundColor: '#e0e0e0',
    color: '#333',
  },
  loadingBox: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    fontSize: '18px',
    color: '#666',
  },
  errorBox: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    fontSize: '18px',
    color: '#c33',
  },
  footer: {
    backgroundColor: '#333',
    color: '#fff',
    textAlign: 'center' as const,
    padding: '20px',
    fontSize: '12px',
  },
};