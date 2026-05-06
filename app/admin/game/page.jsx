'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { rtdb } from '@/lib/firebase';
import { ref, onValue } from 'firebase/database';
import { getQuiz, startGame, showQuestion, showLeaderboard, finishGame, resetGame } from '@/lib/adminEngine';

function AdminNav({ active }) {
  const router = useRouter();
  const logout = () => { sessionStorage.removeItem('wgq_admin'); router.push('/admin'); };
  return (
    <nav className="admin-nav">
      <div className="logo" style={{ fontSize: 18 }}>WebGis<span>Quiz</span> <span style={{ color: 'var(--text-muted)', fontSize: 13, fontWeight: 400 }}>Admin</span></div>
      <div className="admin-nav-links">
        <button className={`admin-nav-link ${active === 'game' ? 'active' : ''}`} onClick={() => router.push('/admin/game')}>🎮 Game Control</button>
        <button className={`admin-nav-link ${active === 'questions' ? 'active' : ''}`} onClick={() => router.push('/admin/questions')}>📝 Questions</button>
        <button className="admin-nav-link" style={{ color: 'var(--danger)' }} onClick={logout}>Logout</button>
      </div>
    </nav>
  );
}

export default function AdminGamePage() {
  const router = useRouter();
  const [quiz, setQuiz] = useState(null);
  const [gameState, setGameState] = useState({ status: 'idle', currentQuestionIndex: -1 });
  const [players, setPlayers] = useState([]);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState('');
  const [timerLeft, setTimerLeft] = useState(0);
  const timerRef = useRef(null);
  const unsubsRef = useRef([]);

  useEffect(() => {
    if (typeof window !== 'undefined' && !sessionStorage.getItem('wgq_admin')) {
      router.push('/admin'); return;
    }
    loadQuiz();

    const u1 = onValue(ref(rtdb, 'game'), snap => setGameState(snap.val() || { status: 'idle', currentQuestionIndex: -1 }));
    const u2 = onValue(ref(rtdb, 'players'), snap => {
      const data = snap.val() || {};
      setPlayers(Object.entries(data).map(([id, p]) => ({ id, ...p })).sort((a, b) => (b.score || 0) - (a.score || 0)));
    });
    unsubsRef.current = [u1, u2];
    return () => { unsubsRef.current.forEach(u => u && u()); clearInterval(timerRef.current); };
  }, [router]);

  // Subscribe to answers for current question
  useEffect(() => {
    const idx = gameState?.currentQuestionIndex;
    if (idx == null || idx < 0) return;
    const u = onValue(ref(rtdb, `answers/${idx}`), snap => setAnswers(snap.val() || {}));
    return () => u && u();
  }, [gameState?.currentQuestionIndex]);

  // Client-side countdown display
  useEffect(() => {
    clearInterval(timerRef.current);
    if (gameState?.status !== 'question' || !gameState.questionStartedAt) return;
    const tick = () => {
      const elapsed = (Date.now() - gameState.questionStartedAt) / 1000;
      const left = Math.max(0, (gameState.questionTimeLimit || 30) - elapsed);
      setTimerLeft(Math.ceil(left));
      if (left <= 0) { clearInterval(timerRef.current); handleAutoLeaderboard(); }
    };
    tick();
    timerRef.current = setInterval(tick, 500);
    return () => clearInterval(timerRef.current);
  }, [gameState?.status, gameState?.questionStartedAt, gameState?.questionTimeLimit]);

  const loadQuiz = async () => { const q = await getQuiz(); setQuiz(q); };

  const handleAutoLeaderboard = useCallback(async () => {
    if (gameState?.status === 'question') {
      try { await showLeaderboard(); } catch {}
    }
  }, [gameState?.status]);

  const act = async (label, fn) => {
    setLoading(label);
    try { await fn(); } catch (e) { alert('Error: ' + e.message); }
    finally { setLoading(''); }
  };

  const handleStart = () => act('start', async () => { await startGame(); });
  const handleShowQ = (idx) => act('show', async () => {
    const q = quiz.questions[idx];
    await showQuestion(idx, q.timeLimit || 30, quiz.questions.length);
  });
  const handleLeaderboard = () => act('lb', async () => { await showLeaderboard(); });
  const handleFinish = () => act('finish', async () => { await finishGame(); });
  const handleReset = () => { if (confirm('Reset game and clear all scores?')) act('reset', async () => await resetGame()); };
  const handleNext = () => {
    const nextIdx = (gameState.currentQuestionIndex ?? -1) + 1;
    if (nextIdx >= (quiz?.questions?.length || 0)) return handleFinish();
    handleShowQ(nextIdx);
  };

  const status = gameState?.status || 'idle';
  const qIdx = gameState?.currentQuestionIndex ?? -1;
  const questions = quiz?.questions || [];
  const totalQ = questions.length;
  const answeredCount = Object.keys(answers).length;
  const pct = players.length > 0 ? Math.round((answeredCount / players.length) * 100) : 0;

  return (
    <div>
      <AdminNav active="game" />
      <div className="admin-content" style={{ padding: '100px 24px 24px', maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 28 }}>
          <div className="stat-card"><div className="stat-value">{players.length}</div><div className="stat-label">Players</div></div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: status === 'question' ? 'var(--danger)' : status === 'waiting' ? 'var(--accent)' : 'var(--text-muted)', textTransform: 'capitalize' }}>{status}</div>
            <div className="stat-label">Status</div>
            <button className="btn btn-ghost btn-sm" style={{ marginTop: '8px', color: 'var(--danger)', padding: '4px 8px' }} onClick={handleReset} disabled={!!loading}>🔄 Reset Game</button>
          </div>
          <div className="stat-card"><div className="stat-value">{totalQ}</div><div className="stat-label">Questions</div></div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 24, alignItems: 'start' }}>
          {/* LEFT: game control */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Current question */}
            {status === 'question' && qIdx >= 0 && questions[qIdx] && (
              <div className="card-bright p-6 glow-anim">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <span className="q-pill">Q {qIdx + 1} / {totalQ}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="live-dot" />
                    <span style={{ fontFamily: 'Space Mono, monospace', fontSize: 28, fontWeight: 700, color: timerLeft <= 5 ? 'var(--danger)' : 'var(--accent)' }}>{timerLeft}s</span>
                  </div>
                </div>
                <p style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>{questions[qIdx].text}</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
                  {questions[qIdx].options.map(o => (
                    <div key={o.id} style={{ padding: '8px 12px', borderRadius: 8, background: o.isCorrect ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.04)', border: `1px solid ${o.isCorrect ? 'rgba(34,197,94,0.4)' : 'rgba(255,255,255,0.08)'}`, fontSize: 13, display: 'flex', gap: 8 }}>
                      <span style={{ fontWeight: 700, color: o.isCorrect ? 'var(--success)' : 'var(--text-muted)' }}>{o.id}</span>
                      <span>{o.text}</span>
                      {o.isCorrect && <span style={{ marginLeft: 'auto' }}>✅</span>}
                    </div>
                  ))}
                </div>
                <div style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-muted)', marginBottom: 6 }}>
                    <span>Answers received</span>
                    <span>{answeredCount} / {players.length} ({pct}%)</span>
                  </div>
                  <div className="progress-bar-wrap">
                    <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button className="btn btn-ghost btn-sm" onClick={handleLeaderboard} disabled={!!loading}>📊 Show Leaderboard</button>
                  {qIdx < totalQ - 1
                    ? <button className="btn btn-primary btn-sm" onClick={handleNext} disabled={!!loading}>Next Question →</button>
                    : <button className="btn btn-accent btn-sm" onClick={handleFinish} disabled={!!loading}>🏁 Finish Game</button>}
                </div>
              </div>
            )}

            {status === 'leaderboard' && (
              <div className="card p-6">
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>📊 Leaderboard Showing</h3>
                <div style={{ display: 'flex', gap: 10 }}>
                  {qIdx < totalQ - 1
                    ? <button className="btn btn-primary" onClick={handleNext} disabled={!!loading}>{loading === 'show' ? 'Loading...' : 'Next Question →'}</button>
                    : <button className="btn btn-accent" onClick={handleFinish} disabled={!!loading}>🏁 Reveal Final Results</button>}
                </div>
              </div>
            )}

            {status === 'waiting' && (
              <div className="card p-6">
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>✅ Lobby Open — {players.length} players waiting</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 16 }}>When ready, start with Question 1</p>
                <button className="btn btn-primary" onClick={() => handleShowQ(0)} disabled={!!loading || totalQ === 0}>
                  {loading === 'show' ? 'Starting...' : '▶ Start First Question'}
                </button>
              </div>
            )}

            {(status === 'idle' || status === 'finished') && (
              <div className="card p-6">
                <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>
                  {status === 'finished' ? '🏁 Game Finished' : '⏸ No Game Running'}
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 20 }}>
                  {totalQ === 0 ? 'Add questions first before starting a game.' : `${totalQ} question${totalQ !== 1 ? 's' : ''} ready.`}
                </p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button className="btn btn-accent" onClick={handleStart} disabled={!!loading || totalQ === 0}>
                    {loading === 'start' ? 'Starting...' : '▶ Open Lobby'}
                  </button>
                </div>
              </div>
            )}

            {/* Question list */}
            <div className="card p-6">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ fontSize: 16, fontWeight: 700 }}>Question Queue</h3>
                <button className="btn btn-ghost btn-sm" onClick={() => router.push('/admin/questions')}>+ Manage</button>
              </div>
              {questions.length === 0
                ? <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No questions yet. <a href="/admin/questions" style={{ color: 'var(--primary)' }}>Add some →</a></p>
                : questions.map((q, i) => (
                  <div key={q.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ fontFamily: 'Space Mono, monospace', fontSize: 13, color: 'var(--text-muted)', width: 28 }}>Q{i + 1}</span>
                    <span style={{ flex: 1, fontSize: 14, color: i === qIdx ? 'var(--accent)' : 'var(--text)' }}>{q.text.length > 60 ? q.text.slice(0, 60) + '...' : q.text}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'Space Mono, monospace' }}>{q.timeLimit}s</span>
                    {i === qIdx && status === 'question' && <span className="live-dot" />}
                    {i < qIdx && <span style={{ color: 'var(--success)', fontSize: 14 }}>✓</span>}
                  </div>
                ))}
            </div>
          </div>

          {/* RIGHT: live player list */}
          <div className="card p-6" style={{ maxHeight: '80vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Live Players</h3>
              <span className="badge badge-primary">{players.length}</span>
            </div>
            {players.length === 0
              ? <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No players yet</p>
              : players.map((p, i) => {
                const hasAnswered = qIdx >= 0 && answers[p.id];
                return (
                  <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ fontFamily: 'Space Mono, monospace', fontSize: 13, color: 'var(--text-muted)', width: 22 }}>#{i + 1}</span>
                    <span style={{ flex: 1, fontSize: 14 }}>{p.name}</span>
                    <span style={{ fontFamily: 'Space Mono, monospace', fontSize: 13, color: 'var(--accent)' }}>{(p.score || 0).toLocaleString()}</span>
                    {status === 'question' && (
                      <span style={{ fontSize: 14 }}>{hasAnswered ? '✅' : '⏳'}</span>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
}
