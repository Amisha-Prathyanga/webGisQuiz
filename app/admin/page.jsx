'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      if (password === process.env.NEXT_PUBLIC_ADMIN_PASSWORD) {
        sessionStorage.setItem('wgq_admin', '1');
        router.push('/admin/game');
      } else {
        setError('Incorrect password. Try again.');
        setLoading(false);
      }
    }, 400);
  };

  return (
    <div className="page">
      <div style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{ fontSize: 52, marginBottom: 16 }}>⚙️</div>
          <div className="logo" style={{ fontSize: 26, marginBottom: 8 }}>WebGis<span>Quiz</span></div>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Admin Panel</p>
        </div>

        <div className="card-bright p-8 slide-up">
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Admin Login</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 28 }}>Enter your admin password to continue</p>

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="input-group">
              <label htmlFor="admin-pass">Password</label>
              <input
                id="admin-pass"
                type="password"
                className="input"
                placeholder="Enter admin password"
                value={password}
                onChange={e => { setPassword(e.target.value); setError(''); }}
                autoFocus
              />
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <button
              id="admin-login-btn"
              type="submit"
              className="btn btn-primary"
              disabled={loading || !password}
              style={{ width: '100%', padding: '15px' }}
            >
              {loading ? 'Verifying...' : '→ Login to Admin'}
            </button>
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: 24, fontSize: 13 }}>
          <a href="/" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>← Back to Player Join</a>
        </p>
      </div>
    </div>
  );
}
