const router = require('express').Router();
const Product = require('../models/Product');
const auth = require('../middleware/auth');

const FIELDS = ['name', 'gender', 'price', 'oldPrice', 'description', 'images', 'stock', 'featured'];
const pick = body => Object.fromEntries(FIELDS.filter(f => body[f] !== undefined).map(f => [f, body[f]]));
const wrap = fn => (req, res, next) => fn(req, res).catch(next);

router.get('/', wrap(async (req, res) => {
  const filter = {};
  if (['men', 'women'].includes(req.query.gender)) filter.gender = req.query.gender;
  res.json(await Product.find(filter).sort({ createdAt: -1 }));
}));

router.get('/:id', wrap(async (req, res) => {
  const p = await Product.findById(req.params.id);
  if (!p) return res.status(404).json({ message: 'Watch not found' });
  res.json(p);
}));

router.post('/', auth, wrap(async (req, res) => {
  res.status(201).json(await Product.create(pick(req.body)));
}));

router.put('/:id', auth, wrap(async (req, res) => {
  const p = await Product.findByIdAndUpdate(req.params.id, pick(req.body), { new: true, runValidators: true });
  if (!p) return res.status(404).json({ message: 'Watch not found' });
  res.json(p);
}));

router.delete('/:id', auth, wrap(async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ message: 'Deleted' });
}));

module.exports = router;
