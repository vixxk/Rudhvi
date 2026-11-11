import React, { useState } from 'react';
import { loginAdminApi } from '../api/client';

interface AdminLoginViewProps {
  onLoginSuccess: (adminData: any) => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage('Please provide both administrator email and password.');
      return;
    }

    try {
      setIsLoading(true);
      const res = await loginAdminApi({
        email: email.trim(),
        password,
      });

      if (res?.success && res?.data?.token) {
        onLoginSuccess(res.data.admin);
      } else {
        setErrorMessage(res?.message || 'Authentication failed. Please check your credentials.');
      }
    } catch (err: any) {
      setErrorMessage(
        err?.message ||
        'Invalid administrator credentials. Please check your email and password.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        {/* Sacred Header Accent */}
        <div style={styles.sacredTopBorder} />

        <div style={styles.header}>
          <div style={styles.iconCircle}>🪔</div>
          <h1 style={styles.title}>RUDHVI</h1>
          <p style={styles.subtitle}>CENTRAL OPERATIONS CONSOLE</p>
          <div style={styles.divider} />
        </div>

        {errorMessage && (
          <div style={styles.errorBanner}>
            <span style={styles.errorIcon}>⚠️</span>
            <span style={styles.errorText}>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.fieldGroup}>
            <label style={styles.label}>
              ADMINISTRATOR EMAIL <span style={styles.required}>*</span>
            </label>
            <div style={styles.inputWrapper}>
              <span style={styles.inputIcon}>✉️</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@rudhvi.com"
                style={styles.input}
                autoComplete="email"
                disabled={isLoading}
              />
            </div>
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>
              MASTER PASSWORD <span style={styles.required}>*</span>
            </label>
            <div style={styles.inputWrapper}>
              <span style={styles.inputIcon}>🔒</span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                style={styles.input}
                autoComplete="current-password"
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={styles.toggleBtn}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? '👁️' : '👁️‍🗨️'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            style={{
              ...styles.submitBtn,
              opacity: isLoading ? 0.7 : 1,
              cursor: isLoading ? 'not-allowed' : 'pointer',
            }}
          >
            {isLoading ? 'Verifying Credentials...' : 'Sign In to Operations Console →'}
          </button>
        </form>

        <div style={styles.footer}>
          <span style={styles.footerShield}>🛡️</span> Protected Administrative Gateway • Rudhvi Vedic Sanctum
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    width: '100vw',
    backgroundColor: '#FAF7F2',
    backgroundImage: 'radial-gradient(#E8DFC8 1px, transparent 1px)',
    backgroundSize: '24px 24px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '1.5rem',
    boxSizing: 'border-box',
    fontFamily: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
  },
  card: {
    width: '100%',
    maxWidth: '460px',
    backgroundColor: '#FFFFFF',
    borderRadius: '16px',
    boxShadow: '0 20px 40px rgba(139, 30, 63, 0.08), 0 4px 12px rgba(0, 0, 0, 0.04)',
    border: '1px solid #EFEAE4',
    overflow: 'hidden',
    position: 'relative',
    boxSizing: 'border-box',
  },
  sacredTopBorder: {
    height: '6px',
    background: 'linear-gradient(90deg, #8B1E3F 0%, #D99426 50%, #8B1E3F 100%)',
  },
  header: {
    padding: '2rem 2rem 1.25rem 2rem',
    textAlign: 'center',
  },
  iconCircle: {
    width: '56px',
    height: '56px',
    borderRadius: '28px',
    backgroundColor: '#FFFBEB',
    border: '1px solid #FDE68A',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '28px',
    margin: '0 auto 1rem auto',
    boxShadow: '0 4px 12px rgba(217, 148, 38, 0.15)',
  },
  title: {
    fontFamily: '"Playfair Display", Georgia, serif',
    fontSize: '1.85rem',
    fontWeight: '700',
    color: '#8B1E3F',
    margin: '0 0 0.25rem 0',
    letterSpacing: '0.04em',
  },
  subtitle: {
    fontSize: '0.78rem',
    letterSpacing: '0.14em',
    fontWeight: '700',
    color: '#D99426',
    margin: '0 0 1rem 0',
  },
  divider: {
    height: '1px',
    backgroundColor: '#F3EDE6',
    width: '80px',
    margin: '0 auto 1rem auto',
  },
  errorBanner: {
    margin: '0 2rem 1.25rem 2rem',
    padding: '0.75rem 1rem',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FCA5A5',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  errorIcon: {
    fontSize: '1.1rem',
  },
  errorText: {
    fontSize: '0.84rem',
    color: '#991B1B',
    lineHeight: '1.35',
  },
  form: {
    padding: '0 2rem 1.5rem 2rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.15rem',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
  },
  label: {
    fontSize: '0.72rem',
    fontWeight: '700',
    letterSpacing: '0.06em',
    color: '#4B5563',
  },
  required: {
    color: '#DC2626',
  },
  inputWrapper: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#FAF9F6',
    border: '1.5px solid #E5E7EB',
    borderRadius: '10px',
    padding: '0 0.85rem',
    transition: 'border-color 0.2s',
  },
  inputIcon: {
    fontSize: '1rem',
    marginRight: '0.65rem',
    opacity: 0.7,
  },
  input: {
    flex: 1,
    border: 'none',
    backgroundColor: 'transparent',
    padding: '0.75rem 0',
    fontSize: '0.94rem',
    color: '#1F2937',
    outline: 'none',
    fontFamily: 'inherit',
  },
  toggleBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '1rem',
    padding: '0.25rem',
    opacity: 0.65,
  },
  submitBtn: {
    backgroundColor: '#8B1E3F',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: '10px',
    padding: '0.9rem 1.25rem',
    fontSize: '0.96rem',
    fontWeight: '700',
    letterSpacing: '0.02em',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 14px rgba(139, 30, 63, 0.25)',
    transition: 'all 0.2s',
    marginTop: '0.25rem',
  },
  footer: {
    backgroundColor: '#FDFCFB',
    borderTop: '1px solid #F3EDE6',
    padding: '1rem',
    textAlign: 'center',
    fontSize: '0.75rem',
    color: '#9CA3AF',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.35rem',
  },
  footerShield: {
    fontSize: '0.85rem',
  },
};

export default AdminLoginView;

