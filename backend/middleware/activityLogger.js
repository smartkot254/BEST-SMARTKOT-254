const storage = require('../db/storage');

// List of sensitive fields to redact from logs
const SENSITIVE_FIELDS = ['password', 'passwordHash', 'password_hash', 'token', 'secret', 'apiKey', 'api_key'];

// Function to redact sensitive fields from an object
const redactSensitiveData = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  
  const redacted = { ...obj };
  
  for (const field of SENSITIVE_FIELDS) {
    if (field in redacted) {
      redacted[field] = '[REDACTED]';
    }
  }
  
  return redacted;
};

// Middleware to log admin activities
const logActivity = (action, resource) => {
  return async (req, res, next) => {
    // Store original send function
    const originalSend = res.send;
    
    // Override send function to capture response
    res.send = function(data) {
      // Only log successful operations (2xx status codes)
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const logData = {
          id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          userId: req.user?.userId || 'system',
          userEmail: req.user?.email || 'system',
          action,
          resource,
          resourceId: req.params.id || req.body?.id || null,
          details: JSON.stringify({
            method: req.method,
            path: req.path,
            body: redactSensitiveData(req.body), // Redact sensitive fields
            params: req.params,
          }),
          ipAddress: req.ip || req.connection.remoteAddress,
        };

        // Log activity asynchronously (don't block response)
        storage.createActivityLog(logData).catch(err => {
          console.error('[Activity Logger] Error logging activity:', err);
        });
      }

      // Call original send
      originalSend.call(this, data);
    };

    next();
  };
};

module.exports = { logActivity };
