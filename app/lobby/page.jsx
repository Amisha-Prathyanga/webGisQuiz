'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { subscribeToGameState, subscribeToPlayers, getStoredPlayer } from '@/lib/gameEngine';

export default function LobbyPage() {
  const router = useRouter();
  const [players, setPlayers] = useState([]);
  const [gameState, setGameState] = useState({ status: 'waiting' });
  const [player, setPlayer] = useState(null);
  const unsubsRef = useRef([]);

  useEffect(() => {
    const stored = getStoredPlayer();
    if (!stored) { router.push('/'); return; }
    setPlayer(stored);

    const u1 = subscribeToGameState((g) => {
      setGameState(g || { status: 'idle' });
      if (g?.status === 'question') router.push('/play');
      if (g?.status === 'leaderboard') router.push('/leaderboard');
      if (g?.status === 'finished') router.push('/results');
    });
    const u2 = subscribeToPlayers(setPlayers);
    unsubsRef.current = [u1, u2];
    return () => unsubsRef.current.forEach(u => u());
  }, [router]);

  const AVATAR_COLORS = ['#7c3aed','#06d6a0','#f59e0b','#ef4444','#3b82f6','#ec4899','#14b8a6'];
  const getColor = (name) => AVATAR_COLORS[(name || 'A').charCodeAt(0) % AVATAR_COLORS.length];

  return (
    <div className="page" style={{ alignItems: 'stretch', justifyContent: 'flex-start', padding: '40px 24px' }}>
      <div style={{ maxWidth: 600, width: '100%', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div className="logo" style={{ fontSize: 24, marginBottom: 16 }}>WebGis<span>Quiz</span></div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: 'rgba(6,214,160,0.1)', border: '1px solid rgba(6,214,160,0.3)', padding: '10px 20px', borderRadius: 999 }}>
            <span className="live-dot" />
            <span style={{ color: 'var(--accent)', fontWeight: 600, fontSize: 14 }}>LOBBY — WAITING FOR HOST</span>
          </div>
        </div>

        {/* Player info */}
        {player && (
          <div className="card-bright p-6 fade-in" style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 16 }}>
            <div className="lb-avatar" style={{ width: 52, height: 52, fontSize: 22, background: `${getColor(player.name)}25`, color: getColor(player.name) }}>
              {player.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>{player.name}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>You're in the lobby ✓</div>
            </div>
            <div style={{ marginLeft: 'auto' }}>
              <span className="badge badge-accent">Ready</span>
            </div>
          </div>
        )}

        {/* Players list */}
        <div className="card p-6">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>Players in Lobby</h2>
            <span className="badge badge-primary">{players.length} joined</span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {players.map((p, i) => (
              <div key={p.id} className="player-chip" style={{ animationDelay: `${i * 40}ms`, border: p.id === player?.playerId ? '1px solid var(--primary)' : undefined }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: `${getColor(p.name)}25`, color: getColor(p.name), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700 }}>
                  {p.name.charAt(0).toUpperCase()}
                </div>
                <span>{p.name}</span>
                {p.id === player?.playerId && <span style={{ color: 'var(--primary)', fontSize: 11, fontWeight: 700 }}>YOU</span>}
              </div>
            ))}
            {players.length === 0 && (
              <div style={{ color: 'var(--text-muted)', fontSize: 14, padding: '20px 0' }}>
                Waiting for players to join...
              </div>
            )}
          </div>
        </div>

        {/* Waiting animation */}
        <div style={{ textAlign: 'center', marginTop: 40, color: 'var(--text-muted)' }}>
          <div className="waiting-dots" style={{ fontSize: 28, marginBottom: 12 }}>
            <span>⏳</span>
          </div>
          <p style={{ fontSize: 15, fontWeight: 500 }}>Waiting for host to start the game</p>
          <p style={{ fontSize: 13, marginTop: 6, color: 'var(--text-muted)' }}>Stay on this page — you'll be redirected automatically</p>
        </div>
      </div>
    </div>
  );
}
