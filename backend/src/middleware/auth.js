/**
 * Middleware: require an authenticated session.
 * Returns 401 JSON if the request is not authenticated.
 */
function requireAuth(req, res, next) {
  if (req.isAuthenticated && req.isAuthenticated()) return next();
  res.status(401).json({ error: 'Unauthorized. Please log in.' });
}

module.exports = { requireAuth };
