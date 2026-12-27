import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../services/api.js';
import PasswordStrengthMeter from '../components/PasswordStrengthMeter.jsx';
import { User, Mail, Lock, KeyRound, Shield, Check, Save, Image, Eye, EyeOff } from 'lucide-react';

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
];

export default function ProfileView() {
  const { user, updateUser } = useAuth();
  const { addToast } = useToast();

  // Profile fields
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Password change fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [isChangingPass, setIsChangingPass] = useState(false);
  const [passError, setPassError] = useState('');

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      addToast('Validation Error', 'Name cannot be empty', 'error');
      return;
    }

    setIsSavingProfile(true);
    try {
      const res = await api.updateProfile({ name, bio, avatar_url: avatarUrl });
      if (res.success && res.user) {
        updateUser(res.user);
        addToast('Profile Updated', 'Your profile details have been saved successfully.', 'success');
      }
    } catch (err) {
      addToast('Update Failed', err.message || 'Could not update profile', 'error');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPassError('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPassError('Please fill in all password fields.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPassError('New passwords do not match.');
      return;
    }

    if (newPassword.length < 6) {
      setPassError('New password must be at least 6 characters.');
      return;
    }

    setIsChangingPass(true);
    try {
      const res = await api.changePassword({ currentPassword, newPassword });
      if (res.success) {
        addToast('Password Changed', 'Your password has been updated securely.', 'success');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      setPassError(err.message || 'Failed to change password');
      addToast('Password Change Failed', err.message, 'error');
    } finally {
      setIsChangingPass(false);
    }
  };

  return (
    <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '24px' }}>
      {/* Column 1: Profile Information */}
      <div className="glass-card" style={{ padding: '28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
          <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent-primary)' }}>
            <User size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Profile Details</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Manage your personal account settings</p>
          </div>
        </div>

        <form onSubmit={handleUpdateProfile}>
          {/* Avatar Selector */}
          <div style={{ marginBottom: '20px' }}>
            <label className="input-label" style={{ marginBottom: '8px' }}>Avatar Picture</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '12px' }}>
              <img
                src={avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${user?.email}`}
                alt="Avatar Preview"
                style={{
                  width: '60px',
                  height: '60px',
                  borderRadius: '16px',
                  objectFit: 'cover',
                  border: '2px solid var(--accent-primary)',
                  background: 'var(--bg-tertiary)'
                }}
                onError={(e) => {
                  e.target.src = `https://api.dicebear.com/7.x/bottts/svg?seed=${user?.email}`;
                }}
              />
              <div style={{ flex: 1 }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                  Choose from presets or enter custom image URL:
                </span>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {PRESET_AVATARS.map((preset, idx) => (
                    <img
                      key={idx}
                      src={preset}
                      alt={`Preset ${idx + 1}`}
                      onClick={() => setAvatarUrl(preset)}
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        objectFit: 'cover',
                        cursor: 'pointer',
                        border: avatarUrl === preset ? '2px solid var(--accent-cyan)' : '1px solid var(--border-color)',
                        opacity: avatarUrl === preset ? 1 : 0.7,
                        transition: 'all 0.2s ease'
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="input-wrapper">
              <input
                type="text"
                className="custom-input"
                placeholder="Or paste custom image URL..."
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
              />
              <span className="input-icon"><Image size={18} /></span>
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Full Name</label>
            <div className="input-wrapper">
              <input
                type="text"
                className="custom-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <span className="input-icon"><User size={18} /></span>
            </div>
          </div>

          <div className="input-group">
            <div className="input-label">
              <span>Email Address</span>
              <span style={{ fontSize: '0.72rem', color: 'var(--accent-emerald)', fontWeight: 600 }}>Primary Identity</span>
            </div>
            <div className="input-wrapper">
              <input
                type="email"
                className="custom-input"
                value={user?.email || ''}
                disabled
                style={{ opacity: 0.7, cursor: 'not-allowed' }}
              />
              <span className="input-icon"><Mail size={18} /></span>
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Account Role</label>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 14px',
              background: 'rgba(0, 0, 0, 0.3)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)'
            }}>
              <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>Assigned RBAC Level:</span>
              <span className={`badge ${user?.role === 'admin' ? 'badge-admin' : user?.role === 'manager' ? 'badge-manager' : 'badge-user'}`}>
                {user?.role}
              </span>
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Biography / About</label>
            <textarea
              className="custom-input no-icon"
              rows="3"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell us about yourself..."
              style={{ resize: 'vertical' }}
            />
          </div>

          <button
            type="submit"
            disabled={isSavingProfile}
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '8px' }}
          >
            <Save size={16} />
            <span>{isSavingProfile ? 'Saving...' : 'Save Profile Changes'}</span>
          </button>
        </form>
      </div>

      {/* Column 2: Change Password & Security Settings */}
      <div className="glass-card" style={{ padding: '28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
          <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(244, 63, 94, 0.15)', color: 'var(--accent-rose)' }}>
            <KeyRound size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Change Password</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Update your secret authentication key</p>
          </div>
        </div>

        {passError && (
          <div style={{
            padding: '12px 14px',
            background: 'rgba(244, 63, 94, 0.15)',
            border: '1px solid rgba(244, 63, 94, 0.3)',
            borderRadius: 'var(--radius-md)',
            color: '#fb7185',
            fontSize: '0.86rem',
            marginBottom: '18px'
          }}>
            {passError}
          </div>
        )}

        <form onSubmit={handleChangePassword}>
          <div className="input-group">
            <label className="input-label">Current Password</label>
            <div className="input-wrapper">
              <input
                type={showPass ? 'text' : 'password'}
                className="custom-input"
                placeholder="Enter current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
              <span className="input-icon"><Lock size={18} /></span>
              <button
                type="button"
                className="input-action-btn"
                onClick={() => setShowPass(!showPass)}
              >
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">New Password</label>
            <div className="input-wrapper">
              <input
                type={showPass ? 'text' : 'password'}
                className="custom-input"
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <span className="input-icon"><Lock size={18} /></span>
            </div>
          </div>

          {/* Strength meter for new password */}
          <PasswordStrengthMeter password={newPassword} />

          <div className="input-group">
            <label className="input-label">Confirm New Password</label>
            <div className="input-wrapper">
              <input
                type={showPass ? 'text' : 'password'}
                className="custom-input"
                placeholder="Repeat new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              <span className="input-icon"><Lock size={18} /></span>
            </div>
          </div>

          <button
            type="submit"
            disabled={isChangingPass}
            className="btn btn-secondary"
            style={{ width: '100%', marginTop: '10px' }}
          >
            <Shield size={16} />
            <span>{isChangingPass ? 'Updating Password...' : 'Update Password'}</span>
          </button>
        </form>

        <div style={{
          marginTop: '24px',
          padding: '14px',
          background: 'rgba(0, 0, 0, 0.3)',
          borderRadius: 'var(--radius-md)',
          fontSize: '0.8rem',
          color: 'var(--text-muted)'
        }}>
          🛡️ <strong>Security Recommendation:</strong> Changing your password will update your bcrypt hash using 12 salt rounds on the server immediately.
        </div>
      </div>
    </div>
  );
}
