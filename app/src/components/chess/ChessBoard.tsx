import React from 'react';
import { ChessPiece } from './ChessPiece';
import { cn } from '@/lib/utils';

interface ChessBoardProps {
  fen: string;
  selectedSquare: string | null;
  validMoves: string[];
  onSquareClick: (square: string) => void;
  isFlipped?: boolean;
}

// Convert FEN to board representation
const parseFen = (fen: string): (string | null)[][] => {
  const board: (string | null)[][] = Array(8).fill(null).map(() => Array(8).fill(null));
  const fenBoard = fen.split(' ')[0];
  const rows = fenBoard.split('/');
  
  rows.forEach((row, rowIndex) => {
    let colIndex = 0;
    for (const char of row) {
      if (char >= '1' && char <= '8') {
        colIndex += parseInt(char, 10);
      } else {
        board[rowIndex][colIndex] = char;
        colIndex++;
      }
    }
  });
  
  return board;
};

// Convert board coordinates to algebraic notation
const toAlgebraic = (row: number, col: number): string => {
  const file = String.fromCharCode(97 + col); // 'a' to 'h'
  const rank = 8 - row; // 8 to 1
  return `${file}${rank}`;
};

// Parse piece from FEN character
const parsePiece = (char: string): { type: 'p' | 'r' | 'n' | 'b' | 'q' | 'k'; color: 'w' | 'b' } | null => {
  const pieceTypes: Record<string, 'p' | 'r' | 'n' | 'b' | 'q' | 'k'> = {
    'p': 'p', 'r': 'r', 'n': 'n', 'b': 'b', 'q': 'q', 'k': 'k',
    'P': 'p', 'R': 'r', 'N': 'n', 'B': 'b', 'Q': 'q', 'K': 'k',
  };
  
  if (pieceTypes[char]) {
    return {
      type: pieceTypes[char],
      color: char === char.toUpperCase() ? 'w' : 'b',
    };
  }
  return null;
};

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  selectedSquare,
  validMoves,
  onSquareClick,
  isFlipped = false,
}) => {
  const board = parseFen(fen);
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
  
  // Flip board if needed
  const displayBoard = isFlipped 
    ? [...board].reverse().map(row => [...row].reverse())
    : board;
  const displayFiles = isFlipped ? [...files].reverse() : files;
  const displayRanks = isFlipped ? [...ranks].reverse() : ranks;

  return (
    <div className="relative p-4 bg-gradient-to-br from-amber-100 to-amber-200 dark:from-amber-900 dark:to-amber-950 rounded-2xl shadow-2xl">
      {/* Outer wooden frame effect */}
      <div className="absolute inset-0 rounded-2xl border-8 border-amber-800/30 dark:border-amber-950/50 pointer-events-none" />
      
      {/* Files (top) */}
      <div className="flex justify-between px-10 mb-2">
        {displayFiles.map((file) => (
          <span key={`top-${file}`} className="text-xs font-semibold text-amber-800 dark:text-amber-300 w-10 text-center">
            {file}
          </span>
        ))}
      </div>
      
      <div className="flex">
        {/* Ranks (left) */}
        <div className="flex flex-col justify-between py-2 pr-3">
          {displayRanks.map((rank) => (
            <span key={`left-${rank}`} className="text-xs font-semibold text-amber-800 dark:text-amber-300 h-10 sm:h-12 md:h-14 lg:h-16 flex items-center">
              {rank}
            </span>
          ))}
        </div>
        
        {/* Board */}
        <div className="grid grid-cols-8 rounded-lg overflow-hidden shadow-inner border-4 border-amber-900/20">
          {displayBoard.map((row, rowIndex) =>
            row.map((piece, colIndex) => {
              const actualRow = isFlipped ? 7 - rowIndex : rowIndex;
              const actualCol = isFlipped ? 7 - colIndex : colIndex;
              const algebraic = toAlgebraic(actualRow, actualCol);
              const isLight = (rowIndex + colIndex) % 2 === 0;
              const isSelected = selectedSquare === algebraic;
              const isValidMove = validMoves.includes(algebraic);
              const pieceData = piece ? parsePiece(piece) : null;
              
              return (
                <div
                  key={algebraic}
                  className={cn(
                    'w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 lg:w-16 lg:h-16',
                    'flex items-center justify-center',
                    'cursor-pointer transition-all duration-200',
                    // Modern chess board colors - cream and sage green
                    isLight 
                      ? 'bg-[#f5f5dc]' 
                      : 'bg-[#769656]',
                    // Hover effect
                    'hover:brightness-110',
                    // Selected square
                    isSelected && 'ring-4 ring-blue-500 ring-inset z-10 brightness-110',
                    // Valid move indicator - dot
                    isValidMove && !pieceData && 'relative',
                    isValidMove && !pieceData && 'after:absolute after:w-3 after:h-3 after:rounded-full after:bg-black/40 after:top-1/2 after:left-1/2 after:-translate-x-1/2 after:-translate-y-1/2',
                    // Valid move on piece - capture indicator
                    isValidMove && pieceData && 'ring-4 ring-red-500/60 ring-inset'
                  )}
                  onClick={() => onSquareClick(algebraic)}
                >
                  {pieceData && (
                    <ChessPiece 
                      type={pieceData.type} 
                      color={pieceData.color}
                      size={64}
                    />
                  )}
                </div>
              );
            })
          )}
        </div>
        
        {/* Ranks (right) */}
        <div className="flex flex-col justify-between py-2 pl-3">
          {displayRanks.map((rank) => (
            <span key={`right-${rank}`} className="text-xs font-semibold text-amber-800 dark:text-amber-300 h-10 sm:h-12 md:h-14 lg:h-16 flex items-center">
              {rank}
            </span>
          ))}
        </div>
      </div>
      
      {/* Files (bottom) */}
      <div className="flex justify-between px-10 mt-2">
        {displayFiles.map((file) => (
          <span key={`bottom-${file}`} className="text-xs font-semibold text-amber-800 dark:text-amber-300 w-10 text-center">
            {file}
          </span>
        ))}
      </div>
    </div>
  );
};

export default ChessBoard;
