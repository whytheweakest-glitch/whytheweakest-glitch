(() => {
  const root = document.documentElement;
  const themeKey = 'whytheweekest-theme';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  try {
    if (localStorage.getItem(themeKey) === 'dark') root.dataset.theme = 'dark';
  } catch { /* The theme can still be changed for the current page. */ }

  document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('header');
    if (header) {
      const switcher = document.createElement('button');
      switcher.className = 'theme-switch';
      switcher.type = 'button';
      switcher.setAttribute('aria-label', 'Тёмная тема');
      switcher.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="moon" d="M20 15a8.5 8.5 0 0 1-11-11 8.5 8.5 0 1 0 11 11Z"/><g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g></svg>';
      const update = () => {
        const dark = root.dataset.theme === 'dark';
        switcher.setAttribute('aria-pressed', String(dark));
        switcher.title = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
      };
      switcher.addEventListener('click', () => {
        root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem(themeKey, root.dataset.theme); } catch { /* Storage is optional. */ }
        update();
      });
      update();
      (header.querySelector('nav') || header).append(switcher);
    }

    for (const details of document.querySelectorAll('.case-spread')) {
      const summary = details.querySelector('summary');
      const panel = details.querySelector('figure');
      let animation;
      let expanded = details.open;
      summary.addEventListener('click', event => {
        if (reducedMotion.matches || !panel.animate) {
          animation?.cancel();
          animation = undefined;
          summary.removeAttribute('aria-expanded');
          details.open = expanded;
          expanded = !expanded;
          return;
        }
        event.preventDefault();
        const height = details.open ? panel.getBoundingClientRect().height : 0;
        animation?.cancel();
        expanded = !expanded;
        summary.setAttribute('aria-expanded', String(expanded));
        details.open = true;
        const targetHeight = expanded ? panel.getBoundingClientRect().height : 0;
        animation = panel.animate(
          [{height: height + 'px'}, {height: targetHeight + 'px'}],
          {duration: 560, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'both'}
        );
        animation.onfinish = () => {
          details.open = expanded;
          animation.cancel();
          animation = undefined;
          summary.removeAttribute('aria-expanded');
        };
      });
    }

    document.addEventListener('click', event => {
      if (reducedMotion.matches || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const control = event.target.closest('a,button,summary');
      if (!control || control.matches('#board *, [download]') ||
          (event.defaultPrevented && !control.matches('.case-spread summary'))) return;
      const rect = control.getBoundingClientRect();
      const pulse = document.createElement('span');
      pulse.className = 'glass-pulse';
      pulse.setAttribute('aria-hidden', 'true');
      pulse.style.left = (event.detail ? event.clientX : rect.left + rect.width / 2) + 'px';
      pulse.style.top = (event.detail ? event.clientY : rect.top + rect.height / 2) + 'px';
      pulse.style.width = Math.max(72, Math.min(rect.width, 160)) + 'px';
      document.body.append(pulse);
      pulse.addEventListener('animationend', () => pulse.remove(), {once: true});
      setTimeout(() => pulse.remove(), 750);
      control.animate?.([{scale: '1'}, {scale: '.975'}, {scale: '1'}],
        {duration: 410, easing: 'cubic-bezier(.22, 1, .36, 1)'});

      if (!(control instanceof HTMLAnchorElement) || !control.hasAttribute('href') || control.target) return;
      const destination = new URL(control.href);
      if (destination.origin !== location.origin ||
          destination.pathname === location.pathname ||
          !destination.pathname.endsWith('.html')) return;
      event.preventDefault();
      setTimeout(() => location.assign(destination.href), 150);
    });
  });
})();
