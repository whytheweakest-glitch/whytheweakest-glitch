import { pieceShape } from './chess-pieces.mjs';
import { replay, record, adjudicate, canClaim } from './chess-rules.mjs';

const room = document.querySelector('#chess');
const board = document.querySelector('#board');
const status = document.querySelector('#chess-status');
const history = document.querySelector('#chess-history');
const reward = document.querySelector('#chess-reward');
const newGame = document.querySelector('#chess-new');
const claim = document.querySelector('#chess-claim');
const resign = document.querySelector('#chess-resign');
const promotion = document.querySelector('#chess-promotion');
const key = 'whytheweekest-chess-v1';
const names = {k:'король',q:'ферзь',r:'ладья',b:'слон',n:'конь',p:'пешка'};
let player = 'w', moves = [], result = null, selected, focused = 'e2', intended, promotionMoves;
let {game, positions} = replay(moves);
let worker, request = 0, pending = false, fault = false;

try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved && ['w','b'].includes(saved.player) && Array.isArray(saved.moves)) {
    ({game,positions} = replay(saved.moves));
    ({player,moves} = saved);
    result = adjudicate(game,positions);
    if (!result && saved.result?.reason === 'Сдача') result = {winner:player==='w'?'b':'w',reason:'Сдача'};
    if (!result && saved.result?.reason === 'Ничья по требованию') result = {reason:saved.result.reason};
  }
} catch {}

function save() {
  try { localStorage.setItem(key,JSON.stringify({player,moves,result})); } catch {}
}
function legal() {
  return selected && !result && game.turn()===player ? game.moves({square:selected,verbose:true}) : [];
}
function render() {
  const restoreFocus = board.contains(document.activeElement);
  const options = legal();
  const last = moves.at(-1);
  const pieces = game.board().flat();
  board.replaceChildren();
  const squares = Array.from({length:64},(_,i) => 'abcdefgh'[i%8]+(8-Math.floor(i/8)));
  if (player==='b') squares.reverse();
  for (const [selector, labels] of [
    ['.chess-ranks',squares.filter((_,index)=>index%8===0).map(square=>square[1])],
    ['.chess-files',squares.slice(0,8).map(square=>square[0])],
  ]) {
    document.querySelector(selector).replaceChildren(...labels.map(label=>{
      const coordinate=document.createElement('span');
      coordinate.textContent=label;
      return coordinate;
    }));
  }
  for (const square of squares) {
    const piece = pieces.find(item=>item?.square===square);
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.square = square;
    button.className = 'square ' + ((square.charCodeAt(0)+Number(square[1]))%2 ? 'light' : 'dark');
    button.tabIndex = square===focused ? 0 : -1;
    button.setAttribute('aria-label',piece ? square+' '+(piece.color==='w'?'белые':'чёрные')+' '+names[piece.type] : square);
    button.setAttribute('aria-pressed',String(square===selected));
    if (square===last?.from || square===last?.to) button.classList.add('last');
    if (options.some(move=>move.to===square)) button.classList.add('legal');
    if (piece?.type==='k' && piece.color===game.turn() && game.inCheck()) button.classList.add('check');
    if (piece) {
      const icon = document.createElement('span');
      icon.className = 'piece '+piece.color+(piece.color==='w' && piece.type==='k'?' king':'');
      icon.setAttribute('aria-hidden','true');
      icon.append(pieceShape(piece.type, piece.color==='w' && piece.type==='k'));
      button.append(icon);
    }
    board.append(button);
  }
  if (restoreFocus) squareButton(focused)?.focus({preventScroll:true});
  const won = result?.winner===player;
  reward.hidden = !won;
  room.dataset.outcome = result ? (result.winner ? (won ? 'win' : 'loss') : 'draw') : '';
  newGame.hidden = !result;
  newGame.textContent = result && !result.winner ? 'Сыграть ещё' : 'Новая партия';
  status.textContent = result ? result.reason+' · '+(result.winner?(won?'Победа':'Поражение'):'Ничья')
    : fault ? 'Движок недоступен. Открой партию снова, чтобы повторить.'
    : (game.turn()===player?'Твой ход':'ИИ думает')+(game.inCheck()?' · шах':'');
  claim.hidden = Boolean(result || game.turn()!==player || (!canClaim(game,positions) && !intended));
  claim.textContent = intended && !canClaim(game,positions) ? 'Ничья этим ходом' : 'Потребовать ничью';
  resign.disabled = Boolean(result);
  history.replaceChildren(...game.history().map((san,i)=>{
    const row=document.createElement('li');
    row.textContent=(Math.floor(i/2)+1)+(i%2?'… ':'. ')+san;
    return row;
  }));
  history.scrollTop=history.scrollHeight;
}
function squareButton(square) { return board.querySelector('[data-square="'+square+'"]'); }
function play(move) {
  const origin = squareButton(move.from)?.getBoundingClientRect();
  const {from,to,promotion} = record(game,positions,move);
  moves.push({from,to,promotion});
  result = adjudicate(game,positions);
  selected = intended = undefined;
  save();
  render();
  const destination = squareButton(to);
  if (origin && destination && !dropMove && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const landing = destination.getBoundingClientRect();
    destination.querySelector('.piece')?.animate([
      {translate: (origin.left-landing.left)+'px '+(origin.top-landing.top)+'px', scale:1.04},
      {translate:'0 0', scale:1},
    ], {duration:280,easing:'cubic-bezier(.22,.75,.30,1)'});
    destination.animate([{filter:'brightness(1.13)'},{filter:'brightness(1)'}],
      {duration:340,easing:'ease-out'});
  }
  askAI();
}
function askAI() {
  if (room.hidden || pending || fault || result || game.turn()===player) return;
  if (canClaim(game,positions)) {
    result={reason:'Ничья по требованию'};
    save();render();return;
  }
  try {
    if (!worker) {
      worker = new Worker(new URL('./chess-worker.mjs',import.meta.url),{type:'module'});
      worker.onmessage = ({data})=>{
        if (data.id!==request || !pending) return;
        pending=false;
        if (result || game.turn()===player) return;
        if (!data.move) { fault=true;render();return; }
        if (canClaim(game,positions,data.move)) {
          result={reason:'Ничья по требованию'};save();render();return;
        }
        play(data.move);
      };
      worker.onerror = ()=>{pending=false;fault=true;worker.terminate();worker=undefined;render();};
    }
    pending=true;
    worker.postMessage({id:++request,fen:game.fen(),recent:game.history({verbose:true}).slice(-16).map(move=>move.after.split(' ').slice(0,4).join(' '))});
  } catch { pending=false;fault=true;render(); }
}
function choose(square) {
  if (result || game.turn()!==player) return;
  focused=square;
  const matching=legal().filter(move=>move.to===square);
  if (matching.length>1) {
    promotionMoves=matching;
    promotion.returnValue='';
    promotion.showModal();
  } else if (matching.length) {
    tryPlayerMove(matching[0]);
  } else {
    intended=undefined;
    selected=game.get(square)?.color===player && selected!==square?square:undefined;
    render();
  }
}
function tryPlayerMove(move) {
  if (!canClaim(game,positions) && canClaim(game,positions,move) && intended!==move.san) {
    intended=move.san;render();
    status.textContent='Можно потребовать ничью этим ходом. Повторный выбор клетки сделает ход.';
  } else play(move);
}
promotion.addEventListener('close',()=>{
  const move=promotionMoves?.find(item=>item.promotion===promotion.returnValue);
  promotionMoves=undefined;
  if (move && !result && game.turn()===player) tryPlayerMove(move);
  squareButton(focused)?.focus();
});
let drag;
let suppressDragClick = false;
let dropMove = false;
board.addEventListener('pointerdown', event => {
  suppressDragClick = false;
  const cell = event.target.closest('.square');
  if (!event.isPrimary || event.button!==0 || !cell || result || game.turn()!==player) return;
  if (game.get(cell.dataset.square)?.color!==player) return;
  drag={id:event.pointerId,from:cell.dataset.square,x:event.clientX,y:event.clientY};
});
window.addEventListener('pointermove', event => {
  if (drag?.id!==event.pointerId) return;
  if (event.pointerType==='mouse' && !(event.buttons & 1)) { cancelDrag(); return; }
  if (!drag.ghost) {
    if (Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<6) return;
    const source=squareButton(drag.from);
    board.setPointerCapture(event.pointerId);
    drag.ghost=source.querySelector('.piece').cloneNode(true);
    drag.ghost.classList.add('piece-drag-ghost');
    drag.ghost.style.width=drag.ghost.style.height=source.clientWidth*.79+'px';
    drag.ghost.setAttribute('aria-hidden','true');
    room.append(drag.ghost);
    selected=focused=drag.from;
    intended=undefined;
    render();
    squareButton(drag.from).classList.add('drag-source');
  }
  drag.ghost.style.left=event.clientX+'px';
  drag.ghost.style.top=event.clientY+'px';
});
function cancelDrag(){
  if (!drag) return;
  if (board.hasPointerCapture(drag.id)) board.releasePointerCapture(drag.id);
  drag.ghost?.remove();
  squareButton(drag.from)?.classList.remove('drag-source');
  drag=undefined;
}
window.addEventListener('pointerup', event => {
  if (drag?.id!==event.pointerId) return;
  const from=drag.from;
  const dropped=Boolean(drag.ghost);
  cancelDrag();
  if (!dropped) return;
  suppressDragClick=true;
  const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('#board [data-square]');
  if (target && target.dataset.square!==from && legal().some(move=>move.to===target.dataset.square)) {
    dropMove=true;
    try { choose(target.dataset.square); } finally { dropMove=false; }
  }
});
window.addEventListener('pointercancel',cancelDrag);
window.addEventListener('blur',cancelDrag);
board.addEventListener('click',event=>{
  if (suppressDragClick && event.detail) { suppressDragClick=false; return; }
  const square=event.target.closest('[data-square]')?.dataset.square;
  if (square) choose(square);
});
board.addEventListener('keydown',event=>{
  const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-8,ArrowDown:8}[event.key];
  if (!step || !event.target.matches('[data-square]')) return;
  event.preventDefault();
  const nodes=[...board.children];
  const i=nodes.indexOf(event.target), next=i+step;
  if (!nodes[next] || (Math.abs(step)===1 && Math.floor(i/8)!==Math.floor(next/8))) return;
  event.target.tabIndex=-1;
  nodes[next].tabIndex=0;
  focused=nodes[next].dataset.square;
  nodes[next].focus();
});
newGame.onclick=()=>{
  if (!result) return;
  request++; pending=false;fault=false;
  worker?.terminate();worker=undefined;
  player='w';moves=[];result=null;selected=intended=undefined;focused=player==='w'?'e2':'e7';
  ({game,positions}=replay(moves));save();render();askAI();
};
resign.onclick=()=>{
  request++;pending=false;
  result={winner:player==='w'?'b':'w',reason:'Сдача'};save();render();
};
claim.onclick=()=>{
  if (!result && game.turn()===player && (canClaim(game,positions) || intended)) {
    result={reason:'Ничья по требованию'};save();render();
  }
};
render();
askAI();

let hoveredSquare;
function clearPieceMotion(){
  hoveredSquare?.style.removeProperty('--piece-x');
  hoveredSquare?.style.removeProperty('--piece-y');
  hoveredSquare=undefined;
}
board.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cell=event.target.closest('.square');
  if(cell!==hoveredSquare) clearPieceMotion();
  if(!cell?.querySelector('.piece')) return;
  hoveredSquare=cell;
  const bounds=cell.getBoundingClientRect();
  cell.style.setProperty('--piece-x',((event.clientX-bounds.left)/bounds.width-.5)*2);
  cell.style.setProperty('--piece-y',((event.clientY-bounds.top)/bounds.height-.5)*2);
});
board.addEventListener('pointerleave',clearPieceMotion);
