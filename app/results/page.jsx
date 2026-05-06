'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Confetti from '@/components/Confetti';
import { subscribeToGameState, subscribeToPlayers, getStoredPlayer } from '@/lib/gameEngine';

const AVATAR_COLORS = ['#7c3aed','#06d6a0','#f59e0b','#ef4444','#3b82f6','#ec4899','#14b8a6'];
const getColor = (name) => AVATAR_COLORS[(name || 'A').charCodeAt(0) % AVATAR_COLORS.length];

export default function ResultsPage() {
  const router = useRouter();
  const [players, setPlayers] = useState([]);
  const [gameState, setGameState] = useState(null);
  const [player, setPlayer] = useState(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const unsubsRef = useRef([]);

  useEffect(() => {
    const stored = getStoredPlayer();
    setPlayer(stored);

    const u1 = subscribeToGameState((g) => {
      setGameState(g);
      if (g?.status === 'waiting') router.push('/lobby');
    });
    const u2 = subscribeToPlayers(setPlayers);
    unsubsRef.current = [u1, u2];

    const t = setTimeout(() => setShowConfetti(true), 800);
    return () => {
      unsubsRef.current.forEach(u => u && u());
      clearTimeout(t);
    };
  }, [router]);

  const sorted = [...players].sort((a, b) => (b.score || 0) - (a.score || 0));
  const top3 = sorted.slice(0, 3);
  const rest = sorted.slice(3);
  const myRank = player ? sorted.findIndex(p => p.id === player.playerId) + 1 : 0;

  // Podium order: 2nd, 1st, 3rd
  const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);

  return (
    <div style={{ minHeight: '100vh', padding: '24px', maxWidth: 800, margin: '0 auto' }}>
      <Confetti active={showConfetti} />

      {/* Header */}
      <div style={{ textAlign: 'center', paddingTop: 48, marginBottom: 16 }}>
        <div className="logo" style={{ fontSize: 22, marginBottom: 20 }}>WebGis<span>Quiz</span></div>
        <div style={{ fontSize: 52, marginBottom: 16 }}>🏆</div>
        <h1 style={{ fontSize: 'clamp(28px,5vw,44px)', fontWeight: 700, letterSpacing: '-0.03em', background: 'linear-gradient(135deg, var(--gold), var(--accent))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Game Over!
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 16, marginTop: 8 }}>Final results are in</p>
      </div>

      {/* My result */}
      {player && myRank > 0 && (
        <div className="card-bright p-6 fade-in" style={{ textAlign: 'center', marginBottom: 32, background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.3)' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 8 }}>Your final result</p>
          <div style={{ fontSize: 40, marginBottom: 8 }}>
            {myRank === 1 ? '🥇' : myRank === 2 ? '🥈' : myRank === 3 ? '🥉' : `#${myRank}`}
          </div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{player.name}</div>
          <div style={{ fontFamily: 'Space Mono, monospace', fontSize: 32, fontWeight: 700, color: 'var(--accent)', marginTop: 8 }}>
            {(sorted.find(p => p.id === player.playerId)?.score || 0).toLocaleString()} pts
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
            Rank {myRank} of {sorted.length} players
          </div>
        </div>
      )}

      {/* Podium */}
      {top3.length > 0 && (
        <div style={{ marginBottom: 40 }}>
          <h2 style={{ textAlign: 'center', fontSize: 18, fontWeight: 700, marginBottom: 32, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>🏅 Top Players</h2>
          <div className="podium">
            {podiumOrder.map((p, i) => {
              const rank = sorted.indexOf(p) + 1;
              const blockClass = rank === 1 ? 'p1' : rank === 2 ? 'p2' : 'p3';
              const height = rank === 1 ? 140 : rank === 2 ? 100 : 70;
              return (
                <div key={p.id} className="podium-item slide-up" style={{ animationDelay: `${i * 150}ms` }}>
                  <div className="podium-avatar" style={{ background: `${getColor(p.name)}25`, color: getColor(p.name), border: `2px solid ${getColor(p.name)}60` }}>
                    {p.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="podium-name">{p.name}</div>
                  <div className="podium-score">{(p.score || 0).toLocaleString()} pts</div>
                  <div className={`podium-block ${blockClass}`} style={{ height }}>
                    {rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Full leaderboard */}
      {sorted.length > 0 && (
        <div className="card p-6">
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Full Standings</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {sorted.map((p, i) => (
              <div key={p.id} className="lb-row" style={{ animationDelay: `${i * 50}ms`, border: p.id === player?.playerId ? '1px solid var(--primary)' : undefined }}>
                <div className={`lb-rank ${i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : ''}`}>
                  {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                </div>
                <div className="lb-avatar" style={{ width: 38, height: 38, fontSize: 16, background: `${getColor(p.name)}25`, color: getColor(p.name) }}>
                  {p.name.charAt(0).toUpperCase()}
                </div>
                <div className="lb-name">
                  {p.name}
                  {p.id === player?.playerId && <span style={{ marginLeft: 8, fontSize: 11, color: 'var(--primary)', fontWeight: 700 }}>YOU</span>}
                </div>
                <div style={{ fontFamily: 'Space Mono, monospace', fontSize: 18, fontWeight: 700, color: 'var(--accent)' }}>
                  {(p.score || 0).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ textAlign: 'center', marginTop: 40, paddingBottom: 48, color: 'var(--text-muted)', fontSize: 14 }}>
        <p>Thanks for playing WebGis Quiz! 🗺️</p>
        <a href="/" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 600, marginTop: 8, display: 'inline-block' }}>← Play Again</a>
      </div>
    </div>
  );
}
