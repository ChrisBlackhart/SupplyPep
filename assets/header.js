document.addEventListener('click', (event) => {
  const toggle = event.target.closest('[data-nav-toggle]');
  if (toggle) {
    const dialog = document.getElementById(toggle.getAttribute('aria-controls'));
    if (dialog && typeof dialog.showModal === 'function') dialog.showModal();
    return;
  }

  const close = event.target.closest('[data-nav-close]');
  if (close) {
    const dialog = close.closest('dialog');
    if (dialog) dialog.close();
    return;
  }

  const dialog = event.target.closest('dialog');
  if (dialog && event.target === dialog) dialog.close();
});
