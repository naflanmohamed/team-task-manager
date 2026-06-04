const bcrypt = require('bcryptjs');
const passport = require('../config/passport');
const pool = require('../config/db');

/**
 * POST /auth/register
 * Creates a new user account.
 */
async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

    // Check for duplicate email
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'An account with that email already exists.' });
    }

    const hashed = await bcrypt.hash(password, 12);
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name, email, hashed]
    );

    const user = rows[0];

    // Auto-login after registration
    req.login(user, (err) => {
      if (err) return next(err);
      res.status(201).json({ user });
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /auth/login
 * Authenticates user via Passport local strategy.
 */
function login(req, res, next) {
  passport.authenticate('local', (err, user, info) => {
    if (err) return next(err);
    if (!user) return res.status(401).json({ error: info?.message || 'Login failed.' });

    req.login(user, (loginErr) => {
      if (loginErr) return next(loginErr);
      const { password: _, ...safeUser } = user;
      res.json({ user: safeUser });
    });
  })(req, res, next);
}

/**
 * POST /auth/logout
 * Destroys the current session.
 */
function logout(req, res, next) {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      res.json({ message: 'Logged out successfully.' });
    });
  });
}

/**
 * GET /auth/me
 * Returns the currently authenticated user.
 */
function me(req, res) {
  res.json({ user: req.user });
}

module.exports = { register, login, logout, me };
