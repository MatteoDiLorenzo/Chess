import { useState, useCallback } from 'react';
import { Chess, type Square } from 'chess.js';
import type { PieceColor, GameState, Move } from '@/types/chess';

export function useChess(initialFen?: string) {
  const [game, setGame] = useState(() => new Chess(initialFen));
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [validMoves, setValidMoves] = useState<string[]>([]);
  const [moveHistory, setMoveHistory] = useState<string[]>([]);

  const gameState: GameState = {
    fen: game.fen(),
    turn: game.turn() as PieceColor,
    isCheck: game.isCheck(),
    isCheckmate: game.isCheckmate(),
    isDraw: game.isDraw(),
    isStalemate: game.isStalemate(),
    isGameOver: game.isGameOver(),
  };

  const getValidMoves = useCallback((square: string): string[] => {
    try {
      const moves = game.moves({ square: square as Square, verbose: true });
      return moves.map((m) => m.to);
    } catch {
      return [];
    }
  }, [game]);

  const selectSquare = useCallback((square: string) => {
    const moves = getValidMoves(square);
    setSelectedSquare(square);
    setValidMoves(moves);
  }, [getValidMoves]);

  const clearSelection = useCallback(() => {
    setSelectedSquare(null);
    setValidMoves([]);
  }, []);

  const makeMove = useCallback((move: Move): boolean => {
    try {
      const result = game.move({
        from: move.from as Square,
        to: move.to as Square,
        promotion: move.promotion,
      });
      if (result) {
        setGame(new Chess(game.fen()));
        setMoveHistory((prev) => [...prev, result.san]);
        clearSelection();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [game, clearSelection]);

  const handleSquareClick = useCallback((square: string) => {
    // If a square is already selected
    if (selectedSquare) {
      // Try to make a move
      if (validMoves.includes(square)) {
        const success = makeMove({ from: selectedSquare, to: square });
        if (success) return;
      }
      
      // If clicking on another own piece, select it instead
      const piece = game.get(square as Square);
      if (piece && piece.color === game.turn()) {
        selectSquare(square);
        return;
      }
      
      clearSelection();
    } else {
      // Select square if it has a piece of current turn
      const piece = game.get(square as Square);
      if (piece && piece.color === game.turn()) {
        selectSquare(square);
      }
    }
  }, [selectedSquare, validMoves, game, makeMove, selectSquare, clearSelection]);

  const undo = useCallback(() => {
    try {
      game.undo();
      setGame(new Chess(game.fen()));
      setMoveHistory((prev) => prev.slice(0, -1));
      clearSelection();
    } catch {
      // Ignore undo errors
    }
  }, [game, clearSelection]);

  const reset = useCallback(() => {
    const newGame = new Chess();
    setGame(newGame);
    setMoveHistory([]);
    clearSelection();
  }, [clearSelection]);

  const loadPosition = useCallback((fen: string) => {
    try {
      const newGame = new Chess(fen);
      setGame(newGame);
      clearSelection();
    } catch {
      // Invalid FEN, ignore
    }
  }, [clearSelection]);

  return {
    game,
    gameState,
    selectedSquare,
    validMoves,
    moveHistory,
    handleSquareClick,
    makeMove,
    undo,
    reset,
    loadPosition,
    clearSelection,
  };
}
