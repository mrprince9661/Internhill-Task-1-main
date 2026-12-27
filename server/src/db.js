import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure data folder exists
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'auth.db');
const db = new Database(dbPath);

// Enable WAL mode & foreign keys for concurrency and safety
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    role TEXT DEFAULT 'user' CHECK(role IN ('user', 'manager', 'admin')),
    avatar_url TEXT DEFAULT '',
    bio TEXT DEFAULT '',
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login_at DATETIME
  );

  CREATE TABLE IF NOT EXISTS refresh_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    token TEXT UNIQUE NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    user_agent TEXT,
    ip_address TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    action TEXT NOT NULL,
    status TEXT DEFAULT 'SUCCESS',
    details TEXT DEFAULT '',
    ip_address TEXT,
    user_agent TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
  );

  CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
  CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token ON refresh_tokens(token);
  CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_logs(user_id);
`);

// Seed default users if DB is empty
const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
if (userCount === 0) {
  console.log('🌱 Seeding initial demo users...');
  const salt = bcrypt.genSaltSync(12);

  const seedUsers = [
    {
      name: 'System Administrator',
      email: 'admin@authvault.io',
      password_hash: bcrypt.hashSync('Admin@12345', salt),
      role: 'admin',
      bio: 'Master Administrator with unrestricted access to system controls and user directories.',
      avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
    },
    {
      name: 'Alex Rivers',
      email: 'user@authvault.io',
      password_hash: bcrypt.hashSync('User@12345', salt),
      role: 'user',
      bio: 'Software engineer exploring zero-trust authentication and modern security patterns.',
      avatar_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'
    },
    {
      name: 'Morgan Vance',
      email: 'manager@authvault.io',
      password_hash: bcrypt.hashSync('Manager@12345', salt),
      role: 'manager',
      bio: 'Operations lead managing teams, sessions, and role delegation workflows.',
      avatar_url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80'
    }
  ];

  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, bio, avatar_url)
    VALUES (@name, @email, @password_hash, @role, @bio, @avatar_url)
  `);

  const insertLog = db.prepare(`
    INSERT INTO activity_logs (user_id, action, status, details, ip_address)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (const u of seedUsers) {
    const result = insertUser.run(u);
    insertLog.run(result.lastInsertRowid, 'ACCOUNT_SEEDED', 'SUCCESS', `Initial ${u.role} account created`, '127.0.0.1');
  }
  console.log('✅ Demo accounts seeded successfully:');
  console.log('   - admin@authvault.io (Password: Admin@12345)');
  console.log('   - user@authvault.io (Password: User@12345)');
  console.log('   - manager@authvault.io (Password: Manager@12345)');
}

export default db;
