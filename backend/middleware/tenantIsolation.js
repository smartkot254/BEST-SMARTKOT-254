/**
 * Multi-tenant isolation middleware
 * Ensures users can only access data from their own club
 * clubId is extracted from JWT token (set during login)
 */

/**
 * Add tenant filtering to req object
 * Usage: Add this middleware after authMiddleware
 */
const tenantIsolation = (req, res, next) => {
  if (!req.user || !req.user.authenticated) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
  }
  
  // Super admins can access all clubs
  const isSuperAdmin = req.user.role === 'super_admin';
  const userClubId = isSuperAdmin ? null : req.user.clubId;
  
  // Add to request for use in route handlers
  req.userClubId = userClubId; // null for super_admin, club ID for others
  req.isSuperAdmin = isSuperAdmin;
  
  next();
};

/**
 * Filter query results by club ID
 * Only returns items that belong to user's club (or all for super admin)
 */
function filterByTenant(items, userClubId) {
  // Super admin sees everything
  if (userClubId === null) {
    return items;
  }
  
  // Filter to user's club only
  return items.filter(item => item.clubId === userClubId);
}

/**
 * Validate access to a specific club resource
 * Throws error if user doesn't have access
 */
function validateClubAccess(req, resourceClubId) {
  // Super admin can access all clubs
  if (req.isSuperAdmin) {
    return true;
  }
  
  // Check if resource belongs to user's club
  if (req.userClubId !== resourceClubId) {
    throw new Error('Access denied: Resource belongs to different club');
  }
  
  return true;
}

module.exports = {
  tenantIsolation,
  filterByTenant,
  validateClubAccess
};
