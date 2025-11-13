const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'smartkot-dev-secret-change-in-production';
const API_KEY = process.env.API_KEY || 'smartkot-admin-key';

const authMiddleware = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  const token = req.headers['authorization']?.replace('Bearer ', '');
  
  if (apiKey && apiKey === API_KEY) {
    req.user = { 
      id: 'api-key-user',
      email: 'api@smartkot.local', 
      role: 'super_admin', 
      authenticated: true 
    };
    return next();
  }
  
  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = { ...decoded, authenticated: true };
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
    message: 'Authentication required' 
  });
};

const optionalAuth = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  const token = req.headers['authorization']?.replace('Bearer ', '');
  
  if (apiKey && apiKey === API_KEY) {
    req.user = { role: 'admin', authenticated: true };
  } else if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
    } catch (error) {
      req.user = { authenticated: false };
    }
  } else {
    req.user = { authenticated: false };
  }
  
  next();
};

const generateToken = (payload, expiresIn = '24h') => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
};

module.exports = {
  authMiddleware,
  optionalAuth,
  generateToken,
  JWT_SECRET,
  API_KEY
};
