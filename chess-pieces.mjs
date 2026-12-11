const contours = {
  p:'M8 5a4 4 0 1 1 6 3.5L16 17h3v3H5v-3h3l2-8.5A4 4 0 0 1 8 5Z',
  r:'M4 3h4v3h2V3h4v3h2V3h4v7l-4 3v4h3v3H5v-3h3v-4l-4-3Z',
  n:'M6 17c0-5 5-6 7-9l-5 2-4-2 5-5V1l5 2c5 2 6 7 4 14h2v3H5v-3Z',
  b:'M12 1c3 2 6 5 6 8 0 2-2 4-4 5l2 3h3v3H5v-3h3l2-3c-3-1-4-3-4-5 0-3 3-6 6-8Z',
  q:'M3 5l5 4 4-7 4 7 5-4-4 12h2v3H5v-3h2Z',
  k:'M11 1h2v3h3v2h-3v2c5-3 8 1 5 5l-2 4h3v3H5v-3h3l-2-4c-3-4 0-8 5-5V6H8V4h3Z',
};
const details = {n:'M12 6h.01',b:'M10 10l5-5',q:'M8 13h8',k:'M9 14h6'};
const ns = 'http://www.w3.org/2000/svg';
export function pieceShape(type, marked = false) {
  const icon=document.createElementNS(ns,'svg');
  icon.setAttribute('viewBox','0 0 24 22');
  icon.setAttribute('aria-hidden','true');
  const outline=document.createElementNS(ns,'path');
  outline.setAttribute('d',contours[type]);
  outline.setAttribute('class','piece-outline');
  icon.append(outline);
  if(details[type]){
    const detail=document.createElementNS(ns,'path');
    detail.setAttribute('d',details[type]);
    detail.setAttribute('class','piece-detail');
    icon.append(detail);
  }
  if (marked) {
    const number = document.createElementNS(ns,'text');
    number.setAttribute('x','12');
    number.setAttribute('y','19.4');
    number.setAttribute('text-anchor','middle');
    number.setAttribute('class','king-number');
    number.textContent='4';
    icon.append(number);
  }
  return icon;
}
