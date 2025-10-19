/**
 * app/page.tsx
 * Home page with navigation links to auth pages
 */

'use client';

import Link from 'next/link';

export default function Home() {
  return (
    <div style={styles.page}>
      {/* Header */}
      <header style={styles.header}>
        <h1 style={styles.title}>🗺️ MeetUp</h1>
        <p style={styles.tagline}>Location-Based Social Discovery Platform</p>
      </header>

      {/* Main Content */}
      <main style={styles.main}>
        <div style={styles.container}>
          {/* Hero Section */}
          <section style={styles.hero}>
            <h2 style={styles.heroTitle}>Discover People Near You</h2>
            <p style={styles.heroText}>
              Connect with patrons in your area. Share your location, set your preferences,
              and start meeting people nearby.
            </p>
          </section>

          {/* Features Section */}
          <section style={styles.features}>
            <h2 style={styles.sectionTitle}>Features</h2>
            <div style={styles.featureGrid}>
              <div style={styles.featureCard}>
                <div style={styles.featureIcon}>📍</div>
                <h3 style={styles.featureTitle}>Location Discovery</h3>
                <p style={styles.featureText}>
                  Find users within your custom radius and get real-time updates
                </p>
              </div>
              <div style={styles.featureCard}>
                <div style={styles.featureIcon}>🔒</div>
                <h3 style={styles.featureTitle}>Privacy Controlled</h3>
                <p style={styles.featureText}>
                  You control who sees your location and your profile information
                </p>
              </div>
              <div style={styles.featureCard}>
                <div style={styles.featureIcon}>💬</div>
                <h3 style={styles.featureTitle}>Real-Time Messaging</h3>
                <p style={styles.featureText}>
                  Connect instantly with matches using our built-in messaging
                </p>
              </div>
              <div style={styles.featureCard}>
                <div style={styles.featureIcon}>🎯</div>
                <h3 style={styles.featureTitle}>Smart Matching</h3>
                <p style={styles.featureText}>
                  Find matches based on your interests, age preferences, and more
                </p>
              </div>
            </div>
          </section>

          {/* Call to Action */}
          <section style={styles.cta}>
            <h2 style={styles.ctaTitle}>Ready to Get Started?</h2>
            <p style={styles.ctaText}>
              Sign up now to start discovering people near you
            </p>
            <div style={styles.ctaButtons}>
              <Link href="/auth/signup" style={{ ...styles.button, ...styles.primaryButton }}>
                Create Account
              </Link>
              <Link href="/auth/login" style={{ ...styles.button, ...styles.secondaryButton }}>
                Sign In
              </Link>
            </div>
          </section>

          {/* Quick Links */}
          <section style={styles.quickLinks}>
            <h2 style={styles.sectionTitle}>Quick Access</h2>
            <div style={styles.linkGrid}>
              <Link href="/auth/signup" style={styles.link}>
                → Go to Sign Up Page
              </Link>
              <Link href="/auth/login" style={styles.link}>
                → Go to Login Page
              </Link>
              <Link href="/dashboard" style={styles.link}>
                → Go to Dashboard
              </Link>
            </div>
          </section>

          {/* Testing Info */}
          <section style={styles.testingSection}>
            <h2 style={styles.sectionTitle}>🧪 Testing the App</h2>
            <div style={styles.testBox}>
              <h3 style={styles.testTitle}>How to Test</h3>
              <ol style={styles.testSteps}>
                <li>Click "Create Account" to sign up with test data</li>
                <li>Fill in all required fields (email, password, username, full name)</li>
                <li>You'll be redirected to the login page</li>
                <li>Login with your test credentials</li>
                <li>View your dashboard with user information</li>
              </ol>
            </div>

            <div style={styles.testBox}>
              <h3 style={styles.testTitle}>Test Credentials Example</h3>
              <div style={styles.credentialBox}>
                <p>
                  <strong>Email:</strong> test@example.com
                </p>
                <p>
                  <strong>Password:</strong> TestPass123
                </p>
                <p>
                  <strong>Username:</strong> test_user
                </p>
                <p>
                  <strong>Full Name:</strong> Test User
                </p>
              </div>
            </div>

            <div style={styles.testBox}>
              <h3 style={styles.testTitle}>Available API Endpoints</h3>
              <div style={styles.codeBox}>
                <p style={styles.codeLabel}>POST /api/auth/signup</p>
                <p style={styles.codeLabel}>POST /api/auth/login</p>
                <p style={styles.codeLabel}>POST /api/auth/logout</p>
                <p style={styles.codeLabel}>GET /api/auth/session</p>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer style={styles.footer}>
        <p>
          © 2025 MeetUp - Location-Based Discovery Platform | All Rights Reserved
        </p>
        <p style={styles.footerNote}>
          Built with Next.js 14, React 18, TypeScript, Tailwind CSS, and Supabase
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
    padding: '40px 20px',
    textAlign: 'center' as const,
  },
  title: {
    margin: '0 0 8px 0',
    fontSize: '36px',
    fontWeight: 'bold',
  },
  tagline: {
    margin: '0',
    fontSize: '16px',
    opacity: 0.9,
  },
  main: {
    flex: 1,
    padding: '40px 20px',
  },
  container: {
    maxWidth: '1000px',
    margin: '0 auto',
  },
  hero: {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '40px',
    marginBottom: '40px',
    textAlign: 'center' as const,
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
  },
  heroTitle: {
    margin: '0 0 16px 0',
    fontSize: '32px',
    color: '#1f4e78',
  },
  heroText: {
    margin: '0',
    fontSize: '16px',
    color: '#666',
    lineHeight: 1.6,
  },
  sectionTitle: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#1f4e78',
    marginBottom: '24px',
  },
  features: {
    marginBottom: '40px',
  },
  featureGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '20px',
  },
  featureCard: {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '24px',
    textAlign: 'center' as const,
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
  },
  featureIcon: {
    fontSize: '40px',
    marginBottom: '12px',
  },
  featureTitle: {
    margin: '0 0 8px 0',
    fontSize: '16px',
    fontWeight: '600',
    color: '#333',
  },
  featureText: {
    margin: '0',
    fontSize: '14px',
    color: '#666',
  },
  cta: {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '40px',
    marginBottom: '40px',
    textAlign: 'center' as const,
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
  },
  ctaTitle: {
    margin: '0 0 12px 0',
    fontSize: '28px',
    color: '#1f4e78',
  },
  ctaText: {
    margin: '0 0 24px 0',
    fontSize: '16px',
    color: '#666',
  },
  ctaButtons: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'center',
    flexWrap: 'wrap' as const,
  },
  button: {
    padding: '12px 24px',
    borderRadius: '4px',
    textDecoration: 'none',
    fontWeight: '600',
    fontSize: '14px',
    cursor: 'pointer',
    border: 'none',
  },
  primaryButton: {
    backgroundColor: '#1f4e78',
    color: 'white',
  },
  secondaryButton: {
    backgroundColor: '#e0e0e0',
    color: '#333',
  },
  quickLinks: {
    marginBottom: '40px',
  },
  linkGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '12px',
  },
  link: {
    backgroundColor: 'white',
    padding: '12px 16px',
    borderRadius: '4px',
    textDecoration: 'none',
    color: '#1f4e78',
    fontWeight: '600',
    fontSize: '14px',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
    display: 'block',
    textAlign: 'center' as const,
  },
  testingSection: {
    marginBottom: '40px',
  },
  testBox: {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '20px',
    marginBottom: '16px',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
  },
  testTitle: {
    margin: '0 0 12px 0',
    fontSize: '16px',
    fontWeight: '600',
    color: '#333',
  },
  testSteps: {
    margin: '0 0 0 20px',
    padding: '0',
    fontSize: '14px',
    color: '#666',
    lineHeight: 1.8,
  },
  credentialBox: {
    backgroundColor: '#f9f9f9',
    padding: '12px',
    borderRadius: '4px',
    fontSize: '13px',
    fontFamily: 'monospace',
  },
  codeBox: {
    backgroundColor: '#f5f5f5',
    padding: '12px',
    borderRadius: '4px',
    fontFamily: 'monospace',
  },
  codeLabel: {
    margin: '4px 0',
    fontSize: '12px',
    color: '#1f4e78',
  },
  footer: {
    backgroundColor: '#333',
    color: '#fff',
    textAlign: 'center' as const,
    padding: '20px',
    fontSize: '12px',
  },
  footerNote: {
    margin: '8px 0 0 0',
    opacity: 0.8,
  },
};
