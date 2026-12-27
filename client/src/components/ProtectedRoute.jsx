import React from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { ShieldAlert, Lock, ArrowLeft } from 'lucide-react';

export default function ProtectedRoute({ children, allowedRoles = [], fallbackTab = 'dashboard', onNavigate }) {
  const { isAuthenticated, isLoading, user, role } = useAuth();

  if (isLoading) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        gap: '16px'
      }}>
        <div style={{
          width: '40px',
          height: '40px',
          borderRadius: '50%',
          border: '3px solid rgba(99, 102, 241, 0.2)',
          borderTopColor: 'var(--accent-primary)',
          animation: 'spin 0.8s linear infinite'
        }} />
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Verifying secure session...</span>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div style={{
        maxWidth: '480px',
        margin: '60px auto',
        padding: '36px',
        textAlign: 'center'
      }} className="glass-card fade-in">
        <div style={{
          width: '64px',
          height: '64px',
          borderRadius: '16px',
          background: 'rgba(99, 102, 241, 0.15)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 20px',
          color: 'var(--accent-primary)'
        }}>
          <Lock size={32} />
        </div>
        <h2 style={{ fontSize: '1.4rem', marginBottom: '10px' }}>Authentication Required</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '24px' }}>
          You must be signed in with a valid JWT token to access this protected section.
        </p>
      </div>
    );
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    return (
      <div style={{
        maxWidth: '540px',
        margin: '60px auto',
        padding: '36px',
        textAlign: 'center'
      }} className="glass-card fade-in">
        <div style={{
          width: '64px',
          height: '64px',
          borderRadius: '16px',
          background: 'rgba(244, 63, 94, 0.15)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 20px',
          color: 'var(--accent-rose)'
        }}>
          <ShieldAlert size={32} />
        </div>
        <h2 style={{ fontSize: '1.4rem', marginBottom: '10px' }}>Access Denied (403 Forbidden)</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '18px' }}>
          This route requires elevated privilege: <strong style={{ color: 'var(--text-primary)' }}>[{allowedRoles.join(', ')}]</strong>.
          Your current account role is <span className="badge badge-user">{role}</span>.
        </p>
        <div style={{
          padding: '14px',
          background: 'rgba(0,0,0,0.3)',
          borderRadius: 'var(--radius-md)',
          fontSize: '0.82rem',
          color: 'var(--text-muted)',
          marginBottom: '24px',
          textAlign: 'left'
        }}>
          💡 <strong>Tip for Testing:</strong> Sign in with the seeded Administrator account (<code>admin@authvault.io</code> / <code>Admin@12345</code>) to access the Admin Console and manage roles.
        </div>
        {onNavigate && (
          <button
            onClick={() => onNavigate(fallbackTab)}
            className="btn btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
          >
            <ArrowLeft size={16} />
            <span>Return to Dashboard</span>
          </button>
        )}
      </div>
    );
  }

  return children;
}
