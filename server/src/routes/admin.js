import express from 'express';
import db from '../db.js';
import { verifyToken, requireRole, logActivity } from '../middleware/auth.js';

const router = express.Router();

// Guard all admin routes with authentication and role requirement
router.use(verifyToken);
router.use(requireRole(['admin', 'manager']));

/**
 * GET /api/admin/stats
 * Aggregate dashboard statistics
 */
router.get('/stats', (req, res) => {
  try {
    const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
    const activeUsers = db.prepare('SELECT COUNT(*) as count FROM users WHERE is_active = 1').get().count;
    const activeSessions = db.prepare('SELECT COUNT(*) as count FROM refresh_tokens').get().count;
    const totalActivities = db.prepare('SELECT COUNT(*) as count FROM activity_logs').get().count;

    // Role breakdown
    const roleStats = db.prepare(`
      SELECT role, COUNT(*) as count
      FROM users
      GROUP BY role
    `).all();

    // Recent activity
    const recentActivity = db.prepare(`
      SELECT a.id, a.action, a.status, a.details, a.ip_address, a.created_at, u.name as user_name, u.email as user_email
      FROM activity_logs a
      LEFT JOIN users u ON a.user_id = u.id
      ORDER BY a.created_at DESC
      LIMIT 10
    `).all();

    return res.json({
      success: true,
      stats: {
        totalUsers,
        activeUsers,
        activeSessions,
        totalActivities,
        roleStats,
        recentActivity
      }
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    return res.status(500).json({ success: false, error: 'Failed to retrieve stats.' });
  }
});

/**
 * GET /api/admin/users
 * List all users with session counts
 */
router.get('/users', (req, res) => {
  try {
    const users = db.prepare(`
      SELECT 
        u.id, u.name, u.email, u.role, u.avatar_url, u.bio, u.is_active, u.created_at, u.last_login_at,
        COUNT(r.id) as active_sessions
      FROM users u
      LEFT JOIN refresh_tokens r ON u.id = r.user_id
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `).all();

    return res.json({
      success: true,
      users
    });
  } catch (err) {
    console.error('Admin users error:', err);
    return res.status(500).json({ success: false, error: 'Failed to retrieve users.' });
  }
});

/**
 * PATCH /api/admin/users/:id/role
 * Change a user's role (Admin only)
 */
router.patch('/users/:id/role', requireRole('admin'), (req, res) => {
  try {
    const { role } = req.body;
    const targetUserId = parseInt(req.params.id, 10);

    if (!['user', 'manager', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, error: 'Invalid role specified.' });
    }

    // Prevent removing admin role from oneself
    if (targetUserId === req.user.id && role !== 'admin') {
      return res.status(400).json({
        success: false,
        error: 'You cannot demote your own admin account.'
      });
    }

    const result = db.prepare('UPDATE users SET role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(role, targetUserId);

    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }

    logActivity(req.user.id, 'ROLE_UPDATED', 'SUCCESS', `Updated User #${targetUserId} role to ${role}`, req);

    return res.json({
      success: true,
      message: `User role successfully changed to ${role}.`
    });
  } catch (err) {
    console.error('Change role error:', err);
    return res.status(500).json({ success: false, error: 'Failed to update user role.' });
  }
});

/**
 * PATCH /api/admin/users/:id/status
 * Toggle active/deactivated status (Admin only)
 */
router.patch('/users/:id/status', requireRole('admin'), (req, res) => {
  try {
    const { is_active } = req.body;
    const targetUserId = parseInt(req.params.id, 10);

    if (targetUserId === req.user.id) {
      return res.status(400).json({
        success: false,
        error: 'You cannot deactivate your own admin account.'
      });
    }

    const activeVal = is_active ? 1 : 0;
    const result = db.prepare('UPDATE users SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(activeVal, targetUserId);

    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }

    // If deactivated, revoke all their active sessions immediately
    if (activeVal === 0) {
      db.prepare('DELETE FROM refresh_tokens WHERE user_id = ?').run(targetUserId);
    }

    logActivity(req.user.id, 'STATUS_UPDATED', 'SUCCESS', `User #${targetUserId} active status set to ${activeVal}`, req);

    return res.json({
      success: true,
      message: `User status changed to ${activeVal ? 'Active' : 'Deactivated'}.`
    });
  } catch (err) {
    console.error('Change status error:', err);
    return res.status(500).json({ success: false, error: 'Failed to update user status.' });
  }
});

/**
 * DELETE /api/admin/users/:id
 * Permanently delete a user (Admin only)
 */
router.delete('/users/:id', requireRole('admin'), (req, res) => {
  try {
    const targetUserId = parseInt(req.params.id, 10);

    if (targetUserId === req.user.id) {
      return res.status(400).json({
        success: false,
        error: 'You cannot delete your own account.'
      });
    }

    const result = db.prepare('DELETE FROM users WHERE id = ?').run(targetUserId);

    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }

    logActivity(req.user.id, 'USER_DELETED', 'SUCCESS', `User #${targetUserId} deleted permanently`, req);

    return res.json({
      success: true,
      message: 'User deleted successfully.'
    });
  } catch (err) {
    console.error('Delete user error:', err);
    return res.status(500).json({ success: false, error: 'Failed to delete user.' });
  }
});

/**
 * GET /api/admin/logs
 * Retrieve all system audit logs
 */
router.get('/logs', (req, res) => {
  try {
    const logs = db.prepare(`
      SELECT a.id, a.action, a.status, a.details, a.ip_address, a.user_agent, a.created_at,
             u.name as user_name, u.email as user_email
      FROM activity_logs a
      LEFT JOIN users u ON a.user_id = u.id
      ORDER BY a.created_at DESC
      LIMIT 100
    `).all();

    return res.json({
      success: true,
      logs
    });
  } catch (err) {
    console.error('Admin logs error:', err);
    return res.status(500).json({ success: false, error: 'Failed to retrieve system logs.' });
  }
});

export default router;
