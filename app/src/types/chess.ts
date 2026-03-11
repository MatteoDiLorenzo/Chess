export type PieceType = 'p' | 'r' | 'n' | 'b' | 'q' | 'k';
export type PieceColor = 'w' | 'b';

export interface Piece {
  type: PieceType;
  color: PieceColor;
}

export interface Square {
  row: number;
  col: number;
}

export interface Move {
  from: string;
  to: string;
  promotion?: PieceType;
}

export interface GameState {
  fen: string;
  turn: PieceColor;
  isCheck: boolean;
  isCheckmate: boolean;
  isDraw: boolean;
  isStalemate: boolean;
  isGameOver: boolean;
}

export interface Player {
  id: string;
  color: PieceColor;
  name: string;
}

export interface GameRoom {
  id: string;
  whitePlayer?: Player;
  blackPlayer?: Player;
  gameState: GameState;
  moves: string[];
  createdAt: number;
}
