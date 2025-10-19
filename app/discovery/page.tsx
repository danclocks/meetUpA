// app/discovery/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Session {
  id: string;
  title: string;
  description?: string;
  location?: string;
  max_members: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  memberCount: number;
}

interface SessionMember {
  id: string;
  username: string;
  email: string;
  location?: string;
  session_id: string;
}

interface DiscoverySession {
  session: Session;
  liveMembers: SessionMember[];
}

export default function DiscoveryPage() {
  const router = useRouter();
  const [discoveredSessions, setDiscoveredSessions] = useState<DiscoverySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [joinPasskey, setJoinPasskey] = useState('');
  const [showJoinForm, setShowJoinForm] = useState(false);
  const [filterLocation, setFilterLocation] = useState('');

  useEffect(() => {
    async function checkSessionAndLoad() {
      try {
        // Verify user is authenticated
        const authResponse = await fetch('/api/auth/session');
        const authData = await authResponse.json();

        if (!authData.authenticated) {
          router.push('/auth/login');
          return;
        }

        // Fetch available sessions and members
        await fetchDiscoverySessions();
      } catch (err: any) {
        setError(err.message || 'Failed to load sessions');
      } finally {
        setLoading(false);
      }
    }

    checkSessionAndLoad();
  }, [router]);

  async function fetchDiscoverySessions() {
    try {
      // Get all sessions with member info
      const response = await fetch('/api/sessions/list');
      if (response.ok) {
        const data = await response.json();
        const sessions: Session[] = data.sessions || [];

        // For each session, fetch live members
        const discoveryData: DiscoverySession[] = await Promise.all(
          sessions.map(async (session) => {
            try {
              const membersResponse = await fetch(
                `/api/sessions/${session.id}/members`
              );
              const membersData = await membersResponse.json();
              return {
                session,
                liveMembers: membersData.members || [],
              };
            } catch {
              return {
                session,
                liveMembers: [],
              };
            }
          })
        );

        setDiscoveredSessions(discoveryData);
      }
    } catch (err: any) {
      console.error('Error fetching discovery sessions:', err);
    }
  }

  async function handleJoinSession(e: React.FormEvent) {
    e.preventDefault();

    if (!joinPasskey.trim()) {
      setError('Please enter a passkey');
      return;
    }

    try {
      const response = await fetch('/api/sessions/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passkey: joinPasskey }),
      });

      const data = await response.json();

      if (response.ok) {
        setJoinPasskey('');
        setShowJoinForm(false);
        setError('');
        alert('Successfully joined session! 🎉');
       // await fetchDiscoverySessions();
       router.push('/discovery-map');
      } else {
        setError(data.error || 'Failed to join session');
      }
    } catch (err: any) {
      setError(err.message || 'Error joining session');
    }
  }

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingBox}>Loading sessions...</div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerContent}>
          <h1 style={styles.logo}>🗺️ MeetUp Discovery</h1>
          <Link href="/dashboard" style={styles.backBtn}>
            ← Back
          </Link>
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

          {/* Join Session Section */}
          <section style={styles.card}>
            <h2 style={styles.cardTitle}>Join a Session 🔐</h2>
            <p style={styles.cardText}>
              Enter a passkey to join an existing session
            </p>

            <button
              style={{ ...styles.actionBtn, ...styles.primaryBtn }}
              onClick={() => setShowJoinForm(!showJoinForm)}
            >
              {showJoinForm ? '✕ Cancel' : '+ Join with Passkey'}
            </button>

            {showJoinForm && (
              <form onSubmit={handleJoinSession} style={styles.form}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Passkey</label>
                  <input
                    type="text"
                    style={styles.input}
                    value={joinPasskey}
                    onChange={(e) => setJoinPasskey(e.target.value.toUpperCase())}
                    placeholder="e.g., XXXX-XXXX-XXXX"
                    required
                  />
                  <p style={styles.helperText}>
                    Ask your team lead for the session passkey
                  </p>
                </div>

                <button
                  type="submit"
                  style={{ ...styles.actionBtn, ...styles.primaryBtn, width: '100%' }}
                >
                  Join Session
                </button>
              </form>
            )}
          </section>

          {/* Filter Section */}
          <section style={styles.card}>
            <h3 style={styles.sectionTitle}>Filter Sessions</h3>
            <input
              type="text"
              style={styles.input}
              placeholder="Filter by location..."
              value={filterLocation}
              onChange={(e) => setFilterLocation(e.target.value)}
            />
          </section>

          {/* Live Members Discovery */}
          <section style={styles.card}>
            <h2 style={styles.cardTitle}>Live Sessions & Members 👥</h2>
            {discoveredSessions.length > 0 ? (
              <div style={styles.sessionsList}>
                {discoveredSessions
                  .filter((ds) =>
                    !filterLocation ||
                    ds.session.location
                      ?.toLowerCase()
                      .includes(filterLocation.toLowerCase())
                  )
                  .map((ds) => (
                    <div key={ds.session.id} style={styles.sessionCard}>
                      <div style={styles.sessionHeader}>
                        <h3 style={styles.sessionTitle}>{ds.session.title}</h3>
                        <span style={styles.memberBadge}>
                          {ds.session.memberCount}/{ds.session.max_members}
                        </span>
                      </div>

                      {ds.session.description && (
                        <p style={styles.sessionDescription}>
                          {ds.session.description}
                        </p>
                      )}

                      {ds.session.location && (
                        <p style={styles.sessionDetail}>
                          📍 {ds.session.location}
                        </p>
                      )}

                      {/* Live Members List */}
                      <div style={styles.membersSection}>
                        <h4 style={styles.membersTitle}>
                          Live Members ({ds.liveMembers.length})
                        </h4>

                        {ds.liveMembers.length > 0 ? (
                          <div style={styles.membersList}>
                            {ds.liveMembers.map((member) => (
                              <div key={member.id} style={styles.memberCard}>
                                <div style={styles.memberInfo}>
                                  <p style={styles.memberName}>👤 {member.username}</p>
                                  <p style={styles.memberEmail}>{member.email}</p>
                                  {member.location && (
                                    <p style={styles.memberLocation}>
                                      📍 {member.location}
                                    </p>
                                  )}
                                </div>
                                <button
                                  style={{ ...styles.miniBtn, ...styles.secondaryBtn }}
                                  onClick={() =>
                                    router.push(`/profile/${member.id}`)
                                  }
                                >
                                  View
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p style={styles.emptyState}>No members yet</p>
                        )}
                      </div>

                      <div style={styles.sessionActions}>
                        <Link
                          href={`/sessions/${ds.session.id}`}
                          style={{ ...styles.miniBtn, ...styles.primaryBtn }}
                        >
                          View Details
                        </Link>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <div style={styles.emptyState}>
                <p>No sessions available yet.</p>
                <p>Ask a team lead for a passkey to join a session!</p>
              </div>
            )}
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
  backBtn: {
    color: 'white',
    textDecoration: 'none',
    padding: '8px 16px',
    borderRadius: '4px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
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
    margin: '0 0 16px 0',
    color: '#666',
    fontSize: '14px',
  } as React.CSSProperties,
  sectionTitle: {
    margin: '0 0 16px 0',
    fontSize: '18px',
    fontWeight: '600',
    color: '#333',
  } as React.CSSProperties,
  form: {
    marginTop: '16px',
    paddingTop: '16px',
    borderTop: '1px solid #eee',
  } as React.CSSProperties,
  formGroup: {
    marginBottom: '16px',
  } as React.CSSProperties,
  label: {
    display: 'block',
    fontWeight: '600',
    color: '#333',
    fontSize: '14px',
    marginBottom: '8px',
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
  helperText: {
    margin: '8px 0 0 0',
    fontSize: '12px',
    color: '#999',
  } as React.CSSProperties,
  sessionsList: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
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
    marginBottom: '12px',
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
  membersSection: {
    marginTop: '16px',
    paddingTop: '16px',
    borderTop: '1px solid #ddd',
  } as React.CSSProperties,
  membersTitle: {
    margin: '0 0 12px 0',
    fontSize: '14px',
    fontWeight: '600',
    color: '#333',
  } as React.CSSProperties,
  membersList: {
    display: 'grid',
    gap: '8px',
  } as React.CSSProperties,
  memberCard: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: '10px',
    borderRadius: '4px',
    border: '1px solid #e0e0e0',
  } as React.CSSProperties,
  memberInfo: {
    flex: 1,
  } as React.CSSProperties,
  memberName: {
    margin: '0',
    fontSize: '13px',
    fontWeight: '600',
    color: '#333',
  } as React.CSSProperties,
  memberEmail: {
    margin: '2px 0',
    fontSize: '12px',
    color: '#999',
  } as React.CSSProperties,
  memberLocation: {
    margin: '2px 0',
    fontSize: '11px',
    color: '#999',
  } as React.CSSProperties,
  sessionActions: {
    marginTop: '12px',
    display: 'flex',
    gap: '8px',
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
  loadingBox: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    fontSize: '18px',
    color: '#666',
  } as React.CSSProperties,
  footer: {
    backgroundColor: '#333',
    color: '#fff',
    textAlign: 'center',
    padding: '20px',
    fontSize: '12px',
  } as React.CSSProperties,
  emptyState: {
    textAlign: 'center',
    color: '#999',
    padding: '20px',
    fontSize: '14px',
  } as React.CSSProperties,
};