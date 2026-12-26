// Adds the starting watches. Safe to run again: existing names are skipped.
require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/Product');

const watches = [
  { name: 'Slate - Rectangular Classic', gender: 'men', price: 1999.99, featured: true, images: ['images/slate.jpg'],
    description: 'Rectangular case\nRoman numeral dial\nMagnetic holeless strap\nEveryday wear\nMore colours available, ask on WhatsApp' },
  { name: 'InTime Sport Dial', gender: 'men', price: 1500, featured: true, images: ['images/intime.jpg'],
    description: 'InTime watch\nBlack strap, rose gold tone bezel\nDate display' }
];

// SAMPLE listings: replace with real watches, or delete, before launch
const names = ['Atlas', 'Noor', 'Orion', 'Zara', 'Falcon', 'Luna', 'Summit', 'Pearl', 'Harbor', 'Iris',
  'Comet', 'Mehr', 'Ridge', 'Aster', 'Cobalt', 'Lyra', 'Onyx', 'Dahlia', 'Vertex', 'Selene'];
names.forEach((n, i) => watches.push({
  name: 'Sample ' + n, gender: i % 2 ? 'women' : 'men', price: 1499 + (i % 6) * 300, featured: i < 6, images: [],
  description: 'SAMPLE LISTING - details and photo to be added.'
}));

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  let added = 0;
  for (const w of watches) {
    if (await Product.exists({ name: w.name })) continue;
    await Product.create({ ...w, stock: 5 });
    added++;
  }
  console.log(added + ' watches added.');
  await mongoose.disconnect();
})();
