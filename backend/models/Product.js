const mongoose = require('mongoose');

module.exports = mongoose.model('Product', new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  gender: { type: String, enum: ['men', 'women'], required: true },
  price: { type: Number, required: true, min: 0 },
  oldPrice: { type: Number, min: 0, default: 0 },
  description: { type: String, default: '' },
  images: [String],
  stock: { type: Number, default: 0, min: 0 },
  featured: { type: Boolean, default: false }
}, { timestamps: true }));
