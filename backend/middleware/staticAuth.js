const jwt = require('jsonwebtoken');
const { JWT_SECRET, API_KEY } = require('./auth');

/**
 * Middleware to protect static file access (streams, recordings)
 * Checks for valid JWT token or API key before serving files
 */
const staticFileAuth = (req, res, next) => {
  const apiKey = req.headers['x-api-key'] || req.query.apiKey;
  const token = req.headers['authorization']?.replace('Bearer ', '') || req.query.token;
  
  // Allow API key authentication
  if (apiKey && apiKey === API_KEY) {
    return next();
  }
  
  // Allow JWT token authentication
  if (token) {
    try {
      jwt.verify(token, JWT_SECRET);
      return next();
    } catch (error) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid or expired token' 
      });
    }
  }
  
  return res.status(401).json({ 
    success: false, 
    message: 'Authentication required to access media files' 
  });
};

module.exports = {
  staticFileAuth
};
