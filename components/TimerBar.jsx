'use client';
import { useEffect, useState } from 'react';

export default function TimerBar({ timeLimit, startedAt, onExpire }) {
  const [timeLeft, setTimeLeft] = useState(timeLimit);

  useEffect(() => {
    if (!startedAt || !timeLimit) return;
    const tick = () => {
      const elapsed = (Date.now() - startedAt) / 1000;
      const left = Math.max(0, timeLimit - elapsed);
      setTimeLeft(left);
      if (left <= 0 && onExpire) onExpire();
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [startedAt, timeLimit, onExpire]);

  const pct = timeLimit > 0 ? (timeLeft / timeLimit) * 100 : 0;
  const color = pct > 50 ? 'green' : pct > 25 ? 'yellow' : 'red';
  const secs = Math.ceil(timeLeft);

  return (
    <div style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Time Remaining</span>
        <span className={`timer-text ${color === 'red' ? 'red' : ''}`}>{secs}s</span>
      </div>
      <div className="timer-wrap">
        <div className={`timer-bar ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
