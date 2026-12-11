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
      (header.querySelector('nav') || header).append(switcher);
    }

    const hoverControls = '.button,.order-nav,.catalog-layout,.supply-back,.case-materials a,.chess-actions button,.supply-filter-menu summary';
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      for (const control of document.querySelectorAll(hoverControls)) {
        followPointer(control, '--hover-x', '--hover-y', 3);
      }
    }

    const banner = document.querySelector('.orbit-banner');
    if (banner) {
      followPointer(banner, '--dots-x', '--dots-y', 28);
      const wave = document.createElement('span');
      wave.className = 'orbit-dot-wave';
      wave.setAttribute('aria-hidden', 'true');
      banner.append(wave);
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
        const reach = Math.hypot(Math.max(Math.abs(x), Math.abs(dots.width - x)),
          Math.max(Math.abs(y), Math.abs(dots.height - y)));
        wave.style.setProperty('--wave-origin', x + 'px ' + y + 'px');
        const startedAt = performance.now();

        function expand(now) {
          const progress = Math.min(1, (now - startedAt) / 1050);
          const radius = (reach + 22) * (1 - (1 - progress) ** 1.35);
          wave.style.setProperty('--wave-radius', radius + 'px');
          wave.style.opacity = Math.min(1, progress * 10) * (1 - progress) ** 1.4;
          ripple = progress < 1 ? requestAnimationFrame(expand) : undefined;
        }
        wave.style.opacity = 0;
        ripple = requestAnimationFrame(expand);
      });
    }

    function followPointer(element, horizontal, vertical, distance) {
      let bounds;
      element.addEventListener('pointerenter', () => { bounds = element.getBoundingClientRect(); });
      element.addEventListener('pointermove', event => {
        if (reducedMotion.matches || event.pointerType === 'touch') return;
        bounds ??= element.getBoundingClientRect();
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
