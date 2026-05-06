import { rtdb, db } from './firebase';
import { ref, set, get, update } from 'firebase/database';
import { doc, setDoc, getDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';

function generateId() {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

export async function startGame() {
  const playersSnapshot = await get(ref(rtdb, 'players'));
  const updates = {};
  if (playersSnapshot.exists()) {
    Object.keys(playersSnapshot.val()).forEach(id => {
      updates[`players/${id}/score`] = 0;
      updates[`players/${id}/isActive`] = true;
    });
  }
  updates['answers'] = null;

  let totalQuestions = 0;
  try { const quiz = await getQuiz(); totalQuestions = quiz?.questions?.length || 0; } catch {}

  updates['game'] = {
    status: 'waiting',
    currentQuestionIndex: -1,
    questionStartedAt: null,
    questionTimeLimit: null,
    startedAt: Date.now(),
    totalQuestions,
  };
  await update(ref(rtdb), updates);
}

export async function showQuestion(index, timeLimit, totalQuestions) {
  const updates = {
    status: 'question',
    currentQuestionIndex: index,
    questionStartedAt: Date.now(),
    questionTimeLimit: timeLimit,
  };
  if (totalQuestions != null) updates.totalQuestions = totalQuestions;
  await update(ref(rtdb, 'game'), updates);
}

export async function showLeaderboard() {
  await update(ref(rtdb, 'game'), { status: 'leaderboard' });
}

export async function finishGame() {
  const playersSnapshot = await get(ref(rtdb, 'players'));
  const players = playersSnapshot.val() || {};
  const leaderboard = Object.entries(players)
    .map(([id, p]) => ({ id, name: p.name, score: p.score || 0 }))
    .sort((a, b) => b.score - a.score)
    .map((p, i) => ({ ...p, rank: i + 1 }));

  const endedAt = Date.now();
  const startSnap = await get(ref(rtdb, 'game/startedAt'));
  const startedAt = startSnap.val() || endedAt;

  await update(ref(rtdb, 'game'), { status: 'finished', endedAt, finalLeaderboard: leaderboard });

  try {
    await addDoc(collection(db, 'gameHistory'), { startedAt, endedAt, finalLeaderboard: leaderboard, createdAt: serverTimestamp() });
  } catch (e) { console.warn('History save failed:', e); }

  return leaderboard;
}

export async function resetGame() {
  await set(ref(rtdb), {
    game: { status: 'idle', currentQuestionIndex: -1 },
    players: null,
    answers: null,
  });
}

export async function getQuiz() {
  try {
    const quizDoc = await getDoc(doc(db, 'quiz', 'current'));
    if (!quizDoc.exists()) return { title: 'WebGis Quiz', questions: [] };
    return quizDoc.data();
  } catch { return { title: 'WebGis Quiz', questions: [] }; }
}

export async function saveQuiz(quizData) {
  await setDoc(doc(db, 'quiz', 'current'), quizData);
}

export async function addQuestion(questionData) {
  const quiz = await getQuiz();
  const questions = [...(quiz.questions || [])];
  questions.push({ id: generateId(), ...questionData, order: questions.length });
  await saveQuiz({ ...quiz, questions });
  return questions;
}

export async function updateQuestion(index, questionData) {
  const quiz = await getQuiz();
  const questions = [...(quiz.questions || [])];
  if (index < 0 || index >= questions.length) throw new Error('Question not found');
  questions[index] = { ...questions[index], ...questionData };
  await saveQuiz({ ...quiz, questions });
  return questions;
}

export async function deleteQuestion(index) {
  const quiz = await getQuiz();
  const questions = [...(quiz.questions || [])];
  questions.splice(index, 1);
  questions.forEach((q, i) => { q.order = i; });
  await saveQuiz({ ...quiz, questions });
  return questions;
}
