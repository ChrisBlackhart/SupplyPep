class ByobBuilder extends HTMLElement {
  connectedCallback() {
    this.currency = this.dataset.currency || 'USD';
    this.step = 1;
    this.device = null;
    this.cartridges = new Map(); // variantId -> { price, title, qty }

    this.windows = this.querySelectorAll('[data-step]');
    this.progressSteps = this.querySelectorAll('[data-step-indicator]');

    this.addEventListener('change', (event) => {
      if (event.target.name === 'byob-device') this.selectDevice(event.target);
    });

    this.addEventListener('click', (event) => {
      if (event.target.closest('[data-step-next]')) this.goToStep(this.step + 1);
      if (event.target.closest('[data-step-back]')) this.goToStep(this.step - 1);
      if (event.target.closest('[data-qty-increase]')) this.adjustCartridge(event.target.closest('[data-cartridge-option]'), 1);
      if (event.target.closest('[data-qty-decrease]')) this.adjustCartridge(event.target.closest('[data-cartridge-option]'), -1);
      if (event.target.closest('[data-byob-submit]')) this.submit();
    });
  }

  selectDevice(input) {
    this.device = {
      id: input.value,
      price: Number(input.dataset.price),
      title: input.dataset.title,
      image: input.dataset.image,
    };
    this.querySelector('[data-step="1"] [data-step-next]').removeAttribute('disabled');
  }

  adjustCartridge(card, delta) {
    if (!card) return;
    const variantId = card.dataset.variantId;
    const existing = this.cartridges.get(variantId) || {
      price: Number(card.dataset.price),
      title: card.dataset.title,
      qty: 0,
    };
    existing.qty = Math.max(0, existing.qty + delta);

    if (existing.qty === 0) {
      this.cartridges.delete(variantId);
      card.classList.remove('is-selected');
    } else {
      this.cartridges.set(variantId, existing);
      card.classList.add('is-selected');
    }

    card.querySelector('[data-qty-value]').textContent = existing.qty;

    const total = Array.from(this.cartridges.values()).reduce((sum, item) => sum + item.qty, 0);
    const nextButton = this.querySelector('[data-step="2"] [data-step-next]');
    if (total > 0) nextButton.removeAttribute('disabled');
    else nextButton.setAttribute('disabled', 'disabled');
  }

  goToStep(step) {
    if (step < 1 || step > 3) return;
    this.step = step;

    this.windows.forEach((el) => {
      el.hidden = Number(el.dataset.step) !== step;
    });

    this.progressSteps.forEach((el) => {
      el.classList.toggle('is-active', Number(el.dataset.stepIndicator) === step);
    });

    if (step === 3) this.renderReview();
    this.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  formatMoney(cents) {
    return (cents / 100).toLocaleString(document.documentElement.lang || 'en', {
      style: 'currency',
      currency: this.currency,
    });
  }

  renderReview() {
    const summary = this.querySelector('[data-review-summary]');
    const rows = [];

    if (this.device) {
      rows.push(
        `<div class="cluster gap-3" style="justify-content: space-between;"><span>${this.device.title}</span><span class="technical">${this.formatMoney(this.device.price)}</span></div>`
      );
    }

    let total = this.device ? this.device.price : 0;

    this.cartridges.forEach((item) => {
      rows.push(
        `<div class="cluster gap-3" style="justify-content: space-between;"><span>${item.title} × ${item.qty}</span><span class="technical">${this.formatMoney(item.price * item.qty)}</span></div>`
      );
      total += item.price * item.qty;
    });

    summary.innerHTML = rows.join('') || '<p class="text-muted">No items selected yet.</p>';
    this.querySelector('[data-review-total]').textContent = this.formatMoney(total);
  }

  async submit() {
    const errorEl = this.querySelector('[data-review-error]');
    errorEl.hidden = true;

    const items = [];
    const bundleId = 'byob-' + Date.now();

    if (this.device) {
      items.push({ id: this.device.id, quantity: 1, properties: { _bundle_id: bundleId } });
    }
    this.cartridges.forEach((item, variantId) => {
      items.push({ id: variantId, quantity: item.qty, properties: { _bundle_id: bundleId } });
    });

    if (items.length === 0) {
      errorEl.textContent = 'Select at least a device or a cartridge before adding to cart.';
      errorEl.hidden = false;
      return;
    }

    const submitButton = this.querySelector('[data-byob-submit]');
    submitButton.setAttribute('disabled', 'disabled');

    try {
      const response = await fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ items }),
      });

      if (!response.ok) throw new Error('Cart request failed');

      window.location.href = '/cart';
    } catch (error) {
      errorEl.textContent = 'Something went wrong adding this bundle to your cart. Please try again.';
      errorEl.hidden = false;
      submitButton.removeAttribute('disabled');
    }
  }
}

customElements.define('byob-builder', ByobBuilder);
