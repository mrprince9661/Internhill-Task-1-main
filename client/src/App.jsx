import React, { useState } from 'react';
import { useAuth } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AuthView from './views/AuthView.jsx';
import DashboardView from './views/DashboardView.jsx';
import ProfileView from './views/ProfileView.jsx';
import SecurityView from './views/SecurityView.jsx';
import AdminView from './views/AdminView.jsx';
import JwtPlaygroundView from './views/JwtPlaygroundView.jsx';
import { ShieldCheck, Lock, Database } from 'lucide-react';

export default function App() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');

  if (isLoading) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        gap: '16px'
      }}>
        <div style={{
          width: '44px',
          height: '44px',
          borderRadius: '50%',
          border: '3px solid rgba(99, 102, 241, 0.2)',
          borderTopColor: 'var(--accent-primary)',
          animation: 'spin 0.8s linear infinite'
        }} />
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>Initializing AuthVault Session...</span>
        <style>{`
          @keyframes spin { to { transform: rotate(360deg); } }
        `}</style>
      </div>
    );
  }

  return (
    <div className="app-container">
      {isAuthenticated && <Navbar activeTab={activeTab} onTabChange={setActiveTab} />}

      <main className="main-content">
        {!isAuthenticated ? (
          <AuthView />
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardView onNavigate={(tab) => setActiveTab(tab)} />
            )}

            {activeTab === 'profile' && (
              <ProfileView />
            )}

            {activeTab === 'security' && (
              <SecurityView />
            )}

            {activeTab === 'playground' && (
              <JwtPlaygroundView />
            )}

            {activeTab === 'admin' && (
              <ProtectedRoute allowedRoles={['admin', 'manager']} onNavigate={(tab) => setActiveTab(tab)}>
                <AdminView />
              </ProtectedRoute>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer style={{
        marginTop: 'auto',
        borderTop: '1px solid var(--border-color)',
        background: 'rgba(9, 13, 22, 0.6)',
        backdropFilter: 'blur(12px)',
        padding: '20px 0',
        fontSize: '0.82rem',
        color: 'var(--text-muted)'
      }}>
        <div style={{
          maxWidth: '1240px',
          margin: '0 auto',
          padding: '0 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={16} color="var(--accent-emerald)" />
            <span>AuthVault Full-Stack Authentication Suite</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Database size={14} /> SQLite Persistent DB
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Lock size={14} /> JWT + Refresh Token Rotation
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
