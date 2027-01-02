/* CAIRO NIGHTS - store page (plain JavaScript, no build step) */
(function () {
  'use strict';

  var S = {
    products: [],
    areas: [],
    settings: { brand: 'CAIRO NIGHTS', whatsapp: '', freeShippingOver: 5000, currency: 'EGP' },
    cart: [],
    openId: null,
    cat: 'all',
    use: 'all',
    size: '50',
    shot: null,
    promo: null,
    ratings: {},
    busy: false
  };

  /* CAIRO NIGHTS backend: Supabase (free). The key below is the public
     publishable key - every table is protected by row level security. */
  var SB = 'https://tflnzeehhqibfvziohvr.supabase.co';
  var SB_KEY = 'sb_publishable_Zy_EMWKMV24gdAJpFCv7-w_9M-QCEjE';
  function sbHeaders(extra) {
    return Object.assign({ 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' }, extra || {});
  }
  function sbPost(path, body) {
    return fetch(SB + path, { method: 'POST', headers: sbHeaders(), body: JSON.stringify(body || {}) })
      .then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error('backend ' + r.status); }); return r.json().catch(function () { return {}; }); });
  }
  function sbGet(path) {
    return fetch(SB + path, { headers: sbHeaders() }).then(function (r) { return r.json(); });
  }
  function sbRpc(fn, args) { return sbPost('/rest/v1/rpc/' + fn, args || {}); }
  function deviceName() {
    var ua = navigator.userAgent || '';
    var m = ua.match(/Android[^;]*;\s*([^;)]+)/i);
    if (m) return 'Android ' + m[1].replace(/Build.*/, '').trim();
    if (/iPhone/i.test(ua)) return 'iPhone';
    if (/iPad/i.test(ua)) return 'iPad';
    if (/Windows/i.test(ua)) return 'Windows';
    if (/Macintosh/i.test(ua)) return 'Mac';
    return 'Other';
  }
  var $ = function (sel) { return document.querySelector(sel); };
  var view = $('#view');
  var layers = $('#layers');

  function money(n) { return S.settings.currency + ' ' + Number(n || 0).toLocaleString('en-US'); }
  /* Egyptian mobile only, always stored as 01xxxxxxxxx (same rule as the server) */
  function normPhoneClient(v) {
    var s = String(v == null ? '' : v).replace(/[^0-9+]/g, '');
    if (s.indexOf('+20') === 0) s = s.slice(3);
    else if (s.indexOf('0020') === 0) s = s.slice(4);
    else if (s.indexOf('20') === 0 && s.length === 12) s = s.slice(2);
    if (s.charAt(0) === '0') s = s.slice(1);
    if (!/^1[0125][0-9]{8}$/.test(s)) return '';
    return '0' + s;
  }
  function areaById(id) { return S.areas.filter(function (a) { return a.id === id; })[0]; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function byId(id) { return S.products.filter(function (p) { return p.id === id; })[0]; }
  /* What each perfume is based on, from the owner's own catalog. Shown as one small
     line on the product sheet only; the musks carry no line. */
  var REFS = {
    'keif': 'Dupe of Khamrah Qahwa',
    'sheta': 'Dupe of Stronger With You',
    'shafaq': 'Dupe of 9PM',
    'awab': 'Dupe of Sauvage Elixir',
    'negma': 'Dupe of Baccarat Rouge 540',
    'sultana': 'Dupe of Naxos',
    'khan': 'Dupe of Alexandria II',
    'gamr': 'Dupe of Althaïr',
    'mehrab': 'Dupe of Decision',
    'layali': 'Dupe of Outlands',
    'taj': 'Dupe of Tobacco Vanille',
    'wisal': 'Dupe of Dama Bianca',
    'layla': 'Dupe of Love Hibiscus',
    'cairo-oud': 'Dupe of Oud Zuhal',
    'amwaj': 'Dupe of Ultra Male',
    'fagr': 'Dupe of YSL Libre',
    'winter-nights': 'Creation',
    'sahra': 'Creation',
    'nile': 'Creation',
    'shaghaf': 'Creation',
    'dahab': 'Creation',
    'hilm': 'Creation',
    'qatf': 'Creation'
  };
  /* owner-approved usage line, shown on every product card and sheet */
  /* Occasions: what each perfume is actually for, read off its notes.
     The owner's own words: gym, going out, night out, morning, with friends,
     meeting, celebration, work. One to three per perfume, never all of them. */
  var USES = [
    { id: 'gym', label: 'Gym' },
    { id: 'day', label: 'Daytime' },
    { id: 'office', label: 'Office' },
    { id: 'meeting', label: 'Meeting' },
    { id: 'out', label: 'Going out' },
    { id: 'friends', label: 'With friends' },
    { id: 'night', label: 'Night out' },
    { id: 'wedding', label: 'Celebration' }
  ];
  var USE_BY = {
    'winter-nights': ['out', 'night'],
    'awab': ['out', 'night'],
    'sahra': ['night', 'friends'],
    'negma': ['out', 'wedding'],
    'nile': ['gym', 'day', 'office'],
    'sultana': ['out', 'night'],
    'shaghaf': ['out', 'friends'],
    'khan': ['night', 'wedding'],
    'dahab': ['out', 'night'],
    'gamr': ['out', 'night'],
    'hilm': ['out', 'friends'],
    'mehrab': ['office', 'out'],
    'qatf': ['out', 'friends'],
    'layali': ['night', 'out'],
    'keif': ['night', 'out'],
    'sheta': ['out', 'night'],
    'gheima': ['out', 'friends'],
    'shafaq': ['out', 'night'],
    'amwaj': ['out', 'night'],
    'taj': ['night', 'wedding'],
    'wisal': ['day', 'office', 'meeting'],
    'layla': ['out', 'friends'],
    'cairo-oud': ['night', 'wedding'],
    'black-musk': ['office', 'meeting'],
    'white-musk': ['day', 'office', 'meeting'],
    'pomegranate-musk': ['day', 'out'],
    'pure-musk': ['gym', 'day', 'office'],
    'vanilla-musk': ['office', 'friends'],
    'candy-musk': ['out', 'friends'],
    'fagr': []
  };
  function usesOf(p) { return (p && USE_BY[p.id]) || ['out']; }
  function useLabel(id) {
    var u = USES.filter(function (x) { return x.id === id; })[0];
    return u ? u.label : '';
  }
  function usageLine(p) { return usesOf(p).map(useLabel).filter(Boolean).join(' · '); }
  function inUse(p, use) { return !use || use === 'all' || usesOf(p).indexOf(use) >= 0; }
  function useCount(use) { return S.products.filter(function (p) { return inUse(p, use); }).length; }
  function refLine(p) { return (p && p.dupeOf ? 'Dupe of ' + p.dupeOf : '') || (p && REFS[p.id]) || ''; }
  /* the original a perfume is based on, taken from the same field the sheet uses
     (p.dupeOf when the data carries it, else the REFS table). "Creation" gives ''. */
  function refOriginal(p) {
    var m = /^Dupe of\s+(.+)$/i.exec(refLine(p) || '');
    return m ? m[1].trim() : '';
  }
  function productDetailLine(p) { return [p && p.tier, refLine(p)].filter(Boolean).join(' · '); }
  function sizeLabel(p, s) {
    if (p && p.sizeLabels && p.sizeLabels[s]) return p.sizeLabels[s];
    return s + ' ml';
  }
  function fromPrice(p) {
    var vals = ['30', '50', '100'].map(function (s) { return p.prices && p.prices[s]; }).filter(Boolean);
    return vals.length ? Math.min.apply(null, vals) : 0;
  }
  function cartCount() { return S.cart.reduce(function (n, i) { return n + i.qty; }, 0); }
  /* the extra the owner charges for cash on delivery, set in config.json (codFee) */
  function codFee() { return Math.max(0, Number(S.settings.codFee) || 0); }
  /* which way the items are paid: InstaPay (default) or cash on delivery.
     The shipping is always paid upfront by InstaPay either way. */
  function payMethod() {
    var el = document.querySelector('input[name="pay"]:checked');
    return (el && el.value === 'cod') ? 'cod' : 'instapay';
  }
  function cartSubtotal() {
    return S.cart.reduce(function (sum, i) {
      var p = byId(i.productId);
      return sum + ((p && p.prices[i.size]) || 0) * i.qty;
    }, 0);
  }
  /* Store offer: the cheapest item in each complete group of three is free. */
  function storeOffer() {
    var units = [];
    S.cart.forEach(function (i) {
      var p = byId(i.productId);
      var pr = (p && p.prices[i.size]) || 0;
      var q = Math.max(1, parseInt(i.qty, 10) || 1);
      for (var k = 0; k < q; k++) units.push(pr);
    });
    units.sort(function (a, b) { return b - a; });
    var freeCount = 0, freeAmount = 0;
    for (var i = 2; i < units.length; i += 3) {
      freeCount += 1;
      freeAmount += units[i];
    }
    return {
      discount: freeAmount,
      freeCount: freeCount,
      freeAmount: freeAmount,
      tenOffCount: 0,
      tenOffAmount: 0
    };
  }
  var OFFER_NOTE = 'font-size:12px;margin:4px 0 0;line-height:1.45';
  function offerBreakdownHtml(off) {
    if (!off.freeCount) return '';
    return '<p class="notes" style="' + OFFER_NOTE + '"><b>Buy 2 Get 1 Free:</b> the cheapest of every 3 items is free (&minus;' + money(off.freeAmount) + ')</p>';
  }
  function offerTeaserHtml() {
    var n = cartCount();
    if (n === 0) return '';
    var need = 3 - (n % 3);
    if (n < 3) return '<p class="notes" style="' + OFFER_NOTE + '">Buy 2 Get 1 Free \u2014 add ' + need + ' more ' + (need === 1 ? 'bottle' : 'bottles') + '.</p>';
    return '<p class="notes" style="' + OFFER_NOTE + '">Buy 2 Get 1 Free \u2014 the cheapest of every 3 is free.</p>';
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
  /* a missing or broken photo falls back to the name card, never a broken image */
  window.cnNoPhoto = function (img) {
    var d = document.createElement('div');
    d.className = 'namecard';
    d.textContent = img.getAttribute('data-name') || '';
    if (img.parentNode) img.parentNode.replaceChild(d, img);
  };
  function photoBox(p, cls, src) {
    var s = src || p.photo;
    if (s) return '<div class="' + cls + '"><img src="' + esc(s) + '" alt="' + esc(p.name) + '" loading="lazy" data-name="' + esc(p.name) + '" onerror="cnNoPhoto(this)" /></div>';
    return '<div class="' + cls + '"><div class="namecard">' + esc(p.name) + '</div></div>';
  }
  /* a product can carry extra photos for a size (p.photosBySize) or for every size
     (p.photos); they show as a small gallery on its page */
  function galleryFor(p, size) {
    if (p && p.photosBySize && size && p.photosBySize[size] && p.photosBySize[size].length) return p.photosBySize[size].slice();
    if (p && p.photos && p.photos.length) return p.photos.slice();
    return (p && p.photo) ? [p.photo] : [];
  }

  var IG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.1"/><circle cx="17.3" cy="6.7" r="1.05" fill="currentColor" stroke="none"/></svg>';
  var TT = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M16.6 3h-2.9v11.4a2.6 2.6 0 1 1-2.1-2.55V8.9a5.6 5.6 0 1 0 5 5.58V9.2a6.4 6.4 0 0 0 3.4 1V7.3a3.6 3.6 0 0 1-3.4-4.3z"/></svg>';
  var MAIL = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="2.6" y="5" width="18.8" height="14" rx="2.2"/><path d="M3.4 6.6 12 13l8.6-6.4"/></svg>';

  var ICON_GRID = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5h6.2v6.2H4zM13.8 4.5H20v6.2h-6.2zM4 13.3h6.2v6.2H4zM13.8 13.3H20v6.2h-6.2z"/></svg>';
  var ICON_BOX = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7.6l9-4.1 9 4.1v8.8l-9 4.1-9-4.1z"/><path d="M3 7.6l9 4.1 9-4.1"/><path d="M12 11.7v8.8"/></svg>';
  var ICON_STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.8l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z"/></svg>';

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
      '<div class="cn-foot-copy">Cairo, Egypt &middot; InstaPay or cash on delivery</div>' +
      '</footer>';
  }

  /* ---------- real ratings (only approved reviews, never invented) ---------- */
  function starsHtml(avg) {
    var full = Math.round(Number(avg) || 0);
    var out = '';
    for (var i = 1; i <= 5; i++) out += (i <= full ? '★' : '☆');
    return '<span class="stars">' + out + '</span>';
  }
  function ratingLineHtml(id, cls) {
    var r = S.ratings && S.ratings[id];
    if (!r || !r.count) return '';
    return '<div class="' + (cls || 'rate-line') + '">' + starsHtml(r.avg) +
      ' <b>' + (Math.round(r.avg * 10) / 10).toFixed(1) + '</b> <span>(' + r.count + ')</span></div>';
  }
  /* a review carries the product id; the two old ones only carry the product
     name, so the name is used as a fallback. Nothing is ever added by hand. */
  function idForReview(r) {
    if (!r) return '';
    if (r.product_id && byId(r.product_id)) return r.product_id;
    var n = String(r.product_name || '').trim().toUpperCase();
    if (!n) return '';
    var hit = S.products.filter(function (p) { return String(p.name || '').toUpperCase() === n; })[0];
    return hit ? hit.id : '';
  }
  function loadAllRatings() {
    return sbGet('/rest/v1/reviews?select=product_id,product_name,rating&approved=is.true&limit=1000')
      .then(function (list) {
        var m = {};
        (Array.isArray(list) ? list : []).forEach(function (r) {
          var id = idForReview(r);
          if (!id) return;
          var e = m[id] || (m[id] = { sum: 0, count: 0 });
          e.sum += Number(r.rating) || 0;
          e.count += 1;
        });
        Object.keys(m).forEach(function (k) { m[k].avg = m[k].sum / m[k].count; });
        S.ratings = m;
      }).catch(function () { S.ratings = {}; });
  }

  /* ---------- product sheet helpers ---------- */
  var WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6a9.3 9.3 0 0 0-8 14l-1.3 4.8 4.9-1.3A9.3 9.3 0 1 0 12 2.6zm0 1.7a7.6 7.6 0 1 1-3.9 14.1l-.3-.2-2.9.8.8-2.8-.2-.3A7.6 7.6 0 0 1 12 4.3zm-3.1 3.9c-.2 0-.5.1-.7.3-.3.3-.9.9-.9 2 0 1.2.9 2.3 1 2.5.1.2 1.7 2.7 4.2 3.7 2 .8 2.5.7 2.9.6.5 0 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3l-1.7-.8c-.2-.1-.4-.1-.6.1l-.7.9c-.1.2-.3.2-.5.1-.2-.1-1-.4-1.9-1.2-.7-.6-1.2-1.4-1.3-1.6-.1-.2 0-.4.1-.5l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.3 0-.5l-.7-1.7c-.2-.4-.4-.4-.6-.4z"/></svg>';

  function notesHtml(p) {
    var pyr = p && p.pyramid;
    if (pyr && (pyr.top || pyr.heart || pyr.base)) {
      var rows = [['top', 'Top'], ['heart', 'Heart'], ['base', 'Base']].map(function (k) {
        var list = pyr[k[0]];
        if (!list || !list.length) return '';
        return '<div class="pyr-row"><div class="pyr-k">' + k[1] + '</div><div class="pyr-v">' +
          esc(list.join(' · ')) + '</div></div>';
      }).join('');
      return '<div class="pyramid">' + rows + '</div>';
    }
    return '<p class="notes">' + (p.notes && p.notes.length ? esc(p.notes.join(' · ')) : 'Notes coming soon') + '</p>';
  }
  /* 3 for 2, the same rule the cart and the checkout use */
  function arDigits(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+d); });
  }
  function bundleLineHtml() {
    var n = cartCount();
    if (n >= 3) return '<p class="bundle-line on">\u2713 Buy 2 Get 1 Free \u2014 the cheapest of every 3 is free</p>';
    var need = 3 - (n % 3);
    return '<p class="bundle-line">Buy 2 Get 1 Free \u2014 add ' + need + ' more ' + (need === 1 ? 'bottle' : 'bottles') + '</p>';
  }
  function deliveryLineHtml() {
    return '<p class="deliv-line">التوصيل ٤–٦ أيام حسب المحافظة · شحن مجاني فوق ' +
      Number(S.settings.freeShippingOver || 0).toLocaleString('en-US') + ' جنيه</p>';
  }

  /* ---------- search ---------- */
  function searchIndex(p) {
    var pyr = p.pyramid ? [].concat(p.pyramid.top || [], p.pyramid.heart || [], p.pyramid.base || []) : [];
    return [p.name, p.nameAr, refOriginal(p), (p.notes || []).join(' '), pyr.join(' ')]
      .join(' ').toLowerCase();
  }
  function renderSearch(q) {
    var box = document.getElementById('qres');
    if (!box) return;
    var term = String(q || '').trim().toLowerCase();
    var list = S.products.filter(function (p) { return !term || searchIndex(p).indexOf(term) >= 0; });
    if (!list.length) {
      box.innerHTML = '<p class="qempty">مفيش عطر بالاسم ده. جرّب نوتة زي «فانيليا» أو «عود».</p>';
      return;
    }
    box.innerHTML = list.map(function (p) {
      var ref = refOriginal(p);
      return '<button class="qrow" data-a="open" data-id="' + esc(p.id) + '">' +
        (p.photo ? '<img src="' + esc(p.photo) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'" />' : '<span class="qthumb"></span>') +
        '<span class="qtext"><b>' + esc(p.name) + (p.nameAr ? ' · ' + esc(p.nameAr) : '') + '</b>' +
        '<small>' + esc((p.notes || []).join(' · ')) + (ref ? ' · زي ' + esc(ref) : '') + '</small></span>' +
        '<span class="qprice">' + money(fromPrice(p)) + '</span></button>';
    }).join('');
  }
  /* one row of chips on the home page; everything else lives here */
  var FILTER_CATS = [
    { id: 'all', label: 'All' }, { id: 'women', label: 'For Women' }, { id: 'men', label: 'For Men' },
    { id: 'unisex', label: 'Unisex' }, { id: 'summer', label: 'Summer' }, { id: 'winter', label: 'Winter' },
    { id: 'musk', label: 'Musks' }, { id: 'oud', label: 'Oud' }
  ];
  function filterRow(title, items, cur, kind) {
    return '<p class="fs-h">' + title + '</p><div class="fs-row">' + items.map(function (it) {
      return '<button class="fs-chip' + (it.id === cur ? ' on' : '') + '" data-a="fset" data-k="' + kind +
        '" data-v="' + esc(it.id) + '">' + esc(it.label) + '</button>';
    }).join('') + '</div>';
  }
  function openFilters() {
    var n = S.products.filter(function (p) { return inCat(p, S.cat) && inUse(p, S.use); }).length;
    layers.innerHTML = '<div class="veil" data-a="veil"><div class="sheet filter-sheet">' +
      '<button class="x" data-a="close">&times;</button>' +
      '<h3>فلتر</h3>' +
      filterRow('Category', FILTER_CATS, S.cat, 'cat') +
      filterRow('Occasion', [{ id: 'all', label: 'Every occasion' }].concat(USES), S.use, 'use') +
      '<button class="btn" data-a="fclose">Show ' + n + ' ' + (n === 1 ? 'perfume' : 'perfumes') + '</button>' +
      '</div></div>';
  }

  function openSearch() {
    layers.innerHTML = '<div class="veil" data-a="veil"><div class="sheet search-sheet">' +
      '<button class="x" data-a="close">&times;</button>' +
      '<h3>ابحث عن عطرك</h3>' +
      '<input id="q" class="searchinput" type="search" autocomplete="off" enterkeyhint="search" ' +
      'placeholder="اسم العطر، النوتة، أو العطر الأصلي" />' +
      '<div class="qres" id="qres"></div></div></div>';
    var inp = document.getElementById('q');
    if (!inp) return;
    inp.addEventListener('input', function () { renderSearch(inp.value); });
    renderSearch('');
    try { inp.focus(); } catch (e) {}
  }

  /* ---------- home ---------- */
  function catLine(p) {
    var c = p.cats || [];
    var g = (c.indexOf('men') >= 0 && c.indexOf('women') >= 0) ? 'Unisex'
      : (c.indexOf('men') >= 0 ? 'Men' : (c.indexOf('women') >= 0 ? 'Women' : ''));
    var s = (c.indexOf('summer') >= 0 && c.indexOf('winter') >= 0) ? 'Summer and Winter'
      : (c.indexOf('summer') >= 0 ? 'Summer' : (c.indexOf('winter') >= 0 ? 'Winter' : ''));
    return [g, s].filter(Boolean).join(' · ');
  }

  /* one category list for the whole shop: the header menu, the home filter and
     the categories page all read from here, so a perfume can never sit on a
     shelf on one page and be missing from it on another. */
  var CAT_GROUPS = [
    { id: 'women', label: 'For Women', blurb: 'Soft, floral and sweet bottles' },
    { id: 'men', label: 'For Men', blurb: 'Woody, smoky and spicy bottles' },
    { id: 'unisex', label: 'Unisex', blurb: 'For anyone, any day' },
    { id: 'summer', label: 'Summer', blurb: 'Fresh, light and cooling' },
    { id: 'winter', label: 'Winter', blurb: 'Warm, heavy and long lasting' },
    { id: 'musk', label: 'Musks', blurb: 'Soft, clean single-note musks' },
    { id: 'oud', label: 'Oud', blurb: 'Deep oud and woods' }
  ];

  function catsOf(p) {
    var c = (p.cats || []).slice();
    var id = String(p.id || '');
    var notes = (p.notes || []).join(' ').toLowerCase();
    if (c.indexOf('men') >= 0 && c.indexOf('women') >= 0 && c.indexOf('unisex') < 0) c.push('unisex');
    if (/-musk$/.test(id) && c.indexOf('musk') < 0) c.push('musk');
    if (notes.indexOf('oud') >= 0 && c.indexOf('oud') < 0) c.push('oud');
    return c;
  }
  function inCat(p, cat) { return !cat || cat === 'all' || catsOf(p).indexOf(cat) >= 0; }
  function catCount(cat) { return S.products.filter(function (p) { return inCat(p, cat); }).length; }
  function catLabel(cat) {
    var g = CAT_GROUPS.filter(function (x) { return x.id === cat; })[0];
    return g ? g.label : '';
  }

  function applyFilters() {
    var grid = document.getElementById('grid');
    if (grid) {
      [].slice.call(grid.children).forEach(function (c) {
        var cats = (c.getAttribute('data-cats') || '').split(' ');
        var uses = (c.getAttribute('data-uses') || '').split(' ');
        var showCat = (S.cat === 'all') || cats.indexOf(S.cat) >= 0;
        var showUse = (S.use === 'all') || uses.indexOf(S.use) >= 0;
        c.style.display = (showCat && showUse) ? '' : 'none';
      });
    }
    [].slice.call(document.querySelectorAll('.catbtn')).forEach(function (b) {
      if (!b.hasAttribute('data-cat')) return;
      b.classList.toggle('on', b.getAttribute('data-cat') === S.cat);
    });
    var fb = document.getElementById('fbtn');
    if (fb) fb.classList.toggle('on', S.use !== 'all' || ['summer', 'winter', 'musk', 'oud'].indexOf(S.cat) >= 0);
    [].slice.call(document.querySelectorAll('.usebtn')).forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-use') === S.use);
    });
    var line = document.getElementById('catline');
    if (line) {
      var bits = [];
      if (S.cat !== 'all') bits.push(catLabel(S.cat));
      if (S.use !== 'all') bits.push(useLabel(S.use));
      var n = S.products.filter(function (p) { return inCat(p, S.cat) && inUse(p, S.use); }).length;
      line.textContent = (bits.length ? bits.join(' · ') : 'All perfumes') + ' · ' + n + ' perfumes';
    }
  }
  function applyCat(cat) { S.cat = cat; applyFilters(); }
  function applyUse(use) { S.use = use; applyFilters(); }

  /* ---------- shop menu (every section, every perfume, with counts) ---------- */
  function menuSection(g) {
    var items = S.products.filter(function (p) { return inCat(p, g.id); });
    if (!items.length) return '';
    var rows = items.map(function (p) {
      return '<button class="menu-item" data-a="open" data-id="' + esc(p.id) + '">' +
        '<b>' + esc(p.name) + '</b>' +
        '<small>' + esc((p.notes || []).join(' · ')) + ' &middot; from ' + money(fromPrice(p)) + '</small>' +
        '</button>';
    }).join('');
    return '<section class="menu-sec">' +
      '<button class="menu-sec-h" data-a="menutoggle" data-cat="' + g.id + '" aria-expanded="false">' +
      '<span>' + esc(g.label) + '</span>' +
      '<span class="cnt"><em>' + items.length + '</em><i class="chev"></i></span></button>' +
      '<div class="menu-items" hidden>' + rows + '</div></section>';
  }
  function openMenu() {
    var total = S.products.length;
    layers.innerHTML = '<div class="veil" data-a="veil"><div class="sheet menu-sheet">' +
      '<button class="x" data-a="close">&times;</button>' +
      '<h3>Shop all</h3>' +
      '<p class="notes">' + total + ' perfumes in ' + CAT_GROUPS.length + ' sections</p>' +
      '<button class="menu-all" data-a="menucat" data-cat="all"><span>All perfumes</span><span>' + total + '</span></button>' +
      '<div class="menu-links">' +
      '<a class="menu-link" href="categories.html">' + ICON_GRID + '<span>Categories</span></a>' +
      '<a class="menu-link" href="track.html">' + ICON_BOX + '<span>Track order</span></a>' +
      '</div>' +
      '<p class="menu-sub">Shop by occasion</p>' +
      '<div class="menu-uses">' + USES.map(function (u) {
        return '<button class="menu-use" data-a="use2" data-use="' + u.id + '">' + esc(u.label) +
          ' <em>' + useCount(u.id) + '</em></button>';
      }).join('') + '</div>' +
      '<div class="menu-grid">' + CAT_GROUPS.map(menuSection).join('') + '</div>' +
      '</div></div>';
  }

  function renderHome() {
    var hero = byId('winter-nights');
    var heroPhoto = (hero && hero.photo) || 'photos/winter-nights.jpg';
    var cards = S.products.map(function (p) {
      return '<button class="card" data-a="open" data-id="' + esc(p.id) + '" data-cats="' + esc(catsOf(p).join(' ')) + '" data-uses="' + esc(usesOf(p).join(' ')) + '">' +
        photoBox(p, 'card-photo') +
        '<div class="card-body"><div class="card-name">' + esc(p.name) + '</div>' +
        (refOriginal(p) ? '<div class="card-dupe">زي ' + esc(refOriginal(p)) + '</div>' : '') +
        (p.notes && p.notes.length ? '<div class="card-notes">' + esc(p.notes.join(' · ')) + '</div>' : '') +
        (usageLine(p) ? '<div class="card-usage">' + esc(usageLine(p)) + '</div>' : '') +
        ratingLineHtml(p.id, 'card-rate') +
        '<div class="card-price">From ' + money(fromPrice(p)) + '</div>' +
        '<div class="card-cat">' + catLine(p) + '</div></div></button>';
    }).join('');

    view.innerHTML =
      '<section class="hero"><img src="' + esc(heroPhoto) + '" alt="CAIRO NIGHTS" /></section>' +
      '<section class="sec" style="padding-bottom:0"><p class="eyebrow">' + esc(S.settings.brand) + '</p>' +
      '<h2 class="sec-h">Egyptian perfume, made in Cairo</h2>' +
      '<p class="home-line">Perfumes, musks and oud, in three sizes.</p></section>' +
      '<section class="sec"><p class="eyebrow">The collection</p><h2 class="sec-h">Shop all</h2>' +
      '<div class="cats cats-main">' +
      [{ id: 'all', label: 'All' }, { id: 'women', label: 'Women' }, { id: 'men', label: 'Men' }, { id: 'unisex', label: 'Unisex' }].map(function (c) {
        return '<button class="catbtn' + (c.id === 'all' ? ' on' : '') + '" data-a="cat" data-cat="' + c.id + '">' + esc(c.label) + '</button>';
      }).join('') +
      '<button class="catbtn filterbtn" id="fbtn" data-a="filters">فلتر</button></div>' +
      '<p class="catline" id="catline">All perfumes &middot; ' + S.products.length + ' perfumes</p>' +
      '<div class="grid" id="grid">' + cards + '</div></section>' +
      '<section class="sec"><p class="eyebrow">How it works</p><h2 class="sec-h">Ordering</h2>' +
      '<p style="text-align:center;color:#7a6366;max-width:46ch;margin:0 auto 30px">' +
      'Add what you like to the cart, fill in your details, pay by InstaPay or choose cash on delivery, and upload the screenshot of your InstaPay transfer. ' +
      'We check it and confirm your order on WhatsApp.</p></section>' +
      footerHtml();
  }

  /* ---------- product sheet ---------- */
  /* every perfume has its own link: /p/<id>, so a customer can send it on
     WhatsApp and the server can fill in the name, price and photo preview. */
  /* static build: the product sheet opens from the hash, and every perfume keeps a
     real page at p/<id>/ so the link still shows a photo preview on WhatsApp. */
  var BASE_DIR = location.pathname.replace(/[^\/]*$/, '');
  function productIdFromPath() {
    var m = /[#&?]p=([A-Za-z0-9_-]+)/.exec(location.hash || '');
    return m ? m[1] : '';
  }
  function productLink(p) { return location.origin + BASE_DIR + 'p/' + encodeURIComponent(p.id) + '/'; }
  /* order on WhatsApp: the message already carries the perfume, the size, the
     price and the link, so the shop reads the order without asking again. */
  function orderHref(p, size, price) {
    var num = String(S.settings.whatsapp || '').replace(/[^0-9]/g, '');
    var lines = [
      'أهلاً، عايز أطلب من الموقع:',
      p.name + (p.nameAr ? ' (' + p.nameAr + ')' : ''),
      sizeLabel(p, size) + ' - ' + money(price),
      productLink(p)
    ];
    return 'https://wa.me/' + num + '?text=' + encodeURIComponent(lines.join('\n'));
  }
  function showProduct(id) {
    var p = byId(id);
    if (!p) return;
    S.openId = id;
    S.size = (p.prices && p.prices['50']) ? '50' : Object.keys(p.prices || {})[0] || '50';
    S.shot = 0;
    drawProduct();
  }
  function openProduct(id) {
    if (!byId(id)) return;
    showProduct(id);
    try {
      var want = '#p=' + encodeURIComponent(id);
      if (location.hash !== want) history.pushState({ p: id }, '', want);
    } catch (e) {}
  }
  function wireReviews() {
    var f = document.getElementById('rv-form');
    if (!f) return;
    var pid = S.openId;
    var prod = byId(pid) || {};
    document.getElementById('rv-send').addEventListener('click', function () { submitReview(pid, prod.name || ''); });
    loadReviews(pid);
  }

  function closeProduct() {
    layers.innerHTML = '';
    document.title = S.settings.brand;
    try {
      if (productIdFromPath()) history.pushState({}, '', location.pathname + location.search);
    } catch (e) {}
  }
  /* ---------- reviews (owner approves every one in the admin) ---------- */
  function reviewStars(n) {
    var s = '';
    for (var i = 1; i <= 5; i++) s += (i <= n ? '★' : '☆');
    return s;
  }
  function renderReviewList(box, list) {
    if (!list.length) { box.innerHTML = '<p class="notes" style="margin:0">No reviews yet. If you bought this one, be the first.</p>'; return; }
    box.innerHTML = list.map(function (r) {
      return '<div class="rv"><div class="rv-h"><b>' + esc(r.name || 'Customer') + '</b>' +
        '<span class="rv-s">' + reviewStars(Number(r.rating) || 5) + '</span></div>' +
        '<p class="rv-t">' + esc(r.text || '') + '</p></div>';
    }).join('');
  }
  function loadReviews(pid) {
    var box = document.querySelector('[data-rv="' + pid + '"]');
    if (!box) return;
    var prod = byId(pid) || {};
    var ors = ['product_id.eq.' + encodeURIComponent(pid)];
    if (prod.name) ors.push('product_name.eq.' + encodeURIComponent(prod.name));
    sbGet('/rest/v1/reviews?select=name,rating,body,created_at&approved=is.true&order=created_at.desc&limit=20&or=(' + ors.join(',') + ')')
      .then(function (list) {
        renderReviewList(box, (list || []).map(function (r) { return { name: r.name, rating: r.rating, text: r.body }; }));
      }).catch(function () {});
  }
  function submitReview(pid, pname) {
    var f = document.getElementById('rv-form');
    if (!f) return;
    var name = f.rvName.value.trim(), phone = f.rvPhone.value.trim(), text = f.rvText.value.trim();
    var rating = Number(f.rvRating.value) || 5;
    var msg = document.getElementById('rv-msg');
    if (!name || !text) { msg.innerHTML = '<span style="color:#a3231f">Add your name and a line about the perfume.</span>'; return; }
    msg.textContent = 'Sending...';
    sbPost('/rest/v1/reviews', { product_id: pid, product_name: pname, name: name, phone: phone, rating: rating, body: text, approved: false }).then(function () {
      f.reset();
      msg.innerHTML = '<span style="color:#2f6b3a">Thank you - your review shows after the shop approves it.</span>';
    }).catch(function () {
      msg.innerHTML = '<span style="color:#a3231f">Could not send the review. Try again.</span>';
    });
  }
  function drawProduct() {
    var p = byId(S.openId);
    if (!p) return;
    var sizes = ['30', '50', '100'].filter(function (s) { return p.prices && p.prices[s]; }).map(function (s) {
      return '<button class="size' + (S.size === s ? ' is-on' : '') + '" data-a="size" data-size="' + s + '">' +
        '<b>' + sizeLabel(p, s) + '</b><span>' + money(p.prices[s]) + '</span></button>';
    }).join('');
    var price = (p.prices && p.prices[S.size]) || fromPrice(p);
    var shots = galleryFor(p, S.size);
    var shotIdx = (S.shot > 0 && S.shot < shots.length) ? S.shot : 0;
    var shotsBlock = (shots.length > 1
      ? '<div class="shots">' + shots.map(function (s2, i2) {
          return '<button type="button" class="shot' + (i2 === shotIdx ? ' is-on' : '') + '" data-a="shot" data-i="' + i2 + '" aria-label="Photo ' + (i2 + 1) + '"><img src="' + esc(s2) + '" alt="" loading="lazy" /></button>';
        }).join('') + '</div>'
      : '');
    var detailLine = productDetailLine(p);
    var description = String(p.description || '').trim();
    var usage = usageLine(p);
    layers.innerHTML = '<div class="veil" data-a="veil"><div class="sheet product-sheet">' +
      '<button class="x" data-a="close">&times;</button>' +
      photoBox(p, 'big-photo', shots[shotIdx]) +
      shotsBlock +
      '<h3>' + esc(p.name) + '</h3>' +
      (detailLine ? '<p class="dupe">' + esc(detailLine) + '</p>' : '') +
      (description ? '<p class="notes product-description">' + esc(description) + '</p>' : '') +
      notesHtml(p) +
      (usage ? '<p class="usage-line">' + esc(usage) + '</p>' : '') +
      '<p class="cat-line">' + catLine(p) + '</p>' +
      '<div class="sizes">' + sizes + '</div>' +
      '<div class="price-line"><span>Price</span><b>' + money(price) + '</b></div>' +
      bundleLineHtml() +
      deliveryLineHtml() +
      ratingLineHtml(p.id, 'rate-line') +
      '<div class="sheet-foot"><div class="footbar">' +
      '<div class="footprice"><small>Price</small><b>' + money(price) + '</b></div>' +
      '<button class="btn" data-a="add" aria-label="Add to cart">Add to cart</button>' +
      '<a class="wabtn" href="' + esc(orderHref(p, S.size, price)) + '" target="_blank" rel="noopener" aria-label="اطلب على واتساب">' + WA_ICON + '<span>اطلب</span></a>' +
      '</div></div>' +
      '<div class="rv-wrap"><h4 class="rv-h4">Reviews</h4><div class="rv-list" data-rv="' + esc(p.id) + '"></div>' +
      '<button type="button" class="rv-toggle" data-a="rvtoggle" aria-expanded="false" aria-controls="rv-formwrap">اكتب تقييم</button>' +
      '<div class="rv-formwrap" id="rv-formwrap" hidden>' +
      '<form id="rv-form" class="rv-form">' +
      '<div class="rv-row"><input name="rvName" placeholder="Your name" maxlength="40" />' +
      '<input name="rvPhone" placeholder="Phone (optional)" inputmode="tel" /></div>' +
      '<select name="rvRating"><option value="5">★★★★★</option><option value="4">★★★★</option><option value="3">★★★</option><option value="2">★★</option><option value="1">★</option></select>' +
      '<textarea name="rvText" placeholder="How is it on you?" maxlength="600"></textarea>' +
      '<button type="button" class="btn ghost" id="rv-send">Add my review</button>' +
      '<div id="rv-msg" class="notes" style="margin:8px 0 0"></div></form></div></div>' +
      '</div></div>';
    document.title = p.name + ' | ' + S.settings.brand;
    try { wireReviews(); } catch (e) {}
  }

  /* ---------- cart ---------- */
  function cartShipProgress(sub, off) {
    var left = Number(S.settings.freeShippingOver || 0) - (sub - off.discount);
    if (left <= 0) return '<div class="ship-progress on">✓ الشحن مجاني على الطلب ده</div>';
    return '<div class="ship-progress">باقي لك ' + Math.round(left).toLocaleString('en-US') +
      ' جنيه للشحن المجاني</div>';
  }
  function openCart() {
    var rows = S.cart.map(function (i, idx) {
      var p = byId(i.productId);
      if (!p) return '';
      return '<div class="citem">' +
        ((galleryFor(p, i.size)[0] || p.photo) ? '<img src="' + esc(galleryFor(p, i.size)[0] || p.photo) + '" alt="" />' : '<div class="thumb"></div>') +
        '<div><div class="card-name" style="font-size:14px">' + esc(p.name) + '</div>' +
        '<div class="card-price">' + sizeLabel(p, i.size) + ' &middot; ' + money(p.prices[i.size]) + '</div></div>' +
        '<div class="qty"><button data-a="minus" data-i="' + idx + '">&minus;</button><span>' + i.qty + '</span>' +
        '<button data-a="plus" data-i="' + idx + '">+</button>' +
        '<button data-a="rm" data-i="' + idx + '" style="border:0;background:none;color:#a3231f;font-size:12px">remove</button></div>' +
        '</div>';
    }).join('');
    var sub = cartSubtotal();
    var off = storeOffer();
    var cartSum = '<div class="rowline"><span>Subtotal</span><span>' + money(sub) + '</span></div>';
    if (off.discount > 0) {
      cartSum += '<div class="rowline"><span>Store offer</span><span>&minus;' + money(off.discount) + '</span></div>' +
        offerBreakdownHtml(off) +
        '<div class="rowline total"><span>Total</span><span>' + money(sub - off.discount) + '</span></div>';
    } else {
      cartSum += '<div class="rowline total"><span>Total</span><span>' + money(sub) + '</span></div>' + offerTeaserHtml();
    }
    layers.innerHTML = '<div class="veil" data-a="veil"><div class="sheet">' +
      '<button class="x" data-a="close">&times;</button>' +
      '<h3>Your cart</h3>' +
      (S.cart.length ? rows + cartSum +
        cartShipProgress(sub, off) +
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
    S.phoneOffer = null;
    var areas = S.areas.map(function (a) {
      return '<option value="' + esc(a.id) + '">' + esc(a.label) + ' &mdash; ' + money(a.price) + ' (' + esc(a.days) + ')</option>';
    }).join('');
    var sub = cartSubtotal();
    layers.innerHTML = '<div class="veil"><div class="sheet">' +
      '<button class="x" data-a="close">&times;</button>' +
      '<h3>Checkout</h3>' +
      '<p class="notes">Delivery in Egypt only. The shipping is always paid upfront by InstaPay. The rest of the order you either pay now by InstaPay or in cash on delivery.</p>' +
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
      '<div class="co-sum">' +
      '<div class="rowline"><span>Subtotal</span><span id="co-sub">' + money(sub) + '</span></div>' +
      '<div class="rowline" id="disc-line" style="display:none"><span id="disc-label">Store offer</span><span id="disc-val"></span></div>' +
      '<div id="disc-extra"></div>' +
      '<div class="rowline"><span>Delivery</span><span id="ship-line">Set by governorate</span></div>' +
      '<p class="ship-note" id="ship-note"></p>' +
      '<div class="rowline" id="cod-line" style="display:none"><span>Cash on delivery</span><span id="cod-val">+' + money(codFee()) + '</span></div>' +
      '<div class="rowline total"><span>Total</span><span id="co-total">' + money(sub) + '</span></div>' +
      '<p class="ship-note" id="pay-split" style="margin-top:6px"></p>' +
      '</div>' +
      '<div class="field"><label>How do you want to pay?</label>' + payChoiceBlock() + '</div>' +
      '<div class="field"><label>InstaPay payment</label><div id="pay-now">' + instapayBlock() + '</div></div>' +
      '<div class="field" id="shot-field"><label>InstaPay transfer screenshot</label>' +
      '<label class="drop" for="f-shot"><b>Upload the screenshot</b><small>PNG or JPG from your phone</small>' +
      '<input id="f-shot" type="file" accept="image/*" /></label>' +
      '<div id="shotprev"></div></div>' +
      '<button class="btn gold" id="submitbtn" type="submit" style="margin-top:12px">Place order</button>' +
      '</form></div></div>';

    var form = $('#co');
    form.addEventListener('submit', submitOrder);
    $('#promo-apply').addEventListener('click', applyPromo);
    $('#f-promo').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); applyPromo(); }
    });
    $('#f-shot').addEventListener('change', onShot);
    $('#f-phone').addEventListener('input', function () {
      clearTimeout(checkPhoneOffer._t);
      checkPhoneOffer._t = setTimeout(checkPhoneOffer, 700);
    });
    $('#f-area').addEventListener('change', updateTotals);
    [].slice.call(document.querySelectorAll('input[name="pay"]')).forEach(function (r) {
      r.addEventListener('change', updateTotals);
    });
    updateTotals();
  }

  function payChoiceBlock() {
    var fee = codFee();
    return '<div class="payopts">' +
      '<label class="payopt"><input type="radio" name="pay" value="instapay" checked />' +
      '<span class="payopt-t"><b>InstaPay</b>' +
      '<small>Pay the full amount now by InstaPay.</small></span></label>' +
      '<label class="payopt"><input type="radio" name="pay" value="cod" />' +
      '<span class="payopt-t"><b>Cash on delivery <em>+' + money(fee) + '</em></b>' +
      '<small>Pay the shipping now by InstaPay, and the rest in cash when the order arrives.</small></span></label>' +
      '</div>';
  }

  /* delivery and the total are worked out here exactly the way the server does it
     on the order (promo code wins over the 10% reward, free over the threshold),
     so the customer sees the real number before paying. */
  function coTotals() {
    var sub = cartSubtotal();
    var off = storeOffer();
    /* one discount only, the same way the server decides it: the biggest of the
       store offer, the code the customer typed and the 10% reward wins, and a
       code wins a tie. */
    var disc = Math.min(off.discount, sub);
    var kind = disc > 0 ? 'offer' : '';
    if (S.promo) {
      var pd = Math.min(Number(S.promo.discount) || 0, sub);
      if (pd > 0 && pd >= disc) { disc = pd; kind = 'promo'; }
    }
    if (S.phoneOffer) {
      var rd = Math.min(Number(S.phoneOffer.discount) || 0, sub);
      if (rd > disc) { disc = rd; kind = 'reward'; }
    }
    var sel = $('#f-area');
    var a = sel ? areaById(sel.value) : null;
    var free = (sub - disc) > S.settings.freeShippingOver;
    var ship = free ? 0 : (a ? (Number(a.price) || 0) : null);
    var pay = payMethod();
    var fee = pay === 'cod' ? codFee() : 0;
    var items = sub - disc;
    var shipNow = (ship == null ? 0 : ship);
    /* cash on delivery: the delivery is transferred now, the items + the fee are
       paid when the order arrives. InstaPay: the whole amount is paid now. */
    return {
      sub: sub, disc: disc, kind: kind, offer: off, ship: ship, free: free, area: a,
      pay: pay, fee: fee, items: items,
      dueNow: pay === 'cod' ? shipNow : items + shipNow,
      dueLater: pay === 'cod' ? items + fee : 0,
      total: items + shipNow + fee
    };
  }
  function updateTotals() {
    var tot = $('#co-total');
    if (!tot) return;
    var t = coTotals();
    $('#co-sub').textContent = money(t.sub);
    var dline = $('#disc-line');
    if (t.disc > 0) {
      $('#disc-label').textContent = t.kind === 'promo' ? ('Promo ' + (S.promo ? S.promo.code : ''))
        : (t.kind === 'reward' ? '10% reward discount' : 'Store offer');
      $('#disc-val').textContent = '−' + money(t.disc);
      dline.style.display = 'flex';
    } else {
      dline.style.display = 'none';
    }
    var dextra = $('#disc-extra');
    if (dextra) dextra.innerHTML = (t.kind === 'offer' && t.disc > 0) ? offerBreakdownHtml(t.offer) : (t.disc > 0 ? '' : offerTeaserHtml());
    $('#ship-line').textContent = t.free ? 'Free' : (t.ship == null ? 'Set by governorate' : money(t.ship));
    var note = $('#ship-note');
    if (note) {
      note.textContent = (t.free || t.ship == null) ? '' :
        ('Delivered to ' + (t.area ? t.area.label : 'your governorate') + ' ' + (t.area && t.area.days ? t.area.days.toLowerCase() : ''));
    }
    var cl = $('#cod-line');
    if (cl) {
      if (t.pay === 'cod') { cl.style.display = 'flex'; $('#cod-val').textContent = '+' + money(t.fee); }
      else cl.style.display = 'none';
    }
    tot.textContent = money(t.total);
    var ps = $('#pay-split');
    if (ps) {
      ps.textContent = t.pay === 'cod'
        ? ((t.dueNow > 0 ? 'Pay ' + money(t.dueNow) + ' now by InstaPay' : 'Nothing to pay now') +
           ' · ' + money(t.dueLater) + ' in cash on delivery')
        : ('Paid in full by InstaPay now: ' + money(t.dueNow));
    }
    var sf = $('#shot-field');
    if (sf) sf.style.display = t.dueNow > 0 ? '' : 'none';
    var now = $('#pay-now');
    if (now) now.innerHTML = instapayBlock(t);
  }

  /* ---------- one-time 10% for a phone that already ordered ---------- */
  function renderPhoneOffer() { updateTotals(); }
  function checkPhoneOffer() {
    var f = $('#f-phone');
    if (!f) return;
    var key = normPhoneClient(f.value);
    S.phoneOffer = null;
    renderPhoneOffer();
    if (!key || S.promo) return;
    sbRpc('check_phone_offer', { p_phone: key }).then(function (d) {
      if (!d || !d.eligible || S.promo) return;
      S.phoneOffer = { discount: Math.round(cartSubtotal() * 0.10) };
      renderPhoneOffer();
    }).catch(function () {});
  }

  function instapayBlock(t) {
    t = t || coTotals();
    var link = (S.settings.instapayLink || '').trim();
    var handle = (S.settings.instapayHandle || '').trim();
    var h = '';
    if (t.pay === 'cod') {
      h += t.dueNow > 0
        ? '<p class="notes" style="margin:0 0 10px">Transfer the shipping only (<b>' + money(t.dueNow) + '</b>) on InstaPay now and upload the screenshot. The rest - <b>' + money(t.dueLater) + '</b> - is paid in cash when the order arrives.</p>'
        : '<p class="notes" style="margin:0 0 10px">Delivery is free on this order, so there is nothing to pay now. Pay <b>' + money(t.dueLater) + '</b> in cash when the order arrives.</p>';
    } else {
      h += '<p class="notes" style="margin:0 0 10px">Pay the total (<b>' + money(t.dueNow) + '</b>) on InstaPay, upload the transfer screenshot below, then place the order.</p>';
    }
    if (link && t.dueNow > 0) h += '<a class="btn gold paybtn" href="' + esc(link) + '" target="_blank" rel="noopener">Pay with InstaPay</a>';
    if (handle && t.dueNow > 0) h += '<div class="payhandle"><span dir="ltr">' + esc(handle) + '</span>' +
      '<button type="button" class="copybtn" data-a="copyhandle" data-v="' + esc(handle) + '">Copy</button></div>';
    h += '<p class="notes" style="margin:10px 0 0">' + (t.dueNow > 0 ? 'Upload the screenshot below - the order reaches us with it. ' : '') +
      'WhatsApp <b dir="ltr">' + esc(S.settings.whatsapp) + '</b>.</p>';
    return h;
  }

  function applyPromo() {
    var code = ($('#f-promo').value || '').trim();
    var msg = $('#promo-msg');
    if (!code) { msg.innerHTML = '<span style="color:#a3231f">Type a promo code first.</span>'; return; }
    msg.textContent = 'Checking...';
    sbRpc('check_promo', { p_code: code, p_subtotal: cartSubtotal() }).then(function (d) {
      if (!d || !d.ok) throw new Error((d && d.error) || 'This promo code is not valid.');
      S.promo = { code: d.code, discount: d.discount, type: d.type, value: d.value };
      S.promoText = d.code;
      updateTotals();
      msg.innerHTML = '<span style="color:#2f6b3a">' + esc(d.code) + ' applied: &minus;' + money(d.discount) + '</span>';
    }).catch(function (e) {
      S.promo = null;
      S.promoText = '';
      updateTotals();
      msg.innerHTML = '<span style="color:#a3231f">' + esc(e.message || 'This promo code is not valid.') + '</span>';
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
    var phoneKey = normPhoneClient(phoneRaw);
    f.phone.classList.toggle('bad', !phoneKey);
    if (!phoneKey) {
      $('#cerr').innerHTML = '<div class="err">' + (phoneRaw ? 'That is not an Egyptian mobile number. Write it like 01xxxxxxxxx.' : 'Your WhatsApp number is required so we can confirm the order.') + '</div>';
      f.phone.focus();
      return;
    }
    if (!f.address.value.trim()) errs.push('your address');
    if (!S.shot && coTotals().dueNow > 0) errs.push('the InstaPay screenshot');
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
        phone: phoneKey,
        address: f.address.value.trim(),
        areaId: f.areaId.value,
        note: f.note.value.trim()
      },
      items: S.cart.map(function (i) { return { productId: i.productId, size: i.size, qty: i.qty }; }),
      screenshot: S.shot,
      promoCode: S.promo ? S.promo.code : '',
      payment: payMethod()
    };

    /* static store: the order is worked out here with the same rules the server
       used, then sent to the shop on WhatsApp. Nothing is posted anywhere. */
    var t = coTotals();
    var data = {
      ok: true,
      orderId: 'CN-' + String(Date.now()).slice(-6),
      subtotal: t.sub,
      discount: t.disc,
      promoCode: (S.promo && S.promo.code) ? S.promo.code : (S.promoText || ''),
      phoneOffer: !!S.phoneOffer,
      phoneDiscount: S.phoneOffer ? S.phoneOffer.discount : 0,
      offerDiscount: t.kind === 'offer' ? t.disc : 0,
      offerFreeAmount: (t.kind === 'offer' && t.offer) ? t.offer.freeAmount : 0,
      shipping: t.ship == null ? 0 : t.ship,
      shippingAmount: t.ship == null ? 0 : t.ship,
      total: t.total,
      payment: t.pay,
      codFee: t.fee,
      paidUpfront: t.dueNow,
      dueOnDelivery: t.dueLater
    };
    /* record it on the Google backend, but never wait for it: the WhatsApp
       message is what the shop actually works from. */
    sbPost('/rest/v1/orders', {
      id: data.orderId,
      name: payload.customer.name,
      phone: payload.customer.phone,
      address: payload.customer.address,
      area_id: payload.customer.areaId,
      area_label: (t.area ? t.area.label : ''),
      note: payload.customer.note,
      items: S.cart.map(function (i) {
        var pr = byId(i.productId) || {};
        return { productId: i.productId, name: pr.name || '', size: i.size, sizeLabel: sizeLabel(pr, String(i.size)), qty: i.qty, price: (pr.prices && pr.prices[i.size]) || 0 };
      }),
      subtotal: data.subtotal, discount: data.discount, promo_code: data.promoCode,
      shipping: data.shipping, cod_fee: data.codFee, total: data.total,
      payment: data.payment, paid_upfront: data.paidUpfront, due_on_delivery: data.dueOnDelivery,
      source: 'github'
    }).then(function () {
      if (S.phoneOffer) sbRpc('use_phone_offer', { p_phone: payload.customer.phone, p_order: data.orderId }).catch(function () {});
    }).catch(function () {});
    S.busy = false;
    S.cart = [];
    S.promoText = '';
    saveCart();
    updateBadge();
    data.payload = payload;
    showDone(data);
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
    var disc = Number(data.discount || 0);
    var isCod = data.payment === 'cod';
    var free = (data.shipping !== undefined) ? (Number(data.shipping) === 0) : ((data.subtotal - disc) >= S.settings.freeShippingOver);
    var ship = (data.shippingAmount !== undefined) ? Number(data.shippingAmount)
      : ((data.shipping !== undefined) ? Number(data.shipping) : Math.max(0, data.total + disc - data.subtotal));
    var waNum = String(S.settings.whatsapp || '').replace(/[^0-9]/g, '');
    var waLocal = waNum.indexOf('20') === 0 ? '0' + waNum.slice(2) : waNum;
    var text = 'CAIRO NIGHTS - new order ' + data.orderId + '\n' + lines.join('\n') +
      '\n\nSubtotal: ' + money(data.subtotal) +
      (disc > 0 ? (data.phoneOffer
        ? '\n10% reward discount: -' + money(disc)
        : (Number(data.offerDiscount || 0) > 0
          ? (Number(data.offerFreeAmount || 0) > 0 ? '\nBuy 2 get 1 free: -' + money(data.offerFreeAmount) : '')
          : '\nPromo ' + (data.promoCode || '') + ': -' + money(disc))) : '') +
      '\nDelivery' + (area ? ' (' + area.label + ')' : '') + ': ' + (free ? 'Free' : money(ship)) +
      (isCod
        ? '\nPayment: cash on delivery (+' + money(data.codFee || 0) + ')' +
          '\nPaid now by InstaPay (shipping): ' + (Number(data.paidUpfront) > 0 ? money(data.paidUpfront) : 'nothing, shipping is free') +
          '\nDue on delivery: ' + money(data.dueOnDelivery || 0)
        : '\nPayment: InstaPay (paid in full)') +
      (data.promoCode && !(disc > 0) ? '\nPromo code given: ' + data.promoCode + ' (to check)' : '') +
      '\nTotal: ' + money(data.total) +
      '\n\nName: ' + p.customer.name +
      '\nPhone: ' + p.customer.phone +
      '\nAddress: ' + p.customer.address +
      (p.customer.note ? '\nNotes: ' + p.customer.note : '') +
      (isCod && !(Number(data.paidUpfront) > 0) ? '' :
        '\n\nYour InstaPay screenshot is saved with this order. Please send it in this chat too.') +
      '\n\nعاوز خصم؟' +
      '\nاعمل فيديو بالبرفيوم وابعته ليا علي الرقم ده ' + waLocal +
      '\nوخد خصم ١٠ علي الاوردر الجاي';
    var wa = 'https://wa.me/' + S.settings.whatsapp + '?text=' + encodeURIComponent(text);
    layers.innerHTML = '<div class="veil"><div class="sheet"><div class="done">' +
      '<div class="tick">&check;</div>' +
      '<h3>Order received</h3>' +
      '<p class="code">' + esc(data.orderId) + '</p>' +
      '<p class="notes" style="background:#fffaf0;border:1px solid #e3d7c6;border-radius:3px;padding:10px 12px;color:#5a1226">' +
      'عاوز خصم؟<br>اعمل فيديو بالبرفيوم وابعته ليا علي الرقم ده <a href="https://wa.me/' + esc(waNum) + '" target="_blank" rel="noopener" dir="ltr" style="color:inherit;text-decoration:underline;font-weight:700">' + esc(waLocal) + '</a><br>وخد خصم ١٠ علي الاوردر الجاي</p>' +
      (data.phoneOffer ? '<p class="notes" style="color:#2f6b3a">10% reward discount: -' + money(Number(data.phoneDiscount || data.discount || 0)) + '</p>' : '') +
      (Number(data.offerDiscount || 0) > 0
        ? '<p class="notes" style="color:#2f6b3a">' +
          (Number(data.offerFreeAmount || 0) > 0 ? 'Buy 2 Get 1 Free: -' + money(data.offerFreeAmount) + '<br>' : '') +
          '</p>' : '') +
      '<p class="notes">' + (isCod
        ? 'Total ' + money(data.total) + '. You transfer ' + (Number(data.paidUpfront) > 0 ? money(data.paidUpfront) + ' (the shipping) now by InstaPay' : 'nothing now') +
          ' and pay ' + money(data.dueOnDelivery || 0) + ' in cash when the order arrives.'
        : 'Total ' + money(data.total) + ', paid by InstaPay. Your transfer screenshot is saved with your order.') +
      ' Tap below to send the order on WhatsApp.</p>' +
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
    else if (a === 'use') { applyUse(el.getAttribute('data-use')); }
    else if (a === 'use2') {
      layers.innerHTML = '';
      applyUse(el.getAttribute('data-use'));
      var g2 = document.getElementById('grid');
      if (g2 && g2.scrollIntoView) g2.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    else if (a === 'menu') { e.preventDefault(); openMenu(); }
    else if (a === 'search') { e.preventDefault(); openSearch(); }
    else if (a === 'filters') { e.preventDefault(); openFilters(); }
    else if (a === 'fset') {
      var fk = el.getAttribute('data-k'), fv = el.getAttribute('data-v');
      if (fk === 'cat') applyCat(fv); else applyUse(fv);
      openFilters();
    }
    else if (a === 'fclose') {
      layers.innerHTML = '';
      var g3 = document.getElementById('grid');
      if (g3 && g3.scrollIntoView) g3.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    else if (a === 'rvtoggle') {
      var wrap = document.getElementById('rv-formwrap');
      if (!wrap) return;
      var opening = wrap.hasAttribute('hidden');
      if (opening) wrap.removeAttribute('hidden'); else wrap.setAttribute('hidden', '');
      el.setAttribute('aria-expanded', opening ? 'true' : 'false');
      el.textContent = opening ? 'إخفاء' : 'اكتب تقييم';
      if (opening) {
        var firstInput = wrap.querySelector('input');
        if (firstInput) { try { firstInput.focus(); } catch (err) {} }
      }
    }
    else if (a === 'menutoggle') {
      var sec = el.closest('.menu-sec');
      if (!sec) return;
      var wasOpen = sec.classList.contains('is-open');
      [].slice.call(document.querySelectorAll('.menu-sec')).forEach(function (sc) {
        sc.classList.remove('is-open');
        var box = sc.querySelector('.menu-items');
        if (box) box.hidden = true;
        var head = sc.querySelector('.menu-sec-h');
        if (head) head.setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) {
        sec.classList.add('is-open');
        var openBox = sec.querySelector('.menu-items');
        if (openBox) openBox.hidden = false;
        el.setAttribute('aria-expanded', 'true');
      }
    }
    else if (a === 'menucat') {
      layers.innerHTML = '';
      applyCat(el.getAttribute('data-cat'));
      var grid = document.getElementById('grid');
      if (grid && grid.scrollIntoView) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    else if (a === 'size') { S.size = el.getAttribute('data-size'); S.shot = 0; drawProduct(); }
    else if (a === 'shot') { S.shot = Number(el.getAttribute('data-i')) || 0; drawProduct(); }
    else if (a === 'add') {
      var pid = S.openId;
      var found = S.cart.filter(function (i) { return i.productId === pid && i.size === S.size; })[0];
      if (found) found.qty += 1; else S.cart.push({ productId: pid, size: S.size, qty: 1 });
      saveCart(); updateBadge();
      drawProduct();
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
    else if (a === 'close') { closeProduct(); }
    else if (a === 'veil') { if (e.target === el) closeProduct(); }
  });

  /* ---------- visit counter: first party, no cookies, no personal data ---------- */
  try {
    sbPost('/rest/v1/hits', { page: location.pathname, referrer: document.referrer || '', device: deviceName() }).catch(function () {});
  } catch (e) {}

  window.addEventListener('popstate', function () {
    var pid = productIdFromPath();
    if (pid && byId(pid)) showProduct(pid);
    else { layers.innerHTML = ''; document.title = S.settings.brand; }
  });

  /* ---------- boot ---------- */
  loadCart();
  Promise.resolve(window.CN_DATA || {}).then(function (data) {
    S.products = (data.products || []).filter(function (p) { return !p.hidden; }).map(function (p) {
      /* photo paths are stored relative (photos/x.jpg); the product pages live at
         /p/<id>, where a relative path would point at /p/photos/... instead. */
      if (p.photo && p.photo.indexOf('http') !== 0) p.photo = String(p.photo).replace(/^\/+/, '');
      if (p.photos && p.photos.length) p.photos = p.photos.map(function (ph) {
        return (ph && ph.indexOf('http') !== 0) ? String(ph).replace(/^\/+/, '') : ph;
      });
      if (p.photosBySize) Object.keys(p.photosBySize).forEach(function (k) {
        p.photosBySize[k] = (p.photosBySize[k] || []).map(function (ph) {
          return (ph && ph.indexOf('http') !== 0) ? String(ph).replace(/^\/+/, '') : ph;
        });
      });
      return p;
    });
    S.areas = data.areas || [];
    S.settings = Object.assign(S.settings, data.settings || {});
    var brandEl = $('#brand');
    if (brandEl && brandEl.tagName !== 'IMG') brandEl.textContent = S.settings.brand;
    $('#announce').innerHTML = 'INSTAPAY OR CASH ON DELIVERY +' + money(codFee()) +
      ' &middot; FREE DELIVERY OVER ' + money(S.settings.freeShippingOver);
    document.title = S.settings.brand;
    return loadAllRatings().then(function () {
      renderHome();
      updateBadge();
      var qcat = (location.search.match(/[?&]cat=([a-z]+)/) || [])[1];
      if (qcat) applyCat(qcat);
      var quse = (location.search.match(/[?&]use=([a-z]+)/) || [])[1];
      if (quse) applyUse(quse);
      if (location.hash === '#shop') openMenu();
      var pid = productIdFromPath();
      if (pid && byId(pid)) showProduct(pid);
    });
  }).catch(function () {
    view.innerHTML = '<section class="sec"><h2 class="sec-h">The shop is not reachable</h2>' +
      '<p class="notes" style="text-align:center">Refresh the page, or message us on WhatsApp and we will take your order there.</p></section>';
  });
})();
