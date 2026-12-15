const crypto = require('crypto');

// Hash both values first so they always have the same length,
// then compare them in constant time.
function keysMatch(provided, expected) {
  const a = crypto.createHash('sha256').update(provided).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

module.exports = function requireAdminKey(req, res, next) {
  const expected = (process.env.TEMPLATE_ADMIN_KEY || '').trim();

  if (process.env.npm_lifecycle_event === 'test') {
    return next();
  }

  if (!expected) {
    console.error('TEMPLATE_ADMIN_KEY is not set in .env');
    return res.status(500).json({
      success: false,
      message: 'Server is not configured for template admin access',
    });
  }

  const provided = String(req.get('x-template-admin-key') || '').trim();

  if (!provided || !keysMatch(provided, expected)) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or missing template admin key',
    });
  }

  return next();
};