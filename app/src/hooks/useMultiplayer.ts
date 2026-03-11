import { useState, useCallback, useEffect } from 'react';
import type { Player, GameRoom } from '@/types/chess';

// Generate a random room ID
const generateRoomId = (): string => {
  return Math.random().toString(36).substring(2, 10).toUpperCase();
};

// Generate a random player ID
const generatePlayerId = (): string => {
  return Math.random().toString(36).substring(2, 15);
};

export function useMultiplayer() {
  const [room, setRoom] = useState<GameRoom | null>(null);
  const [player, setPlayer] = useState<Player | null>(null);
  const [opponent, setOpponent] = useState<Player | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  // Create a new game room
  const createRoom = useCallback((playerName: string): string => {
    const roomId = generateRoomId();
    const playerId = generatePlayerId();
    
    const newPlayer: Player = {
      id: playerId,
      color: 'w',
      name: playerName,
    };
    
    const newRoom: GameRoom = {
      id: roomId,
      whitePlayer: newPlayer,
      gameState: {
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        turn: 'w',
        isCheck: false,
        isCheckmate: false,
        isDraw: false,
        isStalemate: false,
        isGameOver: false,
      },
      moves: [],
      createdAt: Date.now(),
    };
    
    setRoom(newRoom);
    setPlayer(newPlayer);
    setIsConnected(true);
    
    // Store in localStorage for persistence
    localStorage.setItem(`chess_room_${roomId}`, JSON.stringify(newRoom));
    localStorage.setItem('chess_player_id', playerId);
    
    return roomId;
  }, []);

  // Join an existing room
  const joinRoom = useCallback((roomId: string, playerName: string): boolean => {
    const storedRoom = localStorage.getItem(`chess_room_${roomId}`);
    
    if (storedRoom) {
      const parsedRoom: GameRoom = JSON.parse(storedRoom);
      
      // Check if room is full
      if (parsedRoom.whitePlayer && parsedRoom.blackPlayer) {
        return false;
      }
      
      const playerId = generatePlayerId();
      const newPlayer: Player = {
        id: playerId,
        color: 'b',
        name: playerName,
      };
      
      parsedRoom.blackPlayer = newPlayer;
      
      setRoom(parsedRoom);
      setPlayer(newPlayer);
      setOpponent(parsedRoom.whitePlayer || null);
      setIsConnected(true);
      
      localStorage.setItem(`chess_room_${roomId}`, JSON.stringify(parsedRoom));
      localStorage.setItem('chess_player_id', playerId);
      
      return true;
    }
    
    return false;
  }, []);

  // Update game state in room
  const updateGameState = useCallback((roomId: string, fen: string, moveSan: string) => {
    const storedRoom = localStorage.getItem(`chess_room_${roomId}`);
    
    if (storedRoom) {
      const parsedRoom: GameRoom = JSON.parse(storedRoom);
      parsedRoom.gameState.fen = fen;
      parsedRoom.moves.push(moveSan);
      
      setRoom(parsedRoom);
      localStorage.setItem(`chess_room_${roomId}`, JSON.stringify(parsedRoom));
    }
  }, []);

  // Check for room updates (polling simulation)
  const pollRoomUpdates = useCallback((roomId: string) => {
    const storedRoom = localStorage.getItem(`chess_room_${roomId}`);
    
    if (storedRoom) {
      const parsedRoom: GameRoom = JSON.parse(storedRoom);
      setRoom(parsedRoom);
      
      if (player?.color === 'w' && parsedRoom.blackPlayer) {
        setOpponent(parsedRoom.blackPlayer);
      } else if (player?.color === 'b' && parsedRoom.whitePlayer) {
        setOpponent(parsedRoom.whitePlayer);
      }
    }
  }, [player]);

  // Leave room
  const leaveRoom = useCallback(() => {
    setRoom(null);
    setPlayer(null);
    setOpponent(null);
    setIsConnected(false);
  }, []);

  // Get invite link
  const getInviteLink = useCallback((roomId: string): string => {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}?room=${roomId}`;
    }
    return '';
  }, []);

  // Check for existing room on mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const roomId = urlParams.get('room');
    
    if (roomId) {
      // Will need to join room
      localStorage.setItem('pending_room_id', roomId);
    }
  }, []);

  return {
    room,
    player,
    opponent,
    isConnected,
    isRoomFull: !!(room?.whitePlayer && room?.blackPlayer),
    createRoom,
    joinRoom,
    leaveRoom,
    updateGameState,
    pollRoomUpdates,
    getInviteLink,
  };
}
