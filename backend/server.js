require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

for (const key of ['MONGO_URI', 'JWT_SECRET', 'ADMIN_EMAIL', 'ADMIN_PASSWORD_HASH']) {
  if (!process.env[key]) { console.error('Missing ' + key + ' in .env'); process.exit(1); }
}

const app = express();
app.set('trust proxy', 1);
app.use(cors(process.env.FRONTEND_URL ? { origin: process.env.FRONTEND_URL.split(',') } : {}));
app.use(express.json({ limit: '100kb' }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));

app.use((err, req, res, next) => {
  const bad = err.name === 'ValidationError' || err.name === 'CastError' || err.status === 400;
  if (!bad) console.error(err);
  res.status(bad ? 400 : 500).json({ message: bad ? err.message : 'Server error' });
});

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    const port = process.env.PORT || 5000;
    app.listen(port, () => console.log('Xiorah API running on port ' + port));
  })
  .catch(err => { console.error('MongoDB connection failed:', err.message); process.exit(1); });
