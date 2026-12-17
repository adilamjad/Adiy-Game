import type { CameraMode, GameMode } from './types';

export const LEADERBOARD_LIMIT = 20;

const SUPABASE_URL = 'https://xazipwsekowprmmluxhi.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_nKZcidLLIoCkmAjMuZPMDw_eG1GOBEv';
const ENDPOINT = `${SUPABASE_URL}/rest/v1/leaderboard_entries`;
const REQUEST_TIMEOUT_MS = 4500;

export type LeaderboardSource = 'global' | 'local';

export interface LeaderboardEntry {
  id: number;
  player_name: string;
  score: number;
  correct_count: number;
  levels_completed: number;
  elapsed_seconds: number;
  camera_mode: CameraMode;
  game_mode: GameMode;
  created_at: string;
}

export interface LeaderboardResult {
  entries: LeaderboardEntry[];
  source: LeaderboardSource;
}

export interface SubmitScorePayload {
  playerName: string;
  score: number;
  correctCount: number;
  levelsCompleted: number;
  elapsedSeconds: number;
  cameraMode: CameraMode;
  gameMode: GameMode;
}

export interface SubmitScoreResult {
  entry: LeaderboardEntry;
  source: LeaderboardSource;
}

function localStorageKey(mode: GameMode): string {
  return `echoRoomLocalTop20:v1:${mode}`;
}

function sortEntries(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.elapsed_seconds !== b.elapsed_seconds) return a.elapsed_seconds - b.elapsed_seconds;
      return a.created_at.localeCompare(b.created_at);
    })
    .slice(0, LEADERBOARD_LIMIT);
}

function readLocalEntries(mode: GameMode): LeaderboardEntry[] {
  try {
    const raw = window.localStorage.getItem(localStorageKey(mode));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortEntries(parsed as LeaderboardEntry[]);
  } catch {
    return [];
  }
}

function writeLocalEntries(mode: GameMode, entries: LeaderboardEntry[]): void {
  try {
    window.localStorage.setItem(localStorageKey(mode), JSON.stringify(sortEntries(entries)));
  } catch {
    // Ignore storage quota or sandboxed iframe storage blocks
  }
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchTopLeaderboard(mode: GameMode): Promise<LeaderboardResult> {
  const params = new URLSearchParams({
    select:
      'id,player_name,score,correct_count,levels_completed,elapsed_seconds,camera_mode,game_mode,created_at',
    game_mode: `eq.${mode}`,
    order: 'score.desc,elapsed_seconds.asc,created_at.asc',
    limit: String(LEADERBOARD_LIMIT),
  });

  try {
    const res = await fetchWithTimeout(`${ENDPOINT}?${params.toString()}`, {
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      throw new Error(`Leaderboard fetch failed (${res.status})`);
    }

    const entries = (await res.json()) as LeaderboardEntry[];
    return { entries, source: 'global' };
  } catch {
    // Graceful fallback for offline play or network-restricted game portals (e.g. Poki)
    return { entries: readLocalEntries(mode), source: 'local' };
  }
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
): Promise<SubmitScoreResult> {
  const trimmedName = payload.playerName.trim().slice(0, 24);
  if (!trimmedName) {
    throw new Error('Please enter a name.');
  }

  const normalized = {
    player_name: trimmedName,
    score: Math.max(-10000, Math.min(100000, Math.round(payload.score))),
    correct_count: Math.max(0, Math.min(999, Math.round(payload.correctCount))),
    levels_completed: Math.max(1, Math.min(999, Math.round(payload.levelsCompleted))),
    elapsed_seconds: Math.max(1, Math.min(86400, Math.round(payload.elapsedSeconds))),
    camera_mode: payload.cameraMode,
    game_mode: payload.gameMode,
  };

  try {
    const res = await fetchWithTimeout(ENDPOINT, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify(normalized),
    });

    if (!res.ok) {
      throw new Error(`Could not save score (${res.status})`);
    }

    const rows = (await res.json()) as LeaderboardEntry[];
    if (!rows.length) {
      throw new Error('Score saved, but response was empty.');
    }
    return { entry: rows[0], source: 'global' };
  } catch {
    const localEntry: LeaderboardEntry = {
      id: -Date.now(),
      ...normalized,
      created_at: new Date().toISOString(),
    };
    const existing = readLocalEntries(payload.gameMode);
    writeLocalEntries(payload.gameMode, [...existing, localEntry]);
    return { entry: localEntry, source: 'local' };
  }
}

export function formatElapsedTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
