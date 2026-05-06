'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { joinGame, getStoredPlayer } from '@/lib/gameEngine';
import { subscribeToGameState } from '@/lib/gameEngine';

export default function JoinPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [gameStatus, setGameStatus] = useState('idle');

  useEffect(() => {
    const stored = getStoredPlayer();
    if (stored) setName(stored.name);
    const unsub = subscribeToGameState((g) => setGameStatus(g?.status || 'idle'));
    return () => unsub();
  }, []);

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError('Please enter your name');
    setLoading(true); setError('');
    try {
      await joinGame(name);
      router.push('/lobby');
    } catch (err) {
      setError(err.message || 'Failed to join. Try again.');
    } finally { setLoading(false); }
  };

  return (
    <div className="page">
      <div style={{ width: '100%', maxWidth: 440 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>🗺️</div>
          <div className="logo" style={{ fontSize: 28, marginBottom: 8 }}>
            WebGis<span>Quiz</span>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: 15 }}>
            Real-time geography quiz challenge
          </p>
        </div>

        {/* Card */}
        <div className="card-bright p-8 slide-up">
          <div style={{ marginBottom: 24 }}>
            <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Join the Quiz</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
              Enter your name to join the waiting room
            </p>
          </div>

          <form onSubmit={handleJoin} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="input-group">
              <label htmlFor="player-name">Your Name</label>
              <input
                id="player-name"
                className="input"
                placeholder="e.g. Amisha Fernando"
                value={name}
                onChange={e => { setName(e.target.value); setError(''); }}
                maxLength={32}
                autoFocus
                autoComplete="off"
              />
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <button
              id="join-btn"
              type="submit"
              className="btn btn-primary"
              disabled={loading || !name.trim()}
              style={{ width: '100%', padding: '15px', fontSize: 16 }}
            >
              {loading ? <><span className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} /> Joining...</> : '→ Join Quiz'}
            </button>
          </form>

          {gameStatus === 'idle' && (
            <div className="alert alert-info mt-4" style={{ textAlign: 'center', fontSize: 13 }}>
              ⏳ Waiting for the admin to start the game
            </div>
          )}
          {gameStatus === 'finished' && (
            <div className="alert alert-error mt-4" style={{ textAlign: 'center', fontSize: 13 }}>
              🏁 This game has ended. Wait for the next session.
            </div>
          )}
        </div>

        <p style={{ textAlign: 'center', marginTop: 24, color: 'var(--text-muted)', fontSize: 13 }}>
          Admin? <a href="/admin" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 600 }}>Go to Admin Panel →</a>
        </p>
      </div>
    </div>
  );
}
