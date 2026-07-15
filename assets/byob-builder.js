class ByobBuilder extends HTMLElement {
  connectedCallback() {
    this.currency = this.dataset.currency || 'USD';
    this.discountPercent = Number(this.dataset.discountPercent) || 0;
    this.discountCode = this.dataset.discountCode || '';
    this.totalSteps = 3;
    this.step = 1;

    // selections[stepNumber] = { productId, variantId, price, productTitle, variantTitle, image }
    this.selections = {};

    this.windows = this.querySelectorAll('[data-step]');
    this.progressSteps = this.querySelectorAll('[data-step-indicator]');

    this.addEventListener('change', (event) => {
      if (event.target.matches('[data-product-input]')) {
        this.selectProduct(event.target);
      } else if (event.target.matches('[data-variant-select]')) {
        this.changeVariant(event.target);
      }
    });

    this.addEventListener('click', (event) => {
      if (event.target.closest('[data-step-next]')) this.goToStep(this.step + 1);
      if (event.target.closest('[data-step-back]')) this.goToStep(this.step - 1);
      if (event.target.closest('[data-byob-submit]')) this.submit();
    });
  }

  // Returns the option card element for a given input
  cardFor(input) {
    return input.closest('[data-product-option]');
  }

  // Reads the currently chosen variant (id, price, title) from an option card
  variantFromCard(card) {
    const select = card.querySelector('[data-variant-select]');
    if (select) {
      const option = select.options[select.selectedIndex];
      return {
        variantId: option.value,
        price: Number(option.dataset.price),
        variantTitle: option.dataset.variantTitle || '',
        disabled: option.disabled,
      };
    }
    const single = card.querySelector('[data-single-variant]');
    return {
      variantId: single.dataset.variantId,
      price: Number(single.dataset.price),
      variantTitle: single.dataset.variantTitle || '',
      disabled: false,
    };
  }

  selectProduct(input) {
    const step = Number(input.dataset.step);
    const card = this.cardFor(input);
    const variant = this.variantFromCard(card);

    this.selections[step] = {
      productId: input.value,
      variantId: variant.variantId,
      price: variant.price,
      productTitle: input.dataset.productTitle,
      variantTitle: variant.variantTitle,
      image: input.dataset.image || '',
    };

    // Reflect visual selection state within this step
    this.querySelectorAll(`[name="byob-step-${step}"]`).forEach((el) => {
      this.cardFor(el).classList.toggle('is-selected', el.checked);
    });

    this.updateStepNav(step);
  }

  changeVariant(select) {
    const card = select.closest('[data-product-option]');
    const input = card.querySelector('[data-product-input]');
    // Update the displayed price for this card
    const option = select.options[select.selectedIndex];
    const priceEl = card.querySelector('[data-option-price]');
    if (priceEl) priceEl.textContent = this.formatMoney(Number(option.dataset.price));
    // If this product is the current selection for its step, refresh the stored variant
    if (input.checked) this.selectProduct(input);
  }

  updateStepNav(step) {
    const nextButton = this.querySelector(`[data-step="${step}"] [data-step-next]`);
    if (!nextButton) return;
    if (this.selections[step]) nextButton.removeAttribute('disabled');
    else nextButton.setAttribute('disabled', 'disabled');
  }

  goToStep(step) {
    if (step < 1 || step > 4) return;

    // Guard: cannot advance past a step with no selection
    if (step > this.step && !this.selections[this.step] && this.step <= this.totalSteps) return;

    this.step = step;

    this.windows.forEach((el) => {
      el.hidden = Number(el.dataset.step) !== step;
    });

    this.progressSteps.forEach((el) => {
      const indicator = Number(el.dataset.stepIndicator);
      el.classList.toggle('is-active', indicator === step);
      el.classList.toggle('is-complete', indicator < step && indicator <= this.totalSteps && this.selections[indicator]);
    });

    if (step <= this.totalSteps) this.updateStepNav(step);
    if (step === 4) this.renderReview();

    this.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  formatMoney(cents) {
    return (cents / 100).toLocaleString(document.documentElement.lang || 'en', {
      style: 'currency',
      currency: this.currency,
    });
  }

  renderReview() {
    const container = this.querySelector('[data-review-items]');
    const rows = [];
    let subtotal = 0;

    for (let step = 1; step <= this.totalSteps; step += 1) {
      const sel = this.selections[step];
      if (!sel) continue;
      subtotal += sel.price;
      const variantSuffix = sel.variantTitle && sel.variantTitle !== 'Default Title' ? ` — ${sel.variantTitle}` : '';
      rows.push(`
        <div class="cluster gap-3 byob__review-item" style="justify-content: space-between; align-items: center;">
          <span class="cluster gap-3" style="align-items: center;">
            ${sel.image ? `<img src="${this.escapeAttr(sel.image)}" alt="" width="40" height="40" style="border-radius: var(--radius-sm); object-fit: cover;">` : ''}
            <span><strong>Item ${step}:</strong> ${this.escapeHtml(sel.productTitle)}${this.escapeHtml(variantSuffix)}</span>
          </span>
          <span class="technical">${this.formatMoney(sel.price)}</span>
        </div>
      `);
    }

    container.innerHTML = rows.join('');
    this.querySelector('[data-review-subtotal]').textContent = this.formatMoney(subtotal);

    const discountRow = this.querySelector('[data-review-discount-row]');
    let total = subtotal;
    if (this.discountPercent > 0) {
      const discountValue = Math.round(subtotal * (this.discountPercent / 100));
      total = subtotal - discountValue;
      this.querySelector('[data-review-discount-label]').textContent = `Bundle discount (${this.discountPercent}%)`;
      this.querySelector('[data-review-discount]').textContent = `-${this.formatMoney(discountValue)}`;
      discountRow.hidden = false;
    } else {
      discountRow.hidden = true;
    }

    this.querySelector('[data-review-total]').textContent = this.formatMoney(total);
  }

  async submit() {
    const errorEl = this.querySelector('[data-review-error]');
    errorEl.hidden = true;

    const chosen = [];
    for (let step = 1; step <= this.totalSteps; step += 1) {
      if (this.selections[step]) chosen.push({ step, ...this.selections[step] });
    }

    if (chosen.length < this.totalSteps) {
      errorEl.textContent = `Please choose an item for all ${this.totalSteps} steps before adding to cart.`;
      errorEl.hidden = false;
      return;
    }

    const bundleId = 'byob-' + Date.now();
    const items = chosen.map((sel) => ({
      id: sel.variantId,
      quantity: 1,
      properties: {
        _bundle_id: bundleId,
        Bundle: 'Build Your Own Bundle',
        'Bundle item': `Item ${sel.step} of ${this.totalSteps}`,
      },
    }));

    const submitButton = this.querySelector('[data-byob-submit]');
    submitButton.setAttribute('disabled', 'disabled');
    submitButton.textContent = 'Adding…';

    try {
      const response = await fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ items }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.description || 'One or more items could not be added.');
      }

      if (this.discountCode) {
        window.location.href = `/discount/${encodeURIComponent(this.discountCode)}?redirect=/cart`;
      } else {
        window.location.href = '/cart';
      }
    } catch (error) {
      errorEl.textContent = `${error.message} Please review your selections and try again.`;
      errorEl.hidden = false;
      submitButton.removeAttribute('disabled');
      submitButton.textContent = 'Add bundle to cart';
    }
  }

  escapeHtml(value) {
    const div = document.createElement('div');
    div.textContent = value == null ? '' : value;
    return div.innerHTML;
  }

  escapeAttr(value) {
    return this.escapeHtml(value).replace(/"/g, '&quot;');
  }
}

customElements.define('byob-builder', ByobBuilder);
