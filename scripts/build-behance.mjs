import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const home = new URL('../index.html', import.meta.url);
const data = new URL('../assets/behance/projects.json', import.meta.url);
const html = readFileSync(home, 'utf8');
const projects = JSON.parse(readFileSync(data, 'utf8').replace(/^\uFEFF/, ''));
const escape = text => String(text).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const marker = /<!-- behance:start -->[\s\S]*?<!-- behance:end -->/;
if (!marker.test(html)) throw new Error('Missing Behance archive markers');
const ids = new Set([...html.replace(marker, '').matchAll(/behance\.net\/gallery\/(\d+)/g)].map(match => match[1]));
const cards = projects.map(({ project, title, field, cover, caption }) => {
  const match = /^(\d+)\/[A-Za-z0-9-]+$/.exec(project);
  if (!match || ids.has(match[1]) || typeof title !== 'string' || !title.trim() ||
      typeof field !== 'string' || !field.trim() || typeof caption !== 'string' || !caption.trim() ||
      !/^[a-z0-9-]+\.webp$/.test(cover) ||
      !existsSync(new URL('../assets/behance/' + cover, import.meta.url))) {
    throw new Error('Invalid or duplicate Behance project: ' + project);
  }
  ids.add(match[1]);
  return `<li class="reveal archive-card"><div class="archive-card-turn">
  <div class="archive-face archive-front"><img class="behance-cover" src="assets/behance/${cover}" alt="" loading="lazy" decoding="async"><strong>${escape(title)}</strong><span>${escape(field)}</span></div>
  <div class="archive-face archive-back" id="archive-${match[1]}"><strong>${escape(title)}</strong><p>${escape(caption)}</p><a class="archive-project-link" href="https://www.behance.net/gallery/${project}">Кейс на Behance <span aria-hidden="true">↗</span></a></div>
</div><button hidden class="archive-toggle" type="button" aria-controls="archive-${match[1]}" aria-expanded="false" aria-label="Перевернуть карточку — ${escape(title)}"></button></li>`;
});
const output = html.replace(marker, () => '<!-- behance:start -->\n' + cards.join('\n') + '\n<!-- behance:end -->');
if (process.argv.includes('--check')) {
  if (output.replace(/\r\n/g, '\n') !== html.replace(/\r\n/g, '\n')) throw new Error('Rebuild the Behance archive');
} else {
  writeFileSync(home, output);
}
console.log(`${cards.length} Behance cards verified`);
