import { useState, useEffect, useCallback, useRef } from 'react';
import { Toaster, toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription 
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Crown, 
  Users, 
  Copy, 
  Check, 
  Share2,
  Gamepad2,
  Swords,
  Clock,
  Monitor,
  Globe,
  Wifi
} from 'lucide-react';
import { ChessBoard } from '@/components/chess/ChessBoard';
import { GamePanel } from '@/components/chess/GamePanel';
import { useChess } from '@/hooks/useChess';
import { gameSync } from '@/services/firebase';
import type { PieceColor } from '@/types/chess';
import './App.css';

function App() {
  // Game state
  const { 
    gameState, 
    selectedSquare, 
    validMoves, 
    moveHistory,
    handleSquareClick, 
    undo, 
    reset,
  } = useChess();

  // Multiplayer state
  const [roomId, setRoomId] = useState<string>('');
  const [playerName, setPlayerName] = useState<string>('');
  const [playerColor, setPlayerColor] = useState<PieceColor>('w');
  const [opponentName, setOpponentName] = useState<string>('');
  const [isInRoom, setIsInRoom] = useState(false);
  const [isRoomFull, setIsRoomFull] = useState(false);
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [showJoinDialog, setShowJoinDialog] = useState(false);
  const [joinRoomId, setJoinRoomId] = useState('');
  const [joinPlayerName, setJoinPlayerName] = useState('');
  const [copied, setCopied] = useState(false);
  const [gameMode, setGameMode] = useState<'local' | 'online'>('local');

  const unsubscribeRef = useRef<(() => void) | null>(null);

  // Check URL for room parameter
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const roomParam = urlParams.get('room');
    if (roomParam) {
      setJoinRoomId(roomParam.toUpperCase());
      setShowJoinDialog(true);
    }
    
    // Load saved player name
    const savedName = localStorage.getItem('chessmaster_player_name');
    if (savedName) {
      setPlayerName(savedName);
      setJoinPlayerName(savedName);
    }
  }, []);

  // Subscribe to game updates
  useEffect(() => {
    if (!isInRoom || !roomId) return;

    unsubscribeRef.current = gameSync.subscribe((game) => {
      if (game) {
        // Check if opponent joined
        const oppName = gameSync.getOpponentName(roomId);
        if (oppName && oppName !== opponentName) {
          setOpponentName(oppName);
          setIsRoomFull(true);
          toast.success(`${oppName} si è unito alla partita!`);
        }
      }
    });

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, [isInRoom, roomId, opponentName]);

  // Poll for room updates
  useEffect(() => {
    if (!isInRoom || !roomId) return;

    const interval = setInterval(() => {
      const isFull = gameSync.isRoomFull(roomId);
      if (isFull !== isRoomFull) {
        setIsRoomFull(isFull);
      }
      
      const oppName = gameSync.getOpponentName(roomId);
      if (oppName && oppName !== opponentName) {
        setOpponentName(oppName);
      }
    }, 500);

    return () => clearInterval(interval);
  }, [isInRoom, roomId, isRoomFull, opponentName]);

  // Save player name
  const savePlayerName = (name: string) => {
    setPlayerName(name);
    localStorage.setItem('chessmaster_player_name', name);
  };

  // Create a new room
  const createRoom = async () => {
    if (!playerName.trim()) {
      toast.error('Inserisci il tuo nome');
      return;
    }

    savePlayerName(playerName.trim());
    
    try {
      const result = await gameSync.createGame(playerName.trim());
      
      setRoomId(result.gameId);
      setPlayerColor(result.playerColor);
      setIsInRoom(true);
      setGameMode('online');
      setShowInviteDialog(true);
      
      toast.success('Partita creata! Invita un amico.');
    } catch (error) {
      toast.error('Errore nella creazione della partita. Riprova.');
    }
  };

  // Join an existing room
  const joinRoom = async () => {
    if (!joinPlayerName.trim() || !joinRoomId.trim()) {
      toast.error('Inserisci nome e codice partita');
      return;
    }

    savePlayerName(joinPlayerName.trim());
    
    try {
      const result = await gameSync.joinGame(joinRoomId.trim(), joinPlayerName.trim());
      
      if (!result.success) {
        toast.error(result.error || 'Errore durante l\'unione alla partita');
        return;
      }

      setRoomId(joinRoomId.trim().toUpperCase());
      setPlayerColor(result.playerColor || 'b');
      setOpponentName(gameSync.getOpponentName(joinRoomId.trim().toUpperCase()) || 'Avversario');
      setIsInRoom(true);
      setIsRoomFull(true);
      setGameMode('online');
      setShowJoinDialog(false);

      toast.success('Ti sei unito alla partita!');
    } catch (error) {
      toast.error('Errore di connessione. Riprova.');
    }
  };

  // Copy invite link
  const copyInviteLink = async () => {
    const link = `${window.location.origin}?room=${roomId}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast.success('Link copiato! Condividilo con il tuo amico.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Errore nella copia');
    }
  };

  // Handle move
  const handleMove = useCallback((square: string) => {
    if (gameMode === 'online' && !isRoomFull && isInRoom) {
      toast.info('Aspetta che l\'avversario si unisca');
      return;
    }

    // Check if it's player's turn in online mode
    if (gameMode === 'online' && isInRoom && gameState.turn !== playerColor) {
      toast.info('Non è il tuo turno');
      return;
    }

    handleSquareClick(square);
  }, [gameMode, isRoomFull, isInRoom, gameState.turn, playerColor, handleSquareClick]);

  // Update room when move is made
  useEffect(() => {
    if (gameMode === 'online' && isInRoom && roomId && moveHistory.length > 0) {
      gameSync.updateGame(roomId, gameState, moveHistory);
    }
  }, [moveHistory, gameState, gameMode, isInRoom, roomId]);

  // Handle game over
  useEffect(() => {
    if (gameState.isCheckmate) {
      const winner = gameState.turn === 'w' ? 'Nero' : 'Bianco';
      toast.success(`Scacco Matto! ${winner} vince!`);
    } else if (gameState.isDraw) {
      toast.info('Partita patta!');
    } else if (gameState.isStalemate) {
      toast.info('Stallo! Partita patta!');
    } else if (gameState.isCheck) {
      toast.warning('Scacco!');
    }
  }, [gameState]);

  // Get invite link
  const inviteLink = `${window.location.origin}?room=${roomId}`;

  // Start local game
  const startLocalGame = () => {
    setIsInRoom(true);
    setGameMode('local');
    setPlayerColor('w');
    toast.info('Modalità locale attiva. Gioca con un amico sullo stesso dispositivo!');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <Toaster position="top-center" richColors />
      
      {/* Header */}
      <header className="border-b bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl flex items-center justify-center shadow-lg">
              <Crown className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-amber-600 to-amber-700 bg-clip-text text-transparent">
                ChessMaster
              </h1>
              <p className="text-xs text-muted-foreground">Gioca a Scacchi Online</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {isInRoom && gameMode === 'online' && (
              <Badge 
                variant={isRoomFull ? 'default' : 'secondary'} 
                className="gap-1"
              >
                <Users className="w-3 h-3" />
                {isRoomFull ? '2/2' : '1/2'}
              </Badge>
            )}
            {isInRoom && gameMode === 'online' && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setShowInviteDialog(true)}
                className="gap-1"
              >
                <Share2 className="w-4 h-4" />
                Invita
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {!isInRoom ? (
          // Landing Page
          <div className="max-w-2xl mx-auto space-y-8">
            <div className="text-center space-y-4">
              <h2 className="text-4xl font-bold bg-gradient-to-r from-amber-600 to-amber-700 bg-clip-text text-transparent">
                Gioca a Scacchi
              </h2>
              <p className="text-lg text-muted-foreground">
                Sfida i tuoi amici online in tempo reale o gioca in locale.
              </p>
            </div>

            <Tabs defaultValue="online" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="online" className="gap-2">
                  <Globe className="w-4 h-4" />
                  Online
                </TabsTrigger>
                <TabsTrigger value="local" className="gap-2">
                  <Monitor className="w-4 h-4" />
                  Locale
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="online">
                <Card className="border-2 border-blue-200 dark:border-blue-800">
                  <CardContent className="p-6 space-y-6">
                    <div className="text-center space-y-2">
                      <Wifi className="w-16 h-16 mx-auto text-blue-500" />
                      <h3 className="text-xl font-semibold">Gioca Online</h3>
                      <p className="text-muted-foreground">
                        Crea una partita e invita un amico da qualsiasi dispositivo!
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="name">Il tuo nome</Label>
                      <Input
                        id="name"
                        placeholder="Inserisci il tuo nome"
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Button 
                        size="lg" 
                        onClick={createRoom}
                        disabled={!playerName.trim()}
                        className="gap-2 bg-gradient-to-r from-blue-500 to-blue-600"
                      >
                        <Gamepad2 className="w-5 h-5" />
                        Crea Partita
                      </Button>
                      <Button 
                        size="lg" 
                        variant="outline"
                        onClick={() => setShowJoinDialog(true)}
                        className="gap-2"
                      >
                        <Swords className="w-5 h-5" />
                        Unisciti
                      </Button>
                    </div>

                    <div className="flex items-start gap-2 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <Wifi className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                      <p className="text-sm text-green-700 dark:text-green-300">
                        <strong>Funziona su tutti i dispositivi!</strong> Crea una partita, condividi il codice 
                        e il tuo amico può unirsi da qualsiasi browser.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="local">
                <Card className="border-2 border-amber-200 dark:border-amber-800">
                  <CardContent className="p-6 space-y-6">
                    <div className="text-center space-y-2">
                      <Monitor className="w-16 h-16 mx-auto text-amber-500" />
                      <h3 className="text-xl font-semibold">Gioca in Locale</h3>
                      <p className="text-muted-foreground">
                        Gioca con un amico sullo stesso dispositivo. Perfetto per partite faccia a faccia!
                      </p>
                    </div>
                    <Button 
                      size="lg" 
                      onClick={startLocalGame}
                      className="w-full gap-2 bg-gradient-to-r from-amber-500 to-amber-600"
                    >
                      <Gamepad2 className="w-5 h-5" />
                      Inizia Partita Locale
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            {/* Features */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="hover:shadow-lg transition-shadow">
                <CardContent className="p-4 text-center">
                  <Wifi className="w-8 h-8 mx-auto mb-2 text-blue-500" />
                  <h3 className="font-semibold">Realtime</h3>
                  <p className="text-sm text-muted-foreground">Sincronizzazione istantanea</p>
                </CardContent>
              </Card>
              <Card className="hover:shadow-lg transition-shadow">
                <CardContent className="p-4 text-center">
                  <Share2 className="w-8 h-8 mx-auto mb-2 text-amber-500" />
                  <h3 className="font-semibold">Invito Facile</h3>
                  <p className="text-sm text-muted-foreground">Condividi con un semplice codice</p>
                </CardContent>
              </Card>
              <Card className="hover:shadow-lg transition-shadow">
                <CardContent className="p-4 text-center">
                  <Clock className="w-8 h-8 mx-auto mb-2 text-amber-500" />
                  <h3 className="font-semibold">Timer</h3>
                  <p className="text-sm text-muted-foreground">Gestione del tempo di gioco</p>
                </CardContent>
              </Card>
            </div>
          </div>
        ) : (
          // Game Page
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Chess Board */}
            <div className="lg:col-span-2">
              <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-4">
                <div className="flex justify-center">
                  <ChessBoard
                    fen={gameState.fen}
                    selectedSquare={selectedSquare}
                    validMoves={validMoves}
                    onSquareClick={handleMove}
                    isFlipped={gameMode === 'online' && playerColor === 'b'}
                  />
                </div>
              </div>
            </div>

            {/* Game Panel */}
            <div className="lg:col-span-1">
              <GamePanel
                gameState={gameState}
                moveHistory={moveHistory}
                playerColor={playerColor}
                opponentName={opponentName}
                playerName={playerName}
                onUndo={undo}
                onResign={() => toast.info('Funzione in sviluppo')}
                onDraw={() => toast.info('Funzione in sviluppo')}
                onReset={() => {
                  reset();
                  if (gameMode === 'online' && roomId) {
                    gameSync.updateGame(roomId, {
                      ...gameState,
                      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
                    }, []);
                  }
                }}
              />
            </div>
          </div>
        )}
      </main>

      {/* Invite Dialog */}
      <Dialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Share2 className="w-5 h-5" />
              Invita un Amico
            </DialogTitle>
            <DialogDescription>
              Condividi questo codice con il tuo amico per giocare insieme
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="p-4 bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 rounded-xl text-center">
              <Label className="text-sm text-blue-800 dark:text-blue-200">Codice Partita</Label>
              <div className="text-4xl font-bold tracking-wider mt-2 text-blue-900 dark:text-blue-100">
                {roomId}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Link di Invito</Label>
              <div className="flex gap-2">
                <Input readOnly value={inviteLink} className="flex-1" />
                <Button variant="outline" size="icon" onClick={copyInviteLink}>
                  {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            {!isRoomFull && (
              <div className="flex items-center gap-2 p-3 bg-yellow-500/10 rounded-lg">
                <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
                <span className="text-sm">In attesa che l&apos;avversario si unisca...</span>
              </div>
            )}

            <div className="flex items-start gap-2 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <Wifi className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
              <p className="text-sm text-green-700 dark:text-green-300">
                Il tuo amico può unirsi inserendo il codice <strong>{roomId}</strong> nella sezione &quot;Unisciti&quot; 
                o aprendo direttamente il link.
              </p>
            </div>

            <Button className="w-full" onClick={() => setShowInviteDialog(false)}>
              Chiudi
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Join Dialog */}
      <Dialog open={showJoinDialog} onOpenChange={setShowJoinDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Swords className="w-5 h-5" />
              Unisciti a una Partita
            </DialogTitle>
            <DialogDescription>
              Inserisci il codice partita e il tuo nome
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="joinName">Il tuo nome</Label>
              <Input
                id="joinName"
                placeholder="Inserisci il tuo nome"
                value={joinPlayerName}
                onChange={(e) => setJoinPlayerName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="joinCode">Codice Partita</Label>
              <Input
                id="joinCode"
                placeholder="Es. ABC12345"
                value={joinRoomId}
                onChange={(e) => setJoinRoomId(e.target.value.toUpperCase())}
              />
            </div>

            <Button 
              className="w-full" 
              onClick={joinRoom}
              disabled={!joinPlayerName.trim() || !joinRoomId.trim()}
            >
              Unisciti alla Partita
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default App;
