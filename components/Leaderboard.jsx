'use client';

const AVATAR_COLORS = ['#7c3aed','#06d6a0','#f59e0b','#ef4444','#3b82f6','#ec4899','#14b8a6'];
const getMedal = (rank) => rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : null;
const getRankClass = (rank) => rank === 1 ? 'gold' : rank === 2 ? 'silver' : rank === 3 ? 'bronze' : '';
const getColor = (name) => AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];

export default function Leaderboard({ players, highlightId, showDelta, prevScores }) {
  const sorted = [...players].sort((a, b) => (b.score || 0) - (a.score || 0));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {sorted.map((p, i) => {
        const rank = i + 1;
        const medal = getMedal(rank);
        const isMe = p.id === highlightId;
        const delta = showDelta && prevScores ? (p.score || 0) - (prevScores[p.id] || 0) : null;

        return (
          <div
            key={p.id}
            className="lb-row"
            style={{
              animationDelay: `${i * 60}ms`,
              border: isMe ? '1px solid var(--primary)' : undefined,
              background: isMe ? 'rgba(124,58,237,0.12)' : undefined,
            }}
          >
            <div className={`lb-rank ${getRankClass(rank)}`}>
              {medal || `#${rank}`}
            </div>
            <div
              className="lb-avatar"
              style={{ background: `${getColor(p.name)}25`, color: getColor(p.name) }}
            >
              {p.name.charAt(0).toUpperCase()}
            </div>
            <div className="lb-name">
              {p.name}
              {isMe && <span style={{ marginLeft: 8, fontSize: 12, color: 'var(--primary)', fontWeight: 600 }}>YOU</span>}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
              <span className="lb-score">{(p.score || 0).toLocaleString()}</span>
              {delta !== null && delta > 0 && <span className="lb-delta">+{delta.toLocaleString()}</span>}
            </div>
          </div>
        );
      })}
      {sorted.length === 0 && (
        <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
          No players yet
        </div>
      )}
    </div>
  );
}
