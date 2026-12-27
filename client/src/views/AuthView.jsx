import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import PasswordStrengthMeter from '../components/PasswordStrengthMeter.jsx';
import { Shield, Mail, Lock, User, Eye, EyeOff, ArrowRight, CheckCircle, ShieldCheck, Sparkles } from 'lucide-react';

export default function AuthView() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Login Form State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register Form State
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState('user');
  const [regBio, setRegBio] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!loginEmail || !loginPassword) {
      setError('Please enter your email and password.');
      return;
    }

    setLoading(true);
    const res = await login(loginEmail, loginPassword);
    setLoading(false);
    if (!res.success) {
      setError(res.error || 'Invalid credentials');
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (!regName || !regEmail || !regPassword) {
      setError('Please fill in all required fields.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    const res = await register({
      name: regName,
      email: regEmail,
      password: regPassword,
      role: regRole,
      bio: regBio
    });
    setLoading(false);
    if (!res.success) {
      setError(res.error || 'Registration failed');
    }
  };

  // Quick Demo Account Auto-Fill
  const fillDemo = (roleType) => {
    setMode('login');
    setError('');
    if (roleType === 'admin') {
      setLoginEmail('admin@authvault.io');
      setLoginPassword('Admin@12345');
    } else if (roleType === 'manager') {
      setLoginEmail('manager@authvault.io');
      setLoginPassword('Manager@12345');
    } else {
      setLoginEmail('user@authvault.io');
      setLoginPassword('User@12345');
    }
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 'calc(100vh - 100px)',
      padding: '20px 16px'
    }}>
      <div style={{
        maxWidth: '480px',
        width: '100%',
        padding: '36px 32px'
      }} className="glass-card fade-in">
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            width: '54px',
            height: '54px',
            borderRadius: '16px',
            background: 'var(--gradient-primary)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'var(--shadow-glow)',
            marginBottom: '14px'
          }}>
            <Shield size={28} color="#ffffff" strokeWidth={2.3} />
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '6px' }}>
            {mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {mode === 'login'
              ? 'Sign in to access your secure JWT-protected dashboard'
              : 'Register your identity with zero-trust credentials'}
          </p>
        </div>

        {/* Tab Switcher */}
        <div style={{
          display: 'flex',
          background: 'rgba(0, 0, 0, 0.4)',
          padding: '4px',
          borderRadius: 'var(--radius-md)',
          marginBottom: '24px',
          border: '1px solid var(--border-color)'
        }}>
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); }}
            style={{
              flex: 1,
              padding: '9px',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              background: mode === 'login' ? 'var(--accent-primary)' : 'transparent',
              color: mode === 'login' ? '#ffffff' : 'var(--text-secondary)',
              fontWeight: 600,
              fontSize: '0.88rem',
              transition: 'all 0.2s ease',
              cursor: 'pointer'
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(''); }}
            style={{
              flex: 1,
              padding: '9px',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              background: mode === 'register' ? 'var(--accent-primary)' : 'transparent',
              color: mode === 'register' ? '#ffffff' : 'var(--text-secondary)',
              fontWeight: 600,
              fontSize: '0.88rem',
              transition: 'all 0.2s ease',
              cursor: 'pointer'
            }}
          >
            Register
          </button>
        </div>

        {/* Quick Demo Credentials Bar (When in Login Mode) */}
        {mode === 'login' && (
          <div style={{
            marginBottom: '20px',
            padding: '12px 14px',
            background: 'rgba(99, 102, 241, 0.08)',
            border: '1px solid rgba(99, 102, 241, 0.2)',
            borderRadius: 'var(--radius-md)'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '8px'
            }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Sparkles size={13} color="var(--accent-cyan)" /> 1-Click Demo Accounts:
              </span>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                onClick={() => fillDemo('admin')}
                className="btn btn-secondary btn-sm"
                style={{ flex: 1, fontSize: '0.75rem', padding: '5px 6px' }}
              >
                👑 Admin
              </button>
              <button
                type="button"
                onClick={() => fillDemo('manager')}
                className="btn btn-secondary btn-sm"
                style={{ flex: 1, fontSize: '0.75rem', padding: '5px 6px' }}
              >
                ⚡ Manager
              </button>
              <button
                type="button"
                onClick={() => fillDemo('user')}
                className="btn btn-secondary btn-sm"
                style={{ flex: 1, fontSize: '0.75rem', padding: '5px 6px' }}
              >
                👤 User
              </button>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div style={{
            padding: '12px 14px',
            background: 'rgba(244, 63, 94, 0.15)',
            border: '1px solid rgba(244, 63, 94, 0.3)',
            borderRadius: 'var(--radius-md)',
            color: '#fb7185',
            fontSize: '0.86rem',
            marginBottom: '18px'
          }}>
            {error}
          </div>
        )}

        {/* Login Form */}
        {mode === 'login' ? (
          <form onSubmit={handleLogin}>
            <div className="input-group">
              <label className="input-label">Email Address</label>
              <div className="input-wrapper">
                <input
                  type="email"
                  className="custom-input"
                  placeholder="name@example.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  required
                />
                <span className="input-icon"><Mail size={18} /></span>
              </div>
            </div>

            <div className="input-group">
              <div className="input-label">
                <span>Password</span>
              </div>
              <div className="input-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="custom-input"
                  placeholder="••••••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                />
                <span className="input-icon"><Lock size={18} /></span>
                <button
                  type="button"
                  className="input-action-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary btn-full"
              style={{ marginTop: '10px' }}
            >
              {loading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <span>Sign In to AuthVault</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>
        ) : (
          /* Register Form */
          <form onSubmit={handleRegister}>
            <div className="input-group">
              <label className="input-label">Full Name</label>
              <div className="input-wrapper">
                <input
                  type="text"
                  className="custom-input"
                  placeholder="e.g. Jane Doe"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  required
                />
                <span className="input-icon"><User size={18} /></span>
              </div>
            </div>

            <div className="input-group">
              <label className="input-label">Email Address</label>
              <div className="input-wrapper">
                <input
                  type="email"
                  className="custom-input"
                  placeholder="jane@example.com"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  required
                />
                <span className="input-icon"><Mail size={18} /></span>
              </div>
            </div>

            <div className="input-group">
              <label className="input-label">Password</label>
              <div className="input-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="custom-input"
                  placeholder="Create strong password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  required
                />
                <span className="input-icon"><Lock size={18} /></span>
                <button
                  type="button"
                  className="input-action-btn"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Password Entropy & Strength Meter */}
            <PasswordStrengthMeter password={regPassword} />

            <div className="input-group">
              <label className="input-label">Select Account Role</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                {['user', 'manager', 'admin'].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRegRole(r)}
                    style={{
                      padding: '8px 4px',
                      borderRadius: 'var(--radius-sm)',
                      border: regRole === r ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
                      background: regRole === r ? 'rgba(99, 102, 241, 0.2)' : 'var(--bg-input)',
                      color: regRole === r ? '#ffffff' : 'var(--text-secondary)',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      textTransform: 'capitalize',
                      cursor: 'pointer'
                    }}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="input-group">
              <label className="input-label">Bio (Optional)</label>
              <textarea
                className="custom-input no-icon"
                rows="2"
                placeholder="Brief summary about your role..."
                value={regBio}
                onChange={(e) => setRegBio(e.target.value)}
                style={{ resize: 'none' }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary btn-full"
              style={{ marginTop: '10px' }}
            >
              {loading ? (
                <span>Creating Account...</span>
              ) : (
                <>
                  <span>Complete Registration</span>
                  <CheckCircle size={18} />
                </>
              )}
            </button>
          </form>
        )}

        {/* Security Footer Notice */}
        <div style={{
          marginTop: '24px',
          paddingTop: '16px',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          color: 'var(--text-muted)',
          fontSize: '0.78rem'
        }}>
          <ShieldCheck size={15} color="var(--accent-emerald)" />
          <span>Encrypted with bcrypt (12 rounds) & JWT Bearer tokens</span>
        </div>
      </div>
    </div>
  );
}
