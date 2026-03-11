import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Copy, Share2, Users, Check } from 'lucide-react';

interface InviteDialogProps {
  roomId: string;
  inviteLink: string;
  onCreateRoom: (playerName: string) => void;
  onJoinRoom: (roomId: string, playerName: string) => void;
  isInRoom: boolean;
}

export const InviteDialog: React.FC<InviteDialogProps> = ({
  roomId,
  inviteLink,
  onCreateRoom,
  onJoinRoom,
  isInRoom,
}) => {
  const [playerName, setPlayerName] = useState('');
  const [joinRoomId, setJoinRoomId] = useState('');
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);

  const handleCreateRoom = () => {
    if (playerName.trim()) {
      onCreateRoom(playerName.trim());
      setOpen(false);
    }
  };

  const handleJoinRoom = () => {
    if (playerName.trim() && joinRoomId.trim()) {
      onJoinRoom(joinRoomId.trim().toUpperCase(), playerName.trim());
      setOpen(false);
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Users className="w-4 h-4" />
          {isInRoom ? 'Gestisci Partita' : 'Gioca con Amico'}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="w-5 h-5" />
            Gioca con un Amico
          </DialogTitle>
          <DialogDescription>
            Crea una nuova partita o unisciti a una esistente
          </DialogDescription>
        </DialogHeader>

        {!isInRoom ? (
          <div className="space-y-4">
            {/* Mode Selection */}
            <div className="flex gap-2">
              <Button
                variant={mode === 'create' ? 'default' : 'outline'}
                className="flex-1"
                onClick={() => setMode('create')}
              >
                Crea Partita
              </Button>
              <Button
                variant={mode === 'join' ? 'default' : 'outline'}
                className="flex-1"
                onClick={() => setMode('join')}
              >
                Unisciti
              </Button>
            </div>

            {/* Player Name */}
            <div className="space-y-2">
              <Label htmlFor="playerName">Il tuo nome</Label>
              <Input
                id="playerName"
                placeholder="Inserisci il tuo nome"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
              />
            </div>

            {mode === 'join' && (
              <div className="space-y-2">
                <Label htmlFor="roomId">Codice Partita</Label>
                <Input
                  id="roomId"
                  placeholder="Es. ABC12345"
                  value={joinRoomId}
                  onChange={(e) => setJoinRoomId(e.target.value.toUpperCase())}
                />
              </div>
            )}

            <Button
              className="w-full"
              onClick={mode === 'create' ? handleCreateRoom : handleJoinRoom}
              disabled={!playerName.trim() || (mode === 'join' && !joinRoomId.trim())}
            >
              {mode === 'create' ? 'Crea Partita' : 'Unisciti alla Partita'}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 bg-muted rounded-lg">
              <Label className="text-sm text-muted-foreground">Codice Partita</Label>
              <div className="flex items-center gap-2 mt-1">
                <code className="text-2xl font-bold tracking-wider">{roomId}</code>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Link di Invito</Label>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={inviteLink}
                  className="flex-1"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={copyToClipboard}
                  className="shrink-0"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-green-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>

            <p className="text-sm text-muted-foreground text-center">
              Condividi questo link o il codice con il tuo amico per iniziare a giocare!
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default InviteDialog;
