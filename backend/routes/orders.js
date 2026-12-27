const router = require('express').Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const auth = require('../middleware/auth');

const wrap = fn => (req, res, next) => fn(req, res).catch(next);
const digits = s => String(s || '').replace(/\D/g, '');
const fail = message => Object.assign(new Error(message), { status: 400 });
const restock = items => Promise.all(items.map(i =>
  Product.updateOne({ _id: i.productId }, { $inc: { stock: i.qty } })));

// Emails the shop owner through a Google Apps Script. A failed email never blocks an order.
async function notify(order) {
  if (!process.env.MAIL_URL) return;
  const c = order.customer;
  const body = [
    'Order: ' + order.orderId,
    'Name: ' + c.name,
    'Phone: ' + c.phone,
    'Address: ' + c.address,
    'Area: ' + (c.city === 'outside' ? 'Outside Karachi' : 'Karachi'),
    '',
    ...order.items.map(i => i.name + ' x ' + i.qty + ' = Rs ' + i.price * i.qty),
    'Delivery: Rs ' + order.delivery,
    'Total: Rs ' + order.total,
    order.paymentMethod === 'online' ? 'Paid online, CHECK transaction ID: ' + order.transactionId : 'Cash on Delivery'
  ].join('\n');
  const res = await fetch(process.env.MAIL_URL, {
    method: 'POST',
    body: JSON.stringify({ key: process.env.MAIL_KEY, subject: 'New order ' + order.orderId, body }),
    signal: AbortSignal.timeout(15000)
  });
  const answer = await res.text();
  if (answer !== 'ok') throw new Error('script did not accept it, check MAIL_URL and MAIL_KEY');
}

// Customer places an order. Prices come from the database, never from the browser.
router.post('/', wrap(async (req, res) => {
  const { customer = {}, items, paymentMethod = 'cod' } = req.body || {};
  const transactionId = String((req.body || {}).transactionId || '').trim();
  if (!['cod', 'online'].includes(paymentMethod)) throw fail('Choose a payment method');
  if (paymentMethod === 'online' && !/^[A-Za-z0-9-]{6,40}$/.test(transactionId)) throw fail('Enter the transaction ID from your payment receipt');
  if (!Array.isArray(items) || !items.length || items.length > 20) throw fail('Your cart is empty or too large');
  if (digits(customer.phone).length < 10) throw fail('Enter a valid phone number');

  if (!['karachi', 'outside'].includes(customer.city)) throw fail('Choose your delivery area');

  const reserved = [];
  try {
    for (const item of items) {
      const qty = Number(item.qty);
      if (!Number.isInteger(qty) || qty < 1 || qty > 10) throw fail('Quantity must be 1 to 10');
      const p = await Product.findOneAndUpdate(
        { _id: item.productId, stock: { $gte: qty } }, { $inc: { stock: -qty } }, { new: true });
      if (!p) throw fail('A watch in your cart is sold out or has less stock than you asked for');
      reserved.push({ productId: p._id, name: p.name, price: p.price, qty });
    }
    const delivery = customer.city === 'outside' ? 500 : 0;
    const total = reserved.reduce((sum, i) => sum + i.price * i.qty, 0) + delivery;
    let number = 1001 + await Order.countDocuments();
    for (let attempt = 0; ; attempt++, number++) {
      try {
        const order = await Order.create({
          orderId: 'XIORAH-' + number,
          customer: { name: customer.name, phone: customer.phone, address: customer.address, city: customer.city },
          items: reserved, delivery, total, paymentMethod,
          transactionId: paymentMethod === 'online' ? transactionId : ''
        });
        notify(order).catch(e => console.error('Order email failed:', e.message));
        return res.status(201).json({ orderId: order.orderId, total });
      } catch (e) {
        if (e.code !== 11000 || attempt > 10) throw e;
      }
    }
  } catch (e) {
    await restock(reserved);
    throw e;
  }
}));

// Track an order: needs the order ID and the phone number used to order
router.get('/:orderId', wrap(async (req, res) => {
  const order = await Order.findOne({ orderId: String(req.params.orderId).toUpperCase() });
  if (!order || digits(order.customer.phone) !== digits(req.query.phone)) {
    return res.status(404).json({ message: 'No order found with that ID and phone number' });
  }
  const { orderId, items, total, status, createdAt, paymentMethod, paymentStatus } = order;
  res.json({ orderId, items, total, status, createdAt, paymentMethod, paymentStatus });
}));

router.get('/', auth, wrap(async (req, res) => {
  res.json(await Order.find().sort({ createdAt: -1 }));
}));

router.put('/:id', auth, wrap(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (order.status === 'cancelled') throw fail('A cancelled order cannot be changed');
  const { status, paymentStatus } = req.body || {};
  if (status !== undefined) order.status = status;
  if (paymentStatus !== undefined) order.paymentStatus = paymentStatus;
  await order.save();
  if (order.status === 'cancelled') await restock(order.items);
  res.json(order);
}));

module.exports = router;
