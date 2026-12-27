const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
if (page !== 'admin-login' && !localStorage.getItem('xiorahToken')) location.replace('admin-login.html');
if ($('logout')) $('logout').onclick = () => { localStorage.removeItem('xiorahToken'); location.href = 'admin-login.html'; };

async function upload(file) {
  if (!CONFIG.CLOUD_NAME || !CONFIG.UPLOAD_PRESET) throw new Error('Add your Cloudinary details in js/config.js first');
  const data = new FormData();
  data.append('file', file);
  data.append('upload_preset', CONFIG.UPLOAD_PRESET);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CONFIG.CLOUD_NAME}/image/upload`, { method: 'POST', body: data });
  if (!res.ok) throw new Error('Image upload failed');
  return (await res.json()).secure_url;
}

const pages = {
  'admin-login'() {
    $('loginForm').onsubmit = async e => {
      e.preventDefault();
      const { token } = await api('/auth/login', { method: 'POST', body: { email: $('email').value, password: $('password').value } });
      localStorage.setItem('xiorahToken', token);
      location.href = 'admin-dashboard.html';
    };
  },
  async 'admin-dashboard'() {
    const [products, orders] = await Promise.all([api('/products'), api('/orders')]);
    const stats = [
      ['Watches', products.length],
      ['Low stock (3 or less)', products.filter(p => p.stock <= 3).length],
      ['Orders', orders.length],
      ['Pending orders', orders.filter(o => o.status === 'pending').length],
      ['Delivered sales', money(orders.filter(o => o.status === 'delivered').reduce((s, o) => s + o.total, 0))]
    ];
    $('stats').innerHTML = stats.map(([k, v]) => `<div class="col-6 col-md-4"><div class="card card-body"><span class="text-muted">${k}</span><span class="h3">${v}</span></div></div>`).join('');
  },
  async 'admin-products'() {
    let list = [], editing = null;
    const form = $('productForm');
    const load = async () => {
      list = await api('/products');
      $('rows').innerHTML = list.map(p => `<tr><td>${esc(p.name)}<br><small>${p.gender}</small></td><td>${money(p.price)}</td><td>${p.stock}</td>
        <td class="text-end"><button class="btn btn-sm btn-outline-dark" data-edit="${p._id}">Edit</button>
        <button class="btn btn-sm btn-outline-danger" data-del="${p._id}">Delete</button></td></tr>`).join('');
    };
    form.onreset = () => { editing = null; $('formTitle').textContent = 'Add watch'; };
    $('rows').onclick = async e => {
      const { edit, del } = e.target.dataset;
      if (del && confirm('Delete this watch?')) { await api('/products/' + del, { method: 'DELETE' }); form.reset(); await load(); }
      if (edit) {
        const p = list.find(x => x._id === edit);
        form.reset();
        editing = p;
        $('formTitle').textContent = 'Edit: ' + p.name;
        $('pname').value = p.name; $('pgender').value = p.gender; $('price').value = p.price;
        $('oldPrice').value = p.oldPrice || ''; $('stock').value = p.stock;
        $('description').value = p.description; $('featured').checked = p.featured;
        form.scrollIntoView();
      }
    };
    form.onsubmit = async e => {
      e.preventDefault();
      $('saveBtn').disabled = true;
      try {
        const files = [...$('files').files];
        const images = files.length ? await Promise.all(files.map(upload)) : editing?.images || [];
        const body = { name: $('pname').value, gender: $('pgender').value, price: Number($('price').value),
          oldPrice: Number($('oldPrice').value), stock: Number($('stock').value),
          description: $('description').value, featured: $('featured').checked, images };
        await api('/products' + (editing ? '/' + editing._id : ''), { method: editing ? 'PUT' : 'POST', body });
        form.reset();
        await load();
      } finally { $('saveBtn').disabled = false; }
    };
    await load();
  },
  async 'admin-orders'() {
    const load = async () => {
      const orders = await api('/orders');
      $('orders').innerHTML = orders.map(o => `<div class="card card-body mb-3">
        <div class="d-flex justify-content-between"><strong>${esc(o.orderId)}</strong><span>${new Date(o.createdAt).toLocaleString()}</span></div>
        <div>${esc(o.customer.name)} &middot; ${esc(o.customer.phone)}<br>${esc(o.customer.address)}<br>${o.customer.city === 'outside' ? 'Outside Karachi (delivery Rs 500)' : 'Karachi (free delivery)'}</div>
        <ul class="my-2">${o.items.map(i => `<li>${esc(i.name)} x ${i.qty}</li>`).join('')}</ul>
        <p class="mb-2">${o.paymentMethod === 'online' ? `Online &middot; ID <span class="code">${esc(o.transactionId)}</span> &middot; <strong>${o.paymentStatus === 'paid' ? 'Payment confirmed' : 'CHECK PAYMENT'}</strong> ${o.paymentStatus === 'paid' || o.status === 'cancelled' ? '' : `<button class="btn btn-sm btn-brand" data-paid="${o._id}">Mark paid</button>`}` : 'Cash on Delivery'}</p>
        <div class="d-flex justify-content-between align-items-center"><strong>${money(o.total)}</strong>
        <select class="form-select w-auto" data-id="${o._id}" aria-label="Status" ${o.status === 'cancelled' ? 'disabled' : ''}>
        ${STATUSES.map(s => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div></div>`).join('') || '<p>No orders yet.</p>';
    };
    $('orders').onclick = async e => {
      const id = e.target.dataset.paid;
      if (id && confirm('Have you seen this money in your account?')) { await api('/orders/' + id, { method: 'PUT', body: { paymentStatus: 'paid' } }); await load(); }
    };
    $('orders').onchange = async e => { await api('/orders/' + e.target.dataset.id, { method: 'PUT', body: { status: e.target.value } }); await load(); };
    await load();
  }
};

pages[page]?.();
