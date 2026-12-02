import { beginCheckout, track } from './commerce.mjs';

const filters = document.querySelector('.supply-filters');
if (filters) {
  const cards = [...document.querySelectorAll('.supply-card')];
  const empty = document.querySelector('.supply-empty');
  const buttons = [...filters.querySelectorAll('button')];
  function filter(category) {
    let count = 0;
    for (const card of cards) {
      card.hidden = Boolean(category) && !card.dataset.categories.split('|').includes(category);
      if (!card.hidden) count++;
    }
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.category === category));
    empty.hidden = count > 0;
  }
  filters.hidden = false;
  buttons.forEach(button => button.addEventListener('click', () => filter(button.dataset.category)));
}

const gallery = document.querySelector('[data-gallery]');
const tabs = gallery?.querySelector('.supply-gallery-tabs');
if (tabs) {
  const figures = [...gallery.querySelectorAll('figure')];
  const buttons = [...tabs.querySelectorAll('button')];
  tabs.hidden = false;
  buttons.forEach((button, index) => button.addEventListener('click', () => {
    figures.forEach((figure, i) => { figure.hidden = index !== i; });
    buttons.forEach((tab, i) => tab.setAttribute('aria-pressed', String(index === i)));
  }));
}

const product = document.querySelector('[data-product]');
if (product) {
  const id = product.dataset.product;
  track('product_view', id);
  product.querySelector('[data-download]')?.addEventListener('click', () => track('download_click', id));
  const checkout = product.querySelector('[data-checkout]');
  const status = product.querySelector('[data-checkout-status]');
  checkout?.addEventListener('click', async () => {
    track('checkout_click', id);
    checkout.disabled = true;
    try {
      const url = await beginCheckout(id, checkout.dataset.checkout);
      if (url) location.assign(url);
      else status.textContent = 'Онлайн-оплата пока недоступна.';
    } catch {
      status.textContent = 'Не удалось открыть оплату. Попробуйте позже.';
    } finally {
      checkout.disabled = false;
    }
  });
}
