/* CAIRO NIGHTS - store page (plain JavaScript, no build step) */
(function () {
  'use strict';

  var S = {
    products: [],
    areas: [],
    settings: { brand: 'CAIRO NIGHTS', whatsapp: '', freeShippingOver: 5000, currency: 'EGP' },
    cart: [],
    openId: null,
    size: '50',
    shot: null,
    promo: null,
    busy: false
  };

  var $ = function (sel) { return document.querySelector(sel); };
  var view = $('#view');
  var layers = $('#layers');

  function money(n) { return S.settings.currency + ' ' + Number(n || 0).toLocaleString('en-US'); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function byId(id) { return S.products.filter(function (p) { return p.id === id; })[0]; }
  function sizeLabel(p, s) {
    if (p && p.sizeLabels && p.sizeLabels[s]) return p.sizeLabels[s];
    return s + ' ml';
  }
  function fromPrice(p) {
    var vals = ['30', '50', '100'].map(function (s) { return p.prices && p.prices[s]; }).filter(Boolean);
    return vals.length ? Math.min.apply(null, vals) : 0;
  }
  function cartCount() { return S.cart.reduce(function (n, i) { return n + i.qty; }, 0); }
  function cartSubtotal() {
    return S.cart.reduce(function (sum, i) {
      var p = byId(i.productId);
      return sum + ((p && p.prices[i.size]) || 0) * i.qty;
    }, 0);
  }
  function saveCart() { try { localStorage.setItem('cn_cart', JSON.stringify(S.cart)); } catch (e) {} }
  function loadCart() {
    try {
      var raw = JSON.parse(localStorage.getItem('cn_cart') || '[]');
      S.cart = Array.isArray(raw) ? raw.filter(function (i) { return i && i.productId && i.size; }) : [];
    } catch (e) { S.cart = []; }
  }
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }
  function photoBox(p, cls) {
    if (p.photo) return '<div class="' + cls + '"><img src="' + esc(p.photo) + '" alt="' + esc(p.name) + '" loading="lazy" /></div>';
    return '<div class="' + cls + '"><div class="namecard">' + esc(p.name) + '</div></div>';
  }

  var IG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.1"/><circle cx="17.3" cy="6.7" r="1.05" fill="currentColor" stroke="none"/></svg>';
  var TT = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M16.6 3h-2.9v11.4a2.6 2.6 0 1 1-2.1-2.55V8.9a5.6 5.6 0 1 0 5 5.58V9.2a6.4 6.4 0 0 0 3.4 1V7.3a3.6 3.6 0 0 1-3.4-4.3z"/></svg>';
  var MAIL = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="2.6" y="5" width="18.8" height="14" rx="2.2"/><path d="M3.4 6.6 12 13l8.6-6.4"/></svg>';

  function footerHtml() {
    var st = S.settings;
    var links = '';
    if (st.instagram) links += '<a href="' + esc(st.instagram) + '" target="_blank" rel="noopener" aria-label="Instagram" title="Instagram">' + IG + '</a>';
    if (st.tiktok) links += '<a href="' + esc(st.tiktok) + '" target="_blank" rel="noopener" aria-label="TikTok" title="TikTok">' + TT + '</a>';
    if (st.brandEmail) links += '<a href="mailto:' + esc(st.brandEmail) + '" aria-label="Email" title="' + esc(st.brandEmail) + '">' + MAIL + '</a>';
    return '<footer class="cn-foot">' +
      '<div class="cn-foot-brand">' + esc(st.brand) + '</div>' +
      (links ? '<div class="cn-foot-socials">' + links + '</div>' : '') +
      (st.brandEmail ? '<a class="cn-foot-mail" href="mailto:' + esc(st.brandEmail) + '">' + esc(st.brandEmail) + '</a>' : '') +
      '<div class="cn-foot-track"><a href="track.html">Track your order</a></div>' +
      '<div class="cn-foot-copy">Cairo, Egypt &middot; InstaPay only</div>' +
      '</footer>';
  }

  /* ---------- home ---------- */
  function catLine(p) {
    var c = p.cats || [];
    var g = (c.indexOf('men') >= 0 && c.indexOf('women') >= 0) ? 'Unisex'
      : (c.indexOf('men') >= 0 ? 'Men' : (c.indexOf('women') >= 0 ? 'Women' : ''));
    var s = (c.indexOf('summer') >= 0 && c.indexOf('winter') >= 0) ? 'Summer and Winter'
      : (c.indexOf('summer') >= 0 ? 'Summer' : (c.indexOf('winter') >= 0 ? 'Winter' : ''));
    return [g, s].filter(Boolean).join(' \u00b7 ');
  }

  var CATS = [
    { id: 'all', label: 'All' },
    { id: 'men', label: 'For Men' },
    { id: 'women', label: 'For Women' },
    { id: 'summer', label: 'Summer Perfume' },
    { id: 'winter', label: 'Winter Perfume' }
  ];

  function applyCat(cat) {
    var grid = document.getElementById('grid');
    if (!grid) return;
    [].slice.call(grid.children).forEach(function (c) {
      var cats = (c.getAttribute('data-cats') || '').split(' ');
      c.style.display = (cat === 'all' || cats.indexOf(cat) >= 0) ? '' : 'none';
    });
    [].slice.call(document.querySelectorAll('.catbtn')).forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-cat') === cat);
    });
  }

  function renderHome() {
    var hero = byId('winter-nights');
    var heroPhoto = (hero && hero.photo) || 'photos/winter-nights.jpg';
    var cards = S.products.map(function (p) {
      return '<button class="card" data-a="open" data-id="' + esc(p.id) + '" data-cats="' + esc((p.cats || []).join(' ')) + '">' +
        photoBox(p, 'card-photo') +
        '<div class="card-body"><div class="card-name">' + esc(p.name) + '</div>' +
        (p.notes && p.notes.length ? '<div class="card-notes">' + esc(p.notes.join(' \u00b7 ')) + '</div>' : '') +
        '<div class="card-price">From ' + money(fromPrice(p)) + '</div>' +
        '<div class="card-cat">' + catLine(p) + '</div></div></button>';
    }).join('');

    view.innerHTML =
      '<section class="hero"><img src="' + esc(heroPhoto) + '" alt="CAIRO NIGHTS" /></section>' +
      '<section class="sec" style="padding-bottom:0"><p class="eyebrow">' + esc(S.settings.brand) + '</p>' +
      '<h2 class="sec-h">Egyptian perfume, made in Cairo</h2>' +
      '<p style="text-align:center;color:#7a6366;max-width:46ch;margin:0 auto">Perfumes, musks and oud, bottled in three sizes. ' +
      'Pay by InstaPay and we deliver anywhere in Egypt.</p></section>' +
      '<section class="sec"><p class="eyebrow">The collection</p><h2 class="sec-h">Shop all</h2>' +
      '<div class="cats">' + CATS.map(function (c) {
        return '<button class="catbtn' + (c.id === 'all' ? ' on' : '') + '" data-a="cat" data-cat="' + c.id + '">' + esc(c.label) + '</button>';
      }).join('') + '</div>' +
      '<div class="grid" id="grid">' + cards + '</div></section>' +
      '<section class="sec"><p class="eyebrow">How it works</p><h2 class="sec-h">Ordering</h2>' +
      '<p style="text-align:center;color:#7a6366;max-width:46ch;margin:0 auto 30px">' +
      'Add what you like to the cart, fill in your details, and upload a screenshot of your InstaPay transfer. ' +
      'We check it and confirm your order on WhatsApp.</p></section>' +
      footerHtml();
  }

  /* ---------- product sheet ---------- */
  function openProduct(id) {
    var p = byId(id);
    if (!p) return;
    S.openId = id;
    S.size = (p.prices && p.prices['50']) ? '50' : Object.keys(p.prices || {})[0] || '50';
    drawProduct();
  }
  function drawProduct() {
    var p = byId(S.openId);
    if (!p) return;
    var sizes = ['30', '50', '100'].filter(function (s) { return p.prices && p.prices[s]; }).map(function (s) {
      return '<button class="size' + (S.size === s ? ' is-on' : '') + '" data-a="size" data-size="' + s + '">' +
        '<b>' + sizeLabel(p, s) + '</b><span>' + money(p.prices[s]) + '</span></button>';
    }).join('');
    var price = (p.prices && p.prices[S.size]) || fromPrice(p);
    layers.innerHTML = '<div class="veil" data-a="veil"><div class="sheet">' +
      '<button class="x" data-a="close">&times;</button>' +
      photoBox(p, 'big-photo') +
      '<h3>' + esc(p.name) + '</h3>' +
      '<p class="notes">' + (p.notes && p.notes.length ? esc(p.notes.join(' \u00b7 ')) : 'Notes coming soon') + '</p>' +
      '<p class="cat-line">' + catLine(p) + '</p>' +
      '<div class="sizes">' + sizes + '</div>' +
      '<div class="rowline total"><span>Price</span><span>' + money(price) + '</span></div>' +
      '<button class="btn" data-a="add" style="margin-top:14px">Add to cart</button>' +
      '</div></div>';
  }

  /* ---------- cart ---------- */
  function openCart() {
    var rows = S.cart.map(function (i, idx) {
      var p = byId(i.productId);
      if (!p) return '';
      return '<div class="citem">' +
        (p.photo ? '<img src="' + esc(p.photo) + '" alt="" />' : '<div class="thumb"></div>') +
        '<div><div class="card-name" style="font-size:14px">' + esc(p.name) + '</div>' +
        '<div class="card-price">' + sizeLabel(p, i.size) + ' &middot; ' + money(p.prices[i.size]) + '</div></div>' +
        '<div class="qty"><button data-a="minus" data-i="' + idx + '">&minus;</button><span>' + i.qty + '</span>' +
        '<button data-a="plus" data-i="' + idx + '">+</button>' +
        '<button data-a="rm" data-i="' + idx + '" style="border:0;background:none;color:#a3231f;font-size:12px">remove</button></div>' +
        '</div>';
    }).join('');
    var sub = cartSubtotal();
    layers.innerHTML = '<div class="veil" data-a="veil"><div class="sheet">' +
      '<button class="x" data-a="close">&times;</button>' +
      '<h3>Your cart</h3>' +
      (S.cart.length ? rows + '<div class="rowline total"><span>Subtotal</span><span>' + money(sub) + '</span></div>' +
        '<button class="btn" data-a="checkout" style="margin-top:14px">Checkout</button>' +
        '<p class="notes" style="margin-top:10px;font-size:12px">Delivery is added at checkout. Free over ' + money(S.settings.freeShippingOver) + '.</p>'
        : '<p class="notes">Your cart is empty.</p><button class="btn ghost" data-a="close">Keep shopping</button>') +
      '</div></div>';
  }

  /* ---------- checkout ---------- */
  function openCheckout() {
    if (!S.cart.length) return;
    S.shot = null;
    S.promo = null;
    var areas = S.areas.map(function (a) {
      return '<option value="' + esc(a.id) + '">' + esc(a.label) + ' &mdash; ' + money(a.price) + ' (' + esc(a.days) + ')</option>';
    }).join('');
    var sub = cartSubtotal();
    var freeShip = sub >= S.settings.freeShippingOver;
    layers.innerHTML = '<div class="veil"><div class="sheet">' +
      '<button class="x" data-a="close">&times;</button>' +
      '<h3>Checkout</h3>' +
      '<p class="notes">Delivery in Egypt only. Pay by InstaPay, then upload the screenshot.</p>' +
      '<div id="cerr"></div>' +
      '<form id="co" novalidate>' +
      '<div class="field"><label for="f-name">Full name</label><input id="f-name" name="name" autocomplete="name" required /></div>' +
      '<div class="field"><label for="f-phone">Phone (WhatsApp) <b style="color:#a3231f">*</b></label><input id="f-phone" name="phone" inputmode="tel" autocomplete="tel" placeholder="01xxxxxxxxx" required aria-required="true" /></div>' +
      '<div class="field"><label for="f-area">Area</label><select id="f-area" name="areaId">' + areas + '</select></div>' +
      '<div class="field"><label for="f-address">Address</label><textarea id="f-address" name="address" placeholder="Street, building, floor, landmark" required></textarea></div>' +
      '<div class="field"><label for="f-note">Notes (optional)</label><input id="f-note" name="note" /></div>' +
      '<div class="field"><label>Promo code</label>' +
      '<div style="display:flex;gap:8px"><input id="f-promo" placeholder="Enter code" autocapitalize="characters" style="text-transform:uppercase" />' +
      '<button type="button" class="btn ghost" id="promo-apply" style="margin:0;white-space:nowrap">Apply</button></div>' +
      '<div id="promo-msg" class="notes" style="margin-top:6px"></div></div>' +
      '<div class="field"><label>InstaPay payment</label>' + instapayBlock() + '</div>' +
      '<div class="field"><label>InstaPay transfer screenshot</label>' +
      '<label class="drop" for="f-shot"><b>Upload the screenshot</b><small>PNG or JPG from your phone</small>' +
      '<input id="f-shot" type="file" accept="image/*" /></label>' +
      '<div id="shotprev"></div></div>' +
      '<div class="rowline"><span>Subtotal</span><span>' + money(sub) + '</span></div>' +
      '<div class="rowline" id="disc-line" style="display:none"><span>Promo discount</span><span id="disc-val"></span></div>' +
      '<div class="rowline"><span>Delivery</span><span id="ship-line">' + (freeShip ? 'Free' : 'Chosen by area') + '</span></div>' +
      '<button class="btn gold" id="submitbtn" type="submit" style="margin-top:12px">Place order</button>' +
      '</form></div></div>';

    var form = $('#co');
    form.addEventListener('submit', submitOrder);
    $('#promo-apply').addEventListener('click', applyPromo);
    $('#f-promo').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); applyPromo(); }
    });
    $('#f-shot').addEventListener('change', onShot);
  }

  function instapayBlock() {
    var link = (S.settings.instapayLink || '').trim();
    var handle = (S.settings.instapayHandle || '').trim();
    var h = '<p class="notes" style="margin:0 0 10px">Pay the total on InstaPay, upload the transfer screenshot below, then place the order.</p>';
    if (link) h += '<a class="btn gold paybtn" href="' + esc(link) + '" target="_blank" rel="noopener">Pay with InstaPay</a>';
    if (handle) h += '<div class="payhandle"><span dir="ltr">' + esc(handle) + '</span>' +
      '<button type="button" class="copybtn" data-a="copyhandle" data-v="' + esc(handle) + '">Copy</button></div>';
    h += '<p class="notes" style="margin:10px 0 0">Upload the screenshot below - the order reaches us with it. WhatsApp <b dir="ltr">' + esc(S.settings.whatsapp) + '</b>.</p>';
    return h;
  }

  function applyPromo() {
    var code = ($('#f-promo').value || '').trim();
    var msg = $('#promo-msg');
    if (!code) { msg.innerHTML = '<span style="color:#a3231f">Type a promo code first.</span>'; return; }
    var base = String(S.settings.apiBase || '').replace(/\/+$/, '');
    msg.textContent = 'Checking...';
    fetch(base + '/api/promo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: code, subtotal: cartSubtotal() })
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.ok) throw new Error((d && d.error) || 'This promo code is not valid.');
      S.promo = { code: d.code, discount: d.discount, type: d.type, value: d.value };
      msg.innerHTML = '<span style="color:#2f6b3a">' + esc(d.code) + ' applied: &minus;' + money(d.discount) + '</span>';
      var line = $('#disc-line');
      if (line) { line.style.display = 'flex'; $('#disc-val').textContent = '\u2212' + money(d.discount); }
    }).catch(function (e) {
      S.promo = null;
      msg.innerHTML = '<span style="color:#a3231f">' + esc(e.message || 'This promo code is not valid.') + '</span>';
      var l = $('#disc-line'); if (l) l.style.display = 'none';
    });
  }

  function onShot(e) {
    var file = e.target.files && e.target.files[0];
    if (!file) { S.shot = null; return; }
    if (!/^image\//.test(file.type)) { toast('Please choose an image file'); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 1200;
        var w = img.width, h = img.height;
        if (w > max || h > max) {
          var k = Math.min(max / w, max / h);
          w = Math.round(w * k); h = Math.round(h * k);
        }
        var cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        S.shot = cv.toDataURL('image/jpeg', 0.82);
        $('#shotprev').innerHTML = '<img class="preview" src="' + S.shot + '" alt="Transfer screenshot" />';
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function submitOrder(e) {
    e.preventDefault();
    if (S.busy) return;
    var f = e.target;
    var errs = [];
    if (!f.name.value.trim()) errs.push('your name');
    var phoneRaw = f.phone.value.trim();
    var phoneOk = /^[0-9+\s()-]{8,}$/.test(phoneRaw);
    f.phone.classList.toggle('bad', !phoneOk);
    if (!phoneOk) {
      $('#cerr').innerHTML = '<div class="err">' + (phoneRaw ? 'That WhatsApp number does not look right. Write it like 01xxxxxxxxx.' : 'Your WhatsApp number is required so we can confirm the order.') + '</div>';
      f.phone.focus();
      return;
    }
    if (!f.address.value.trim()) errs.push('your address');
    if (!S.shot) errs.push('the InstaPay screenshot');
    if (errs.length) {
      $('#cerr').innerHTML = '<div class="err">Please add: ' + esc(errs.join(', ')) + '.</div>';
      return;
    }
    S.busy = true;
    var btn = $('#submitbtn');
    btn.disabled = true;
    btn.textContent = 'Sending...';

    var payload = {
      customer: {
        name: f.name.value.trim(),
        phone: f.phone.value.trim(),
        address: f.address.value.trim(),
        areaId: f.areaId.value,
        note: f.note.value.trim()
      },
      items: S.cart.map(function (i) { return { productId: i.productId, size: i.size, qty: i.qty }; }),
      screenshot: S.shot,
      promoCode: S.promo ? S.promo.code : ''
    };

    fetch(String(S.settings.apiBase || '').replace(/\/+$/, '') + '/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); }).then(function (data) {
      S.busy = false;
      if (!data || !data.ok) throw new Error((data && data.error) || 'The order did not go through');
      S.cart = []; saveCart(); updateBadge();
      data.payload = payload;
      showDone(data);
    }).catch(function (err) {
      S.busy = false;
      btn.disabled = false;
      btn.textContent = 'Place order';
      $('#cerr').innerHTML = '<div class="err">' + esc(err.message || 'Something went wrong. Try again.') + '</div>';
    });
  }

  function showDone(data) {
    var p = data.payload;
    var lines = [];
    p.items.forEach(function (it, i) {
      var prod = S.products.filter(function (x) { return x.id === it.productId; })[0];
      if (!prod) return;
      var price = (prod.prices && prod.prices[String(it.size)]) || 0;
      lines.push((i + 1) + ') ' + prod.name + ' ' + sizeLabel(prod, String(it.size)) + ' x ' + it.qty + ' = ' + money(price * it.qty));
    });
    var area = S.areas.filter(function (a) { return a.id === p.customer.areaId; })[0];
    var free = (data.shipping !== undefined) ? (Number(data.shipping) === 0) : ((data.subtotal - disc) >= S.settings.freeShippingOver);
    var disc = Number(data.discount || 0);
    var ship = (data.shipping !== undefined) ? Number(data.shipping) : Math.max(0, data.total + disc - data.subtotal);
    var text = 'CAIRO NIGHTS - new order ' + data.orderId + '\n' + lines.join('\n') +
      '\n\nSubtotal: ' + money(data.subtotal) +
      (disc > 0 ? '\nPromo ' + (data.promoCode || '') + ': -' + money(disc) : '') +
      '\nDelivery' + (area ? ' (' + area.label + ')' : '') + ': ' + (free ? 'Free' : money(ship)) +
      '\nTotal: ' + money(data.total) +
      '\n\nName: ' + p.customer.name +
      '\nPhone: ' + p.customer.phone +
      '\nAddress: ' + p.customer.address +
      (p.customer.note ? '\nNotes: ' + p.customer.note : '') +
      '\n\nYour InstaPay screenshot is saved with this order. Please send it in this chat too.';
    var wa = 'https://wa.me/' + S.settings.whatsapp + '?text=' + encodeURIComponent(text);
    layers.innerHTML = '<div class="veil"><div class="sheet"><div class="done">' +
      '<div class="tick">&check;</div>' +
      '<h3>Order received</h3>' +
      '<p class="code">' + esc(data.orderId) + '</p>' +
      '<p class="notes">Total ' + money(data.total) + '. Your transfer screenshot is saved with your order. Tap below to send the order on WhatsApp.</p>' +
      '<a class="btn gold" href="' + wa + '" target="_blank" rel="noopener" style="text-align:center">Send order on WhatsApp</a>' +
      '<a href="track.html?order=' + encodeURIComponent(data.orderId) + '" style="display:block;text-align:center;margin-top:12px;font-size:13px;color:var(--gold2)">Track this order</a>' +
      '</div></div></div>';
  }

  function updateBadge() { $('#badge').textContent = String(cartCount()); }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-a]');
    if (!el) return;
    var a = el.getAttribute('data-a');
    if (a === 'open') { e.preventDefault(); openProduct(el.getAttribute('data-id')); }
    else if (a === 'cat') { applyCat(el.getAttribute('data-cat')); }
    else if (a === 'size') { S.size = el.getAttribute('data-size'); drawProduct(); }
    else if (a === 'add') {
      var pid = S.openId;
      var found = S.cart.filter(function (i) { return i.productId === pid && i.size === S.size; })[0];
      if (found) found.qty += 1; else S.cart.push({ productId: pid, size: S.size, qty: 1 });
      saveCart(); updateBadge();
      layers.innerHTML = '';
      toast('Added to cart');
    }
    else if (a === 'cart') { openCart(); }
    else if (a === 'copyhandle') {
      var v = el.getAttribute('data-v') || '';
      try { navigator.clipboard.writeText(v); toast('InstaPay handle copied'); }
      catch (e) { toast(v); }
    }
    else if (a === 'plus' || a === 'minus') {
      var i = parseInt(el.getAttribute('data-i'), 10);
      if (S.cart[i]) {
        S.cart[i].qty += (a === 'plus' ? 1 : -1);
        if (S.cart[i].qty < 1) S.cart.splice(i, 1);
        saveCart(); updateBadge(); openCart();
      }
    }
    else if (a === 'rm') {
      S.cart.splice(parseInt(el.getAttribute('data-i'), 10), 1);
      saveCart(); updateBadge(); openCart();
    }
    else if (a === 'checkout') { openCheckout(); }
    else if (a === 'close') { layers.innerHTML = ''; }
    else if (a === 'veil') { if (e.target === el) layers.innerHTML = ''; }
  });

  /* ---------- boot ---------- */
  loadCart();
  fetch('/api/public').then(function (r) { return r.json(); }).then(function (data) {
    S.products = (data.products || []).filter(function (p) { return !p.hidden; });
    S.areas = data.areas || [];
    S.settings = Object.assign(S.settings, data.settings || {});
    var brandEl = $('#brand');
    if (brandEl && brandEl.tagName !== 'IMG') brandEl.textContent = S.settings.brand;
    $('#announce').innerHTML = 'INSTAPAY ONLY &middot; FREE DELIVERY OVER ' + money(S.settings.freeShippingOver);
    document.title = S.settings.brand;
    renderHome();
    updateBadge();
  }).catch(function () {
    view.innerHTML = '<section class="sec"><h2 class="sec-h">The shop is not reachable</h2>' +
      '<p class="notes" style="text-align:center">Start the server with <b>node server.js</b> and open the page again.</p></section>';
  });
})();
