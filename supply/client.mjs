import { beginCheckout, track } from './commerce.mjs';

const filterMenu = document.querySelector('.supply-filter-menu');
if (filterMenu) {
  const toggle = filterMenu.querySelector('summary');
  const cards = [...document.querySelectorAll('.supply-card')];
  const empty = document.querySelector('.supply-empty');
  const buttons = [...filterMenu.querySelectorAll('button[data-category]')];
  function filter(category) {
    let count = 0;
    for (const card of cards) {
      card.hidden = Boolean(category) && !card.dataset.categories.split('|').includes(category);
      if (!card.hidden) count++;
    }
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.category === category));
    empty.hidden = count > 0;
  }
  function closeMenu() {
    filterMenu.open = false;
    toggle.focus();
  }

  filterMenu.hidden = false;
  buttons.forEach(button => button.addEventListener('click', () => {
    const category = button.dataset.category;
    filter(category);
    toggle.classList.toggle('filter-active', Boolean(category));
    toggle.setAttribute('aria-label', category ? 'Фильтры каталога: ' + button.textContent : 'Фильтры каталога');
    closeMenu();
  }));
  filterMenu.addEventListener('keydown', event => {
    if (event.key === 'Escape' && filterMenu.open) closeMenu();
  });
}

const layout = document.querySelector('.catalog-layout');
if (layout) {
  const grid = document.querySelector('#catalog .supply-grid');
  layout.hidden = false;
  layout.addEventListener('click', () => {
    const alternate = grid.classList.toggle('alternate-layout');
    layout.setAttribute('aria-pressed', String(alternate));
  });
}

const gallery = document.querySelector('[data-gallery]');
const tabs = gallery?.querySelector('.supply-gallery-tabs');
if (tabs) {
  const figures = [...gallery.querySelectorAll('[data-preview-panels] > figure')];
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
