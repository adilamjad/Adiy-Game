import type { CameraMode } from './types';

export const LEADERBOARD_LIMIT = 20;

const SUPABASE_URL = 'https://xazipwsekowprmmluxhi.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_nKZcidLLIoCkmAjMuZPMDw_eG1GOBEv';
const ENDPOINT = `${SUPABASE_URL}/rest/v1/leaderboard_entries`;

export interface LeaderboardEntry {
  id: number;
  player_name: string;
  score: number;
  correct_count: number;
  elapsed_seconds: number;
  camera_mode: CameraMode;
  created_at: string;
}

export interface SubmitScorePayload {
  playerName: string;
  score: number;
  correctCount: number;
  elapsedSeconds: number;
  cameraMode: CameraMode;
}

export async function fetchTopLeaderboard(): Promise<LeaderboardEntry[]> {
  const params = new URLSearchParams({
    select: 'id,player_name,score,correct_count,elapsed_seconds,camera_mode,created_at',
    order: 'score.desc,elapsed_seconds.asc,created_at.asc',
    limit: String(LEADERBOARD_LIMIT),
  });

  const res = await fetch(`${ENDPOINT}?${params.toString()}`, {
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error(`Leaderboard fetch failed (${res.status})`);
  }

  return (await res.json()) as LeaderboardEntry[];
}

export function qualifiesForLeaderboard(
  entries: LeaderboardEntry[],
  score: number,
  elapsedSeconds: number,
): boolean {
  if (entries.length < LEADERBOARD_LIMIT) return true;
  const cutoff = entries[entries.length - 1];
  if (score > cutoff.score) return true;
  if (score === cutoff.score && elapsedSeconds < cutoff.elapsed_seconds) return true;
  return false;
}

export async function submitLeaderboardScore(
  payload: SubmitScorePayload,
): Promise<LeaderboardEntry> {
  const trimmedName = payload.playerName.trim().slice(0, 24);
  if (!trimmedName) {
    throw new Error('Please enter a name.');
  }

  const clampedSeconds = Math.max(1, Math.min(1200, Math.round(payload.elapsedSeconds)));

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify({
      player_name: trimmedName,
      score: Math.max(-10, Math.min(10, Math.round(payload.score))),
      correct_count: Math.max(0, Math.min(10, Math.round(payload.correctCount))),
      elapsed_seconds: clampedSeconds,
      camera_mode: payload.cameraMode,
    }),
  });

  if (!res.ok) {
    throw new Error(`Could not save score (${res.status})`);
  }

  const rows = (await res.json()) as LeaderboardEntry[];
  if (!rows.length) {
    throw new Error('Score saved, but response was empty.');
  }
  return rows[0];
}

export function formatElapsedTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
