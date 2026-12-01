const projects = {
  die4am: ['die4am', '#e7ff34', 'Магнитола в жёлто-чёрной графике die4am'],
  silentweb: ['Silentweb', '#78db61', 'Редакционная система Silentweb'],
  rassvet: ['RASSVET', '#c4b8ff', 'Спутник в CGI-фильме RASSVET'],
  skeletons: ['SKELETONS', '#ff857d', 'Ночная процессия в лунном свете'],
};
const channels = [...document.querySelectorAll('[data-channel]')];
const signal = document.querySelector('#signal');
const caseLink = document.querySelector('#case-link');
const activeChannel = document.querySelector('#active-channel');
function selectChannel(id) {
  const [name, accent, alt] = projects[id];
  channels.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.channel === id)));
  signal.src = 'assets/' + id + '.jpg';
  signal.alt = alt;
  activeChannel.textContent = name;
  caseLink.href = '#' + id;
  caseLink.textContent = 'Смотреть ' + name;
  document.documentElement.style.setProperty('--acid', accent);
}
channels.forEach(button => button.addEventListener('click', () => selectChannel(button.dataset.channel)));
let touchStart;
signal.addEventListener('touchstart', event => { touchStart = event.changedTouches[0].clientX; }, { passive: true });
signal.addEventListener('touchend', event => {
  const distance = event.changedTouches[0].clientX - touchStart;
  if (Math.abs(distance) < 60) return;
  const index = channels.findIndex(button => button.getAttribute('aria-pressed') === 'true');
  selectChannel(channels[(index + (distance < 0 ? 1 : 3)) % channels.length].dataset.channel);
}, { passive: true });

const titleForm = document.querySelector('#title-form');
const canvas = document.querySelector('#title-preview');
const ctx = canvas.getContext('2d');
const formats = {
  square: [1080, 1080, 'Квадрат 1:1'],
  story: [1080, 1920, 'Сторис 9:16'],
  wide: [1920, 1080, 'Видеотитр 16:9'],
};
function wrap(text, width) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/u)) {
    if (line && ctx.measureText(line + ' ' + word).width > width) {
      lines.push(line);
      line = '';
    }
    if (ctx.measureText(word).width > width) {
      for (const char of word) {
        if (ctx.measureText(line + char).width > width && line) {
          lines.push(line);
          line = '';
        }
        line += char;
      }
    } else {
      line += (line ? ' ' : '') + word;
    }
  }
  return line ? [...lines, line] : lines;
}
function drawTitle() {
  const input = Object.fromEntries(new FormData(titleForm));
  const [w, h] = formats[input.format];
  canvas.width = w;
  canvas.height = h;
  const acid = input.mode === 'acid';
  const base = acid ? '#e7ff34' : '#151314';
  const ink = acid ? '#12140e' : '#f1dedb';
  const mark = acid ? '#12140e' : '#fa6458';
  const margin = Math.round(Math.min(w, h) * .09);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, h * .88, w, h * .12);
  ctx.clip();
  ctx.fillStyle = mark;
  for (let x = -100; x < w + 160; x += acid ? 90 : 175) {
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.lineTo(x + 115, h * .88);
    ctx.lineTo(x + (acid ? 155 : 121), h * .88);
    ctx.lineTo(x + (acid ? 40 : 6), h);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = ink;
  ctx.font = '700 43px system-ui, sans-serif';
  ctx.fillText(input.artist.trim().toUpperCase(), margin, margin + 43, w - 2 * margin);
  ctx.fillText(input.date.trim().toUpperCase(), margin, h * .83, w - 2 * margin);
  const title = input.title.trim().toUpperCase() || 'ТВОЙ ТИТР';
  let size = Math.round(Math.min(w, h) * .2);
  let lines;
  do {
    ctx.font = `950 ${size}px system-ui, sans-serif`;
    lines = wrap(title, w - 2 * margin);
    if (size * lines.length < h * .46) break;
    size -= 3;
  } while (size > 38);
  const top = h * .49 - (lines.length - 1) * size * .47;
  lines.forEach((line, index) => ctx.fillText(line, margin, top + index * size * .94, w - 2 * margin));
}
titleForm.addEventListener('input', drawTitle);
titleForm.addEventListener('submit', event => event.preventDefault());
drawTitle();
document.querySelector('#download').addEventListener('click', () => {
  canvas.toBlob(blob => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'whytheweekest-title.png';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
});

const config = document.querySelector('meta[name="estimate-api"]')?.content;
const form = document.querySelector('#estimate-form');
const detail = document.querySelector('#quote-detail');
const status = document.querySelector('#quote-status');
const copyStatus = document.querySelector('#copy-status');
const telegram = document.querySelector('#telegram');
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 2 });
let estimate;
let format;
let generation = 0;
function message() {
  const values = Object.fromEntries(new FormData(form));
  const service = form.elements.service.selectedOptions[0].textContent;
  return [
    'Привет! Хочу обсудить проект' + (values.project.trim() ? ' «' + values.project.trim() + '».' : '.'),
    'Услуга: ' + service,
    format && 'Формат: ' + format,
    values.service !== 'custom' && `Объём: ${values.quantity} × ${values.seconds} сек.`,
    values.deadline && 'Срок: ' + values.deadline.split('-').reverse().join('.'),
    'Предварительная оценка: ' + (estimate ? money.format(estimate.total) : 'уточняется'),
    values.brief.trim() && 'Бриф: ' + values.brief.trim(),
  ].filter(Boolean).join('\n');
}
function refreshTelegram() {
  const url = new URL('https://t.me/kingofskeletons');
  url.searchParams.set('text', message());
  telegram.href = url.href;
}
function clearEstimate() {
  generation++;
  estimate = undefined;
  detail.hidden = true;
  status.textContent = 'Нажми «Рассчитать», чтобы обновить смету.';
  copyStatus.textContent = '';
  refreshTelegram();
}
form.addEventListener('input', clearEstimate);
document.querySelector('#transfer').addEventListener('click', () => {
  const input = Object.fromEntries(new FormData(titleForm));
  form.elements.project.value = input.title;
  form.elements.service.value = input.format === 'wide' ? 'titles' : 'type';
  format = formats[input.format][2];
  clearEstimate();
  location.hash = 'estimate';
  form.elements.project.focus();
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
document.querySelector('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(message());
    copyStatus.textContent = 'Бриф скопирован.';
  } catch {
    copyStatus.textContent = 'Открой черновик через Telegram.';
  }
});
refreshTelegram();
