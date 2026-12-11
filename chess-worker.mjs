import { Chess } from './vendor/chess.mjs';

const material = { p:100, n:320, b:330, r:500, q:900, k:0 };
const files = 'abcdefgh';
// chess.js 1.4.0 exposes these internal operations in the pinned ESM build.
// Search avoids public SAN generation and history bookkeeping at every node.
const square = index => files[index & 7] + (8 - (index >> 4));
const distance = (a,b) => Math.max(Math.abs(a.square.charCodeAt(0)-b.square.charCodeAt(0)),Math.abs(a.square[1]-b.square[1]));
function evaluate(game) {
  const turn = game.turn();
  const pieces = game.board().flat().filter(Boolean);
  const endgame = pieces.reduce((sum,piece)=>sum+material[piece.type],0)<2200;
  let score = pieces.reduce((sum,piece)=>{
    const rank = Number(piece.square[1]);
    const file = piece.square.charCodeAt(0)-97;
    const center = 7-Math.abs(file-3.5)-Math.abs(rank-4.5);
    const advance = piece.color==='w'?rank-2:7-rank;
    const position = piece.type==='k' ? center*(endgame?9:-6)
      : piece.type==='p' ? advance*(endgame?12:5) : center*(piece.type==='n'?9:4);
    return sum+(piece.color===turn?1:-1)*(material[piece.type]+position);
  },0);
  if (endgame && Math.abs(score)>400) {
    const winning = score>0?turn:turn==='w'?'b':'w';
    const stronger = pieces.find(p=>p.type==='k' && p.color===winning);
    const weaker = pieces.find(p=>p.type==='k' && p.color!==winning);
    const rank = Number(weaker.square[1]);
    const file = weaker.square.charCodeAt(0)-97;
    const edge = Math.min(file,7-file,rank-1,8-rank);
    score += Math.sign(score)*((3-edge)*42+(7-distance(stronger,weaker))*18);
  }
  return score;
}
function ordered(game) {
  return game._moves().sort((a,b)=>priority(b)-priority(a));
}
function priority(move) {
  return (material[move.captured] || 0)*10+(material[move.promotion] || 0)-(move.captured?material[move.piece]:0);
}
function search(game, depth, alpha, beta, quiescence = 2) {
  const legal = ordered(game);
  const inCheck = game.inCheck();
  if (!legal.length) return inCheck ? -100000-depth : 0;
  if (game.isInsufficientMaterial()) return 0;
  if (depth<=0) {
    const score=evaluate(game);
    if (!quiescence) return score;
    if (!inCheck) {
      if (score>=beta) return score;
      alpha=Math.max(alpha,score);
    }
  }
  for(const move of legal) {
    if(depth<=0 && !inCheck && !move.captured && !move.promotion) continue;
    game._makeMove(move);
    const score=-search(game,depth-1,-beta,-alpha,depth>0?quiescence:quiescence-1);
    game._undoMove();
    alpha=Math.max(alpha,score);
    if(alpha>=beta) break;
  }
  return alpha;
}
export function chooseMove(fen, random = Math.random, recent = []) {
  const game=new Chess(fen);
  const endgame=game.board().flat().filter(Boolean).length<=12;
  const depth=endgame?4:random()<.75?2:3;
  const ranked=ordered(game).map(move=>{
    game._makeMove(move);
    let score=-search(game,depth-1,-Infinity,Infinity);
    if(endgame && score>150 && score<90000) {
      const key=game.fen().split(' ').slice(0,4).join(' ');
      score-=recent.filter(position=>position===key).length*65;
    }
    game._undoMove();
    return {move,score};
  }).sort((a,b)=>b.score-a.score);
  if(!ranked.length) return null;
  const band=endgame?10:random()<.18?78:20;
  const candidates=ranked.filter(item=>ranked[0].score-item.score<=band).slice(0,4);
  const move=candidates[Math.floor(random()*candidates.length)].move;
  return {from:square(move.from),to:square(move.to),promotion:move.promotion};
}
if (typeof self !== 'undefined') self.addEventListener('message',({data})=>
  self.postMessage({id:data.id,move:chooseMove(data.fen,Math.random,data.recent)}));
