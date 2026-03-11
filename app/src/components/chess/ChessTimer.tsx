import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import type { PieceColor } from '@/types/chess';

interface ChessTimerProps {
  initialTime: number; // in seconds
  increment?: number; // in seconds
  activeColor: PieceColor;
  isRunning: boolean;
  onTimeUp?: (color: PieceColor) => void;
}

const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export const ChessTimer: React.FC<ChessTimerProps> = ({
  initialTime,
  increment = 0,
  activeColor,
  isRunning,
  onTimeUp,
}) => {
  const [whiteTime, setWhiteTime] = useState(initialTime);
  const [blackTime, setBlackTime] = useState(initialTime);

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      if (activeColor === 'w') {
        setWhiteTime((prev) => {
          if (prev <= 0) {
            onTimeUp?.('w');
            return 0;
          }
          return prev - 1;
        });
      } else {
        setBlackTime((prev) => {
          if (prev <= 0) {
            onTimeUp?.('b');
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeColor, isRunning, onTimeUp]);

  // Add increment after move
  useEffect(() => {
    if (increment > 0) {
      const timer = setTimeout(() => {
        if (activeColor === 'w') {
          setBlackTime((prev) => prev + increment);
        } else {
          setWhiteTime((prev) => prev + increment);
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [activeColor, increment]);

  const isWhiteActive = activeColor === 'w';
  const isBlackActive = activeColor === 'b';

  return (
    <div className="flex flex-col gap-2">
      {/* Black Timer (top) */}
      <div 
        className={cn(
          "flex items-center justify-between px-4 py-2 rounded-lg border-2 transition-all",
          isBlackActive 
            ? "border-primary bg-primary/10" 
            : "border-transparent bg-muted",
          blackTime < 30 && "text-red-500 animate-pulse"
        )}
      >
        <span className="font-medium">Nero</span>
        <span className="font-mono text-xl font-bold">
          {formatTime(blackTime)}
        </span>
      </div>

      {/* White Timer (bottom) */}
      <div 
        className={cn(
          "flex items-center justify-between px-4 py-2 rounded-lg border-2 transition-all",
          isWhiteActive 
            ? "border-primary bg-primary/10" 
            : "border-transparent bg-muted",
          whiteTime < 30 && "text-red-500 animate-pulse"
        )}
      >
        <span className="font-medium">Bianco</span>
        <span className="font-mono text-xl font-bold">
          {formatTime(whiteTime)}
        </span>
      </div>
    </div>
  );
};

export default ChessTimer;
