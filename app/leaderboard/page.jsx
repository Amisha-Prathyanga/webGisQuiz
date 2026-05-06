'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Leaderboard from '@/components/Leaderboard';
import { subscribeToGameState, subscribeToPlayers, getStoredPlayer } from '@/lib/gameEngine';

export default function LeaderboardPage() {
  const router = useRouter();
  const [players, setPlayers] = useState([]);
  const [gameState, setGameState] = useState(null);
  const [player, setPlayer] = useState(null);
  const [prevScores, setPrevScores] = useState({});
  const unsubsRef = useRef([]);

  useEffect(() => {
    const stored = getStoredPlayer();
    if (!stored) { router.push('/'); return; }
    setPlayer(stored);

    const u1 = subscribeToGameState((g) => {
      setGameState(g);
      if (g?.status === 'question') router.push('/play');
      if (g?.status === 'finished') router.push('/results');
      if (g?.status === 'waiting' || g?.status === 'idle') router.push('/lobby');
    });
    const u2 = subscribeToPlayers((ps) => {
      setPrevScores(prev => {
        const scores = {};
        ps.forEach(p => { scores[p.id] = prev[p.id] ?? p.score; });
        return scores;
      });
      setPlayers(ps);
    });
    unsubsRef.current = [u1, u2];
    return () => unsubsRef.current.forEach(u => u && u());
  }, [router]);

  const totalQ = gameState?.totalQuestions || '?';
  const qIdx = gameState?.currentQuestionIndex ?? -1;
  const isLastQuestion = typeof totalQ === 'number' && qIdx >= totalQ - 1;

  return (
    <div style={{ minHeight: '100vh', padding: '24px', maxWidth: 700, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', padding: '40px 0 32px' }}>
        <div className="logo" style={{ fontSize: 22, marginBottom: 20 }}>WebGis<span>Quiz</span></div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 999, padding: '10px 24px', marginBottom: 16 }}>
          <span style={{ fontSize: 22 }}>🏆</span>
          <span style={{ color: 'var(--gold)', fontWeight: 700, fontSize: 16, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {isLastQuestion ? 'Final Leaderboard' : `After Question ${qIdx + 1}`}
          </span>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
          {isLastQuestion
            ? 'Waiting for admin to reveal final results...'
            : 'Waiting for the next question...'}
        </p>
      </div>

      {/* My rank badge */}
      {player && players.length > 0 && (() => {
        const sorted = [...players].sort((a, b) => (b.score || 0) - (a.score || 0));
        const myRank = sorted.findIndex(p => p.id === player.playerId) + 1;
        const me = players.find(p => p.id === player.playerId);
        return myRank > 0 ? (
          <div className="card-bright p-6 fade-in" style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
            <div style={{ fontSize: 36 }}>{myRank === 1 ? '🥇' : myRank === 2 ? '🥈' : myRank === 3 ? '🥉' : `#${myRank}`}</div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{player.name}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Your current rank</div>
            </div>
            <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
              <div style={{ fontFamily: 'Space Mono, monospace', fontSize: 24, fontWeight: 700, color: 'var(--accent)' }}>
                {(me?.score || 0).toLocaleString()}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>points</div>
            </div>
          </div>
        ) : null;
      })()}

      {/* Leaderboard */}
      <div className="card p-6">
        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>
          Standings — {players.length} Players
        </h2>
        <Leaderboard
          players={players}
          highlightId={player?.playerId}
          showDelta={true}
          prevScores={prevScores}
        />
      </div>

      <div style={{ textAlign: 'center', marginTop: 32, color: 'var(--text-muted)', fontSize: 14 }}>
        <div className="waiting-dots">
          <span style={{ animationDelay: '0s', display: 'inline-block', animation: 'bounce 1.2s infinite ease-in-out' }}>●</span>
          <span style={{ animationDelay: '0.2s', display: 'inline-block', animation: 'bounce 1.2s infinite ease-in-out' }}>●</span>
          <span style={{ animationDelay: '0.4s', display: 'inline-block', animation: 'bounce 1.2s infinite ease-in-out' }}>●</span>
        </div>
        <p style={{ marginTop: 8 }}>Stay on this page — you'll be redirected automatically</p>
      </div>
    </div>
  );
}
