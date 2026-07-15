class CoaLookup extends HTMLElement {
  connectedCallback() {
    this.entries = JSON.parse(this.querySelector('[data-coa-entries]').textContent || '[]');
    this.input = this.querySelector('[data-coa-input]');
    this.result = this.querySelector('[data-coa-result]');

    this.querySelector('[data-coa-form]').addEventListener('submit', (event) => {
      event.preventDefault();
      const batch = this.input.value.trim();
      const url = new URL(window.location.href);
      if (batch) url.searchParams.set('batch', batch);
      else url.searchParams.delete('batch');
      window.history.replaceState({}, '', url);
      this.search(batch);
    });

    const params = new URLSearchParams(window.location.search);
    const initialBatch = params.get('batch');
    if (initialBatch) {
      this.input.value = initialBatch;
      this.search(initialBatch);
    }
  }

  search(batch) {
    if (!batch) {
      this.result.innerHTML = '';
      return;
    }

    const match = this.entries.find(
      (entry) => (entry.batch_number || '').trim().toLowerCase() === batch.trim().toLowerCase()
    );

    if (!match) {
      this.result.innerHTML = `
        <div class="card card--padded coa-result-card">
          <p>No Certificate of Analysis was found for batch <strong>${this.escapeHtml(batch)}</strong>.</p>
          <p class="text-muted">Double-check the batch number printed on your product, or contact us if you believe this is an error.</p>
        </div>
      `;
      return;
    }

    const statusBadgeClass = (match.status || '').toLowerCase() === 'pass' ? 'badge--success' : 'badge--warning';

    this.result.innerHTML = `
      <div class="card card--padded coa-result-card stack gap-4">
        <div class="cluster gap-3" style="justify-content: space-between;">
          <div>
            <span class="eyebrow">Batch ${this.escapeHtml(match.batch_number || '')}</span>
            <h2 class="h3">${this.escapeHtml(match.product_title || 'Product')}</h2>
          </div>
          ${match.status ? `<span class="badge ${statusBadgeClass}">${this.escapeHtml(match.status)}</span>` : ''}
        </div>
        <table class="spec-table">
          ${match.test_date ? `<tr><th>Test date</th><td>${this.escapeHtml(match.test_date)}</td></tr>` : ''}
          ${match.lab_name ? `<tr><th>Testing lab</th><td>${this.escapeHtml(match.lab_name)}</td></tr>` : ''}
        </table>
        ${match.summary ? `<p class="text-muted">${this.escapeHtml(match.summary)}</p>` : ''}
        ${match.coa_file_url ? `<a href="${this.escapeHtml(match.coa_file_url)}" class="btn btn--outline" target="_blank" rel="noopener">Download full COA (PDF)</a>` : ''}
      </div>
    `;
  }

  escapeHtml(value) {
    const div = document.createElement('div');
    div.textContent = value;
    return div.innerHTML;
  }
}

customElements.define('coa-lookup', CoaLookup);
