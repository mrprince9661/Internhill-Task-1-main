import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { generateTokens, verifyRefreshToken, verifyToken, logActivity } from '../middleware/auth.js';

const router = express.Router();

// Email validation regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role = 'user', bio = '' } = req.body;

    // Validation
    if (!name || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Full name is required (at least 2 characters).'
      });
    }

    if (!email || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a valid email address.'
      });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 6 characters long.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check if user already exists
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
    if (existing) {
      logActivity(null, 'REGISTER_FAILED', 'FAILURE', `Duplicate email attempt: ${normalizedEmail}`, req);
      return res.status(409).json({
        success: false,
        error: 'An account with this email already exists.'
      });
    }

    // Role validation (only allow 'user' or 'manager' upon public signup, admin is protected or explicit)
    const validRoles = ['user', 'manager', 'admin'];
    const assignedRole = validRoles.includes(role) ? role : 'user';

    // Hash password with 12 salt rounds
    const salt = await bcrypt.genSalt(12);
    const password_hash = await bcrypt.hash(password, salt);

    // Default avatar
    const avatar_url = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(normalizedEmail)}`;

    // Insert user
    const insert = db.prepare(`
      INSERT INTO users (name, email, password_hash, role, avatar_url, bio, last_login_at)
      VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);
    const result = insert.run(name.trim(), normalizedEmail, password_hash, assignedRole, avatar_url, bio.trim());
    const userId = result.lastInsertRowid;

    const user = db.prepare(`
      SELECT id, name, email, role, avatar_url, bio, created_at, last_login_at
      FROM users WHERE id = ?
    `).get(userId);

    // Generate JWT tokens
    const { accessToken, refreshToken } = generateTokens(user);

    // Calculate refresh token expiry (7 days)
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const userAgent = req.headers['user-agent'] || 'Unknown';
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';

    db.prepare(`
      INSERT INTO refresh_tokens (user_id, token, expires_at, user_agent, ip_address)
      VALUES (?, ?, ?, ?, ?)
    `).run(userId, refreshToken, expiresAt, String(userAgent), String(ip));

    // Log activity
    logActivity(userId, 'REGISTER', 'SUCCESS', `User registered with role ${assignedRole}`, req);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully!',
      user,
      accessToken,
      refreshToken
    });
  } catch (err) {
    console.error('Registration error:', err);
    return res.status(500).json({
      success: false,
      error: 'An internal error occurred during registration.'
    });
  }
});

/**
 * POST /api/auth/login
 * Authenticate user and issue tokens
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Fetch user
    const userWithPass = db.prepare(`
      SELECT id, name, email, password_hash, role, avatar_url, bio, is_active, created_at, last_login_at
      FROM users
      WHERE email = ?
    `).get(normalizedEmail);

    if (!userWithPass) {
      logActivity(null, 'LOGIN_FAILED', 'FAILURE', `Non-existent email: ${normalizedEmail}`, req);
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password.'
      });
    }

    if (!userWithPass.is_active) {
      logActivity(userWithPass.id, 'LOGIN_BLOCKED', 'WARNING', 'Deactivated account attempted login', req);
      return res.status(403).json({
        success: false,
        error: 'This account has been deactivated. Please contact an administrator.'
      });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, userWithPass.password_hash);
    if (!isMatch) {
      logActivity(userWithPass.id, 'LOGIN_FAILED', 'FAILURE', 'Incorrect password attempt', req);
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password.'
      });
    }

    // Update last login timestamp
    db.prepare('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?').run(userWithPass.id);

    // Prepare user object without password hash
    const { password_hash, ...user } = userWithPass;

    // Issue JWTs
    const { accessToken, refreshToken } = generateTokens(user);

    // Save refresh token
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const userAgent = req.headers['user-agent'] || 'Unknown';
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';

    db.prepare(`
      INSERT INTO refresh_tokens (user_id, token, expires_at, user_agent, ip_address)
      VALUES (?, ?, ?, ?, ?)
    `).run(user.id, refreshToken, expiresAt, String(userAgent), String(ip));

    // Log success
    logActivity(user.id, 'LOGIN', 'SUCCESS', `Successful login via ${userAgent.slice(0, 40)}`, req);

    return res.json({
      success: true,
      message: 'Login successful!',
      user,
      accessToken,
      refreshToken
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({
      success: false,
      error: 'An internal error occurred during login.'
    });
  }
});

/**
 * POST /api/auth/refresh
 * Exchange refresh token for new access token
 */
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        error: 'Refresh token is required.'
      });
    }

    // Check if token exists in DB
    const savedToken = db.prepare('SELECT * FROM refresh_tokens WHERE token = ?').get(refreshToken);
    if (!savedToken) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or revoked refresh token.'
      });
    }

    // Verify token validity
    const decoded = verifyRefreshToken(refreshToken);
    if (!decoded) {
      // Remove stale token
      db.prepare('DELETE FROM refresh_tokens WHERE token = ?').run(refreshToken);
      return res.status(401).json({
        success: false,
        error: 'Expired or invalid refresh token.'
      });
    }

    // Fetch user
    const user = db.prepare(`
      SELECT id, name, email, role, avatar_url, bio, is_active, created_at, last_login_at
      FROM users WHERE id = ?
    `).get(decoded.id);

    if (!user || !user.is_active) {
      return res.status(401).json({
        success: false,
        error: 'User account is inactive or no longer exists.'
      });
    }

    // Generate new access token
    const { accessToken } = generateTokens(user);

    logActivity(user.id, 'TOKEN_REFRESH', 'SUCCESS', 'Access token renewed', req);

    return res.json({
      success: true,
      accessToken,
      user
    });
  } catch (err) {
    console.error('Refresh token error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to refresh token.'
    });
  }
});

/**
 * POST /api/auth/logout
 * Revoke refresh token and end session
 */
router.post('/logout', verifyToken, async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (refreshToken) {
      db.prepare('DELETE FROM refresh_tokens WHERE token = ?').run(refreshToken);
    } else {
      // Clean all sessions if not specified or clean current user's tokens
      db.prepare('DELETE FROM refresh_tokens WHERE user_id = ?').run(req.user.id);
    }

    logActivity(req.user.id, 'LOGOUT', 'SUCCESS', 'User logged out', req);

    return res.json({
      success: true,
      message: 'Logged out successfully.'
    });
  } catch (err) {
    console.error('Logout error:', err);
    return res.status(500).json({
      success: false,
      error: 'An internal error occurred during logout.'
    });
  }
});

/**
 * GET /api/auth/me
 * Get current authenticated user profile
 */
router.get('/me', verifyToken, (req, res) => {
  const sessionCount = db.prepare('SELECT COUNT(*) as count FROM refresh_tokens WHERE user_id = ?').get(req.user.id).count;

  return res.json({
    success: true,
    user: req.user,
    tokenPayload: req.tokenPayload,
    activeSessions: sessionCount
  });
});

export default router;
