/* SupplyPep Lab — Build Your Own Bundle (3-step builder) */
(function () {
  'use strict';

  var root = document.querySelector('[data-byob]');
  if (!root) return;
  document.body.classList.add('byob-page');

  var steps = Array.prototype.slice.call(root.querySelectorAll('[data-byob-step]'));
  var progressItems = Array.prototype.slice.call(root.querySelectorAll('[data-byob-progress] li'));
  var summarySlots = Array.prototype.slice.call(root.querySelectorAll('[data-byob-slot]'));
  var subtotalEl = root.querySelector('[data-byob-subtotal]');
  var discountRow = root.querySelector('[data-byob-discount-row]');
  var discountEl = root.querySelector('[data-byob-discount]');
  var totalEl = root.querySelector('[data-byob-total]');
  var addBtn = root.querySelector('[data-byob-add]');
  var statusEl = root.querySelector('[data-byob-status]');
  var summary = root.querySelector('[data-byob-summary]');
  var summaryToggle = root.querySelector('[data-byob-summary-toggle]');

  var discountType = root.getAttribute('data-discount-type') || 'none';
  var discountValue = parseFloat(root.getAttribute('data-discount-value') || '0');

  var selections = [null, null, null];
  var current = 0;

  function money(cents) { return window.themeFormatMoney(cents); }

  function announce(msg) {
    if (window.themeAnnounce) window.themeAnnounce(msg);
    if (statusEl) statusEl.textContent = msg;
  }

  function tileVariant(tile) {
    var select = tile.querySelector('select[data-byob-variants]');
    if (select) {
      var opt = select.options[select.selectedIndex];
      return {
        id: parseInt(opt.value, 10),
        price: parseInt(opt.getAttribute('data-price'), 10),
        available: opt.getAttribute('data-available') === 'true',
        title: opt.getAttribute('data-title') || ''
      };
    }
    return {
      id: parseInt(tile.getAttribute('data-variant-id'), 10),
      price: parseInt(tile.getAttribute('data-price'), 10),
      available: tile.getAttribute('data-available') === 'true',
      title: ''
    };
  }

  function showStep(index) {
    current = Math.max(0, Math.min(steps.length - 1, index));
    steps.forEach(function (step, i) {
      step.classList.toggle('is-active', i === current);
    });
    progressItems.forEach(function (item, i) {
      item.classList.toggle('is-active', i === current);
      item.classList.toggle('is-done', !!selections[i] && i !== current);
      if (i === current) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
    var heading = steps[current].querySelector('.byob-step__heading');
    if (heading) heading.setAttribute('tabindex', '-1');
    steps[current].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function updateSummary() {
    var subtotal = 0;
    var complete = true;

    selections.forEach(function (sel, i) {
      var slot = summarySlots[i];
      if (!slot) return;
      var imgWrap = slot.querySelector('.byob-summary__slot-img');
      var titleEl = slot.querySelector('[data-slot-title]');
      var priceEl = slot.querySelector('[data-slot-price]');
      var removeBtn = slot.querySelector('[data-slot-remove]');
      if (sel) {
        subtotal += sel.price;
        slot.classList.remove('byob-summary__slot--empty');
        if (titleEl) titleEl.textContent = sel.productTitle + (sel.variantTitle && sel.variantTitle !== 'Default Title' ? ' — ' + sel.variantTitle : '');
        if (priceEl) priceEl.textContent = money(sel.price);
        if (imgWrap) imgWrap.innerHTML = sel.image ? '<img src="' + sel.image + '" alt="" loading="lazy">' : (i + 1);
        if (removeBtn) removeBtn.removeAttribute('hidden');
      } else {
        complete = false;
        slot.classList.add('byob-summary__slot--empty');
        if (titleEl) titleEl.textContent = slot.getAttribute('data-empty-label');
        if (priceEl) priceEl.textContent = '';
        if (imgWrap) imgWrap.innerHTML = String(i + 1);
        if (removeBtn) removeBtn.setAttribute('hidden', '');
      }
    });

    var discount = 0;
    if (complete && discountType === 'percent') discount = Math.round(subtotal * discountValue / 100);
    if (complete && discountType === 'fixed') discount = Math.min(subtotal, Math.round(discountValue * 100));

    if (subtotalEl) subtotalEl.textContent = money(subtotal);
    if (discountRow) {
      if (discount > 0) {
        discountRow.removeAttribute('hidden');
        if (discountEl) discountEl.textContent = '-' + money(discount);
      } else discountRow.setAttribute('hidden', '');
    }
    if (totalEl) totalEl.textContent = money(subtotal - discount);

    if (addBtn) {
      if (complete) { addBtn.removeAttribute('disabled'); addBtn.removeAttribute('aria-disabled'); }
      else { addBtn.setAttribute('disabled', ''); addBtn.setAttribute('aria-disabled', 'true'); }
    }
  }

  function selectTile(tile, stepIndex) {
    var variant = tileVariant(tile);
    if (!variant.available) return;

    var stepEl = steps[stepIndex];
    stepEl.querySelectorAll('.byob-tile').forEach(function (t) { t.setAttribute('aria-pressed', 'false'); });
    tile.setAttribute('aria-pressed', 'true');

    selections[stepIndex] = {
      variantId: variant.id,
      price: variant.price,
      productTitle: tile.getAttribute('data-product-title'),
      variantTitle: variant.title || tile.getAttribute('data-variant-title') || '',
      image: tile.getAttribute('data-image')
    };
    announce(tile.getAttribute('data-product-title') + ' selected for step ' + (stepIndex + 1));
    updateSummary();

    if (stepIndex < steps.length - 1) {
      window.setTimeout(function () { showStep(stepIndex + 1); }, 250);
    }
  }

  steps.forEach(function (stepEl, stepIndex) {
    stepEl.addEventListener('click', function (e) {
      if (e.target.closest('select')) return;
      var tile = e.target.closest('.byob-tile');
      if (tile) selectTile(tile, stepIndex);
    });
    stepEl.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (e.target.closest('select')) return;
      var tile = e.target.closest('.byob-tile');
      if (tile) { e.preventDefault(); selectTile(tile, stepIndex); }
    });
    stepEl.addEventListener('change', function (e) {
      var select = e.target.closest('select[data-byob-variants]');
      if (!select) return;
      var tile = select.closest('.byob-tile');
      if (tile && tile.getAttribute('aria-pressed') === 'true') selectTile(tile, stepIndex);
    });
  });

  root.addEventListener('click', function (e) {
    var nav = e.target.closest('[data-byob-nav]');
    if (nav) {
      e.preventDefault();
      showStep(current + parseInt(nav.getAttribute('data-byob-nav'), 10));
      return;
    }
    var jump = e.target.closest('[data-byob-jump]');
    if (jump) {
      e.preventDefault();
      showStep(parseInt(jump.getAttribute('data-byob-jump'), 10));
      return;
    }
    var remove = e.target.closest('[data-slot-remove]');
    if (remove) {
      e.preventDefault();
      var idx = parseInt(remove.getAttribute('data-slot-remove'), 10);
      selections[idx] = null;
      steps[idx].querySelectorAll('.byob-tile').forEach(function (t) { t.setAttribute('aria-pressed', 'false'); });
      updateSummary();
      showStep(idx);
    }
  });

  progressItems.forEach(function (item, i) {
    item.addEventListener('click', function () { showStep(i); });
    item.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showStep(i); }
    });
  });

  if (summaryToggle && summary) {
    summaryToggle.addEventListener('click', function () {
      if (window.matchMedia('(max-width: 989px)').matches) {
        var expanded = summary.classList.toggle('is-expanded');
        summaryToggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      }
    });
  }

  if (addBtn) {
    addBtn.addEventListener('click', function (e) {
      e.preventDefault();
      if (addBtn.hasAttribute('disabled')) return;
      var bundleId = 'SP-' + Date.now().toString(36).toUpperCase();
      var bundleName = root.getAttribute('data-bundle-name') || 'Custom Research Bundle';
      var items = selections.map(function (sel, i) {
        return {
          id: sel.variantId,
          quantity: 1,
          properties: {
            '_bundle_id': bundleId,
            '_bundle_name': bundleName,
            '_bundle_step': String(i + 1)
          }
        };
      });
      addBtn.classList.add('is-loading');
      window.themeAddToCart(items, { trigger: addBtn })
        .then(function () {
          announce(bundleName + ' added to cart');
          selections = [null, null, null];
          steps.forEach(function (s) { s.querySelectorAll('.byob-tile').forEach(function (t) { t.setAttribute('aria-pressed', 'false'); }); });
          updateSummary();
          showStep(0);
        })
        .catch(function (err) {
          announce((err && err.description) || window.themeStrings.cartError);
        })
        .then(function () { addBtn.classList.remove('is-loading'); });
    });
  }

  updateSummary();
  showStep(0);
})();
