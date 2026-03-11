import { initializeApp } from 'firebase/app';
import { 
  getDatabase, 
  ref, 
  set, 
  get, 
  onValue, 
  update,
  off
} from 'firebase/database';
import type { DatabaseReference } from 'firebase/database';
import type { GameState } from '@/types/chess';

// Firebase configuration - using a demo project
// Users can replace this with their own Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyDemoKeyForChessMaster123456789",
  authDomain: "chessmaster-demo.firebaseapp.com",
  databaseURL: "https://chessmaster-demo-default-rtdb.firebaseio.com",
  projectId: "chessmaster-demo",
  storageBucket: "chessmaster-demo.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef1234567890"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const database = getDatabase(app);

export interface SyncedGame {
  id: string;
  whitePlayer?: { id: string; name: string };
  blackPlayer?: { id: string; name: string };
  gameState: GameState;
  moves: string[];
  lastUpdated: number;
  createdAt: number;
}

// Generate unique ID
const generateId = () => Math.random().toString(36).substring(2, 15);

class FirebaseSyncService {
  private currentGame: SyncedGame | null = null;
  private playerId: string = '';
  private listeners: ((game: SyncedGame | null) => void)[] = [];
  private gameRef: DatabaseReference | null = null;
  private unsubscribe: (() => void) | null = null;

  constructor() {
    this.playerId = localStorage.getItem('chessmaster_player_id') || generateId();
    localStorage.setItem('chessmaster_player_id', this.playerId);
  }

  // Create a new game
  async createGame(playerName: string): Promise<{ gameId: string; playerColor: 'w' | 'b' }> {
    const gameId = Math.random().toString(36).substring(2, 10).toUpperCase();
    
    const newGame: SyncedGame = {
      id: gameId,
      whitePlayer: { id: this.playerId, name: playerName },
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
      lastUpdated: Date.now(),
      createdAt: Date.now(),
    };

    // Save to Firebase
    const gameRef = ref(database, `games/${gameId}`);
    await set(gameRef, newGame);

    this.currentGame = newGame;
    this.startListening(gameId);

    return { gameId, playerColor: 'w' };
  }

  // Join an existing game
  async joinGame(gameId: string, playerName: string): Promise<{ success: boolean; playerColor?: 'w' | 'b'; error?: string }> {
    const gameRef = ref(database, `games/${gameId.toUpperCase()}`);
    
    try {
      const snapshot = await get(gameRef);
      
      if (!snapshot.exists()) {
        return { success: false, error: 'Partita non trovata. Assicurati che il codice sia corretto.' };
      }

      const game: SyncedGame = snapshot.val();

      if (game.blackPlayer) {
        return { success: false, error: 'La partita è già piena' };
      }

      // Don't allow joining your own game
      if (game.whitePlayer?.id === this.playerId) {
        return { success: false, error: 'Non puoi unirti alla tua stessa partita' };
      }

      // Update game with black player
      const updatedGame = {
        ...game,
        blackPlayer: { id: this.playerId, name: playerName },
        lastUpdated: Date.now(),
      };

      await set(gameRef, updatedGame);

      this.currentGame = updatedGame;
      this.startListening(gameId.toUpperCase());

      return { success: true, playerColor: 'b' };
    } catch (error) {
      console.error('Error joining game:', error);
      return { success: false, error: 'Errore di connessione. Riprova.' };
    }
  }

  // Start listening for game updates
  private startListening(gameId: string): void {
    // Stop previous listener
    this.stopListening();

    this.gameRef = ref(database, `games/${gameId}`);
    
    this.unsubscribe = onValue(this.gameRef, (snapshot) => {
      if (snapshot.exists()) {
        const game: SyncedGame = snapshot.val();
        this.currentGame = game;
        this.notifyListeners();
      }
    });
  }

  // Stop listening
  stopListening(): void {
    if (this.unsubscribe && this.gameRef) {
      off(this.gameRef);
      this.unsubscribe = null;
      this.gameRef = null;
    }
  }

  // Update game state
  async updateGame(_gameId: string, gameState: GameState, moves: string[]): Promise<void> {
    if (!this.gameRef) return;

    try {
      await update(this.gameRef, {
        gameState,
        moves,
        lastUpdated: Date.now(),
      });
    } catch (error) {
      console.error('Error updating game:', error);
    }
  }

  // Get game from Firebase
  async getGame(gameId: string): Promise<SyncedGame | null> {
    const gameRef = ref(database, `games/${gameId}`);
    const snapshot = await get(gameRef);
    
    if (snapshot.exists()) {
      return snapshot.val();
    }
    return null;
  }

  // Subscribe to game updates
  subscribe(listener: (game: SyncedGame | null) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  // Notify all listeners
  private notifyListeners(): void {
    this.listeners.forEach(listener => listener(this.currentGame));
  }

  // Get current game
  getCurrentGame(): SyncedGame | null {
    return this.currentGame;
  }

  // Get player ID
  getPlayerId(): string {
    return this.playerId;
  }

  // Leave game
  leaveGame(): void {
    this.stopListening();
    this.currentGame = null;
  }

  // Check if it's player's turn
  isPlayerTurn(_gameId: string): boolean {
    const game = this.currentGame;
    if (!game) return false;

    const isWhite = game.whitePlayer?.id === this.playerId;
    const isBlack = game.blackPlayer?.id === this.playerId;
    
    return (game.gameState.turn === 'w' && isWhite) || (game.gameState.turn === 'b' && isBlack);
  }

  // Get player color
  getPlayerColor(gameId: string): 'w' | 'b' | null {
    const game = this.currentGame;
    if (!game || game.id !== gameId) return null;

    if (game.whitePlayer?.id === this.playerId) return 'w';
    if (game.blackPlayer?.id === this.playerId) return 'b';
    return null;
  }

  // Get opponent name
  getOpponentName(gameId: string): string | null {
    const game = this.currentGame;
    if (!game || game.id !== gameId) return null;

    const isWhite = game.whitePlayer?.id === this.playerId;
    if (isWhite && game.blackPlayer) return game.blackPlayer.name;
    if (!isWhite && game.whitePlayer) return game.whitePlayer.name;
    return null;
  }

  // Is room full
  isRoomFull(gameId: string): boolean {
    const game = this.currentGame;
    if (!game || game.id !== gameId) return false;
    return !!(game.whitePlayer && game.blackPlayer);
  }
}

// Export singleton instance
export const gameSync = new FirebaseSyncService();
