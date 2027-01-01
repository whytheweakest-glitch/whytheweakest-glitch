for (const card of document.querySelectorAll('.archive-card')) {
  const toggle = card.querySelector('.archive-toggle');
  const front = card.querySelector('.archive-front');
  const back = card.querySelector('.archive-back');
  const setSide = flipped => {
    card.classList.toggle('is-flipped', flipped);
    toggle.setAttribute('aria-expanded', String(flipped));
    front.inert = flipped;
    back.inert = !flipped;
  };
  const flip = () => setSide(!card.classList.contains('is-flipped'));
  card.classList.add('can-flip');
  toggle.hidden = false;
  setSide(false);
  card.addEventListener('click', event => {
    if (event.target.closest('a')) return;
    flip();
  });

  card.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const bounds = card.getBoundingClientRect();
    card.style.setProperty('--shine-x', (event.clientX - bounds.left) / bounds.width * 100 + '%');
    card.style.setProperty('--shine-y', (event.clientY - bounds.top) / bounds.height * 100 + '%');
  }, {passive: true});
}

const header = document.querySelector('.portfolio-home header');
const navigation = header?.querySelector('nav');
if (navigation) {
  const dock = document.createElement('nav');
  dock.className = 'portfolio-dock';
  dock.setAttribute('aria-label', 'Быстрая навигация');
  dock.inert = true;
  const items = [...navigation.querySelectorAll('a')].map(link => link.cloneNode(true));
  const order = items.find(link => link.classList.contains('order-nav'));
  const compact = (items.find(link => link.classList.contains('nav-contact')) || order).cloneNode(true);
  compact.className = 'dock-compact';
  const expanded = document.createElement('div');
  expanded.className = 'dock-expanded';
  order.textContent = 'Заказ';
  expanded.append(...items);
  dock.append(compact, expanded);
  document.body.append(dock);
  document.body.classList.add('has-portfolio-dock');

  const mobile = matchMedia('(max-width:680px)');
  let frame = 0;
  function update() {
    frame = 0;
    const distance = -header.getBoundingClientRect().bottom;
    const visible = mobile.matches && distance >= 0;
    const open = visible && distance >= 104;
    dock.dataset.state = !visible ? 'hidden' : open ? 'expanded' : 'compact';
    dock.inert = !visible;
    compact.inert = open;
    expanded.inert = !open;
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', schedule, {passive: true});
  window.addEventListener('pageshow', schedule);
  mobile.addEventListener('change', schedule);
  update();
}
