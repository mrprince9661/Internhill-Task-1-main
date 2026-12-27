import React, { useState, useEffect } from 'react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  ShieldAlert, Users, Database, Activity, RefreshCw, Trash2,
  CheckCircle, UserCheck, Shield, AlertTriangle, Search
} from 'lucide-react';

export default function AdminView() {
  const { user: currentUser } = useAuth();
  const { addToast } = useToast();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [systemLogs, setSystemLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSubTab, setActiveSubTab] = useState('users'); // 'users' or 'logs'

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, logsRes] = await Promise.all([
        api.getAdminStats(),
        api.getAdminUsers(),
        api.getAdminLogs()
      ]);

      if (statsRes.success) setStats(statsRes.stats);
      if (usersRes.success) setUsers(usersRes.users || []);
      if (logsRes.success) setSystemLogs(logsRes.logs || []);
    } catch (err) {
      addToast('Admin Access Error', err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    try {
      const res = await api.updateUserRole(userId, newRole);
      if (res.success) {
        addToast('Role Updated', `User #${userId} is now ${newRole}`, 'success');
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
        );
      }
    } catch (err) {
      addToast('Role Update Failed', err.message, 'error');
    }
  };

  const handleStatusToggle = async (userId, currentStatus) => {
    const newStatus = currentStatus === 1 ? 0 : 1;
    try {
      const res = await api.updateUserStatus(userId, newStatus);
      if (res.success) {
        addToast('Status Changed', `User #${userId} status set to ${newStatus ? 'Active' : 'Deactivated'}`, 'info');
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, is_active: newStatus } : u))
        );
      }
    } catch (err) {
      addToast('Status Update Failed', err.message, 'error');
    }
  };

  const handleDeleteUser = async (userId, userName) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${userName}" (User #${userId})?`)) {
      return;
    }

    try {
      const res = await api.deleteUser(userId);
      if (res.success) {
        addToast('User Deleted', `User "${userName}" has been removed from database.`, 'info');
        setUsers((prev) => prev.filter((u) => u.id !== userId));
      }
    } catch (err) {
      addToast('Delete Failed', err.message, 'error');
    }
  };

  const filteredUsers = users.filter((u) =>
    u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.role?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(244, 63, 94, 0.15)', color: 'var(--accent-rose)' }}>
              <ShieldAlert size={24} />
            </div>
            <div>
              <h1 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Admin & Security Console</h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                Protected system administration and user identity directory
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={fetchData}
          disabled={loading}
          className="btn btn-secondary btn-sm"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <RefreshCw size={14} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
          <span>Refresh System</span>
        </button>
      </div>

      {/* Metrics Row */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: 'var(--text-muted)' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase' }}>Total Users</span>
              <Users size={18} color="var(--accent-primary)" />
            </div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{stats.totalUsers}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--accent-emerald)', marginTop: '4px' }}>
              {stats.activeUsers} Active Accounts
            </div>
          </div>

          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: 'var(--text-muted)' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase' }}>Active Refresh Tokens</span>
              <Database size={18} color="var(--accent-cyan)" />
            </div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{stats.activeSessions}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Across all user devices
            </div>
          </div>

          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: 'var(--text-muted)' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase' }}>Total Audit Events</span>
              <Activity size={18} color="var(--accent-secondary)" />
            </div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{stats.totalActivities}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Recorded in SQLite ledger
            </div>
          </div>
        </div>
      )}

      {/* Main Content Card */}
      <div className="glass-card" style={{ padding: '24px' }}>
        {/* Sub-tab switcher */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '16px'
        }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setActiveSubTab('users')}
              className={`btn btn-sm ${activeSubTab === 'users' ? 'btn-primary' : 'btn-secondary'}`}
            >
              <Users size={14} />
              <span>User Directory ({users.length})</span>
            </button>
            <button
              onClick={() => setActiveSubTab('logs')}
              className={`btn btn-sm ${activeSubTab === 'logs' ? 'btn-primary' : 'btn-secondary'}`}
            >
              <Activity size={14} />
              <span>System Audit Trail ({systemLogs.length})</span>
            </button>
          </div>

          {activeSubTab === 'users' && (
            <div className="input-wrapper" style={{ maxWidth: '280px', width: '100%' }}>
              <input
                type="text"
                className="custom-input custom-input-sm"
                placeholder="Search user name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ padding: '8px 12px 8px 36px', fontSize: '0.84rem' }}
              />
              <span className="input-icon" style={{ left: '10px' }}><Search size={15} /></span>
            </div>
          )}
        </div>

        {activeSubTab === 'users' ? (
          /* Users Table */
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)' }}>
                  <th style={{ padding: '12px 14px' }}>User</th>
                  <th style={{ padding: '12px 14px' }}>Email</th>
                  <th style={{ padding: '12px 14px' }}>Role (RBAC)</th>
                  <th style={{ padding: '12px 14px' }}>Status</th>
                  <th style={{ padding: '12px 14px' }}>Sessions</th>
                  <th style={{ padding: '12px 14px' }}>Registered</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.04)' }}>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <img
                            src={u.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${u.email}`}
                            alt={u.name}
                            style={{ width: '32px', height: '32px', borderRadius: '8px', objectFit: 'cover' }}
                          />
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                              {u.name} {isSelf && <span style={{ fontSize: '0.72rem', color: 'var(--accent-primary)' }}>(You)</span>}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>ID #{u.id}</div>
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '12px 14px', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}>
                        {u.email}
                      </td>

                      <td style={{ padding: '12px 14px' }}>
                        <select
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          style={{
                            background: 'var(--bg-tertiary)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            padding: '4px 8px',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '0.8rem',
                            cursor: isSelf ? 'not-allowed' : 'pointer'
                          }}
                        >
                          <option value="user">User</option>
                          <option value="manager">Manager</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>

                      <td style={{ padding: '12px 14px' }}>
                        <button
                          onClick={() => handleStatusToggle(u.id, u.is_active)}
                          disabled={isSelf}
                          className={`badge ${u.is_active ? 'badge-success' : 'badge-admin'}`}
                          style={{ border: 'none', cursor: isSelf ? 'not-allowed' : 'pointer' }}
                        >
                          {u.is_active ? 'Active' : 'Deactivated'}
                        </button>
                      </td>

                      <td style={{ padding: '12px 14px', color: 'var(--text-secondary)' }}>
                        {u.active_sessions || 0} active
                      </td>

                      <td style={{ padding: '12px 14px', color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>

                      <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                        <button
                          onClick={() => handleDeleteUser(u.id, u.name)}
                          disabled={isSelf}
                          className="btn btn-danger btn-sm"
                          style={{ padding: '4px 8px', opacity: isSelf ? 0.4 : 1, cursor: isSelf ? 'not-allowed' : 'pointer' }}
                          title={isSelf ? 'Cannot delete your own account' : 'Delete user'}
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* System Logs Table */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '520px', overflowY: 'auto' }}>
            {systemLogs.map((log) => (
              <div
                key={log.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(0, 0, 0, 0.3)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-cyan)' }}>
                      {log.action}
                    </span>
                    <span className={`badge ${log.status === 'SUCCESS' ? 'badge-success' : 'badge-admin'}`} style={{ fontSize: '0.65rem' }}>
                      {log.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    User: {log.user_name ? `${log.user_name} (${log.user_email})` : 'Anonymous / System'} — {log.details}
                  </div>
                </div>

                <div style={{ textAlign: 'right', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  <div>{new Date(log.created_at).toLocaleString()}</div>
                  <div style={{ fontFamily: 'var(--font-mono)' }}>IP: {log.ip_address}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
