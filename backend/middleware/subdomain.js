const subdomainValidation = (req, res, next) => {
  const hostname = req.hostname || req.get('host') || '';
  const user = req.user;

  if (!user || !user.authenticated) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
  }

  let expectedSubdomain = null;
  const userRole = user.role;

  if (userRole === 'super_admin') {
    expectedSubdomain = 'smartkot';
  } else if (userRole === 'club_admin') {
    expectedSubdomain = 'club';
  } else if (userRole === 'player') {
    expectedSubdomain = 'players';
  } else if (userRole === 'coach' || userRole === 'viewer') {
    expectedSubdomain = 'club';
  }

  const isDevEnvironment = hostname.includes('localhost') || 
                          hostname.includes('127.0.0.1') || 
                          hostname.includes('.replit.dev');

  if (isDevEnvironment) {
    return next();
  }

  if (expectedSubdomain) {
    const correctHostname = expectedSubdomain === 'smartkot' 
      ? 'smartkot.irishmedia.co.ke' 
      : `${expectedSubdomain}.irishmedia.co.ke`;

    const isCorrectSubdomain = hostname === correctHostname || 
                               hostname.includes(correctHostname);

    if (!isCorrectSubdomain) {
      const correctUrl = `https://${correctHostname}`;
      return res.status(403).json({
        success: false,
        message: `Access denied. Your ${userRole} role requires access via ${correctHostname}`,
        redirectUrl: correctUrl
      });
    }
  }

  next();
};

const getSubdomainFromHostname = (hostname) => {
  if (hostname.includes('localhost') || hostname.includes('127.0.0.1') || hostname.includes('.replit.dev')) {
    return 'dev';
  }

  if (hostname === 'smartkot.irishmedia.co.ke') {
    return 'admin';
  }

  if (hostname.includes('club.irishmedia.co.ke')) {
    return 'club';
  }

  if (hostname.includes('players.irishmedia.co.ke')) {
    return 'players';
  }

  return 'unknown';
};

module.exports = {
  subdomainValidation,
  getSubdomainFromHostname
};
