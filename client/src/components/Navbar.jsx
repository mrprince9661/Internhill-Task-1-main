import React from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { Shield, LayoutDashboard, User, KeyRound, ShieldAlert, LogOut, Terminal, Clock } from 'lucide-react';

export default function Navbar({ activeTab, onTabChange }) {
  const { user, role, logout, tokenSecondsRemaining } = useAuth();

  const formatTimer = (seconds) => {
    if (seconds === null || seconds === undefined) return null;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security & Sessions', icon: KeyRound },
    { id: 'playground', label: 'JWT Playground', icon: Terminal },
  ];

  if (role === 'admin' || role === 'manager') {
    navItems.push({ id: 'admin', label: 'Admin Portal', icon: ShieldAlert });
  }

  const getRoleBadgeClass = (r) => {
    switch (r) {
      case 'admin': return 'badge-admin';
      case 'manager': return 'badge-manager';
      default: return 'badge-user';
    }
  };

  return (
    <header style={{
      background: 'rgba(9, 13, 22, 0.85)',
      backdropFilter: 'blur(16px)',
      borderBottom: '1px solid var(--border-color)',
      position: 'sticky',
      top: 0,
      zIndex: 50
    }}>
      <div style={{
        maxWidth: '1280px',
        margin: '0 auto',
        padding: '0 20px',
        height: '70px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px'
      }}>
        {/* Brand Logo */}
        <div
          onClick={() => onTabChange('dashboard')}
          style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}
        >
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '12px',
            background: 'var(--gradient-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'var(--shadow-glow)'
          }}>
            <Shield size={22} color="#ffffff" strokeWidth={2.2} />
          </div>
          <div>
            <div style={{
              fontFamily: 'var(--font-heading)',
              fontSize: '1.25rem',
              fontWeight: 800,
              background: 'linear-gradient(90deg, #fff, #94a3b8)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.02em',
              lineHeight: 1.1
            }}>
              AUTH<span style={{ color: 'var(--accent-primary)', WebkitTextFillColor: 'var(--accent-primary)' }}>VAULT</span>
            </div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Zero-Trust Auth Suite
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: isActive ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                  border: isActive ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid transparent',
                  color: isActive ? '#ffffff' : 'var(--text-secondary)',
                  fontWeight: isActive ? 600 : 500,
                  fontSize: '0.88rem',
                  transition: 'all 0.2s ease',
                  cursor: 'pointer'
                }}
              >
                <Icon size={16} style={{ color: isActive ? 'var(--accent-primary)' : 'inherit' }} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* User Status & Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          {tokenSecondsRemaining !== null && (
            <div
              title="Access Token Expiration Countdown"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 10px',
                borderRadius: 'var(--radius-full)',
                background: tokenSecondsRemaining < 60 ? 'rgba(244, 63, 94, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border-color)',
                fontSize: '0.78rem',
                fontFamily: 'var(--font-mono)',
                color: tokenSecondsRemaining < 60 ? '#fb7185' : 'var(--text-secondary)'
              }}
            >
              <Clock size={13} style={{ animation: tokenSecondsRemaining < 60 ? 'pulseGlow 1s infinite' : 'none' }} />
              <span>{formatTimer(tokenSecondsRemaining)}</span>
            </div>
          )}

          {user && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <img
                src={user.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`}
                alt={user.name}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  objectFit: 'cover',
                  border: '1px solid var(--border-hover)',
                  background: 'var(--bg-tertiary)'
                }}
                onError={(e) => {
                  e.target.src = `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`;
                }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                  {user.name}
                </span>
                <span className={`badge ${getRoleBadgeClass(user.role)}`} style={{ marginTop: '2px' }}>
                  {user.role}
                </span>
              </div>
            </div>
          )}

          <button
            onClick={() => logout()}
            className="btn btn-secondary btn-sm"
            title="Sign out of your account"
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px' }}
          >
            <LogOut size={15} />
            <span style={{ fontSize: '0.84rem' }}>Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
