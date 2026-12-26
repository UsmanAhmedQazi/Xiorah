const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const tries = new Map(); // simple brute-force limit per IP

router.post('/login', async (req, res, next) => {
  try {
    const now = Date.now();
    let t = tries.get(req.ip);
    if (!t || now > t.until) t = { count: 0, until: now + 15 * 60 * 1000 };
    if (t.count >= 5) return res.status(429).json({ message: 'Too many attempts. Try again in 15 minutes.' });

    const { email, password } = req.body || {};
    const ok = email === process.env.ADMIN_EMAIL &&
      await bcrypt.compare(String(password || ''), process.env.ADMIN_PASSWORD_HASH);
    if (!ok) {
      t.count++;
      tries.set(req.ip, t);
      return res.status(401).json({ message: 'Wrong email or password' });
    }
    tries.delete(req.ip);
    res.json({ token: jwt.sign({ email }, process.env.JWT_SECRET, { expiresIn: '1d' }) });
  } catch (e) { next(e); }
});

module.exports = router;
