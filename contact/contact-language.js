(() => {
  const storageKey = 'whytheweekest-contact-language';
  const root = document.documentElement;
  const init = () => {
    const header = document.querySelector('.contact-page > header');
    if (!header) return;
    const phrases = [...document.querySelectorAll('[data-ru]')].map(node => ({
      node, en: node.textContent, ru: node.dataset.ru
    }));
    const themeSwitch = header.querySelector('.theme-switch');
    const controls = document.createElement('div');
    controls.className = 'contact-header-controls';
    const group = document.createElement('div');
    group.className = 'contact-language';
    group.setAttribute('role', 'group');
    const buttons = ['ru', 'en'].map(code => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'contact-language-option';
      button.textContent = code === 'ru' ? 'RU' : 'ENG';
      button.lang = code;
      button.dataset.language = code;
      button.addEventListener('click', () => apply(code, true));
      group.append(button);
      return button;
    });
    controls.append(group);
    if (themeSwitch) controls.append(themeSwitch);
    header.append(controls);

    function apply(code, persist) {
      if (code !== 'ru' && code !== 'en') code = 'en';
      root.lang = code;
      for (const phrase of phrases) phrase.node.textContent = phrase[code];
      for (const button of buttons) {
        const selected = button.dataset.language === code;
        button.setAttribute('aria-pressed', String(selected));
        button.setAttribute('aria-label', button.dataset.language === 'ru' ? 'Русский' : 'English');
      }
      group.setAttribute('aria-label', code === 'ru' ? 'Язык страницы' : 'Page language');
      header.querySelector('nav')?.setAttribute('aria-label', code === 'ru' ? 'Основная навигация' : 'Main navigation');
      themeSwitch?.querySelector('input')?.setAttribute('aria-label', code === 'ru' ? 'Тёмная тема' : 'Dark theme');
      document.title = code === 'ru' ? 'Контакты — WHYTHEWEEKEST' : 'Contact — WHYTHEWEEKEST';
      if (persist) {
        try { localStorage.setItem(storageKey, code); } catch { /* Optional storage. */ }
      }
    }
    let initial = 'en';
    try { initial = localStorage.getItem(storageKey) || 'en'; } catch { /* Use English for international visitors. */ }
    apply(initial, false);
  };
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
