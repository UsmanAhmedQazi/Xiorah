const getCart = () => { try { return JSON.parse(localStorage.getItem('xiorahCart')) || []; } catch { return []; } };
function saveCart(cart) { localStorage.setItem('xiorahCart', JSON.stringify(cart)); updateCount(); }
function updateCount() { if ($('cartCount')) $('cartCount').textContent = getCart().reduce((n, i) => n + i.qty, 0); }

const image = (p, i = 0) => p.images?.[i]
  ? `<img class="watch-img" src="${esc(p.images[i])}" alt="${esc(p.name)}">`
  : '<div class="watch-img placeholder-img">XIORAH</div>';
const priceTag = p => `<strong>${money(p.price)}</strong>` +
  (p.oldPrice > p.price ? ` <s class="text-muted small">${money(p.oldPrice)}</s>` : '');
const orderLink = p => wa(`Hi Xiorah, I want to order: ${p.name} (${money(p.price)})\n${new URL('product.html?id=' + p._id, location.href)}`);

function renderProducts(list) {
  $('products').innerHTML = list.map(p => `
    <div class="col-6 col-md-4 col-lg-3"><div class="card h-100">
      <a href="product.html?id=${esc(p._id)}">${image(p)}</a>
      <div class="card-body d-flex flex-column">
        <h3 class="h6">${esc(p.name)}</h3><p>${priceTag(p)}</p>
        <a class="btn btn-success btn-sm mt-auto" target="_blank" rel="noopener" href="${esc(orderLink(p))}">Order on WhatsApp</a>
      </div></div></div>`).join('') || '<p>No watches found.</p>';
}

function cartTable(cart, editable) {
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  return cart.map((i, n) => `<div class="d-flex justify-content-between align-items-center border-bottom py-2 gap-2">
      <span class="flex-grow-1">${esc(i.name)}<br><small>${money(i.price)}</small></span>
      ${editable ? `<input class="form-control qty" style="width:80px" type="number" min="1" max="10" value="${i.qty}" data-n="${n}" aria-label="Quantity">
      <button class="btn btn-outline-danger btn-sm remove" data-n="${n}">Remove</button>` : `<span>x ${i.qty}</span>`}
    </div>`).join('') + `<p class="h5 text-end mt-3">Total: ${money(total)}</p>`;
}

const deliveryFee = city => city === 'outside' ? 500 : 0;

const pages = {
  async index() {
    const all = await api('/products');
    renderProducts(all.filter(p => p.featured).slice(0, 8));
  },
  async shop() {
    $('gender').value = new URLSearchParams(location.search).get('gender') || '';
    const all = await api('/products');
    const show = () => {
      const g = $('gender').value, max = Number($('maxPrice').value) || Infinity, sort = $('sort').value;
      const list = all.filter(p => (!g || p.gender === g) && p.price <= max);
      if (sort !== 'new') list.sort((a, b) => sort === 'low' ? a.price - b.price : b.price - a.price);
      renderProducts(list);
    };
    ['gender', 'maxPrice', 'sort'].forEach(id => $(id).addEventListener('input', show));
    show();
  },
  async product() {
    const id = new URLSearchParams(location.search).get('id');
    if (!id) return location.replace('shop.html');
    const p = await api('/products/' + encodeURIComponent(id));
    document.title = p.name + ' | Xiorah';
    $('product').innerHTML = `<div class="row g-4">
      <div class="col-md-6"><div id="main">${image(p)}</div>
        <div class="d-flex gap-2 mt-2 flex-wrap">${(p.images || []).map(u => `<img class="thumb" src="${esc(u)}" alt="">`).join('')}</div></div>
      <div class="col-md-6"><h1>${esc(p.name)}</h1><p class="h4">${priceTag(p)}</p>
        <p style="white-space:pre-line">${esc(p.description)}</p>
        <p class="small">Free delivery in Karachi (3 days), Rs 500 outside (7 days).<br>1 week warranty. 100% refund if it arrives broken or damaged.</p>
        <p>${p.stock > 0 ? 'In stock' : '<span class="text-danger">Sold out</span>'}</p>
        <button class="btn btn-brand w-100 mb-2" id="add" ${p.stock > 0 ? '' : 'disabled'}>Add to cart</button>
        <a class="btn btn-success w-100" target="_blank" rel="noopener" href="${esc(orderLink(p))}">Order on WhatsApp</a></div></div>`;
    document.querySelectorAll('.thumb').forEach(t => t.onclick = () => { $('main').innerHTML = `<img class="watch-img" src="${esc(t.src)}" alt="${esc(p.name)}">`; });
    $('add').onclick = () => {
      const cart = getCart(), item = cart.find(i => i.productId === p._id);
      if (item) item.qty = Math.min(item.qty + 1, p.stock, 10);
      else cart.push({ productId: p._id, name: p.name, price: p.price, qty: 1 });
      saveCart(cart);
      $('add').textContent = 'Added to cart ✓';
    };
  },
  cart() {
    const cart = getCart();
    $('cart').innerHTML = cart.length
      ? cartTable(cart, true) + '<a class="btn btn-brand w-100" href="checkout.html">Checkout</a>'
      : '<p>Your cart is empty. <a href="shop.html">Browse watches</a></p>';
    document.querySelectorAll('.qty').forEach(el => el.onchange = () => {
      cart[el.dataset.n].qty = Math.min(10, Math.max(1, Math.floor(el.value) || 1)); saveCart(cart); pages.cart();
    });
    document.querySelectorAll('.remove').forEach(el => el.onclick = () => { cart.splice(el.dataset.n, 1); saveCart(cart); pages.cart(); });
  },
  async checkout() {
    const cart = getCart();
    if (!cart.length) return location.replace('cart.html');
    const products = await api('/products'); // refresh prices
    cart.forEach(i => { const p = products.find(x => x._id === i.productId); if (p) i.price = p.price; });
    saveCart(cart);
    $('summary').innerHTML = cartTable(cart, false);
    $('city').onchange = () => {
      const fee = deliveryFee($('city').value);
      const total = cart.reduce((s, i) => s + i.price * i.qty, 0) + fee;
      $('summary').innerHTML = cartTable(cart, false) + ($('city').value
        ? `<p class="text-end">Delivery: ${fee ? money(fee) : 'Free'}<br><strong>To pay: ${money(total)}</strong></p>` : '');
    };
    $('checkoutForm').onsubmit = async e => {
      e.preventDefault();
      const button = e.target.querySelector('button');
      button.disabled = true;
      try {
        const order = await api('/orders', { method: 'POST', body: {
          customer: { name: $('name').value, phone: $('phone').value, address: $('address').value, city: $('city').value },
          items: cart.map(i => ({ productId: i.productId, qty: i.qty })) } });
        saveCart([]);
        location.href = 'order-success.html?order=' + encodeURIComponent(order.orderId);
      } catch (err) { button.disabled = false; throw err; }
    };
  },
  'order-success'() {
    const id = new URLSearchParams(location.search).get('order') || '';
    $('orderId').textContent = id || '-';
    $('trackId').value = id;
    $('waTrack').href = wa(`Hi Xiorah, please update me on my order ${id}`);
    $('trackForm').onsubmit = async e => {
      e.preventDefault();
      $('trackResult').textContent = 'Checking...';
      try {
        const o = await api(`/orders/${encodeURIComponent($('trackId').value.trim())}?phone=${encodeURIComponent($('trackPhone').value)}`);
        $('trackResult').textContent = `Status: ${o.status} | Total: ${money(o.total)}`;
      } catch (err) { $('trackResult').textContent = err.message; }
    };
  },
  contact() {
    $('contactForm').onsubmit = e => {
      e.preventDefault();
      window.open(wa(`Hi Xiorah, I am ${$('cname').value}. ${$('cmsg').value}`), '_blank', 'noopener');
    };
  }
};

updateCount();
pages[page]?.();
