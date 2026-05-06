'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getQuiz, addQuestion, updateQuestion, deleteQuestion } from '@/lib/adminEngine';

const EMPTY_FORM = {
  text: '',
  timeLimit: 30,
  options: [
    { id: 'A', text: '', isCorrect: false },
    { id: 'B', text: '', isCorrect: false },
    { id: 'C', text: '', isCorrect: false },
    { id: 'D', text: '', isCorrect: false },
  ],
};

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

function QuestionModal({ question, index, onSave, onClose }) {
  const [form, setForm] = useState(question ? JSON.parse(JSON.stringify(question)) : JSON.parse(JSON.stringify(EMPTY_FORM)));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const setCorrect = (id) => {
    setForm(f => ({ ...f, options: f.options.map(o => ({ ...o, isCorrect: o.id === id })) }));
  };

  const setOptionText = (id, text) => {
    setForm(f => ({ ...f, options: f.options.map(o => o.id === id ? { ...o, text } : o) }));
  };

  const validate = () => {
    if (!form.text.trim()) return 'Question text is required.';
    for (const o of form.options) {
      if (!o.text.trim()) return `Option ${o.id} text is required.`;
    }
    if (!form.options.some(o => o.isCorrect)) return 'Please select one correct answer.';
    if (!form.timeLimit || form.timeLimit < 5 || form.timeLimit > 300) return 'Timer must be between 5 and 300 seconds.';
    return '';
  };

  const handleSave = async () => {
    const err = validate();
    if (err) { setError(err); return; }
    setSaving(true);
    try { await onSave(form, index); onClose(); }
    catch (e) { setError(e.message || 'Save failed'); setSaving(false); }
  };

  const OPT_COLORS = { A: 'var(--ans-a)', B: 'var(--ans-b)', C: 'var(--ans-c)', D: 'var(--ans-d)' };

  return (
    <div className="modal-bg" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 className="modal-title" style={{ margin: 0 }}>{index != null ? 'Edit Question' : 'Add Question'}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: 22, cursor: 'pointer', lineHeight: 1 }}>×</button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Question text */}
          <div className="input-group">
            <label>Question Text</label>
            <textarea
              className="input"
              rows={3}
              placeholder="e.g. What is the capital of Sri Lanka?"
              value={form.text}
              onChange={e => setForm(f => ({ ...f, text: e.target.value }))}
              style={{ resize: 'vertical', minHeight: 80 }}
            />
          </div>

          {/* Timer */}
          <div className="input-group">
            <label>Timer (seconds)</label>
            <input
              type="number"
              className="input"
              min={5} max={300}
              value={form.timeLimit === '' ? '' : form.timeLimit}
              onChange={e => setForm(f => ({ ...f, timeLimit: e.target.value === '' ? '' : parseInt(e.target.value) }))}
              style={{ maxWidth: 160 }}
            />
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Between 5 and 300 seconds</span>
          </div>

          {/* Options */}
          <div>
            <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 12 }}>
              Answer Options — click radio to mark correct
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {form.options.map(opt => (
                <div key={opt.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 10, background: opt.isCorrect ? 'rgba(34,197,94,0.1)' : 'rgba(255,255,255,0.04)', border: `1px solid ${opt.isCorrect ? 'rgba(34,197,94,0.4)' : 'rgba(255,255,255,0.08)'}`, transition: 'all 0.2s' }}>
                  <button
                    type="button"
                    onClick={() => setCorrect(opt.id)}
                    style={{ width: 22, height: 22, borderRadius: '50%', border: `2px solid ${opt.isCorrect ? 'var(--success)' : 'var(--border-bright)'}`, background: opt.isCorrect ? 'var(--success)' : 'transparent', cursor: 'pointer', flexShrink: 0, transition: 'all 0.2s' }}
                    title="Mark as correct"
                  />
                  <span style={{ width: 28, height: 28, borderRadius: 6, background: `${OPT_COLORS[opt.id]}20`, color: OPT_COLORS[opt.id], display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13, flexShrink: 0 }}>{opt.id}</span>
                  <input
                    className="input"
                    placeholder={`Option ${opt.id} text...`}
                    value={opt.text}
                    onChange={e => setOptionText(opt.id, e.target.value)}
                    style={{ flex: 1, padding: '8px 12px', fontSize: 14 }}
                  />
                  {opt.isCorrect && <span style={{ color: 'var(--success)', fontSize: 18 }}>✅</span>}
                </div>
              ))}
            </div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', paddingTop: 8 }}>
            <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button id="save-question-btn" className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : index != null ? 'Save Changes' : 'Add Question'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminQuestionsPage() {
  const router = useRouter();
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | { mode:'add'|'edit', index?:number, question? }
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && !sessionStorage.getItem('wgq_admin')) {
      router.push('/admin'); return;
    }
    loadQuestions();
  }, [router]);

  const loadQuestions = async () => {
    setLoading(true);
    const quiz = await getQuiz();
    setQuestions(quiz?.questions || []);
    setLoading(false);
  };

  const handleSave = async (form, index) => {
    if (index != null) {
      const updated = await updateQuestion(index, form);
      setQuestions(updated);
    } else {
      const updated = await addQuestion(form);
      setQuestions(updated);
    }
  };

  const handleDelete = async (index) => {
    if (!confirm(`Delete question ${index + 1}? This cannot be undone.`)) return;
    setDeleting(index);
    const updated = await deleteQuestion(index);
    setQuestions(updated);
    setDeleting(null);
  };

  const OPT_COLORS = { A: 'var(--ans-a)', B: 'var(--ans-b)', C: 'var(--ans-c)', D: 'var(--ans-d)' };

  return (
    <div>
      <AdminNav active="questions" />
      {modal && (
        <QuestionModal
          question={modal.question}
          index={modal.index}
          onSave={handleSave}
          onClose={() => setModal(null)}
        />
      )}

      <div className="admin-content" style={{ padding: '100px 24px 24px', maxWidth: 900, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 className="section-title">📝 Question Manager</h1>
            <p className="section-sub">{questions.length} question{questions.length !== 1 ? 's' : ''} in the quiz</p>
          </div>
          <button id="add-question-btn" className="btn btn-primary" onClick={() => setModal({ mode: 'add' })}>+ Add Question</button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
        ) : questions.length === 0 ? (
          <div className="card p-8" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📝</div>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>No Questions Yet</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>Add your first question to get started</p>
            <button className="btn btn-primary" onClick={() => setModal({ mode: 'add' })}>+ Add First Question</button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {questions.map((q, i) => (
              <div key={q.id} className="card p-6 fade-in" style={{ borderLeft: '4px solid var(--primary)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 14 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                      <span className="q-pill">Q{i + 1}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--text-muted)', fontFamily: 'Space Mono, monospace', background: 'rgba(255,255,255,0.05)', padding: '4px 10px', borderRadius: 999 }}>
                        ⏱ {q.timeLimit}s
                      </span>
                    </div>
                    <p style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.4 }}>{q.text}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setModal({ mode: 'edit', index: i, question: q })}
                    >✏️ Edit</button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(i)}
                      disabled={deleting === i}
                    >{deleting === i ? '...' : '🗑 Delete'}</button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {q.options.map(opt => (
                    <div key={opt.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderRadius: 8, background: opt.isCorrect ? 'rgba(34,197,94,0.1)' : 'rgba(255,255,255,0.04)', border: `1px solid ${opt.isCorrect ? 'rgba(34,197,94,0.35)' : 'rgba(255,255,255,0.06)'}` }}>
                      <span style={{ width: 24, height: 24, borderRadius: 5, background: `${OPT_COLORS[opt.id]}20`, color: OPT_COLORS[opt.id], display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 12, flexShrink: 0 }}>{opt.id}</span>
                      <span style={{ fontSize: 13, flex: 1 }}>{opt.text}</span>
                      {opt.isCorrect && <span style={{ fontSize: 13 }}>✅</span>}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
