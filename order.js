initializeEstimate();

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
    const en = document.documentElement.lang === 'en';
    const phrase = (ru, english) => en ? english : ru;
    const translated = outputs.map(value => window.wwTranslate?.(value) ?? value);
    return [
      phrase('Привет!', 'Hello!'),
      phrase('Хочу обсудить проект', 'I would like to discuss a project') + (values.project.trim() ? ' «' + values.project.trim() + '».' : '.'),
      values.service !== 'custom' && phrase('Услуга: ', 'Service: ') + service,
      outputs.length && phrase('Нужно: ', 'Deliverables: ') + translated.join(', '),
      values.quantity && values.seconds && phrase('Объём: ', 'Scope: ') + `${values.quantity} × ${values.seconds}` + phrase(' сек.', ' sec.'),
      values.deadline && phrase('Срок: ', 'Deadline: ') + values.deadline.split('-').reverse().join('.'),
      estimate && phrase('Предварительная оценка: ', 'Preliminary estimate: ') + money.format(estimate.total),
      values.brief.trim() && phrase('Бриф: ', 'Brief: ') + values.brief.trim(),
      values.references.trim() && phrase('Референсы: ', 'References: ') + values.references.trim(),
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
  document.addEventListener('ww-language-change', refreshTelegram);
  showDeliverables();
  refreshTelegram();
}
