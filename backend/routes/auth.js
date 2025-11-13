const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../db/index');
const { users } = require('../db/schema');
const { eq } = require('drizzle-orm');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);

    if (!user || user.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user[0].passwordHash);

    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    await db.update(users)
      .set({ lastLogin: new Date() })
      .where(eq(users.id, user[0].id));

    const token = jwt.sign(
      { 
        userId: user[0].id, 
        email: user[0].email, 
        role: user[0].role,
        clubId: user[0].clubId // Include clubId for tenant isolation
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user[0].id,
        email: user[0].email,
        role: user[0].role,
        clubId: user[0].clubId,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

router.get('/verify', authMiddleware, (req, res) => {
  res.json({
    user: {
      id: req.user.userId,
      email: req.user.email,
      role: req.user.role,
      clubId: req.user.clubId,
    },
  });
});

router.post('/logout', (req, res) => {
  // No authentication required for logout - client handles token clearing
  res.json({ success: true, message: 'Logged out successfully' });
});

module.exports = router;
