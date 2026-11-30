'use strict';
/* CouponHub - front-end only. All data is kept in localStorage (demo, no real security). */

const K = { users: 'ch_users', coupons: 'ch_coupons', session: 'ch_session', saved: 'ch_saved', redeemed: 'ch_redeemed' };
const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const todayStr = () => new Date().toISOString().slice(0, 10);
const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const PAGE = document.body.dataset.page;

/* ---------- seed data ---------- */
if (!read(K.users, null)) write(K.users, [{ name: 'Admin', email: 'admin@couponhub.com', password: 'admin123', role: 'admin' }]);
if (!read(K.coupons, null)) write(K.coupons, [
  { id: 1, title: '20% off groceries', description: 'Valid on fruits, vegetables and dairy.', discount: 20, category: 'Food', code: 'FRESH20', minOrder: 500, expiry: inDays(12), active: true, reviews: [{ name: 'Asha', rating: 5, text: 'Worked first time.' }] },
  { id: 2, title: 'Buy 1 get 1 free pizza', description: 'On medium and large pizzas, dine-in or delivery.', discount: 50, category: 'Food', code: 'BOGO50', minOrder: 300, expiry: inDays(5), active: true, reviews: [{ name: 'Ravi', rating: 4, text: 'Good deal on weekends.' }] },
  { id: 3, title: 'Flat 30% off fashion', description: 'New-season clothing from selected brands.', discount: 30, category: 'Fashion', code: 'STYLE30', minOrder: 1500, expiry: inDays(25), active: true, reviews: [] },
  { id: 4, title: '10% off accessories', description: 'Cables, cases and chargers.', discount: 10, category: 'Electronics', code: 'TECH10', minOrder: 400, expiry: inDays(40), active: true, reviews: [{ name: 'Meera', rating: 3, text: 'Small discount but fine.' }] },
  { id: 5, title: '15% off bus tickets', description: 'Valid on intercity routes.', discount: 15, category: 'Travel', code: 'BUS15', minOrder: 200, expiry: inDays(-3), active: true, reviews: [] },
  { id: 6, title: '25% off gym membership', description: 'First three months only.', discount: 25, category: 'Health', code: 'FIT25', minOrder: 1000, expiry: inDays(18), active: true, reviews: [{ name: 'Kabir', rating: 5, text: 'Great price.' }] },
  { id: 7, title: '40% off online courses', description: 'Any course priced up to ₹5,000.', discount: 40, category: 'Education', code: 'LEARN40', minOrder: 999, expiry: inDays(30), active: true, reviews: [] },
  { id: 8, title: '12% off movie tickets', description: 'Weekday shows only.', discount: 12, category: 'Entertainment', code: 'MOVIE12', minOrder: 250, expiry: inDays(9), active: true, reviews: [{ name: 'Sana', rating: 4, text: 'Handy for date night.' }] }
]);

const coupons = () => read(K.coupons, []);
const session = () => read(K.session, null);
const isExpired = c => c.expiry < todayStr();
const avg = c => c.reviews.length ? c.reviews.reduce((a, r) => a + r.rating, 0) / c.reviews.length : 0;
const stars = n => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
const mySaved = () => (read(K.saved, {})[session().email] || []);
const setSaved = ids => { const all = read(K.saved, {}); all[session().email] = ids; write(K.saved, all); };

function toast(msg) {
  const t = $('toast'); if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove('show'), 2200);
}
const showError = (msg, id = 'formError') => { $(id).textContent = msg || ''; return !!msg; };

/* ---------- guard + navbar ---------- */
if (PAGE !== 'login' && PAGE !== 'register') {
  const s = session();
  if (!s || (PAGE === 'admin' && s.role !== 'admin')) location.replace(s ? 'coupons.html' : 'login.html');
  else renderNav(s);
}
function renderNav(s) {
  const link = (href, label, key) => `<a href="${href}" class="${PAGE === key ? 'active' : ''}">${label}</a>`;
  $('nav').innerHTML = `<div class="logo">🎟️ CouponHub</div><div class="nav-links">
    ${link('coupons.html', 'Browse', 'browse')}${link('my_coupons.html', 'My Coupons', 'mine')}${link('add_coupon.html', 'Add Coupon', 'add')}
    ${s.role === 'admin' ? link('admin.html', 'Admin', 'admin') : ''}
    <span>${esc(s.name)}</span><a href="#" id="logout">Logout</a></div>`;
  $('logout').onclick = e => { e.preventDefault(); localStorage.removeItem(K.session); location.href = 'login.html'; };
}

/* ---------- login / register ---------- */
if (PAGE === 'login') {
  if (session()) location.replace('coupons.html');
  $('loginForm').addEventListener('submit', e => {
    e.preventDefault();
    const email = $('email').value.trim().toLowerCase(), pw = $('password').value;
    if (showError(!emailOk(email) ? 'Enter a valid email address.' : !pw ? 'Enter your password.' : '')) return;
    const u = read(K.users, []).find(x => x.email === email && x.password === pw);
    if (showError(u ? '' : 'Email or password is incorrect.')) return;
    write(K.session, { name: u.name, email: u.email, role: u.role });
    location.href = u.role === 'admin' ? 'admin.html' : 'coupons.html';
  });
}
if (PAGE === 'register') {
  $('registerForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('name').value.trim(), email = $('email').value.trim().toLowerCase(), pw = $('password').value;
    const users = read(K.users, []);
    const msg = name.length < 2 ? 'Enter your name (2+ characters).'
      : !emailOk(email) ? 'Enter a valid email address.'
      : pw.length < 6 ? 'Password must be at least 6 characters.'
      : pw !== $('confirm').value ? 'Passwords do not match.'
      : users.some(u => u.email === email) ? 'An account with this email already exists.' : '';
    if (showError(msg)) return;
    users.push({ name, email, password: pw, role: 'user' });
    write(K.users, users);
    write(K.session, { name, email, role: 'user' });
    location.href = 'coupons.html';
  });
}

/* ---------- coupon card ---------- */
function cardHTML(c, mode) {
  const saved = mySaved().includes(c.id), exp = isExpired(c);
  const rating = avg(c);
  const buttons = mode === 'mine'
    ? `<button class="button save-button" data-act="details" data-id="${c.id}">Details</button>
       <button class="button save-button" data-act="unsave" data-id="${c.id}">🗑 Remove</button>
       <button class="button redeem-button" data-act="redeem" data-id="${c.id}" ${exp ? 'disabled' : ''}>🎯 Redeem</button>`
    : `<button class="button save-button" data-act="details" data-id="${c.id}">Details</button>
       <button class="button save-button" data-act="save" data-id="${c.id}" ${saved || exp ? 'disabled' : ''}>${saved ? '✔ Saved' : '💾 Save'}</button>
       <button class="button redeem-button" data-act="redeem" data-id="${c.id}" ${exp ? 'disabled' : ''}>🎯 Redeem</button>`;
  return `<div class="coupon-card">
    <span class="coupon-badge">${mode === 'mine' ? '💾 Saved' : '🎟️ ' + esc(c.category)}</span>
    <h2>${esc(c.title)}</h2>
    <p class="description">${esc(c.description)}</p>
    <div class="discount">${c.discount}% OFF</div>
    <p class="meta">Minimum order: ${inr(c.minOrder)}</p>
    <p class="meta"><span class="stars">${stars(rating)}</span> ${rating ? rating.toFixed(1) : 'No ratings'} (${c.reviews.length}) &middot;
      <span class="tag ${exp ? 'bad' : ''}">${exp ? 'Expired' : 'Expires ' + c.expiry}</span></p>
    <div class="code">${saved || mode === 'mine' ? esc(c.code) : '••••••••'}</div>
    <div class="button-row" style="flex-wrap:wrap">${buttons}</div></div>`;
}

/* ---------- modal ---------- */
function openModal(html) { $('modalBody').innerHTML = html; if (!$('modal').open) $('modal').showModal(); }
function closeModal() { $('modal').close(); }

function showDetails(id) {
  const c = coupons().find(x => x.id === id), saved = mySaved().includes(id);
  openModal(`<h2>${esc(c.title)}</h2>
    <p class="info">${esc(c.description)}</p>
    <p class="meta">Category: ${esc(c.category)} &middot; ${c.discount}% off &middot; Min order ${inr(c.minOrder)} &middot; ${isExpired(c) ? 'Expired' : 'Expires'} ${c.expiry}</p>
    <div class="code">${saved ? esc(c.code) : 'Save this coupon to reveal the code'}</div>
    <h3>Reviews (${c.reviews.length})</h3>
    ${c.reviews.map(r => `<div class="review"><span class="stars">${stars(r.rating)}</span> <b>${esc(r.name)}</b><br>${esc(r.text)}</div>`).join('') || '<p class="meta">No reviews yet. Be the first to rate it.</p>'}
    <h3>Rate this coupon</h3>
    <select id="rRate"><option value="">Choose a rating</option>${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${n} - ${stars(n)}</option>`).join('')}</select>
    <textarea id="rText" rows="2" maxlength="200" placeholder="Write a short review" style="margin-top:8px"></textarea>
    <div class="error" id="rErr"></div>
    <div class="row"><button class="btn" data-act="review" data-id="${id}">Post review</button>
    <button class="btn light" data-act="close">Close</button></div>`);
}

function postReview(id) {
  const rating = +$('rRate').value, text = $('rText').value.trim();
  if (showError(!rating ? 'Choose a rating from 1 to 5.' : text.length < 5 ? 'Write at least 5 characters.' : '', 'rErr')) return;
  const all = coupons(); all.find(c => c.id === id).reviews.push({ name: session().name, rating, text });
  write(K.coupons, all); refresh(); showDetails(id); toast('Review posted');
}

/* ---------- save / redeem ---------- */
function saveCoupon(id) { const s = mySaved(); if (!s.includes(id)) { setSaved([...s, id]); refresh(); toast('Coupon saved'); } }
function unsaveCoupon(id) { setSaved(mySaved().filter(x => x !== id)); refresh(); toast('Removed from My Coupons'); }

function redeemConfirm(id) {
  const c = coupons().find(x => x.id === id);
  const done = read(K.redeemed, []).some(r => r.email === session().email && r.couponId === id);
  if (isExpired(c)) return toast('This coupon has expired');
  if (done) return toast('You already redeemed this coupon');
  openModal(`<h2>Redeem coupon</h2>
    <p class="info"><b>${esc(c.title)}</b> &middot; ${c.discount}% off</p>
    <p class="meta">Minimum order: ${inr(c.minOrder)}</p>
    <label class="f" for="rAmt">Order amount (₹)</label><input id="rAmt" type="number" min="1" step="1">
    <div class="error" id="rErr"></div>
    <div class="row"><button class="btn" data-act="confirmRedeem" data-id="${id}">Confirm redemption</button>
    <button class="btn light" data-act="close">Cancel</button></div>`);
}
function confirmRedeem(id) {
  const amt = parseFloat($('rAmt').value);
  const c = coupons().find(x => x.id === id), list = read(K.redeemed, []);
  if (showError(!(amt > 0) ? 'Enter an order amount in rupees.' : amt < (c.minOrder || 0) ? `Minimum order for this coupon is ${inr(c.minOrder)}.` : '', 'rErr')) return;
  const rec = { ref: 'RD-' + Date.now().toString().slice(-6), email: session().email, name: session().name, couponId: id, title: c.title, code: c.code, amount: amt, saving: +(amt * c.discount / 100).toFixed(2), date: todayStr() };
  list.unshift(rec); write(K.redeemed, list); setSaved(mySaved().filter(x => x !== id)); refresh();
  openModal(`<h2>Redemption placed</h2><p class="msg-ok">Reference ${rec.ref}</p>
    <p class="info">Use code</p><div class="code">${esc(c.code)}</div>
    <p class="info">Order ${inr(amt)} &middot; you save <b>${inr(rec.saving)}</b></p>
    <div class="row"><button class="btn" data-act="close">Done</button></div>`);
}

/* ---------- global click handling ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const id = +b.dataset.id;
  ({ details: showDetails, save: saveCoupon, unsave: unsaveCoupon, redeem: redeemConfirm, review: postReview, confirmRedeem, close: closeModal,
     edit: editCoupon, del: deleteCoupon, toggle: toggleCoupon }[b.dataset.act] || (() => {}))(id);
});
if ($('modal')) $('modal').addEventListener('click', e => { if (e.target === $('modal')) closeModal(); });

/* ---------- browse page ---------- */
function historyTable(list, withUser) {
  return list.length ? `<table><tr><th>Ref</th>${withUser ? '<th>User</th>' : ''}<th>Coupon</th><th>Code</th><th>Order</th><th>Saved</th><th>Date</th></tr>
    ${list.map(r => `<tr><td>${r.ref}</td>${withUser ? `<td>${esc(r.name)}<br><span class="meta">${esc(r.email)}</span></td>` : ''}<td>${esc(r.title)}</td><td>${esc(r.code)}</td><td>${inr(r.amount)}</td><td>${inr(r.saving)}</td><td>${r.date}</td></tr>`).join('')}</table>`
    : '<p class="meta">Nothing here yet.</p>';
}

function refresh() {
  if (PAGE === 'browse') renderBrowse();
  if (PAGE === 'mine') renderMine();
  if (PAGE === 'admin') renderAdmin();
  if (PAGE === 'add') renderAdd();
}

function renderBrowse() {
  const all = coupons().filter(c => c.active);
  const sel = $('category'), cur = sel.value || 'All';
  sel.innerHTML = ['All', ...new Set(all.map(c => c.category))].map(c => `<option ${c === cur ? 'selected' : ''}>${esc(c)}</option>`).join('');
  const q = $('search').value.trim().toLowerCase(), cat = sel.value;
  const list = all.filter(c => (cat === 'All' || c.category === cat) && (!$('hideExpired').checked || !isExpired(c)) &&
    (!q || [c.title, c.code, c.description].some(v => v.toLowerCase().includes(q))));
  const s = $('sort').value;
  list.sort((a, b) => s === 'discount' ? b.discount - a.discount : s === 'rating' ? avg(b) - avg(a) : s === 'title' ? a.title.localeCompare(b.title) : a.expiry.localeCompare(b.expiry));
  $('count').textContent = `${list.length} coupon${list.length === 1 ? '' : 's'} found`;
  $('grid').innerHTML = list.length ? list.map(c => cardHTML(c, 'browse')).join('')
    : '<div class="empty" style="grid-column:1/-1"><h2>No coupons found</h2><p>Try a different search or category.</p></div>';
}
if (PAGE === 'browse' && session()) {
  $('welcome').textContent = `Welcome back, ${session().name}! Discover and save your favourite deals.`;
  ['search', 'category', 'sort', 'hideExpired'].forEach(id => $(id).addEventListener(id === 'search' ? 'input' : 'change', renderBrowse));
  renderBrowse();
}

/* ---------- my coupons page ---------- */
function renderMine() {
  const list = mySaved().map(id => coupons().find(c => c.id === id)).filter(Boolean);
  $('grid').innerHTML = list.length ? list.map(c => cardHTML(c, 'mine')).join('')
    : '<div class="empty" style="grid-column:1/-1"><h2>No saved coupons</h2><p>Browse the catalogue and save your favourite deals.</p><br><a href="coupons.html">Browse coupons</a></div>';
  $('history').innerHTML = historyTable(read(K.redeemed, []).filter(r => r.email === session().email), false);
}
if (PAGE === 'mine' && session()) renderMine();

/* ---------- admin page ---------- */
function renderAdmin() {
  const list = coupons(), red = read(K.redeemed, []);
  $('stats').innerHTML = [['Coupons', list.length], ['Active', list.filter(c => c.active && !isExpired(c)).length], ['Users', read(K.users, []).filter(u => u.role === 'user').length], ['Redemptions', red.length]]
    .map(([l, n]) => `<div class="stat"><b>${n}</b>${l}</div>`).join('');
  $('cats').innerHTML = [...new Set(list.map(c => c.category))].map(c => `<option value="${esc(c)}">`).join('');
  $('table').innerHTML = `<table><tr><th>Title</th><th>Category</th><th>Off</th><th>Min order</th><th>Code</th><th>Expiry</th><th>Status</th><th>Actions</th></tr>
    ${list.map(c => `<tr><td>${esc(c.title)}</td><td>${esc(c.category)}</td><td>${c.discount}%</td><td>${inr(c.minOrder)}</td><td>${esc(c.code)}</td><td>${c.expiry}</td>
    <td>${isExpired(c) ? '<span class="tag bad">Expired</span>' : c.active ? '<span class="tag">Active</span>' : '<span class="tag bad">Hidden</span>'}</td>
    <td><button class="btn small light" data-act="edit" data-id="${c.id}">Edit</button>
    <button class="btn small light" data-act="toggle" data-id="${c.id}">${c.active ? 'Hide' : 'Show'}</button>
    <button class="btn small danger" data-act="del" data-id="${c.id}">Delete</button></td></tr>`).join('')}</table>`;
  $('history').innerHTML = historyTable(red, true);
}
function resetForm() {
  $('couponForm').reset(); if ($('cId')) $('cId').value = ''; if ($('cActive')) $('cActive').checked = true;
  $('formTitle').textContent = 'Add coupon'; $('saveBtn').textContent = 'Add coupon'; showError('');
}
function editCoupon(id) {
  const c = coupons().find(x => x.id === id);
  $('cId').value = id; $('cTitle').value = c.title; $('cCategory').value = c.category; $('cDiscount').value = c.discount; $('cMin').value = c.minOrder || 0;
  $('cCode').value = c.code; $('cExpiry').value = c.expiry; $('cDesc').value = c.description; $('cActive').checked = c.active;
  $('formTitle').textContent = 'Edit coupon'; $('saveBtn').textContent = 'Save changes';
  $('couponForm').scrollIntoView({ behavior: 'smooth' });
}
function toggleCoupon(id) { const all = coupons(); const c = all.find(x => x.id === id); c.active = !c.active; write(K.coupons, all); renderAdmin(); }
function deleteCoupon(id) {
  if (!confirm('Delete this coupon permanently?')) return;
  write(K.coupons, coupons().filter(c => c.id !== id));
  const saved = read(K.saved, {}); Object.keys(saved).forEach(k => saved[k] = saved[k].filter(x => x !== id)); write(K.saved, saved);
  refresh(); toast('Coupon deleted');
}
/* ---------- shared add/edit coupon form (admin page and Add Coupon page) ---------- */
function setupCouponForm(afterSave) {
  $('couponForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = id => $(id).value.trim(), all = coupons(), id = $('cId') ? +v('cId') : 0;
    const disc = +v('cDiscount'), min = v('cMin') === '' ? NaN : +v('cMin'), code = v('cCode').toUpperCase();
    const msg = v('cTitle').length < 3 ? 'Title needs at least 3 characters.'
      : !v('cCategory') ? 'Enter a category.'
      : !(disc >= 1 && disc <= 100) ? 'Discount must be between 1 and 100.'
      : !(min >= 0) ? 'Enter the minimum order in rupees (0 if none).'
      : !/^[A-Z0-9-]{3,20}$/.test(code) ? 'Code must be 3-20 letters, numbers or dashes.'
      : all.some(c => c.code === code && c.id !== id) ? 'This code is already used by another coupon.'
      : !v('cExpiry') ? 'Choose an expiry date.'
      : v('cExpiry') < todayStr() ? 'Expiry date cannot be in the past.'
      : v('cDesc').length < 5 ? 'Add a short description (5+ characters).' : '';
    if (showError(msg)) return;
    const data = { title: v('cTitle'), category: v('cCategory'), discount: disc, minOrder: min, code, expiry: v('cExpiry'), description: v('cDesc'), active: $('cActive') ? $('cActive').checked : true };
    if (id) Object.assign(all.find(c => c.id === id), data);
    else all.push({ id: Math.max(0, ...all.map(c => c.id)) + 1, reviews: [], addedBy: session().email, ...data });
    write(K.coupons, all); resetForm(); refresh(); toast(id ? 'Coupon updated' : 'Coupon added');
  });
}
if (PAGE === 'admin' && session()) {
  renderAdmin();
  $('resetBtn').onclick = resetForm;
  setupCouponForm();
}

/* ---------- Add Coupon page (any logged-in user) ---------- */
function renderAdd() {
  const mine = coupons().filter(c => c.addedBy === session().email);
  $('cats').innerHTML = [...new Set(coupons().map(c => c.category))].map(c => `<option value="${esc(c)}">`).join('');
  $('myAdded').innerHTML = mine.length ? `<table><tr><th>Title</th><th>Off</th><th>Min order</th><th>Code</th><th>Expiry</th><th></th></tr>
    ${mine.map(c => `<tr><td>${esc(c.title)}</td><td>${c.discount}%</td><td>${inr(c.minOrder)}</td><td>${esc(c.code)}</td><td>${c.expiry}</td>
    <td><button class="btn small danger" data-act="del" data-id="${c.id}">Delete</button></td></tr>`).join('')}</table>`
    : '<p class="meta">You have not added any coupons yet.</p>';
}
if (PAGE === 'add' && session()) { renderAdd(); setupCouponForm(); }
