import { Chess } from './vendor/chess.mjs';

export const positionKey = game => game.fen().split(' ').slice(0,4).join(' ');
export function replay(moves) {
  const game = new Chess();
  const positions = new Map([[positionKey(game),1]]);
  for (const move of moves) record(game, positions, move);
  return {game,positions};
}
export function record(game, positions, move) {
  const played = game.move(move);
  const key = positionKey(game);
  positions.set(key,(positions.get(key) || 0)+1);
  return played;
}
export function adjudicate(game, positions) {
  if (game.isCheckmate()) return {winner:game.turn()==='w'?'b':'w', reason:'Мат'};
  if (game.isStalemate()) return {reason:'Пат'};
  if (game.isInsufficientMaterial()) return {reason:'Недостаточно материала'};
  if ((positions.get(positionKey(game)) || 0)>=5) return {reason:'Пятикратное повторение'};
  if (Number(game.fen().split(' ')[4])>=150) return {reason:'Правило 75 ходов'};
  return null;
}
export function canClaim(game, positions, intended) {
  if (!intended) return (positions.get(positionKey(game)) || 0)>=3 || game.isDrawByFiftyMoves();
  game.move(intended);
  try {
    return (positions.get(positionKey(game)) || 0)>=2 || game.isDrawByFiftyMoves();
  } finally { game.undo(); }
}
