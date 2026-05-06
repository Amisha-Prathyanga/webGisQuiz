'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import TimerBar from '@/components/TimerBar';
import { subscribeToGameState, subscribeToPlayers, getStoredPlayer, getQuizOnce, submitAnswer, subscribeToMyAnswer } from '@/lib/gameEngine';

const OPTS = [
  { key: 'A', cls: 'a-btn' },
  { key: 'B', cls: 'b-btn' },
  { key: 'C', cls: 'c-btn' },
  { key: 'D', cls: 'd-btn' },
];

export default function PlayPage() {
  const router = useRouter();
  const [player, setPlayer] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState(null);
  const [showScorePopup, setShowScorePopup] = useState(false);
  const [players, setPlayers] = useState([]);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [timerExpired, setTimerExpired] = useState(false);
  const unsubsRef = useRef([]);
  const lastQIdx = useRef(-1);

  useEffect(() => {
    const stored = getStoredPlayer();
    if (!stored) { router.push('/'); return; }
    setPlayer(stored);

    getQuizOnce().then(setQuiz);

    const u1 = subscribeToGameState((g) => {
      setGameState(g);
      if (!g) return;
      if (g.status === 'leaderboard') router.push('/leaderboard');
      if (g.status === 'finished') router.push('/results');
      if (g.status === 'waiting' || g.status === 'idle') router.push('/lobby');
    });
    const u2 = subscribeToPlayers(setPlayers);
    unsubsRef.current = [u1, u2];
    return () => unsubsRef.current.forEach(u => u && u());
  }, [router]);

  // Reset answer state when question changes
  useEffect(() => {
    if (!gameState) return;
    const idx = gameState.currentQuestionIndex;
    if (idx !== lastQIdx.current) {
      lastQIdx.current = idx;
      setSelected(null);
      setResult(null);
      setShowScorePopup(false);
      setTimerExpired(false);
      setAnsweredCount(0);
    }
  }, [gameState?.currentQuestionIndex]);

  // Subscribe to my own answer for this question
  useEffect(() => {
    if (!player || gameState?.currentQuestionIndex == null || gameState.currentQuestionIndex < 0) return;
    const u = subscribeToMyAnswer(gameState.currentQuestionIndex, player.playerId, (ans) => {
      if (ans) {
        setSelected(ans.optionId);
        setResult(ans);
      }
    });
    return () => u && u();
  }, [player, gameState?.currentQuestionIndex]);

  const handleTimerExpire = useCallback(() => {
    setTimerExpired(true);
  }, []);

  const handleAnswer = async (optionId) => {
    if (selected || timerExpired || !player || !gameState || !quiz) return;
    const question = quiz.questions?.[gameState.currentQuestionIndex];
    if (!question) return;
    const correctOption = question.options.find(o => o.isCorrect);
    const isCorrect = correctOption?.id === optionId;
    setSelected(optionId);
    try {
      const res = await submitAnswer(
        player.playerId,
        gameState.currentQuestionIndex,
        optionId,
        gameState.questionStartedAt,
        gameState.questionTimeLimit,
        isCorrect
      );
      setResult(res);
      if (res.totalPoints > 0) {
        setShowScorePopup(true);
        setTimeout(() => setShowScorePopup(false), 1800);
      }
    } catch (err) { console.error(err); }
  };

  if (!gameState || !quiz || gameState.currentQuestionIndex < 0) {
    return (
      <div className="page">
        <div className="spinner" />
        <p style={{ marginTop: 16, color: 'var(--text-muted)' }}>Loading question...</p>
      </div>
    );
  }

  const qIdx = gameState.currentQuestionIndex;
  const question = quiz.questions?.[qIdx];
  const totalQ = quiz.questions?.length || 1;

  if (!question) {
    return (
      <div className="page">
        <div className="spinner" />
      </div>
    );
  }

  const getOptionState = (optId) => {
    if (!selected && !timerExpired) return '';
    const opt = question.options.find(o => o.id === optId);
    if (opt?.isCorrect) return 'correct';
    if (selected === optId && !opt?.isCorrect) return 'wrong';
    return 'disabled';
  };

  return (
    <div style={{ minHeight: '100vh', padding: '24px', display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 800, margin: '0 auto' }}>
      {/* Score popup */}
      {showScorePopup && result && (
        <div className="score-popup">+{result.totalPoints}</div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div className="logo" style={{ fontSize: 18 }}>WebGis<span>Quiz</span></div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <span className="q-pill">Q {qIdx + 1} / {totalQ}</span>
          <div className="badge badge-accent">
            {players.find(p => p.id === player?.playerId)?.score?.toLocaleString() || 0} pts
          </div>
        </div>
      </div>

      {/* Timer */}
      <div className="card p-6">
        <TimerBar
          timeLimit={gameState.questionTimeLimit}
          startedAt={gameState.questionStartedAt}
          onExpire={handleTimerExpire}
        />
      </div>

      {/* Question */}
      <div className="card-bright p-8" style={{ textAlign: 'center', minHeight: 120, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <h1 style={{ fontSize: 'clamp(18px, 3vw, 26px)', fontWeight: 700, lineHeight: 1.4 }}>
          {question.text}
        </h1>
      </div>

      {/* Answer status */}
      {(selected || timerExpired) && (
        <div className={`alert ${result?.isCorrect ? 'alert-success' : 'alert-error'} fade-in`} style={{ textAlign: 'center', fontSize: 16, fontWeight: 600 }}>
          {timerExpired && !selected
            ? "⏰ Time's up! No answer submitted."
            : result?.isCorrect
            ? `✅ Correct! +${result.totalPoints} points (includes +${result.timeBonus} speed bonus)`
            : '❌ Wrong answer! Better luck next time.'}
        </div>
      )}

      {/* Options grid */}
      <div className="answer-grid">
        {OPTS.map(({ key, cls }) => {
          const opt = question.options.find(o => o.id === key);
          if (!opt) return null;
          const state = getOptionState(opt.id);
          return (
            <button
              key={key}
              id={`answer-${key}`}
              className={`answer-btn ${cls} ${state} ${selected || timerExpired ? 'disabled' : ''}`}
              onClick={() => handleAnswer(opt.id)}
              disabled={!!(selected || timerExpired)}
            >
              <div className="answer-label">{key}</div>
              <span style={{ flex: 1 }}>{opt.text}</span>
              {state === 'correct' && <span style={{ fontSize: 20 }}>✅</span>}
              {state === 'wrong' && <span style={{ fontSize: 20 }}>❌</span>}
            </button>
          );
        })}
      </div>

      {/* Players answered */}
      <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
        {selected
          ? '✓ Answer locked in — waiting for others...'
          : timerExpired
          ? "⏰ Time's up!"
          : 'Select your answer'}
      </div>
    </div>
  );
}
