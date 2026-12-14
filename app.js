const projects = {
  die4am: ['die4am', '#e7ff34', 'Магнитола в жёлто-чёрной графике die4am'],
  silentweb: ['Silentweb', '#78db61', 'Мобильный обзор Splinter Cell в айдентике Silentweb', 'silentweb-cover.webp'],
  rassvet: ['RASSVET', '#c4b8ff', 'Спутник в CGI-фильме RASSVET'],
  skeletons: ['SKELETONS', '#ff857d', 'Ночная процессия в лунном свете'],
};

if (document.querySelector('.hero')) initializeCarousel();
if (document.querySelector('#estimate-form')) initializeEstimate();

function initializeEstimate() {
  const config = document.querySelector('meta[name="estimate-api"]')?.content;
  const form = document.querySelector('#estimate-form');
  const detail = document.querySelector('#quote-detail');
  const status = document.querySelector('#quote-status');
  const copyStatus = document.querySelector('#copy-status');
  const telegram = document.querySelector('#telegram');
  const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 2 });
  const options = document.querySelector('#estimate-options');
  const copy = document.querySelector('#copy');
  const deliverables = {
    custom: ['Айдентика', 'Упаковка', 'Сайт / интерфейс', 'Нужен совет'],
    type: ['Анимация логотипа', 'Текст для ролика', 'Графика для соцсетей'],
    titles: ['Заставка', 'Имена и подписи', 'Финальные титры'],
    cgi: ['Рендеры для карточки товара', 'Предметная анимация', 'Рекламный визуал'],
  };
  const deliverableGroups = new Map();
  for (const [service, choices] of Object.entries(deliverables)) {
    const group = document.createElement('fieldset');
    group.className = 'order-deliverables';
    const legend = document.createElement('legend');
    legend.textContent = 'Что должно получиться?';
    group.append(legend);
    for (const choice of choices) {
      const label = document.createElement('label');
      label.className = 'order-chip';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.name = 'deliverable';
      input.value = choice;
      label.append(input, choice);
      group.append(label);
    }
    document.querySelector('#order-deliverable-options').append(group);
    deliverableGroups.set(service, group);
  }
  function showDeliverables() {
    for (const [service, group] of deliverableGroups) {
      group.disabled = group.hidden = service !== form.elements.service.value;
    }
  }
  let estimate;
  let generation = 0;
  function message() {
    const data = new FormData(form);
    const values = Object.fromEntries(data);
    const outputs = data.getAll('deliverable');
    const service = form.querySelector('[name=service]:checked').labels[0].querySelector('strong').textContent;
    return [
      'Привет!',
      'Хочу обсудить проект' + (values.project.trim() ? ' «' + values.project.trim() + '».' : '.'),
      values.service !== 'custom' && 'Услуга: ' + service,
      outputs.length && 'Нужно: ' + outputs.join(', '),
      values.quantity && values.seconds && `Объём: ${values.quantity} × ${values.seconds} сек.`,
      values.deadline && 'Срок: ' + values.deadline.split('-').reverse().join('.'),
      estimate && 'Предварительная оценка: ' + money.format(estimate.total),
      values.brief.trim() && 'Бриф: ' + values.brief.trim(),
      values.references.trim() && 'Референсы: ' + values.references.trim(),
    ].filter(Boolean).join('\n');
  }
  function refreshTelegram() {
    const draft = message();
    telegram.href = 'https://t.me/kingofskeletons?text=' + encodeURIComponent(draft);
    document.querySelector('#order-draft-text').textContent = draft;
  }
  function clearEstimate() {
    generation++;
    estimate = undefined;
    detail.hidden = true;
    options.hidden = options.disabled = !config || form.elements.service.value === 'custom';
    status.textContent = '';
    copyStatus.textContent = '';
    refreshTelegram();
  }
  form.addEventListener('input', event => {
    if (event.target.name === 'service') showDeliverables();
    clearEstimate();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    clearEstimate();
    const request = generation;
    const values = Object.fromEntries(new FormData(form));
    if (values.service === 'custom') {
      status.textContent = 'Цена уточняется по брифу.';
      return;
    }
    if (!config) {
      status.textContent = 'Сервер расчёта ещё не подключён. Можно отправить бриф для оценки.';
      return;
    }
    status.textContent = 'Рассчитываю…';
    try {
      const response = await fetch(config, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service: values.service, level: Number(values.level), rush: values.rush,
          quantity: Number(values.quantity), seconds: Number(values.seconds),
        }),
      });
      if (!response.ok) throw new Error('Estimate failed');
      const result = await response.json();
      if (request !== generation) return;
      if (![result.total, result.advance, result.balance].every(Number.isFinite)) throw new Error('Invalid estimate');
      estimate = result;
      status.textContent = 'Итого ' + money.format(result.total);
      detail.textContent = 'Предоплата ' + money.format(result.advance) + '\nОстаток ' + money.format(result.balance);
      detail.hidden = false;
      refreshTelegram();
    } catch {
      if (request === generation) status.textContent = 'Смету сейчас получить не удалось. Можно отправить бриф для оценки.';
    }
  });
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(message());
      copyStatus.textContent = 'Бриф скопирован.';
    } catch {
      copyStatus.textContent = 'Открой черновик через Telegram.';
    }
  });
  showDeliverables();
  refreshTelegram();
}

function initializeCarousel() {
  const hero = document.querySelector('.hero');
  const stage = document.querySelector('.hero-art');
  const signal = document.querySelector('#signal');
  const video = document.querySelector('#signal-video');
  const caseLink = document.querySelector('#case-link');
  const indicators = document.querySelector('.channels');
  const progress = document.querySelector('.slide-track span');
  const clips = new Set(['die4am', 'rassvet', 'skeletons']);
  const slides = Object.entries(projects);
  const duration = 15000;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  let timer;
  let animation;
  let touchStart;
  let visible = !('IntersectionObserver' in window);
  let clipGeneration = 0;
  let introPlayed = false;
  const buttons = slides.map(([, [name]], i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', 'Слайд ' + (i + 1) + ': ' + name);
    button.addEventListener('click', () => select(i));
    indicators.append(button);
    return button;
  });

  function stopClip() {
    clipGeneration++;
    video.pause();
    video.hidden = true;
    if (video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
  }

  function playClip(id) {
    if (!clips.has(id)) return;
    const generation = ++clipGeneration;
    video.muted = true;
    video.src = 'assets/' + id + '.mp4';
    video.play().then(() => {
      if (generation === clipGeneration) video.hidden = false;
    }).catch(() => {
      if (generation === clipGeneration) stopClip();
    });
  }

  function schedule() {
    clearTimeout(timer);
    animation?.cancel();
    stopClip();
    if (!visible || document.hidden) return;
    animation = progress.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
      duration, fill: 'forwards', easing: 'linear',
    });
    timer = setTimeout(() => select((index + 1) % slides.length), duration);
    playClip(slides[index][0]);
  }

  function select(next) {
    const direction = next === (index + slides.length - 1) % slides.length ? -1 : 1;
    index = next;
    const [id, [name, accent, alt, cover = id + '.jpg']] = slides[index];
    buttons.forEach((button, i) => button.setAttribute('aria-current', i === index ? 'true' : 'false'));
    signal.src = 'assets/' + cover;
    signal.alt = alt;
    caseLink.href = '#' + id;
    caseLink.setAttribute('aria-label', 'Смотреть проект ' + name);
    hero.style.setProperty('--acid', accent);
    if (!motion.matches) {
      stage.getAnimations().forEach(effect => effect.cancel());
      stage.animate([
        { opacity: .63, translate: `${direction * 8}px 0` },
        { opacity: 1, translate: '0 0' },
      ], { duration: 280, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    }
    schedule();
  }

  function showIntro() {
    if (introPlayed) return;
    introPlayed = true;
    hero.classList.add('show-intro');
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      const inView = entry.isIntersecting;
      if (inView === visible) return;
      visible = inView;
      if (inView) showIntro();
      schedule();
    });
    observer.observe(stage);
  } else {
    showIntro();
  }
  motion.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', schedule);
  stage.addEventListener('touchstart', event => { touchStart = event.changedTouches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', event => {
    const distance = event.changedTouches[0].clientX - touchStart;
    if (Math.abs(distance) >= 60) select((index + (distance < 0 ? 1 : slides.length - 1)) % slides.length);
  }, { passive: true });
  indicators.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const next = (index + (event.key === 'ArrowRight' ? 1 : slides.length - 1)) % slides.length;
    select(next);
    buttons[next].focus();
  });
  select(0);
}

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.animate([
        { opacity: .2, translate: '0 12px', scale: '.985' },
        { opacity: 1, translate: '0 0', scale: '1' },
      ], { duration: 760, easing: 'cubic-bezier(.22, 1, .36, 1)' });
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });
  document.querySelectorAll('.reveal, .split, .hero-copy, .preview-frame, .brand-banner').forEach(element => {
    if (!element.matches('.case, .behance-archive li')) observer.observe(element);
  });
}

if ('IntersectionObserver' in window) {
  const caseObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio < .12) continue;
      entry.target.classList.add('case-entered');
      caseObserver.unobserve(entry.target);
    }
  }, { threshold: .12 });
  document.querySelectorAll('.case, .behance-archive li').forEach(card => caseObserver.observe(card));
}

if ('IntersectionObserver' in window) {
  const markerObserver = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle('mark-visible', entry.isIntersecting);
  }, { threshold: .12 });
  document.querySelectorAll('.poster-marks > *, .frame-marks i').forEach(mark => markerObserver.observe(mark));
}

const casePreviews = document.querySelectorAll('.case-cover video');
if (casePreviews.length && 'IntersectionObserver' in window) {
  const visiblePreviews = new Set();

  function updatePreview(video) {
    if (!document.hidden && visiblePreviews.has(video)) {
      const entrance = video.closest('article').getAnimations().find(animation =>
        animation.playState === 'running' && /^case-arrive/.test(animation.animationName ?? '')
      );
      if (entrance) {
        const resume = () => updatePreview(video);
        entrance.finished.then(resume, resume);
        return;
      }
      video.play().catch(() => {
        // Leave the native play control available when autoplay is blocked.
      });
    } else {
      video.pause();
    }
  }

  const previewObserver = new IntersectionObserver(entries => {
    for (const { target, intersectionRatio } of entries) {
      if (intersectionRatio >= .4) visiblePreviews.add(target);
      else visiblePreviews.delete(target);
      updatePreview(target);
    }
  }, { threshold: .4 });

  casePreviews.forEach(video => previewObserver.observe(video));
  document.addEventListener('visibilitychange', () => visiblePreviews.forEach(updatePreview));
}

for (const card of document.querySelectorAll('article.case, .behance-archive li, .supply-card, .supply-drop')) {
  card.addEventListener('mousemove', event => {
    const rect = card.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
    const y = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
    card.style.setProperty('--case-x', x);
    card.style.setProperty('--case-y', y);
  }, { passive: true });

  card.addEventListener('mouseleave', () => {
    card.style.removeProperty('--case-x');
    card.style.removeProperty('--case-y');
  });
}

if (document.querySelector('.poster-marks, .frame-marks, .work-signal')) {
  const root = document.documentElement;
  let frame = 0;
  let x = 0;
  let y = 0;
  function paintGraphics() {
    frame = 0;
    const phase = window.scrollY / 190;
    root.style.setProperty('--mark-x', x * 18 + Math.sin(phase) * 9 + 'px');
    root.style.setProperty('--mark-y', y * 13 + Math.sin(phase * .85) * 15 + 'px');
    root.style.setProperty('--mark-turn', x * 28 + Math.sin(phase) * 12 + 'deg');
  }
  function queueGraphics() {
    if (!frame) frame = requestAnimationFrame(paintGraphics);
  }
  window.addEventListener('scroll', queueGraphics, { passive: true });
  window.addEventListener('resize', queueGraphics, { passive: true });
  window.addEventListener('mousemove', event => {
    x = event.clientX / window.innerWidth * 2 - 1;
    y = event.clientY / window.innerHeight * 2 - 1;
    queueGraphics();
  }, { passive: true });
  root.addEventListener('mouseleave', () => {
    x = y = 0;
    queueGraphics();
  });
  queueGraphics();
}
