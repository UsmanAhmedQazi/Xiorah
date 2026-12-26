const $ = id => document.getElementById(id);
const page = document.body.dataset.page;
const money = n => 'Rs ' + Number(n).toLocaleString('en-PK');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const wa = text => `https://wa.me/${CONFIG.WHATSAPP}?text=${encodeURIComponent(text)}`;

async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  const token = localStorage.getItem('xiorahToken');
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch(CONFIG.API + path, { method, headers, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && page !== 'admin-login') { localStorage.removeItem('xiorahToken'); location.href = 'admin-login.html'; }
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}

window.addEventListener('unhandledrejection', e => {
  document.querySelector('main').insertAdjacentHTML('afterbegin',
    `<div class="alert alert-danger m-3" role="alert">${esc(e.reason.message === 'Failed to fetch' ? 'Cannot reach the server. Please try again in a minute.' : e.reason.message)}</div>`);
});
