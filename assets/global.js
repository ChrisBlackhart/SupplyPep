/* SupplyPep Lab — global behaviors (no dependencies) */
(function () {
  'use strict';

  var liveRegion = null;
  function announce(msg) {
    liveRegion = liveRegion || document.getElementById('LiveRegion');
    if (liveRegion) {
      liveRegion.textContent = '';
      window.setTimeout(function () { liveRegion.textContent = msg; }, 50);
    }
  }
  window.themeAnnounce = announce;

  function formatMoney(cents) {
    return '$' + (cents / 100).toFixed(2);
  }
  window.themeFormatMoney = formatMoney;

  /* ---------- Sticky header shadow ---------- */
  var headerWrap = document.querySelector('.header-wrapper');
  if (headerWrap && headerWrap.classList.contains('is-sticky')) {
    var onScroll = function () {
      headerWrap.classList.toggle('is-scrolled', window.scrollY > 4);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Drawers ---------- */
  var openDrawer = null;
  var lastTrigger = null;

  function getFocusable(el) {
    return Array.prototype.slice.call(
      el.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter(function (n) { return n.offsetParent !== null; });
  }

  function trapFocus(e) {
    if (!openDrawer || e.key !== 'Tab') return;
    var focusable = getFocusable(openDrawer);
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  window.themeOpenDrawer = function (id, trigger) {
    var drawer = document.getElementById(id);
    if (!drawer) return;
    if (openDrawer && openDrawer !== drawer) window.themeCloseDrawer();
    lastTrigger = trigger || document.activeElement;
    drawer.classList.add('is-open');
    drawer.removeAttribute('hidden');
    openDrawer = drawer;
    document.body.style.overflow = 'hidden';
    var focusable = getFocusable(drawer);
    if (focusable.length) focusable[0].focus();
    document.addEventListener('keydown', trapFocus);
  };

  window.themeCloseDrawer = function () {
    if (!openDrawer) return;
    openDrawer.classList.remove('is-open');
    var d = openDrawer;
    window.setTimeout(function () { if (!d.classList.contains('is-open')) d.setAttribute('hidden', ''); }, 260);
    openDrawer = null;
    document.body.style.overflow = '';
    document.removeEventListener('keydown', trapFocus);
    if (lastTrigger && lastTrigger.focus) lastTrigger.focus();
  };

  document.addEventListener('click', function (e) {
    var opener = e.target.closest('[data-drawer-open]');
    if (opener) {
      e.preventDefault();
      window.themeOpenDrawer(opener.getAttribute('data-drawer-open'), opener);
      return;
    }
    if (e.target.closest('[data-drawer-close]') || e.target.classList.contains('drawer__overlay')) {
      e.preventDefault();
      window.themeCloseDrawer();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openDrawer) window.themeCloseDrawer();
  });

  /* ---------- Desktop dropdown menus ---------- */
  document.querySelectorAll('.header__dropdown > summary, .header__dropdown > button').forEach(function (toggle) {
    var wrap = toggle.parentElement;
    document.addEventListener('click', function (e) {
      if (wrap.hasAttribute('open') && !wrap.contains(e.target)) wrap.removeAttribute('open');
    });
    wrap.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { wrap.removeAttribute('open'); toggle.focus(); }
    });
  });

  /* ---------- Quantity selectors ---------- */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-qty-change]');
    if (!btn) return;
    var wrap = btn.closest('.qty');
    var input = wrap && wrap.querySelector('input');
    if (!input) return;
    var step = parseInt(btn.getAttribute('data-qty-change'), 10);
    var min = parseInt(input.min || '0', 10);
    var value = Math.max(min, (parseInt(input.value, 10) || 0) + step);
    input.value = value;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });

  /* ---------- Cart ---------- */
  function refreshCartSections() {
    return fetch(window.location.pathname + '?sections=cart-drawer')
      .then(function (r) { return r.json(); })
      .then(function (sections) {
        var html = sections['cart-drawer'];
        if (!html) return;
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var newDrawerInner = doc.querySelector('#CartDrawer .drawer__panel');
        var drawer = document.querySelector('#CartDrawer .drawer__panel');
        if (drawer && newDrawerInner) drawer.innerHTML = newDrawerInner.innerHTML;
        var newCount = doc.querySelector('[data-cart-count]');
        document.querySelectorAll('[data-cart-count]').forEach(function (el) {
          if (newCount) {
            el.textContent = newCount.textContent;
            el.toggleAttribute('hidden', newCount.textContent.trim() === '0');
          }
        });
      });
  }
  window.themeRefreshCart = refreshCartSections;

  window.themeAddToCart = function (items, opts) {
    opts = opts || {};
    return fetch(window.themeRoutes.cart_add_url + '.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ items: items })
    }).then(function (r) {
      if (!r.ok) return r.json().then(function (data) { throw data; });
      return r.json();
    }).then(function (data) {
      return refreshCartSections().then(function () {
        announce(window.themeStrings.addedToCart);
        if (!opts.stay) {
          var drawerEl = document.getElementById('CartDrawer');
          if (drawerEl) window.themeOpenDrawer('CartDrawer', opts.trigger);
          else window.location.href = window.themeRoutes.cart_url;
        }
        return data;
      });
    });
  };

  /* Cart line quantity changes + removal (drawer & page share markup) */
  function cartChange(payload, container) {
    var body = Object.assign({}, payload);
    return fetch(window.themeRoutes.cart_change_url + '.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); }).then(function () {
      if (container && container.hasAttribute('data-cart-page')) {
        window.location.reload();
      } else {
        return refreshCartSections();
      }
    });
  }

  document.addEventListener('change', function (e) {
    var input = e.target.closest('[data-cart-qty]');
    if (!input) return;
    var container = input.closest('[data-cart-container]');
    cartChange({ line: parseInt(input.getAttribute('data-line'), 10), quantity: parseInt(input.value, 10) || 0 }, container);
  });

  document.addEventListener('click', function (e) {
    var removeBtn = e.target.closest('[data-cart-remove]');
    if (removeBtn) {
      e.preventDefault();
      var container = removeBtn.closest('[data-cart-container]');
      cartChange({ line: parseInt(removeBtn.getAttribute('data-line'), 10), quantity: 0 }, container);
      return;
    }
    var bundleBtn = e.target.closest('[data-bundle-remove]');
    if (bundleBtn) {
      e.preventDefault();
      var container2 = bundleBtn.closest('[data-cart-container]');
      var keys = JSON.parse(bundleBtn.getAttribute('data-bundle-remove'));
      var updates = {};
      keys.forEach(function (k) { updates[k] = 0; });
      fetch(window.themeRoutes.cart_update_url + '.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ updates: updates })
      }).then(function (r) { return r.json(); }).then(function () {
        if (container2 && container2.hasAttribute('data-cart-page')) window.location.reload();
        else refreshCartSections();
      });
    }
  });

  /* Add-on quick add buttons */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-quick-add]');
    if (!btn) return;
    e.preventDefault();
    btn.classList.add('is-loading');
    btn.setAttribute('disabled', '');
    window.themeAddToCart([{ id: parseInt(btn.getAttribute('data-quick-add'), 10), quantity: 1 }], { trigger: btn, stay: btn.hasAttribute('data-quick-add-stay') })
      .catch(function (err) { announce((err && err.description) || window.themeStrings.cartError); })
      .then(function () { btn.classList.remove('is-loading'); btn.removeAttribute('disabled'); });
  });

  /* ---------- Product form (variant picker + add to cart) ---------- */
  document.querySelectorAll('[data-product-form]').forEach(function (root) {
    var data = document.getElementById(root.getAttribute('data-product-json'));
    if (!data) return;
    var product = JSON.parse(data.textContent);
    var idInput = root.querySelector('[name="id"]');
    var priceEl = root.querySelector('[data-price]');
    var compareEl = root.querySelector('[data-compare-price]');
    var availEl = root.querySelector('[data-availability]');
    var btn = root.querySelector('[data-atc]');
    var qtyInput = root.querySelector('[data-product-qty]');
    var mediaMain = document.querySelector('[data-gallery-main] img');

    function currentOptions() {
      var opts = [];
      root.querySelectorAll('[data-option-index]').forEach(function (group) {
        var checked = group.querySelector('input:checked');
        var select = group.matches('select') ? group : null;
        opts[parseInt(group.getAttribute('data-option-index'), 10)] = select ? select.value : (checked ? checked.value : null);
      });
      return opts;
    }

    function findVariant(opts) {
      return product.variants.find(function (v) {
        return v.options.every(function (o, i) { return o === opts[i]; });
      });
    }

    function updateState() {
      var variant = findVariant(currentOptions());
      if (!variant) {
        if (btn) { btn.setAttribute('disabled', ''); btn.textContent = window.themeStrings.unavailable; }
        return;
      }
      idInput.value = variant.id;
      if (priceEl) priceEl.textContent = formatMoney(variant.price);
      if (compareEl) {
        if (variant.compare_at_price && variant.compare_at_price > variant.price) {
          compareEl.textContent = formatMoney(variant.compare_at_price);
          compareEl.removeAttribute('hidden');
        } else compareEl.setAttribute('hidden', '');
      }
      if (availEl) {
        availEl.textContent = variant.available ? availEl.getAttribute('data-text-in-stock') : availEl.getAttribute('data-text-out');
        var dot = root.querySelector('.availability-dot');
        if (dot) dot.classList.toggle('availability-dot--out', !variant.available);
      }
      if (btn) {
        if (variant.available) { btn.removeAttribute('disabled'); btn.textContent = window.themeStrings.addToCart; }
        else { btn.setAttribute('disabled', ''); btn.textContent = window.themeStrings.soldOut; }
      }
      if (mediaMain && variant.featured_image) mediaMain.src = variant.featured_image.src;
      var url = new URL(window.location.href);
      url.searchParams.set('variant', variant.id);
      window.history.replaceState({}, '', url.toString());
    }

    root.addEventListener('change', function (e) {
      if (e.target.closest('[data-option-index]')) updateState();
    });

    root.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!btn || btn.hasAttribute('disabled')) return;
      btn.classList.add('is-loading');
      var qty = qtyInput ? (parseInt(qtyInput.value, 10) || 1) : 1;
      window.themeAddToCart([{ id: parseInt(idInput.value, 10), quantity: qty }], { trigger: btn })
        .catch(function (err) {
          announce((err && err.description) || window.themeStrings.cartError);
          var msg = root.querySelector('[data-form-error]');
          if (msg) { msg.textContent = (err && err.description) || window.themeStrings.cartError; msg.removeAttribute('hidden'); }
        })
        .then(function () { btn.classList.remove('is-loading'); });
    });
  });

  /* ---------- Gallery thumbnails ---------- */
  document.addEventListener('click', function (e) {
    var thumb = e.target.closest('[data-gallery-thumb]');
    if (!thumb) return;
    var main = document.querySelector('[data-gallery-main] img');
    if (!main) return;
    main.src = thumb.getAttribute('data-src');
    main.alt = thumb.getAttribute('data-alt') || '';
    thumb.closest('.product-gallery__thumbs').querySelectorAll('[data-gallery-thumb]').forEach(function (t) {
      t.setAttribute('aria-current', t === thumb ? 'true' : 'false');
    });
  });

  /* ---------- Predictive search ---------- */
  document.querySelectorAll('[data-predictive-search]').forEach(function (wrap) {
    var input = wrap.querySelector('input[type="search"]');
    var results = wrap.querySelector('[data-predictive-results]');
    if (!input || !results) return;
    var timer = null;
    input.addEventListener('input', function () {
      window.clearTimeout(timer);
      var q = input.value.trim();
      if (q.length < 2) { results.innerHTML = ''; return; }
      timer = window.setTimeout(function () {
        var url = window.themeRoutes.predictive_search_url +
          '?q=' + encodeURIComponent(q) +
          '&resources[type]=product,collection,page,article&resources[limit]=5&section_id=predictive-search';
        fetch(url)
          .then(function (r) { return r.text(); })
          .then(function (text) {
            var doc = new DOMParser().parseFromString(text, 'text/html');
            var inner = doc.querySelector('#predictive-search-results');
            results.innerHTML = inner ? inner.innerHTML : '';
            var count = results.querySelectorAll('a').length;
            announce(window.themeStrings.resultsCount.replace('[count]', count));
          })
          .catch(function () {});
      }, 250);
    });
  });

  /* ---------- Newsletter / contact form success focus ---------- */
  var challenge = document.querySelector('.form-message--success, .form-message--error');
  if (challenge && window.location.hash) {
    challenge.setAttribute('tabindex', '-1');
    challenge.focus();
  }
})();
