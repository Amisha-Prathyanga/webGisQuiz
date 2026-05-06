'use client';
import { rtdb, db } from './firebase';
import { ref, set, get, onValue, update } from 'firebase/database';
import { doc, getDoc } from 'firebase/firestore';

const PLAYER_ID_KEY = 'wgq_player_id';
const PLAYER_NAME_KEY = 'wgq_player_name';

export function sanitizeId(name) {
  return name.toLowerCase().trim().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') || 'player';
}

export function getStoredPlayer() {
  if (typeof window === 'undefined') return null;
  try {
    const id = localStorage.getItem(PLAYER_ID_KEY);
    const name = localStorage.getItem(PLAYER_NAME_KEY);
    return id && name ? { playerId: id, name } : null;
  } catch { return null; }
}

export function storePlayer(id, name) {
  try {
    localStorage.setItem(PLAYER_ID_KEY, id);
    localStorage.setItem(PLAYER_NAME_KEY, name);
  } catch {}
}

export function clearStoredPlayer() {
  try {
    localStorage.removeItem(PLAYER_ID_KEY);
    localStorage.removeItem(PLAYER_NAME_KEY);
  } catch {}
}

export async function joinGame(name) {
  const trimmedName = name.trim();
  if (!trimmedName) throw new Error('Please enter your name');
  const playerId = sanitizeId(trimmedName);
  if (!playerId) throw new Error('Name contains invalid characters');

  const playerRef = ref(rtdb, `players/${playerId}`);
  const snapshot = await get(playerRef);

  if (snapshot.exists()) {
    await update(playerRef, { isActive: true, lastSeen: Date.now(), name: trimmedName });
  } else {
    await set(playerRef, { name: trimmedName, score: 0, joinedAt: Date.now(), isActive: true, lastSeen: Date.now() });
  }
  storePlayer(playerId, trimmedName);
  return { playerId, name: trimmedName };
}

export function subscribeToGameState(callback) {
  const gameRef = ref(rtdb, 'game');
  return onValue(gameRef, (snapshot) => callback(snapshot.val() || { status: 'idle' }));
}

export function subscribeToPlayers(callback) {
  const playersRef = ref(rtdb, 'players');
  return onValue(playersRef, (snapshot) => {
    const data = snapshot.val() || {};
    const players = Object.entries(data).map(([id, p]) => ({ id, ...p }));
    callback(players);
  });
}

export async function getQuizOnce() {
  try {
    const quizDoc = await getDoc(doc(db, 'quiz', 'current'));
    if (!quizDoc.exists()) return { title: 'WebGis Quiz', questions: [] };
    return quizDoc.data();
  } catch { return { title: 'WebGis Quiz', questions: [] }; }
}

export async function submitAnswer(playerId, questionIndex, optionId, questionStartedAt, timeLimit, isCorrect) {
  const now = Date.now();
  const elapsed = (now - questionStartedAt) / 1000;
  const timeRemaining = Math.max(0, timeLimit - elapsed);
  const timeBonus = isCorrect ? Math.floor((timeRemaining / timeLimit) * 500) : 0;
  const totalPoints = isCorrect ? 1000 + timeBonus : 0;

  const answerRef = ref(rtdb, `answers/${questionIndex}/${playerId}`);
  await set(answerRef, { optionId, isCorrect, timeBonus, totalPoints, answeredAt: now, elapsed: Math.round(elapsed * 10) / 10 });

  if (totalPoints > 0) {
    const playerRef = ref(rtdb, `players/${playerId}`);
    const snap = await get(playerRef);
    if (snap.exists()) {
      await update(playerRef, { score: (snap.val().score || 0) + totalPoints, lastSeen: now });
    }
  }
  return { isCorrect, timeBonus, totalPoints };
}

export function subscribeToMyAnswer(questionIndex, playerId, callback) {
  return onValue(ref(rtdb, `answers/${questionIndex}/${playerId}`), (snap) => callback(snap.val()));
}

export function subscribeToAnswerCount(questionIndex, callback) {
  return onValue(ref(rtdb, `answers/${questionIndex}`), (snap) => {
    const data = snap.val() || {};
    callback(Object.keys(data).length);
  });
}
