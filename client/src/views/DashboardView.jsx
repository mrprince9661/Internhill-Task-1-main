import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  Shield, Key, Clock, RefreshCw, UserCheck, ShieldAlert,
  Copy, Check, ExternalLink, Cpu, Activity, User, Terminal
} from 'lucide-react';

export default function DashboardView({ onNavigate }) {
  const { user, role, accessToken, tokenPayload, tokenSecondsRemaining, refreshSession } = useAuth();
  const { addToast } = useToast();
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshSession();
    setRefreshing(false);
  };

  const copyToken = () => {
    if (!accessToken) return;
    navigator.clipboard.writeText(accessToken);
    setCopied(true);
    addToast('Copied to Clipboard', 'JWT Access token copied to clipboard', 'info');
    setTimeout(() => setCopied(false), 2000);
  };

  const formatTimer = (seconds) => {
    if (seconds === null || seconds === undefined) return 'Inactive';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
  };

  const calculateExpiryDate = (exp) => {
    if (!exp) return 'N/A';
    return new Date(exp * 1000).toLocaleTimeString();
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Welcome Hero Banner */}
      <div className="glass-card" style={{
        padding: '32px',
        background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.9) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid rgba(99, 102, 241, 0.25)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '20px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ position: 'relative' }}>
            <img
              src={user?.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${user?.email}`}
              alt={user?.name}
              style={{
                width: '74px',
                height: '74px',
                borderRadius: '18px',
                objectFit: 'cover',
                border: '2px solid rgba(99, 102, 241, 0.4)',
                boxShadow: 'var(--shadow-glow)'
              }}
            />
            <span style={{
              position: 'absolute',
              bottom: '-2px',
              right: '-2px',
              width: '18px',
              height: '18px',
              backgroundColor: 'var(--accent-emerald)',
              borderRadius: '50%',
              border: '3px solid var(--bg-primary)'
            }} />
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Welcome, {user?.name}</h1>
              <span className={`badge ${role === 'admin' ? 'badge-admin' : role === 'manager' ? 'badge-manager' : 'badge-user'}`}>
                {role}
              </span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', maxWidth: '520px' }}>
              {user?.bio || 'You are authenticated with a cryptographically verified JWT access token.'}
            </p>
          </div>
        </div>

        {/* Live Token Status & Refresh Action */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '8px',
          background: 'rgba(0, 0, 0, 0.3)',
          padding: '16px 20px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            <Clock size={16} color="var(--accent-cyan)" />
            <span>Token Expires in:</span>
            <strong style={{
              fontFamily: 'var(--font-mono)',
              color: tokenSecondsRemaining < 60 ? 'var(--accent-rose)' : 'var(--accent-emerald)',
              fontSize: '1rem'
            }}>
              {formatTimer(tokenSecondsRemaining)}
            </strong>
          </div>

          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="btn btn-secondary btn-sm"
            style={{ width: '100%', display: 'flex', justifyContent: 'center' }}
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
            <span>{refreshing ? 'Renewing...' : 'Renew Access Token'}</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '16px'
      }}>
        {/* Card 1: Auth Security */}
        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Security Protocol
            </span>
            <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent-emerald)' }}>
              <Shield size={20} />
            </div>
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '4px' }}>JWT + SQLite</div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Bearer Authorization with bcrypt hashing
          </div>
        </div>

        {/* Card 2: Current Role */}
        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Authorization Scope
            </span>
            <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent-primary)' }}>
              <UserCheck size={20} />
            </div>
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, textTransform: 'capitalize', marginBottom: '4px' }}>
            {role} Access
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {role === 'admin' ? 'Full administrative rights granted' : role === 'manager' ? 'Elevated team operations' : 'Standard member privileges'}
          </div>
        </div>

        {/* Card 3: Session Expiry Time */}
        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Token Expiration Time
            </span>
            <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(6, 182, 212, 0.15)', color: 'var(--accent-cyan)' }}>
              <Clock size={20} />
            </div>
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-mono)', marginBottom: '4px' }}>
            {calculateExpiryDate(tokenPayload?.exp)}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Auto-refreshed via refresh token rotation
          </div>
        </div>

        {/* Card 4: Database Identity ID */}
        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Database Record
            </span>
            <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(168, 85, 247, 0.15)', color: 'var(--accent-secondary)' }}>
              <Cpu size={20} />
            </div>
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-mono)', marginBottom: '4px' }}>
            User #{user?.id}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Stored in local SQLite database
          </div>
        </div>
      </div>

      {/* Decoded JWT Live Claims Viewer */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Key size={20} color="var(--accent-cyan)" />
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Live JWT Claims (Decoded Payload)</h3>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={copyToken}
              className="btn btn-secondary btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              {copied ? <Check size={14} color="var(--accent-emerald)" /> : <Copy size={14} />}
              <span>{copied ? 'Copied' : 'Copy Raw JWT'}</span>
            </button>
            <button
              onClick={() => onNavigate('playground')}
              className="btn btn-primary btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Terminal size={14} />
              <span>Open JWT Playground</span>
            </button>
          </div>
        </div>

        <div style={{
          background: 'rgba(0, 0, 0, 0.5)',
          padding: '16px 20px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.85rem',
          color: '#38bdf8',
          overflowX: 'auto'
        }}>
          <pre>{JSON.stringify(tokenPayload || { error: 'No active payload' }, null, 2)}</pre>
        </div>
      </div>

      {/* Quick Action Navigation Grid */}
      <div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '14px', color: 'var(--text-secondary)' }}>
          Quick Management Actions
        </h3>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '16px'
        }}>
          <div
            onClick={() => onNavigate('profile')}
            className="glass-card glass-card-interactive"
            style={{ padding: '20px', cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <div style={{ padding: '10px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent-primary)' }}>
                <User size={20} />
              </div>
              <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>Profile & Password</h4>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
              Update your display name, bio, avatar, and rotate your login credentials securely.
            </p>
          </div>

          <div
            onClick={() => onNavigate('security')}
            className="glass-card glass-card-interactive"
            style={{ padding: '20px', cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <div style={{ padding: '10px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent-emerald)' }}>
                <Activity size={20} />
              </div>
              <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>Sessions & Audit Log</h4>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
              Review active refresh token sessions and inspect recent authentication activity.
            </p>
          </div>

          <div
            onClick={() => onNavigate('playground')}
            className="glass-card glass-card-interactive"
            style={{ padding: '20px', cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <div style={{ padding: '10px', borderRadius: '10px', background: 'rgba(6, 182, 212, 0.15)', color: 'var(--accent-cyan)' }}>
                <Terminal size={20} />
              </div>
              <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>JWT API Playground</h4>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
              Test protected REST endpoints, inspect response headers, and generate cURL commands.
            </p>
          </div>

          {(role === 'admin' || role === 'manager') && (
            <div
              onClick={() => onNavigate('admin')}
              className="glass-card glass-card-interactive"
              style={{ padding: '20px', cursor: 'pointer', border: '1px solid rgba(244, 63, 94, 0.3)' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                <div style={{ padding: '10px', borderRadius: '10px', background: 'rgba(244, 63, 94, 0.15)', color: 'var(--accent-rose)' }}>
                  <ShieldAlert size={20} />
                </div>
                <h4 style={{ fontSize: '1rem', fontWeight: 700 }}>Admin Console</h4>
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                Manage all registered users, adjust role permissions, and view database statistics.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
