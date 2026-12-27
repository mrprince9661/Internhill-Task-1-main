import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { verifyToken, logActivity } from '../middleware/auth.js';

const router = express.Router();

// Apply auth verification to all user routes
router.use(verifyToken);

/**
 * PUT /api/user/profile
 * Update profile details (name, bio, avatar_url)
 */
router.put('/profile', (req, res) => {
  try {
    const { name, bio, avatar_url } = req.body;

    if (!name || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Name must be at least 2 characters.'
      });
    }

    db.prepare(`
      UPDATE users
      SET name = ?, bio = ?, avatar_url = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(name.trim(), (bio || '').trim(), (avatar_url || '').trim(), req.user.id);

    const updatedUser = db.prepare(`
      SELECT id, name, email, role, avatar_url, bio, is_active, created_at, last_login_at
      FROM users WHERE id = ?
    `).get(req.user.id);

    logActivity(req.user.id, 'PROFILE_UPDATE', 'SUCCESS', 'User updated profile details', req);

    return res.json({
      success: true,
      message: 'Profile updated successfully!',
      user: updatedUser
    });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ success: false, error: 'Failed to update profile.' });
  }
});

/**
 * PUT /api/user/change-password
 * Change account password
 */
router.put('/change-password', async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: 'Both current password and new password are required.'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'New password must be at least 6 characters long.'
      });
    }

    // Get current password hash
    const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);

    if (!isMatch) {
      logActivity(req.user.id, 'PASSWORD_CHANGE_FAILED', 'FAILURE', 'Incorrect current password', req);
      return res.status(400).json({
        success: false,
        error: 'Current password does not match.'
      });
    }

    const salt = await bcrypt.genSalt(12);
    const newHash = await bcrypt.hash(newPassword, salt);

    db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(newHash, req.user.id);

    logActivity(req.user.id, 'PASSWORD_CHANGE', 'SUCCESS', 'Password updated securely', req);

    return res.json({
      success: true,
      message: 'Password changed successfully.'
    });
  } catch (err) {
    console.error('Password change error:', err);
    return res.status(500).json({ success: false, error: 'Failed to change password.' });
  }
});

/**
 * GET /api/user/activity
 * Get current user's security activity logs
 */
router.get('/activity', (req, res) => {
  try {
    const logs = db.prepare(`
      SELECT id, action, status, details, ip_address, user_agent, created_at
      FROM activity_logs
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 25
    `).all(req.user.id);

    return res.json({
      success: true,
      logs
    });
  } catch (err) {
    console.error('Fetch activity error:', err);
    return res.status(500).json({ success: false, error: 'Failed to fetch activity logs.' });
  }
});

/**
 * GET /api/user/sessions
 * List active sessions / refresh tokens
 */
router.get('/sessions', (req, res) => {
  try {
    const sessions = db.prepare(`
      SELECT id, user_agent, ip_address, created_at, expires_at
      FROM refresh_tokens
      WHERE user_id = ?
      ORDER BY created_at DESC
    `).all(req.user.id);

    return res.json({
      success: true,
      sessions
    });
  } catch (err) {
    console.error('Fetch sessions error:', err);
    return res.status(500).json({ success: false, error: 'Failed to fetch active sessions.' });
  }
});

/**
 * DELETE /api/user/sessions/:id
 * Revoke a specific session
 */
router.delete('/sessions/:id', (req, res) => {
  try {
    const result = db.prepare('DELETE FROM refresh_tokens WHERE id = ? AND user_id = ?')
      .run(req.params.id, req.user.id);

    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: 'Session not found.' });
    }

    logActivity(req.user.id, 'SESSION_REVOKED', 'SUCCESS', `Session #${req.params.id} revoked`, req);

    return res.json({
      success: true,
      message: 'Session revoked successfully.'
    });
  } catch (err) {
    console.error('Revoke session error:', err);
    return res.status(500).json({ success: false, error: 'Failed to revoke session.' });
  }
});

export default router;
