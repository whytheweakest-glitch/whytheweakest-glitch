(() => {
  const root = document.documentElement;
  const themeKey = 'whytheweekest-theme';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  try {
    if (localStorage.getItem(themeKey) === 'dark') root.dataset.theme = 'dark';
  } catch { /* The theme can still be changed for the current page. */ }

  window.addEventListener('pageshow', () => root.classList.remove('page-leaving'));

  document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('header');
    if (header) {
      const switcher = document.createElement('label');
      switcher.className = 'theme-switch';
      switcher.innerHTML = '<input type="checkbox" role="switch" aria-label="Тёмная тема"><span class="theme-rail" aria-hidden="true"><span class="theme-thumb"><svg viewBox="0 0 24 24"><path class="moon" d="M20 15a8.5 8.5 0 0 1-11-11 8.5 8.5 0 1 0 11 11Z"/><g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g></svg></span></span>';
      const input = switcher.querySelector('input');
      input.checked = root.dataset.theme === 'dark';
      input.addEventListener('change', () => {
        const theme = input.checked ? 'dark' : 'light';
        const apply = () => { root.dataset.theme = theme; };
        if (document.startViewTransition && !reducedMotion.matches) {
          root.classList.add('theme-fading');
          document.startViewTransition(apply).finished.finally(() => root.classList.remove('theme-fading')).catch(() => {});
        } else {
          apply();
        }
        try { localStorage.setItem(themeKey, theme); } catch { /* Storage is optional. */ }
      });
      (header.querySelector(".site-header-controls") || header).append(switcher);
    }

    const hoverControls = '.button,.order-nav,.catalog-layout,.supply-back,.case-materials a,.chess-actions button,.supply-filter-menu summary';
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      for (const control of document.querySelectorAll(hoverControls)) {
        followPointer(control, '--hover-x', '--hover-y', 3);
      }
    }

    const artwork = document.createElement('div');
    artwork.className = 'ambient-art';
    artwork.setAttribute('aria-hidden', 'true');
    for (const shape of ['nodes', 'dots', 'barcode']) {
      const mark = document.createElement('span');
      mark.className = 'ambient-' + shape;
      artwork.append(mark);
    }
    document.body.prepend(artwork);
    followPointer(document.body, '--art-x', '--art-y', 25, artwork);
    window.addEventListener('scroll', () => {
      if (!reducedMotion.matches) {
        artwork.style.setProperty('--art-scroll', Math.sin(window.scrollY / 420) * 28 + 'px');
      }
    }, {passive: true});

    const banner = document.querySelector('.orbit-banner');
    if (banner) {
      followPointer(banner, '--dots-x', '--dots-y', 28);
      const wave = document.createElement('span');
      wave.className = 'orbit-dot-wave';
      wave.setAttribute('aria-hidden', 'true');
      const front = document.createElement('span');
      front.className = 'orbit-wave-front';
      front.setAttribute('aria-hidden', 'true');
      banner.append(front, wave);
      let press;
      let ripple;
      banner.addEventListener('pointerdown', event => {
        if (event.isPrimary && event.button === 0) {
          press = {id: event.pointerId, x: event.clientX, y: event.clientY};
        }
      });
      banner.addEventListener('pointercancel', () => { press = undefined; });
      banner.addEventListener('pointerup', event => {
        const start = press;
        press = undefined;
        if (reducedMotion.matches || start?.id !== event.pointerId ||
            Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) return;
        cancelAnimationFrame(ripple);
        const dots = wave.getBoundingClientRect();
        const x = event.clientX - dots.left;
        const y = event.clientY - dots.top;
        const field = front.getBoundingClientRect();
        const originX = event.clientX - field.left;
        const originY = event.clientY - field.top;
        const reach = Math.hypot(Math.max(originX, field.width - originX),
          Math.max(originY, field.height - originY));
        wave.style.setProperty('--wave-origin', x + 'px ' + y + 'px');
        front.style.setProperty('--wave-origin', originX + 'px ' + originY + 'px');
        const startedAt = performance.now();

        function expand(now) {
          const progress = Math.min(1, (now - startedAt) / 1350);
          const radius = (reach + 52) * (1 - (1 - progress) ** 1.35);
          banner.style.setProperty('--wave-radius', radius + 'px');
          banner.style.setProperty('--wave-strength', Math.min(1, progress * 18) * (1 - progress ** 1.65));
          ripple = progress < 1 ? requestAnimationFrame(expand) : undefined;
        }
        banner.style.setProperty('--wave-strength', '0');
        ripple = requestAnimationFrame(expand);
      });
    }

    function followPointer(element, horizontal, vertical, distance, reference = element) {
      let bounds;
      element.addEventListener('pointerenter', () => { bounds = reference.getBoundingClientRect(); });
      element.addEventListener('pointermove', event => {
        if (reducedMotion.matches || event.pointerType === 'touch') return;
        bounds ??= reference.getBoundingClientRect();
        const x = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1));
        const y = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1));
        element.style.setProperty(horizontal, x * distance + 'px');
        element.style.setProperty(vertical, y * distance * .65 + 'px');
      }, {passive: true});
      element.addEventListener('pointerleave', () => {
        bounds = undefined;
        element.style.removeProperty(horizontal);
        element.style.removeProperty(vertical);
      });
    }

    document.addEventListener('click', event => {
      if (reducedMotion.matches || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const control = event.target.closest('a,button,summary,.theme-switch input');
      if (!control || control.matches('#board *, [download]') || event.defaultPrevented) return;
      const rect = control.getBoundingClientRect();
      const pulse = document.createElement('span');
      pulse.className = 'glass-pulse';
      pulse.setAttribute('aria-hidden', 'true');
      pulse.style.left = (event.detail ? event.clientX : rect.left + rect.width / 2) + 'px';
      pulse.style.top = (event.detail ? event.clientY : rect.top + rect.height / 2) + 'px';
      pulse.style.width = Math.max(62, Math.min(rect.width, 104)) + 'px';
      document.body.append(pulse);
      pulse.addEventListener('animationend', () => pulse.remove(), {once: true});
      setTimeout(() => pulse.remove(), 750);
      control.animate?.([{scale: '1'}, {scale: '.975'}, {scale: '1'}],
        {duration: 410, easing: 'cubic-bezier(.22, 1, .36, 1)'});

      if (!(control instanceof HTMLAnchorElement) || !control.hasAttribute('href') || control.target) return;
      const destination = new URL(control.href);
      if (destination.origin !== location.origin || destination.pathname === location.pathname ||
          !/(?:\.html|\/)$/.test(destination.pathname)) return;
      event.preventDefault();
      if (root.classList.contains('page-leaving')) return;
      root.classList.add('page-leaving');
      const navigate = () => location.assign(destination.href);
      const fallback = setTimeout(navigate, 760);
      pulse.addEventListener('animationstart', () => {
        clearTimeout(fallback);
        setTimeout(navigate, 310);
      }, {once: true});
    });
  });
})();
