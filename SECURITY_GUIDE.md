# SmartKot Security Guide

## Overview
SmartKot implements enterprise-grade security features to protect your video management system from unauthorized access, abuse, and common web vulnerabilities.

## Security Features

### 1. Authentication & Authorization

**API Key Authentication:**
- All API endpoints require authentication via `X-API-Key` header
- Protects camera management, streaming, and recording operations
- Default dev key: `smartkot-admin-dev-key` (change in production!)

**JWT Token Support:**
- Alternative to API keys for more granular access control
- Supports token-based authentication with configurable expiration
- Token format: `Authorization: Bearer <token>`

**Protected Endpoints:**
- `POST /api/cameras` - Create camera
- `PUT /api/cameras/:id` - Update camera
- `DELETE /api/cameras/:id` - Delete camera
- `POST /api/cameras/stream/start` - Start streaming
- `POST /api/cameras/stream/stop` - Stop streaming
- `POST /api/cameras/verify` - Verify camera connection
- `POST /api/recordings/start` - Start recording
- `POST /api/recordings/stop` - Stop recording
- `DELETE /api/recordings/:id` - Delete recording

### 2. Rate Limiting

**General API Rate Limit:**
- Window: 15 minutes
- Max requests: 100 per window
- Applies to all API endpoints

**Stream Operations Rate Limit:**
- Window: 5 minutes
- Max requests: 20 per window
- Prevents stream flooding attacks

**Recording Operations Rate Limit:**
- Window: 5 minutes
- Max requests: 10 per window
- Protects storage from abuse

**Trust Proxy Configuration:**
- Set to `1` to trust only the first proxy (Replit/cloud environment)
- Ensures accurate IP tracking for rate limiting
- Prevents IP spoofing attacks

### 3. Input Validation & Sanitization

**URL Validation:**
- RTSP/RTMP URLs validated for protocol and port
- Allowed ports: 554 (RTSP), 1935 (RTMP), 5000, 8554
- HLS URLs validated for .m3u8/.flv extensions
- HTTP/HTTPS URLs validated for allowed ports (80, 443, 8080, 5000)

**Field Validation:**
- Camera name: 1-100 characters
- Location: max 200 characters
- Stream mode: only 'local' or 'vps' allowed
- Camera ID: alphanumeric with dash/underscore only

**Security Checks:**
- Localhost URLs blocked in production
- Path traversal prevention via ID sanitization
- Command injection prevention via strict validation

### 4. Security Headers (Helmet)

**Content Security Policy (CSP):**
```javascript
defaultSrc: ["'self'"]
styleSrc: ["'self'", "'unsafe-inline'"]  // Required for Tailwind
scriptSrc: ["'self'"]
imgSrc: ["'self'", "data:", "blob:", "http:", "https:"]
mediaSrc: ["'self'", "blob:", "http:", "https:"]  // For video streaming
connectSrc: ["'self'", "http:", "https:", "ws:", "wss:"]  // For WebSocket/HLS
```

**Other Security Headers:**
- X-Frame-Options: DENY (clickjacking protection)
- X-Content-Type-Options: nosniff
- Strict-Transport-Security: max-age=15552000
- Cross-Origin-Embedder-Policy: false (required for video streaming)
- Cross-Origin-Resource-Policy: cross-origin (required for HLS)

### 5. CORS Configuration

**Allowed Origins:**
- Configurable via `ALLOWED_ORIGINS` environment variable
- Default: `http://localhost:5173,http://localhost:5000`
- Development mode allows all origins for flexibility
- Production mode enforces strict origin validation

**Allowed Methods:**
- GET, POST, PUT, DELETE, OPTIONS

**Allowed Headers:**
- Content-Type, Authorization, X-API-Key

**Credentials:**
- Enabled for cookie-based sessions

## Configuration

### Environment Variables

Create a `.env` file in the project root:

```bash
# Security Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
API_KEY=your-api-key-for-admin-access

# CORS Configuration
ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Frontend Configuration

Create a `.env.local` file in the project root:

```bash
VITE_API_KEY=your-api-key-for-admin-access
VITE_BACKEND_URL=https://your-backend-url.com
```

## VPS Relay Security

### VPS Stream URL Validation

When using VPS relay mode, SmartKot validates:
1. URL format (must end with .m3u8 or .flv)
2. Protocol (http/https only)
3. Port (80, 443, 8080, 5000, 8888 allowed)
4. No localhost URLs in production

### Camera Push Endpoint Security

- Camera RTMP push to VPS requires proper authentication on VPS side
- Use SRS authentication features for production deployments
- Recommended: Configure SRS with HTTP callback authentication
- See `VPS_RELAY_SETUP.md` for VPS security hardening

## Best Practices

### 1. Production Deployment

**Change Default Secrets:**
```bash
# Generate strong JWT secret
openssl rand -base64 64

# Generate strong API key
openssl rand -hex 32
```

**Update Environment Variables:**
- Never use default dev keys in production
- Store secrets in Replit Secrets or environment variables
- Never commit `.env` files to version control

**Enable HTTPS:**
- Use Replit's automatic HTTPS
- Configure CORS to only allow your production domain
- Set `NODE_ENV=production`

### 2. API Key Management

**Rotation:**
- Rotate API keys every 90 days
- Implement key expiration if using JWT tokens
- Track key usage via logging

**Distribution:**
- Use separate API keys for different clients/environments
- Never expose keys in client-side code (frontend uses build-time injection)
- Use environment variables for all secrets

### 3. Monitoring & Logging

**Log Security Events:**
- Failed authentication attempts
- Rate limit violations
- Invalid input validation failures
- Suspicious camera verification requests

**Monitor:**
- Unusual API usage patterns
- High-frequency requests from single IPs
- Failed FFmpeg operations (potential SSRF attempts)

### 4. Camera Security

**RTSP Credentials:**
- Use strong passwords for IP cameras
- Store credentials encrypted in database (future enhancement)
- Never log full RTSP URLs with credentials

**Network Security:**
- Place cameras on isolated VLAN
- Use VPS relay mode to avoid exposing camera IPs
- Implement camera-side authentication

## Security Testing

### Manual Security Checks

**Test Authentication:**
```bash
# Should fail without API key
curl -X POST https://your-app.repl.co/api/cameras/stream/start \
  -H "Content-Type: application/json" \
  -d '{"cameraId": "test"}'

# Should succeed with API key
curl -X POST https://your-app.repl.co/api/cameras/stream/start \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{"cameraId": "test"}'
```

**Test Rate Limiting:**
```bash
# Send 101 requests in 15 minutes - should get rate limited
for i in {1..101}; do
  curl https://your-app.repl.co/api/cameras
  sleep 1
done
```

**Test Input Validation:**
```bash
# Should fail with invalid URL
curl -X POST https://your-app.repl.co/api/cameras/verify \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{"rtspUrl": "javascript:alert(1)"}'
```

### Automated Security Scanning

**Recommended Tools:**
- OWASP ZAP for vulnerability scanning
- npm audit for dependency vulnerabilities
- Snyk for continuous security monitoring

## Incident Response

**If API Key is Compromised:**
1. Immediately rotate the API_KEY in environment variables
2. Check logs for unauthorized access during compromise period
3. Audit all cameras and recordings for suspicious activity
4. Update documentation and notify team members

**If Database is Compromised:**
1. Use Replit's rollback feature to restore to last known good state
2. Review all camera configurations for unauthorized changes
3. Rotate all credentials (API keys, JWT secrets)
4. Enable additional monitoring and logging

## Future Security Enhancements

- [ ] Role-based access control (RBAC)
- [ ] Encrypt RTSP credentials at rest
- [ ] OAuth2 integration for third-party authentication
- [ ] Audit logging with tamper-proof storage
- [ ] Two-factor authentication (2FA)
- [ ] IP allowlisting/blocklisting
- [ ] Advanced threat detection and alerting

## Support & Reporting

**Security Vulnerabilities:**
- Report security issues privately (do not open public issues)
- Contact: security@smartkot.com (if applicable)
- Provide detailed reproduction steps and impact assessment

**Security Questions:**
- Review this guide thoroughly
- Check `replit.md` for implementation details
- Consult Express.js and Helmet.js documentation

---

**Last Updated:** November 2, 2024  
**Version:** 1.0.0
