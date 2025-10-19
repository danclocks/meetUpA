/**
 * app/auth/signup/page.tsx
 * Modern dark-themed signup page with Google OAuth
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function SignUpPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    username: '',
    fullName: '',
  });

  // Handle input changes
  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  }

  // Handle form submission
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    // Client-side validation
    if (!formData.email || !formData.password || !formData.username || !formData.fullName) {
      setError('All fields are required');
      setLoading(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      setLoading(false);
      return;
    }

    if (formData.username.length < 3) {
      setError('Username must be at least 3 characters');
      setLoading(false);
      return;
    }

    try {
      console.log('Attempting signup:', formData.email);

      // Call signup API
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          username: formData.username,
          fullName: formData.fullName,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess('Account created successfully! Redirecting to login...');
        setFormData({
          email: '',
          password: '',
          confirmPassword: '',
          username: '',
          fullName: '',
        });

        setTimeout(() => {
          router.push('/auth/login');
        }, 2000);
      } else {
        setError(data.error || 'Sign up failed');
      }
    } catch (err: any) {
      console.error('Signup error:', err);
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  }

  // Handle Google OAuth signup
  async function handleGoogleSignup() {
    setGoogleLoading(true);
    setError('');

    try {
      console.log('Initiating Google OAuth signup');

      const response = await fetch('/api/auth/google/login', {
        method: 'POST',
      });

      const data = await response.json();

      if (data.success && data.url) {
        console.log('Redirecting to Google...');
        window.location.href = data.url;
      } else {
        setError(data.error || 'Failed to initiate Google signup');
        setGoogleLoading(false);
      }
    } catch (err: any) {
      console.error('Google signup error:', err);
      setError(err.message || 'Failed to sign up with Google');
      setGoogleLoading(false);
    }
  }

  return (
    <div style={styles.container}>
      {/* Gradient background */}
      <div style={styles.backgroundGradient} />

      {/* Signup Card */}
      <div style={styles.card}>
        {/* Header */}
        <div style={styles.header}>
          <h1 style={styles.logo}>🗺️</h1>
          <h1 style={styles.title}>Join MeetUp</h1>
          <p style={styles.subtitle}>Start discovering people around you</p>
        </div>

        {/* Error Message */}
        {error && <div style={styles.error}>{error}</div>}

        {/* Success Message */}
        {success && <div style={styles.success}>{success}</div>}

        {/* Email/Password Form */}
        <form onSubmit={handleSubmit} style={styles.form}>
          {/* Full Name */}
          <div style={styles.formGroup}>
            <label htmlFor="fullName" style={styles.label}>
              Full Name
            </label>
            <input
              id="fullName"
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              placeholder="John Doe"
              style={styles.input}
              disabled={loading || googleLoading}
            />
          </div>

          {/* Email */}
          <div style={styles.formGroup}>
            <label htmlFor="email" style={styles.label}>
              Email Address
            </label>
            <input
              id="email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="you@example.com"
              style={styles.input}
              disabled={loading || googleLoading}
            />
          </div>

          {/* Username */}
          <div style={styles.formGroup}>
            <label htmlFor="username" style={styles.label}>
              Username
            </label>
            <input
              id="username"
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="john_doe"
              style={styles.input}
              disabled={loading || googleLoading}
            />
            <p style={styles.hint}>3-50 characters, letters, numbers, underscores only</p>
          </div>

          {/* Password */}
          <div style={styles.formGroup}>
            <label htmlFor="password" style={styles.label}>
              Password
            </label>
            <input
              id="password"
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
              style={styles.input}
              disabled={loading || googleLoading}
            />
            <p style={styles.hint}>At least 6 characters</p>
          </div>

          {/* Confirm Password */}
          <div style={styles.formGroup}>
            <label htmlFor="confirmPassword" style={styles.label}>
              Confirm Password
            </label>
            <input
              id="confirmPassword"
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder="••••••••"
              style={styles.input}
              disabled={loading || googleLoading}
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            style={{
              ...styles.button,
              opacity: loading || googleLoading ? 0.7 : 1,
              cursor: loading || googleLoading ? 'not-allowed' : 'pointer',
            }}
            disabled={loading || googleLoading}
            onMouseEnter={(e) => {
              if (!loading && !googleLoading) {
                e.currentTarget.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'linear-gradient(135deg, #6366f1 0%, #7c3aed 100%)';
            }}
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        {/* Divider */}
        <div style={styles.divider}>
          <div style={styles.dividerLine} />
          <span style={styles.dividerText}>or sign up with</span>
          <div style={styles.dividerLine} />
        </div>

        {/* Google OAuth Button */}
        <button
          onClick={handleGoogleSignup}
          style={{
            ...styles.googleButton,
            opacity: googleLoading || loading ? 0.7 : 1,
            cursor: googleLoading || loading ? 'not-allowed' : 'pointer',
          }}
          disabled={googleLoading || loading}
          onMouseEnter={(e) => {
            if (!googleLoading && !loading) {
              e.currentTarget.style.background = '#1f2937';
              e.currentTarget.style.borderColor = '#4b5563';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = '#111827';
            e.currentTarget.style.borderColor = '#374151';
          }}
        >
          <svg
            style={styles.googleLogo}
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              fill="#EA4335"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#4285F4"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          {googleLoading ? 'Connecting...' : 'Sign up with Google'}
        </button>

        {/* Sign In Link */}
        <p style={styles.loginText}>
          Already have an account?{' '}
          <Link href="/auth/login" style={styles.loginLink}>
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

// Styles
const styles = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    backgroundColor: '#0f172a',
    position: 'relative' as const,
    overflow: 'hidden',
    padding: '20px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  },
  backgroundGradient: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'radial-gradient(circle at 30% 20%, rgba(99, 102, 241, 0.15) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(124, 58, 237, 0.15) 0%, transparent 50%)',
    pointerEvents: 'none' as const,
  },
  card: {
    position: 'relative' as const,
    zIndex: 1,
    backgroundColor: '#1e293b',
    borderRadius: '16px',
    border: '1px solid #334155',
    padding: '48px 40px',
    width: '100%',
    maxWidth: '420px',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
    backdropFilter: 'blur(10px)',
  },
  header: {
    textAlign: 'center' as const,
    marginBottom: '32px',
  },
  logo: {
    fontSize: '48px',
    margin: '0 0 12px 0',
  },
  title: {
    fontSize: '32px',
    fontWeight: '700',
    margin: '0 0 8px 0',
    background: 'linear-gradient(135deg, #e0e7ff 0%, #ddd6fe 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  },
  subtitle: {
    fontSize: '14px',
    color: '#cbd5e1',
    margin: 0,
    fontWeight: '500',
  },
  form: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '14px',
    marginBottom: '24px',
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '6px',
  },
  label: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#e2e8f0',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.5px',
  },
  input: {
    padding: '10px 12px',
    fontSize: '13px',
    border: '1px solid #475569',
    borderRadius: '6px',
    backgroundColor: '#0f172a',
    color: '#e2e8f0',
    fontFamily: 'inherit',
    transition: 'all 0.2s',
    outline: 'none',
  },
  hint: {
    fontSize: '11px',
    color: '#94a3b8',
    margin: '2px 0 0 0',
    fontWeight: '500',
  },
  button: {
    padding: '11px 16px',
    fontSize: '14px',
    fontWeight: '600',
    background: 'linear-gradient(135deg, #6366f1 0%, #7c3aed 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    transition: 'all 0.3s',
    marginTop: '6px',
  },
  error: {
    padding: '12px 14px',
    backgroundColor: '#7f1d1d',
    color: '#fecaca',
    borderRadius: '6px',
    marginBottom: '16px',
    fontSize: '13px',
    border: '1px solid #991b1b',
    fontWeight: '500',
  },
  success: {
    padding: '12px 14px',
    backgroundColor: '#1f3a1f',
    color: '#86efac',
    borderRadius: '6px',
    marginBottom: '16px',
    fontSize: '13px',
    border: '1px solid #22c55e',
    fontWeight: '500',
  },
  divider: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    margin: '24px 0',
  },
  dividerLine: {
    flex: 1,
    height: '1px',
    backgroundColor: '#334155',
  },
  dividerText: {
    fontSize: '12px',
    color: '#94a3b8',
    fontWeight: '500',
    whiteSpace: 'nowrap' as const,
  },
  googleButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    padding: '11px 16px',
    fontSize: '14px',
    fontWeight: '600',
    backgroundColor: '#111827',
    color: '#e2e8f0',
    border: '1px solid #374151',
    borderRadius: '6px',
    cursor: 'pointer',
    transition: 'all 0.3s',
  },
  googleLogo: {
    width: '18px',
    height: '18px',
    flexShrink: 0,
  },
  loginText: {
    textAlign: 'center' as const,
    fontSize: '13px',
    color: '#cbd5e1',
    margin: '20px 0 0 0',
  },
  loginLink: {
    color: '#818cf8',
    textDecoration: 'none',
    fontWeight: '600',
    transition: 'color 0.2s',
  },
};