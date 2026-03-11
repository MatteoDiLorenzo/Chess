import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  RotateCcw, 
  Flag, 
  Handshake, 
  ChevronLeft,
  Crown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PieceColor, GameState } from '@/types/chess';
import { MoveHistory } from './MoveHistory';
import { ChessTimer } from './ChessTimer';

interface GamePanelProps {
  gameState: GameState;
  moveHistory: string[];
  playerColor?: PieceColor;
  opponentName?: string;
  playerName?: string;
  onUndo: () => void;
  onResign: () => void;
  onDraw: () => void;
  onReset: () => void;
}

export const GamePanel: React.FC<GamePanelProps> = ({
  gameState,
  moveHistory,
  playerColor = 'w',
  opponentName,
  playerName,
  onUndo,
  onResign,
  onDraw,
  onReset,
}) => {
  const isPlayerTurn = gameState.turn === playerColor;
  
  const getGameStatus = () => {
    if (gameState.isCheckmate) return { text: 'Scacco Matto!', variant: 'destructive' as const };
    if (gameState.isStalemate) return { text: 'Stallo - Patta!', variant: 'secondary' as const };
    if (gameState.isDraw) return { text: 'Patta!', variant: 'secondary' as const };
    if (gameState.isCheck) return { text: 'Scacco!', variant: 'default' as const };
    return { text: isPlayerTurn ? 'Tuo turno' : 'Turno avversario', variant: 'outline' as const };
  };

  const status = getGameStatus();

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Game Status Card */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Stato Partita</CardTitle>
            <Badge variant={status.variant}>{status.text}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Players */}
          <div className="space-y-2">
            <div className={cn(
              "flex items-center justify-between p-2 rounded-lg",
              gameState.turn === 'b' ? "bg-primary/10" : "bg-muted"
            )}>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-gray-800 flex items-center justify-center">
                  <Crown className="w-4 h-4 text-white" />
                </div>
                <span className="font-medium">{opponentName || 'Nero'}</span>
              </div>
              {gameState.turn === 'b' && (
                <Badge variant="outline" className="text-xs">Sta pensando...</Badge>
              )}
            </div>
            
            <div className={cn(
              "flex items-center justify-between p-2 rounded-lg",
              gameState.turn === 'w' ? "bg-primary/10" : "bg-muted"
            )}>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-white border-2 border-gray-300 flex items-center justify-center">
                  <Crown className="w-4 h-4 text-gray-800" />
                </div>
                <span className="font-medium">{playerName || 'Bianco'}</span>
              </div>
              {gameState.turn === 'w' && (
                <Badge variant="outline" className="text-xs">Il tuo turno</Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Timer */}
      <ChessTimer
        initialTime={600} // 10 minutes
        increment={5} // 5 seconds increment
        activeColor={gameState.turn}
        isRunning={!gameState.isGameOver}
      />

      {/* Move History */}
      <Card className="flex-1">
        <CardContent className="p-4 h-full">
          <MoveHistory moves={moveHistory} />
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2">
        <Button 
          variant="outline" 
          size="sm" 
          onClick={onUndo}
          disabled={moveHistory.length === 0}
          className="gap-1"
        >
          <ChevronLeft className="w-4 h-4" />
          Annulla
        </Button>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={onDraw}
          disabled={gameState.isGameOver}
          className="gap-1"
        >
          <Handshake className="w-4 h-4" />
          Patta
        </Button>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={onResign}
          disabled={gameState.isGameOver}
          className="gap-1 text-red-500 hover:text-red-600"
        >
          <Flag className="w-4 h-4" />
          Arrenditi
        </Button>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={onReset}
          className="gap-1"
        >
          <RotateCcw className="w-4 h-4" />
          Nuova
        </Button>
      </div>
    </div>
  );
};

export default GamePanel;
