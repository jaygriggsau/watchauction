/* ChronoÉlan storefront logic — filtering, sorting, cart. Vanilla JS, no build step. */
(function () {
  'use strict';

  var PRODUCTS = (window.PRODUCTS || []).filter(function (p) { return p.price != null; });
  var CART_KEY = 'chronoelan.cart.v1';

  // --- state ---
  var state = {
    query: '',
    collection: 'All',
    sort: 'featured',
    cart: loadCart()
  };

  // --- helpers ---
  function euro(n) { return '€' + n.toFixed(2); }
  function byId(id) { return document.getElementById(id); }
  function loadCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY)) || {}; }
    catch (e) { return {}; }
  }
  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(state.cart)); } catch (e) {}
  }
  function productById(id) {
    for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].id === id) return PRODUCTS[i];
    return null;
  }

  // Watch illustration — deterministic accent per reference so cards feel distinct.
  function watchSVG(ref) {
    var hue = 0;
    for (var i = 0; i < ref.length; i++) hue = (hue * 31 + ref.charCodeAt(i)) % 360;
    var dial = 'hsl(' + hue + ',26%,90%)';
    var ring = 'hsl(' + hue + ',22%,42%)';
    return '' +
      '<svg viewBox="0 0 120 120" aria-hidden="true">' +
        '<defs><linearGradient id="g' + hue + '" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0" stop-color="' + dial + '"/><stop offset="1" stop-color="#fff"/>' +
        '</linearGradient></defs>' +
        '<rect x="49" y="6" width="22" height="24" rx="5" fill="' + ring + '" opacity=".55"/>' +
        '<rect x="49" y="90" width="22" height="24" rx="5" fill="' + ring + '" opacity=".55"/>' +
        '<circle cx="60" cy="60" r="38" fill="' + ring + '"/>' +
        '<circle cx="60" cy="60" r="33" fill="url(#g' + hue + ')"/>' +
        '<circle cx="60" cy="60" r="33" fill="none" stroke="rgba(0,0,0,.08)"/>' +
        '<g stroke="' + ring + '" stroke-width="1.6" stroke-linecap="round">' +
          '<line x1="60" y1="30" x2="60" y2="36"/><line x1="60" y1="84" x2="60" y2="90"/>' +
          '<line x1="30" y1="60" x2="36" y2="60"/><line x1="84" y1="60" x2="90" y2="60"/>' +
        '</g>' +
        '<line x1="60" y1="60" x2="60" y2="40" stroke="#1c1712" stroke-width="2.4" stroke-linecap="round"/>' +
        '<line x1="60" y1="60" x2="76" y2="66" stroke="#1c1712" stroke-width="2.4" stroke-linecap="round"/>' +
        '<line x1="60" y1="60" x2="50" y2="74" stroke="' + ring + '" stroke-width="1.4" stroke-linecap="round"/>' +
        '<circle cx="60" cy="60" r="2.6" fill="#1c1712"/>' +
      '</svg>';
  }

  // --- filtering & sorting ---
  function collections() {
    var counts = {};
    PRODUCTS.forEach(function (p) { counts[p.collection] = (counts[p.collection] || 0) + 1; });
    return Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
  }

  function currentList() {
    var q = state.query.trim().toLowerCase();
    var list = PRODUCTS.filter(function (p) {
      if (state.collection !== 'All' && p.collection !== state.collection) return false;
      if (q) {
        var hay = (p.reference + ' ' + p.model + ' ' + p.collection).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
    switch (state.sort) {
      case 'price-asc': list.sort(function (a, b) { return a.price - b.price; }); break;
      case 'price-desc': list.sort(function (a, b) { return b.price - a.price; }); break;
      case 'stock-desc': list.sort(function (a, b) { return b.stock - a.stock; }); break;
      case 'ref-asc': list.sort(function (a, b) { return a.reference < b.reference ? -1 : 1; }); break;
      default: break; // featured = source order
    }
    return list;
  }

  // --- rendering ---
  function renderHeroStats() {
    var total = PRODUCTS.length;
    var units = PRODUCTS.reduce(function (s, p) { return s + p.stock; }, 0);
    var cols = collections().length;
    byId('heroStats').innerHTML =
      stat(total, 'References') + stat(units, 'In stock') + stat(cols, 'Collections');
  }
  function stat(n, label) { return '<div><dt>' + n + '</dt><dd>' + label + '</dd></div>'; }

  function renderChips() {
    var cols = ['All'].concat(collections());
    byId('chips').innerHTML = cols.map(function (c) {
      return '<button class="chip' + (c === state.collection ? ' active' : '') +
        '" data-col="' + c + '">' + c + '</button>';
    }).join('');
  }

  function cardHTML(p) {
    var inCart = state.cart[p.id];
    var low = p.stock <= 2;
    var stockTag = '<span class="stock-tag ' + (low ? 'stock-low' : 'stock-ok') + '">' +
      (low ? 'Only ' + p.stock + ' left' : 'In stock') + '</span>';
    return '' +
      '<article class="card">' +
        '<div class="card-media">' + watchSVG(p.reference) +
          '<span class="badge">' + p.collection + '</span>' + stockTag +
        '</div>' +
        '<div class="card-body">' +
          '<span class="card-collection">CITIZEN</span>' +
          '<h3 class="card-model">' + escapeHTML(p.model) + '</h3>' +
          '<span class="card-ref">Ref. ' + p.reference + '</span>' +
          '<div class="card-foot">' +
            '<span class="price">' + euro(p.price) + '</span>' +
            '<button class="add-btn' + (inCart ? ' added' : '') + '" data-add="' + p.id + '">' +
              (inCart ? 'In cart ✓' : 'Add') + '</button>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function renderGrid() {
    var list = currentList();
    byId('grid').innerHTML = list.map(cardHTML).join('');
    byId('emptyState').hidden = list.length !== 0;
    byId('resultCount').textContent = list.length + ' of ' + PRODUCTS.length + ' timepieces';
  }

  function escapeHTML(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  // --- cart ---
  function cartCount() {
    return Object.keys(state.cart).reduce(function (s, id) { return s + state.cart[id]; }, 0);
  }
  function cartTotal() {
    return Object.keys(state.cart).reduce(function (s, id) {
      var p = productById(id);
      return p ? s + p.price * state.cart[id] : s;
    }, 0);
  }
  function updateCartBadge() {
    var n = cartCount();
    var el = byId('cartCount');
    el.textContent = n;
    el.classList.toggle('show', n > 0);
  }
  function addToCart(id) {
    var p = productById(id);
    if (!p) return;
    var q = state.cart[id] || 0;
    if (q >= p.stock) return; // respect stock
    state.cart[id] = q + 1;
    saveCart();
    updateCartBadge();
    renderGrid();
    renderCart();
  }
  function setQty(id, q) {
    var p = productById(id);
    if (q <= 0) { delete state.cart[id]; }
    else if (p && q > p.stock) { state.cart[id] = p.stock; }
    else { state.cart[id] = q; }
    saveCart();
    updateCartBadge();
    renderGrid();
    renderCart();
  }
  function renderCart() {
    var ids = Object.keys(state.cart);
    var body = byId('cartItems');
    if (!ids.length) {
      body.innerHTML = '<p class="cart-empty">Your cart is empty.<br>Add a timepiece to begin.</p>';
    } else {
      body.innerHTML = ids.map(function (id) {
        var p = productById(id); if (!p) return '';
        var q = state.cart[id];
        return '' +
          '<div class="cart-line">' +
            '<div class="cart-thumb">' + watchSVG(p.reference) + '</div>' +
            '<div class="cart-line-info">' +
              '<h4>' + escapeHTML(p.model) + '</h4>' +
              '<span class="ref">Ref. ' + p.reference + '</span>' +
              '<div class="qty">' +
                '<button data-dec="' + id + '" aria-label="Decrease">−</button>' +
                '<span>' + q + '</span>' +
                '<button data-inc="' + id + '" aria-label="Increase">+</button>' +
              '</div>' +
            '</div>' +
            '<div>' +
              '<div class="cart-line-price">' + euro(p.price * q) + '</div>' +
              '<button class="cart-remove" data-rm="' + id + '">Remove</button>' +
            '</div>' +
          '</div>';
      }).join('');
    }
    byId('cartTotal').textContent = euro(cartTotal());
    byId('checkoutBtn').disabled = !ids.length;
  }
  function openCart() {
    byId('drawer').classList.add('open');
    byId('drawer').setAttribute('aria-hidden', 'false');
    byId('scrim').hidden = false;
    byId('checkoutNote').hidden = true;
  }
  function closeCart() {
    byId('drawer').classList.remove('open');
    byId('drawer').setAttribute('aria-hidden', 'true');
    byId('scrim').hidden = true;
  }

  // --- events ---
  function wire() {
    byId('searchInput').addEventListener('input', function (e) {
      state.query = e.target.value; renderGrid();
    });
    byId('sortSelect').addEventListener('change', function (e) {
      state.sort = e.target.value; renderGrid();
    });
    byId('chips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-col]'); if (!b) return;
      state.collection = b.getAttribute('data-col');
      renderChips(); renderGrid();
    });
    byId('grid').addEventListener('click', function (e) {
      var b = e.target.closest('[data-add]'); if (!b) return;
      addToCart(b.getAttribute('data-add'));
    });
    byId('cartItems').addEventListener('click', function (e) {
      var t = e.target;
      if (t.dataset.inc) setQty(t.dataset.inc, (state.cart[t.dataset.inc] || 0) + 1);
      else if (t.dataset.dec) setQty(t.dataset.dec, (state.cart[t.dataset.dec] || 0) - 1);
      else if (t.dataset.rm) setQty(t.dataset.rm, 0);
    });
    byId('cartBtn').addEventListener('click', openCart);
    byId('closeCart').addEventListener('click', closeCart);
    byId('scrim').addEventListener('click', closeCart);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCart(); });
    byId('checkoutBtn').addEventListener('click', function () {
      if (!cartCount()) return;
      state.cart = {}; saveCart(); updateCartBadge(); renderGrid(); renderCart();
      byId('checkoutNote').hidden = false;
    });
  }

  // --- init ---
  function init() {
    if (!PRODUCTS.length) {
      byId('grid').innerHTML = '<p class="empty">Catalogue unavailable.</p>';
      return;
    }
    renderHeroStats();
    renderChips();
    renderGrid();
    renderCart();
    updateCartBadge();
    wire();
  }
  document.addEventListener('DOMContentLoaded', init);
})();
