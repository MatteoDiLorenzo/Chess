import React from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

interface MoveHistoryProps {
  moves: string[];
  currentMove?: number;
}

export const MoveHistory: React.FC<MoveHistoryProps> = ({ 
  moves, 
  currentMove = -1 
}) => {
  // Group moves in pairs (white and black)
  const groupedMoves: { white: string; black?: string; number: number }[] = [];
  
  for (let i = 0; i < moves.length; i += 2) {
    groupedMoves.push({
      number: Math.floor(i / 2) + 1,
      white: moves[i],
      black: moves[i + 1],
    });
  }

  return (
    <div className="flex flex-col h-full">
      <h3 className="font-semibold mb-2 text-sm">Cronologia Mosse</h3>
      <ScrollArea className="flex-1 border rounded-md">
        <div className="p-2">
          {groupedMoves.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-4">
              Nessuna mossa ancora
            </p>
          ) : (
            <div className="space-y-1">
              {groupedMoves.map((group) => (
                <div 
                  key={group.number} 
                  className="flex items-center gap-2 text-sm py-1 px-2 rounded hover:bg-muted/50"
                >
                  <span className="text-muted-foreground w-8 shrink-0">
                    {group.number}.
                  </span>
                  <span 
                    className={cn(
                      "flex-1 font-mono",
                      currentMove === (group.number - 1) * 2 && "bg-primary/20 px-1 rounded"
                    )}
                  >
                    {group.white}
                  </span>
                  {group.black && (
                    <span 
                      className={cn(
                        "flex-1 font-mono",
                        currentMove === (group.number - 1) * 2 + 1 && "bg-primary/20 px-1 rounded"
                      )}
                    >
                      {group.black}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </ScrollArea>
      <div className="mt-2 text-xs text-muted-foreground text-center">
        {moves.length} mosse totali
      </div>
    </div>
  );
};

export default MoveHistory;
