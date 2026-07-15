class ProductForm extends HTMLElement {
  connectedCallback() {
    this.form = this.querySelector('form');
    this.variantInput = this.querySelector('[name="id"]');
    this.priceEl = this.querySelector('[data-product-price]');
    this.compareEl = this.querySelector('[data-product-compare-price]');
    this.submitButton = this.querySelector('[data-add-to-cart]');
    this.variants = JSON.parse(this.querySelector('[data-product-variants]').textContent);

    this.addEventListener('change', (event) => {
      if (!event.target.matches('[data-option-input]')) return;
      this.updateVariant();
    });
  }

  getSelectedOptions() {
    return Array.from(this.querySelectorAll('[data-option-input]:checked, [data-option-input][type="hidden"]')).reduce(
      (acc, input) => {
        acc[input.name] = input.value;
        return acc;
      },
      {}
    );
  }

  findMatchingVariant() {
    const options = this.getSelectedOptions();
    return this.variants.find((variant) =>
      variant.options.every((value, index) => value === options['option' + (index + 1)])
    );
  }

  updateVariant() {
    const variant = this.findMatchingVariant();
    this.querySelectorAll('[data-variant-option-value]').forEach((el) => {
      el.classList.toggle('is-selected', el.querySelector('[data-option-input]:checked') !== null);
    });

    if (!variant) {
      this.submitButton.setAttribute('disabled', 'disabled');
      this.submitButton.textContent = this.submitButton.dataset.unavailableText || 'Unavailable';
      return;
    }

    this.variantInput.value = variant.id;

    if (this.priceEl) this.priceEl.textContent = this.formatMoney(variant.price);
    if (this.compareEl) {
      if (variant.compare_at_price > variant.price) {
        this.compareEl.textContent = this.formatMoney(variant.compare_at_price);
        this.compareEl.hidden = false;
      } else {
        this.compareEl.hidden = true;
      }
    }

    if (variant.available) {
      this.submitButton.removeAttribute('disabled');
      this.submitButton.textContent = this.submitButton.dataset.addText || 'Add to cart';
    } else {
      this.submitButton.setAttribute('disabled', 'disabled');
      this.submitButton.textContent = this.submitButton.dataset.soldOutText || 'Sold out';
    }

    this.dispatchEvent(new CustomEvent('variant:change', { bubbles: true, detail: { variant } }));
  }

  formatMoney(cents) {
    return (cents / 100).toLocaleString(document.documentElement.lang || 'en', {
      style: 'currency',
      currency: this.dataset.currency || 'USD',
    });
  }
}

customElements.define('product-form', ProductForm);
