// app/dashboard/page.tsx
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

interface Session {
  id: string;
  title: string;
  description?: string;
  location?: string;
  max_members: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  isCreator: boolean;
  memberCount: number;
  passkeys?: any[];
}

interface Passkey {
  id: string;
  passkey: string;
  is_active: boolean;
  current_uses: number;
  max_uses: number | null;
  expires_at: string | null;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sessions, setSessions] = useState<Session[]>([]);
  const [isTeamLead, setIsTeamLead] = useState(false);

  // Form states
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [showPasskeyForm, setShowPasskeyForm] = useState(false);
  const [newPasskey, setNewPasskey] = useState<Passkey | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
    maxMembers: 50,
  });

  useEffect(() => {
    async function checkSession() {
      try {
        // Check authentication
        const authResponse = await fetch('/api/auth/session');
        const authData = await authResponse.json();

        if (authData.authenticated) {
          setUser(authData.user);
          setProfile(authData.profile);

          // Check if user is team lead
          if (authData.user.id) {
            setIsTeamLead(authData.isTeamLead || false);
          }

          // Fetch sessions
          await fetchSessions();
        } else {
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

  async function fetchSessions() {
    try {
      const response = await fetch('/api/sessions/list');
      if (response.ok) {
        const data = await response.json();
        setSessions(data.sessions || []);
      }
    } catch (err: any) {
      console.error('Error fetching sessions:', err);
    }
  }

  async function handleCreateSession(e: React.FormEvent) {
    e.preventDefault();

    if (!formData.title.trim()) {
      setError('Session title is required');
      return;
    }

    try {
      const response = await fetch('/api/sessions/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description || undefined,
          location: formData.location || undefined,
          maxMembers: parseInt(formData.maxMembers.toString()),
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setFormData({ title: '', description: '', location: '', maxMembers: 50 });
        setShowCreateForm(false);
        await fetchSessions();
        setError('');
      } else {
        setError(data.error || 'Failed to create session');
      }
    } catch (err: any) {
      setError(err.message || 'Error creating session');
    }
  }

  async function handleGeneratePasskey(sessionId: string) {
    try {
      const response = await fetch('/api/sessions/passkeys/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      });

      const data = await response.json();

      if (response.ok) {
        setNewPasskey(data.passkey);
        setShowPasskeyForm(false);
        await fetchSessions();
      } else {
        setError(data.error || 'Failed to generate passkey');
      }
    } catch (err: any) {
      setError(err.message || 'Error generating passkey');
    }
  }
  
  async function handleDeleteSession(sessionId: string) {
  if (!window.confirm('Are you sure you want to delete this session? This cannot be undone.')) {
    return;
  }

  try {
    const response = await fetch(`/api/sessions/${sessionId}/delete`, {
      method: 'POST',
    });

    const data = await response.json();

    if (response.ok) {
      setError('');
      alert('Session deleted successfully');
      await fetchSessions();
    } else {
      setError(data.error || 'Failed to delete session');
    }
  } catch (err: any) {
    setError(err.message || 'Error deleting session');
  }
}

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

  if (error && !showCreateForm) {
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
          {/* Error Alert */}
          {error && (
            <div style={{ ...styles.card, backgroundColor: '#ffebee', borderLeft: '4px solid #c33' }}>
              <div style={{ color: '#c33', fontSize: '14px' }}>⚠️ {error}</div>
            </div>
          )}

          {/* Welcome Section */}
          <section style={styles.card}>
            <h2 style={styles.cardTitle}>Welcome to MeetUp! 🎉</h2>
            <p style={styles.cardText}>
              {isTeamLead
                ? 'Welcome, Team Lead! Create sessions, generate passkeys, and manage your team.'
                : 'You\'re successfully logged in! Discover sessions and connect with others.'}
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
                </>
              )}
              {isTeamLead && (
                <div style={styles.infoRow}>
                  <span style={styles.label}>Role:</span>
                  <span style={{ ...styles.value, color: '#1f4e78', fontWeight: '600' }}>
                    👔 Team Lead
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* Team Lead Section */}
          {isTeamLead && (
            <>
              {/* Create Session Section */}
              <section style={styles.card}>
                <h3 style={styles.sectionTitle}>Create New Session</h3>
                <button
                  style={{ ...styles.actionBtn, ...styles.primaryBtn }}
                  onClick={() => setShowCreateForm(!showCreateForm)}
                >
                  {showCreateForm ? '✕ Cancel' : '+ Create Session'}
                </button>

                {showCreateForm && (
                  <form onSubmit={handleCreateSession} style={styles.form}>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Session Title *</label>
                      <input
                        type="text"
                        style={styles.input}
                        value={formData.title}
                        onChange={(e) =>
                          setFormData({ ...formData, title: e.target.value })
                        }
                        placeholder="e.g., Monday Team Sync"
                        required
                      />
                    </div>

                    <div style={styles.formGroup}>
                      <label style={styles.label}>Description</label>
                      <textarea
                        style={{ ...styles.input, minHeight: '100px' }}
                        value={formData.description}
                        onChange={(e) =>
                          setFormData({ ...formData, description: e.target.value })
                        }
                        placeholder="What's this session about?"
                      />
                    </div>

                    <div style={styles.formGroup}>
                      <label style={styles.label}>Location</label>
                      <input
                        type="text"
                        style={styles.input}
                        value={formData.location}
                        onChange={(e) =>
                          setFormData({ ...formData, location: e.target.value })
                        }
                        placeholder="e.g., Conference Room A"
                      />
                    </div>

                    <div style={styles.formGroup}>
                      <label style={styles.label}>Max Members</label>
                      <input
                        type="number"
                        style={styles.input}
                        value={formData.maxMembers}
                        onChange={(e) =>
                          setFormData({ ...formData, maxMembers: parseInt(e.target.value) })
                        }
                        min="1"
                        max="500"
                      />
                    </div>

                    <button
                      type="submit"
                      style={{ ...styles.actionBtn, ...styles.primaryBtn, width: '100%' }}
                    >
                      Create Session
                    </button>
                  </form>
                )}
              </section>

              {/* Your Sessions Section */}
              <section style={styles.card}>
                <h3 style={styles.sectionTitle}>Your Sessions ({sessions.filter(s => s.isCreator).length})</h3>
                {sessions.filter(s => s.isCreator).length > 0 ? (
                  <div style={styles.sessionsList}>
                    {sessions.filter(s => s.isCreator).map((session) => (
                      <div key={session.id} style={styles.sessionCard}>
                        <div style={styles.sessionHeader}>
                          <h4 style={styles.sessionTitle}>{session.title}</h4>
                          <span style={styles.memberBadge}>{session.memberCount} members</span>
                        </div>
                        {session.description && (
                          <p style={styles.sessionDescription}>{session.description}</p>
                        )}
                        {session.location && (
                          <p style={styles.sessionDetail}>📍 {session.location}</p>
                        )}
                        <div style={styles.sessionActions}>
                         <div style={styles.sessionActions}>
                          <button
                            style={{ ...styles.miniBtn, ...styles.primaryBtn }}
                            onClick={() => {
                              setSelectedSession(session);
                              handleGeneratePasskey(session.id);
                            }}
                          >
                            🔐 Generate Passkey
                          </button>
                          <button 
                            style={{ ...styles.miniBtn, ...styles.deleteBtn }} 
                            onClick={() => handleDeleteSession(session.id)}
                          >
                            🗑️ Delete
                          </button>
                        </div>
                          {session.passkeys && session.passkeys.length > 0 && (
                            <div style={styles.passkeyList}>
                              <p style={styles.passkeyLabel}>Active Passkeys:</p>
                              {session.passkeys
                                .filter(pk => pk.is_active)
                                .map((pk) => (
                                  <div key={pk.id} style={styles.passkeyItem}>
                                    <code style={styles.passkeyCode}>{pk.passkey}</code>
                                    <span style={styles.passkeyUsage}>
                                      {pk.current_uses}{pk.max_uses ? `/${pk.max_uses}` : ''} uses
                                    </span>
                                  </div>
                                ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={styles.emptyState}>No sessions created yet</p>
                )}
              </section>
            </>
          )}
           {/* Quick Access to Discovery Map */}
      <section style={styles.card}>
        <div style={styles.quickAccessContainer}>
          <div>
            <h3 style={styles.quickAccessTitle}>📍 Back to Map</h3>
            <p style={styles.quickAccessText}>View your location and nearby members</p>
          </div>
          <a 
            href="/discovery-map" 
            style={styles.mapButton}
          >
            Go to Discovery Map
          </a>
        </div>
      </section>
          {/* All Accessible Sessions */}
          <section style={styles.card}>
            <h3 style={styles.sectionTitle}>
              All Sessions {!isTeamLead && `(${sessions.length})`}
            </h3>
            {sessions.length > 0 ? (
              <div style={styles.sessionsList}>
                {sessions.map((session) => (
                  <div key={session.id} style={styles.sessionCard}>
                    <div style={styles.sessionHeader}>
                      <h4 style={styles.sessionTitle}>{session.title}</h4>
                      <span style={styles.memberBadge}>
                        {session.memberCount}/{session.max_members}
                      </span>
                    </div>
                    {session.description && (
                      <p style={styles.sessionDescription}>{session.description}</p>
                    )}
                    {session.location && (
                      <p style={styles.sessionDetail}>📍 {session.location}</p>
                    )}
                    <p style={styles.sessionDetail}>
                      {session.isCreator ? '👤 You created this' : '✓ You are a member'}
                    </p>
                    <div style={styles.sessionActions}>
                      <Link
                        href={`/sessions/${session.id}`}
                        style={{ ...styles.miniBtn, ...styles.secondaryBtn }}
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={styles.emptyState}>No sessions available</p>
            )}
          </section>

          {/* Generated Passkey Display */}
          {newPasskey && (
            <section style={{ ...styles.card, backgroundColor: '#e8f5e9', borderLeft: '4px solid #4caf50' }}>
              <h3 style={{ ...styles.sectionTitle, color: '#2e7d32' }}>✓ Passkey Generated!</h3>
              <div style={styles.passkeyDisplay}>
                <code style={styles.largePasskey}>{newPasskey.passkey}</code>
                <p style={styles.passkeyNote}>Share this with team members to join the session</p>
                <button
                  style={{ ...styles.miniBtn, ...styles.primaryBtn }}
                  onClick={() => {
                    navigator.clipboard.writeText(newPasskey.passkey);
                    alert('Passkey copied to clipboard!');
                  }}
                >
                  📋 Copy Passkey
                </button>
              </div>
            </section>
          )}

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
        </div>
      </main>

      {/* Footer */}
      <footer style={styles.footer}>
        <p>© 2025 MeetUp - Location-Based Discovery Platform</p>
      </footer>
    </div>
  );
}

// Inline styles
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
  logo: {
    margin: '0',
    fontSize: '24px',
    fontWeight: 'bold',
  } as React.CSSProperties,
  logoutBtn: {
    padding: '8px 16px',
    backgroundColor: '#c33',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
  } as React.CSSProperties,
  main: {
    flex: 1,
    padding: '40px 20px',
  } as React.CSSProperties,
  container: {
    maxWidth: '1000px',
    margin: '0 auto',
  } as React.CSSProperties,
  card: {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '24px',
    marginBottom: '24px',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
  } as React.CSSProperties,
  cardTitle: {
    margin: '0 0 12px 0',
    fontSize: '24px',
    color: '#1f4e78',
  } as React.CSSProperties,
  cardText: {
    margin: '0',
    color: '#666',
    fontSize: '14px',
  } as React.CSSProperties,
  sectionTitle: {
    margin: '0 0 16px 0',
    fontSize: '18px',
    fontWeight: '600',
    color: '#333',
  } as React.CSSProperties,
  infoBox: {
    backgroundColor: '#f9f9f9',
    padding: '16px',
    borderRadius: '4px',
    border: '1px solid #eee',
  } as React.CSSProperties,
  infoRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '8px 0',
    borderBottom: '1px solid #eee',
  } as React.CSSProperties,
  label: {
    fontWeight: '600',
    color: '#333',
    fontSize: '14px',
  } as React.CSSProperties,
  value: {
    color: '#666',
    fontSize: '14px',
    textAlign: 'right',
  } as React.CSSProperties,
  form: {
    marginTop: '16px',
  } as React.CSSProperties,
  formGroup: {
    marginBottom: '16px',
  } as React.CSSProperties,
  input: {
    width: '100%',
    padding: '10px',
    borderRadius: '4px',
    border: '1px solid #ddd',
    fontSize: '14px',
    fontFamily: 'Arial, sans-serif',
    boxSizing: 'border-box',
  } as React.CSSProperties,
  sessionsList: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '16px',
  } as React.CSSProperties,
  sessionCard: {
    backgroundColor: '#f9f9f9',
    border: '1px solid #ddd',
    borderRadius: '8px',
    padding: '16px',
  } as React.CSSProperties,
  sessionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'start',
    marginBottom: '8px',
  } as React.CSSProperties,
  sessionTitle: {
    margin: '0',
    fontSize: '16px',
    fontWeight: '600',
    color: '#1f4e78',
  } as React.CSSProperties,
  memberBadge: {
    backgroundColor: '#1f4e78',
    color: 'white',
    padding: '4px 12px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: '600',
    whiteSpace: 'nowrap',
  } as React.CSSProperties,
  sessionDescription: {
    margin: '8px 0',
    fontSize: '13px',
    color: '#666',
  } as React.CSSProperties,
  sessionDetail: {
    margin: '4px 0',
    fontSize: '12px',
    color: '#999',
  } as React.CSSProperties,
  sessionActions: {
    marginTop: '12px',
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap',
  } as React.CSSProperties,
  passkeyList: {
    marginTop: '12px',
    paddingTop: '12px',
    borderTop: '1px solid #ddd',
  } as React.CSSProperties,
  passkeyLabel: {
    margin: '0 0 8px 0',
    fontSize: '12px',
    fontWeight: '600',
    color: '#333',
  } as React.CSSProperties,
  passkeyItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    margin: '4px 0',
    padding: '8px',
    backgroundColor: 'white',
    borderRadius: '4px',
    border: '1px solid #e0e0e0',
  } as React.CSSProperties,
  passkeyCode: {
    fontFamily: 'monospace',
    fontSize: '12px',
    backgroundColor: '#f0f0f0',
    padding: '4px 8px',
    borderRadius: '3px',
  } as React.CSSProperties,
  passkeyUsage: {
    fontSize: '12px',
    color: '#999',
  } as React.CSSProperties,
  passkeyDisplay: {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '8px',
    textAlign: 'center',
  } as React.CSSProperties,
  largePasskey: {
    display: 'block',
    fontSize: '32px',
    fontWeight: 'bold',
    fontFamily: 'monospace',
    color: '#1f4e78',
    marginBottom: '16px',
    letterSpacing: '2px',
  } as React.CSSProperties,
  passkeyNote: {
    margin: '0 0 16px 0',
    fontSize: '14px',
    color: '#666',
  } as React.CSSProperties,
  miniBtn: {
    padding: '8px 12px',
    borderRadius: '4px',
    border: 'none',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
    textDecoration: 'none',
    display: 'inline-block',
  } as React.CSSProperties,
  actionBtn: {
    padding: '12px 16px',
    borderRadius: '4px',
    textDecoration: 'none',
    fontWeight: '600',
    fontSize: '14px',
    textAlign: 'center',
    cursor: 'pointer',
    border: 'none',
    transition: 'opacity 0.2s',
  } as React.CSSProperties,
  primaryBtn: {
    backgroundColor: '#1f4e78',
    color: 'white',
  } as React.CSSProperties,
  secondaryBtn: {
    backgroundColor: '#e0e0e0',
    color: '#333',
  } as React.CSSProperties,
  deleteBtn: {
  backgroundColor: '#dc3545',
  color: 'white',
} as React.CSSProperties,
  buttonGroup: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '12px',
  } as React.CSSProperties,
  loadingBox: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    fontSize: '18px',
    color: '#666',
  } as React.CSSProperties,
  errorBox: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    fontSize: '18px',
    color: '#c33',
  } as React.CSSProperties,
  footer: {
    backgroundColor: '#333',
    color: '#fff',
    textAlign: 'center',
    padding: '20px',
    fontSize: '12px',
  } as React.CSSProperties,
  quickAccessContainer: {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '12px 0',
} as React.CSSProperties,

quickAccessTitle: {
  margin: '0 0 8px 0',
  fontSize: '16px',
  fontWeight: '600',
  color: '#1f4e78',
} as React.CSSProperties,

quickAccessText: {
  margin: '0',
  fontSize: '13px',
  color: '#666',
} as React.CSSProperties,

mapButton: {
  padding: '10px 20px',
  backgroundColor: '#1f4e78',
  color: 'white',
  textDecoration: 'none',
  borderRadius: '4px',
  fontWeight: '600',
  fontSize: '14px',
  display: 'inline-block',
  cursor: 'pointer',
} as React.CSSProperties,
  emptyState: {
    textAlign: 'center',
    color: '#999',
    padding: '20px',
    fontSize: '14px',
  } as React.CSSProperties,
};