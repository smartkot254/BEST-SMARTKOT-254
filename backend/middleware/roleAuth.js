// Role-based authorization middleware
// Ensures only users with specific roles can access certain endpoints

const ROLE_HIERARCHY = {
  super_admin: 5,
  club_admin: 4,
  coach: 3,
  player: 2,
  viewer: 1
};

// Middleware to check if user has required role
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const userRole = req.user.role;
    
    // Check if user's role is in the allowed roles list
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({ 
        error: 'Insufficient permissions', 
        required: allowedRoles,
        current: userRole
      });
    }

    next();
  };
};

// Middleware to check if user has minimum role level
const requireMinRole = (minRole) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const userRole = req.user.role;
    const userLevel = ROLE_HIERARCHY[userRole] || 0;
    const minLevel = ROLE_HIERARCHY[minRole] || 0;
    
    if (userLevel < minLevel) {
      return res.status(403).json({ 
        error: 'Insufficient permissions',
        required: minRole,
        current: userRole
      });
    }

    next();
  };
};

// Middleware to check if user belongs to the same club (or is super_admin)
const requireSameClubOrSuperAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const userRole = req.user.role;
  const userClubId = req.user.clubId;
  
  // Super admins can access all clubs
  if (userRole === 'super_admin') {
    return next();
  }

  // Get clubId from request (params, body, or query)
  const requestedClubId = req.params.clubId || req.body.clubId || req.query.clubId;
  
  // If no club specified in request, allow (will be validated elsewhere)
  if (!requestedClubId) {
    return next();
  }

  // Check if user belongs to the same club
  if (userClubId !== requestedClubId) {
    return res.status(403).json({ 
      error: 'Access denied: You can only access resources from your club'
    });
  }

  next();
};

module.exports = {
  requireRole,
  requireMinRole,
  requireSameClubOrSuperAdmin,
  ROLE_HIERARCHY
};
