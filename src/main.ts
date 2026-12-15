import { GameEngine, type GameCompletionSummary } from './game/engine';
import {
  fetchTopLeaderboard,
  formatElapsedTime,
  qualifiesForLeaderboard,
  submitLeaderboardScore,
  type LeaderboardEntry,
} from './game/leaderboard';
import type { CameraMode, HudState, LevelOutcome } from './game/types';

function byId<T extends Element>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element #${id}`);
  return el as unknown as T;
}

const canvasRoot = byId<HTMLDivElement>('canvas-root');
const teleportOverlay = byId<HTMLDivElement>('teleport-overlay');
const hudTop = byId<HTMLElement>('hud-top');
const hudBottom = byId<HTMLElement>('hud-bottom');
const studyBar = byId<HTMLDivElement>('study-bar');
const decisionBar = byId<HTMLDivElement>('decision-bar');

const hudLevelBadge = byId<HTMLSpanElement>('hud-level-badge');
const hudLevelTitle = byId<HTMLSpanElement>('hud-level-title');
const hudDifficulty = byId<HTMLSpanElement>('hud-difficulty');
const hudRoomPhase = byId<HTMLSpanElement>('hud-room-phase');
const hudTimerCard = hudRoomPhase.closest('.hud-timer-card') as HTMLDivElement;
const hudTimerValue = byId<HTMLSpanElement>('hud-timer-value');
const hudTimerBar = byId<HTMLDivElement>('hud-timer-bar');
const hudScoreValue = byId<HTMLSpanElement>('hud-score-value');

const btnViewMode = byId<HTMLButtonElement>('btn-view-mode');
const hudViewLabel = byId<HTMLSpanElement>('hud-view-label');
const controlsHint = byId<HTMLParagraphElement>('controls-hint');
const btnMute = byId<HTMLButtonElement>('btn-mute');
const soundWave1 = byId<SVGPathElement>('sound-wave-1');
const soundWave2 = byId<SVGPathElement>('sound-wave-2');
const btnSkipStudy = byId<HTMLButtonElement>('btn-skip-study');
const btnSame = byId<HTMLButtonElement>('btn-same');
const btnDifferent = byId<HTMLButtonElement>('btn-different');
const touchJoystick = byId<HTMLDivElement>('touch-joystick');
const joystickBase = byId<HTMLDivElement>('joystick-base');
const joystickKnob = byId<HTMLDivElement>('joystick-knob');

const JOYSTICK_MAX_RADIUS = 36;
let joystickPointerId: number | null = null;

function resetJoystickVisual(): void {
  joystickPointerId = null;
  joystickBase.classList.remove('is-active');
  joystickKnob.style.transform = 'translate3d(0px, 0px, 0px)';
}

const livePolite = byId<HTMLDivElement>('live-polite');
const liveAssertive = byId<HTMLDivElement>('live-assertive');

const dialogStart = byId<HTMLDialogElement>('dialog-start');
const dialogLeaderboard = byId<HTMLDialogElement>('dialog-leaderboard');
const dialogReveal = byId<HTMLDialogElement>('dialog-reveal');
const dialogSummary = byId<HTMLDialogElement>('dialog-summary');

const btnOpenLeaderboard = byId<HTMLButtonElement>('btn-open-leaderboard');
const btnRefreshLeaderboard = byId<HTMLButtonElement>('btn-refresh-leaderboard');
const lbModalStatus = byId<HTMLParagraphElement>('lb-modal-status');
const lbModalTableWrap = byId<HTMLDivElement>('lb-modal-table-wrap');
const lbModalTbody = byId<HTMLTableSectionElement>('lb-modal-tbody');

const revealPill = byId<HTMLSpanElement>('reveal-pill');
const revealLevelTag = byId<HTMLSpanElement>('reveal-level-tag');
const revealTitle = byId<HTMLHeadingElement>('reveal-title');
const revealDescription = byId<HTMLParagraphElement>('reveal-description');
const revealActual = byId<HTMLElement>('reveal-actual');
const revealChoice = byId<HTMLElement>('reveal-choice');
const revealScore = byId<HTMLElement>('reveal-score');
const btnNextLevel = byId<HTMLButtonElement>('btn-next-level');

const summaryTimeTag = byId<HTMLSpanElement>('summary-time-tag');
const summaryScore = byId<HTMLSpanElement>('summary-score');
const summaryRank = byId<HTMLParagraphElement>('summary-rank');
const summaryTbody = byId<HTMLTableSectionElement>('summary-tbody');
const qualifyCard = byId<HTMLElement>('qualify-card');
const qualifyForm = byId<HTMLFormElement>('qualify-form');
const playerNameInput = byId<HTMLInputElement>('player-name-input');
const btnSubmitScore = byId<HTMLButtonElement>('btn-submit-score');
const qualifyError = byId<HTMLParagraphElement>('qualify-error');
const tabTop20 = byId<HTMLButtonElement>('tab-top20');
const tabRun = byId<HTMLButtonElement>('tab-run');
const panelTop20 = byId<HTMLDivElement>('panel-top20');
const panelRun = byId<HTMLDivElement>('panel-run');
const summaryLbStatus = byId<HTMLParagraphElement>('summary-lb-status');
const summaryLbWrap = byId<HTMLDivElement>('summary-lb-wrap');
const summaryLbTbody = byId<HTMLTableSectionElement>('summary-lb-tbody');

let activeSummary: GameCompletionSummary | null = null;
let savedEntryId: number | null = null;

function formatSeconds(sec: number): string {
  const clamped = Math.max(0, Math.ceil(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function announce(message: string, urgent = false): void {
  const region = urgent ? liveAssertive : livePolite;
  region.textContent = '';
  window.setTimeout(() => {
    region.textContent = message;
  }, 40);
}

// Guard mandatory modals from Esc dismissal (fallback for browsers without closedby="none")
for (const dlg of [dialogStart, dialogReveal, dialogSummary]) {
  dlg.addEventListener('cancel', (e) => {
    e.preventDefault();
  });
}

// Light-dismiss fallback for closedby="any" on browsers without native closedBy support (e.g. Safari)
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const isOutside = (e: PointerEvent, dlg: HTMLDialogElement): boolean => {
    const r = dlg.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  dialogLeaderboard.addEventListener('pointerdown', (e) => {
    pressedOutside = isOutside(e, dialogLeaderboard);
  });
  dialogLeaderboard.addEventListener('pointerup', (e) => {
    if (pressedOutside && isOutside(e, dialogLeaderboard)) {
      dialogLeaderboard.close();
    }
  });
}

function renderLeaderboardRows(
  tbody: HTMLTableSectionElement,
  entries: LeaderboardEntry[],
  highlightId: number | null = null,
): void {
  tbody.replaceChildren();
  entries.forEach((entry, idx) => {
    const rank = idx + 1;
    const tr = document.createElement('tr');
    if (highlightId !== null && entry.id === highlightId) {
      tr.className = 'is-current-player';
    }

    const tdRank = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = rank <= 3 ? `rank-badge rank-${rank}` : 'rank-badge';
    badge.textContent = String(rank);
    tdRank.appendChild(badge);

    const tdName = document.createElement('td');
    tdName.textContent = entry.player_name;
    if (highlightId !== null && entry.id === highlightId) {
      const tag = document.createElement('span');
      tag.className = 'you-tag';
      tag.textContent = 'YOU';
      tdName.appendChild(tag);
    }

    const tdScore = document.createElement('td');
    tdScore.textContent = `${entry.score} / 10`;

    const tdTime = document.createElement('td');
    tdTime.textContent = formatElapsedTime(entry.elapsed_seconds);

    const tdView = document.createElement('td');
    const chip = document.createElement('span');
    chip.className = 'view-chip';
    chip.textContent = entry.camera_mode === 'first-person' ? '1st' : '3rd';
    tdView.appendChild(chip);

    tr.append(tdRank, tdName, tdScore, tdTime, tdView);
    tbody.appendChild(tr);
  });
}

async function loadStandaloneLeaderboard(): Promise<void> {
  lbModalStatus.textContent = 'Loading Global Top 20…';
  lbModalTableWrap.hidden = true;
  try {
    const entries = await fetchTopLeaderboard();
    if (entries.length === 0) {
      lbModalStatus.textContent = 'No scores yet — finish all 10 levels to claim #1!';
      return;
    }
    lbModalStatus.textContent = `Top ${entries.length} worldwide scores (ties broken by fastest completion time).`;
    renderLeaderboardRows(lbModalTbody, entries, savedEntryId);
    lbModalTableWrap.hidden = false;
  } catch {
    lbModalStatus.textContent = 'Could not load the Global Top 20 right now. Check your connection and try again.';
  }
}

function setSummaryTab(tab: 'top20' | 'run'): void {
  const showTop20 = tab === 'top20';
  tabTop20.classList.toggle('is-active', showTop20);
  tabTop20.setAttribute('aria-selected', String(showTop20));
  panelTop20.hidden = !showTop20;

  tabRun.classList.toggle('is-active', !showTop20);
  tabRun.setAttribute('aria-selected', String(!showTop20));
  panelRun.hidden = showTop20;
}

function updateHud(state: HudState): void {
  const inPlay =
    state.phase === 'study' ||
    state.phase === 'teleporting' ||
    state.phase === 'inspect' ||
    state.phase === 'reveal';

  hudTop.hidden = !inPlay;
  const canMove = state.phase === 'study' || state.phase === 'inspect';
  hudBottom.hidden = !canMove;
  touchJoystick.hidden = !canMove;
  if (!canMove) {
    resetJoystickVisual();
  }
  studyBar.hidden = state.phase !== 'study';
  decisionBar.hidden = state.phase !== 'inspect';

  hudLevelBadge.textContent = `LVL ${state.levelNumber} / ${state.totalLevels}`;
  hudLevelTitle.textContent = state.levelTitle;
  hudDifficulty.textContent = state.difficultyLabel;
  hudRoomPhase.textContent = state.roomLabel;
  hudTimerValue.textContent = formatSeconds(state.timeRemaining);
  hudScoreValue.textContent = String(state.score);

  if (state.phase === 'study' || state.phase === 'inspect') {
    const nextTitle = `Level ${state.levelNumber}: ${state.levelTitle} | Echo Room`;
    if (document.title !== nextTitle) {
      document.title = nextTitle;
    }
  }

  const pct = Math.max(0, Math.min(100, (state.timeRemaining / state.maxTime) * 100));
  hudTimerBar.style.width = `${pct}%`;

  const isInspect = state.phase === 'inspect' || state.phase === 'reveal';
  const isUrgent = (state.phase === 'study' || state.phase === 'inspect') && state.timeRemaining <= 10;
  hudTimerCard.classList.toggle('is-inspect', isInspect);
  hudTimerCard.classList.toggle('is-urgent', isUrgent);

  const isFirstPerson = state.cameraMode === 'first-person';
  btnViewMode.setAttribute('aria-pressed', String(isFirstPerson));
  btnViewMode.setAttribute(
    'aria-label',
    isFirstPerson ? 'Switch to Third-Person View' : 'Switch to First-Person View',
  );
  hudViewLabel.textContent = isFirstPerson ? '1st Person' : '3rd Person';
  controlsHint.innerHTML = isFirstPerson
    ? '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / Arrows to walk · Drag mouse or <kbd>Q</kbd>/<kbd>E</kbd> to look · <kbd>V</kbd> for 3rd-Person'
    : '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / Arrows to walk · Drag mouse or <kbd>Q</kbd>/<kbd>E</kbd> to orbit · Scroll to zoom · <kbd>V</kbd> for 1st-Person';

  btnMute.setAttribute('aria-pressed', String(state.muted));
  btnMute.setAttribute('aria-label', state.muted ? 'Unmute audio' : 'Mute audio');
  soundWave1.style.opacity = state.muted ? '0.15' : '1';
  soundWave2.style.opacity = state.muted ? '0.15' : '1';
}

function showRevealDialog(outcome: LevelOutcome): void {
  revealLevelTag.textContent = `Level ${outcome.levelNumber} · ${outcome.levelTitle}`;
  revealActual.textContent = outcome.actuallyDifferent ? 'Different' : 'Same';
  revealChoice.textContent =
    outcome.answer === 'timeout'
      ? 'Timed Out'
      : outcome.answer === 'same'
        ? 'Same'
        : 'Different';
  revealScore.textContent = String(outcome.totalScoreAfter);
  revealDescription.textContent = outcome.differenceDescription;

  if (outcome.correct) {
    revealPill.className = 'verdict-pill verdict-correct';
    revealPill.textContent = 'CORRECT · +1';
    revealTitle.textContent = outcome.actuallyDifferent ? 'Great Catch!' : 'Spot-On Memory!';
  } else if (outcome.answer === 'timeout') {
    revealPill.className = 'verdict-pill verdict-wrong';
    revealPill.textContent = 'TIME EXPIRED · −1';
    revealTitle.textContent = 'Out of Time';
  } else {
    revealPill.className = 'verdict-pill verdict-wrong';
    revealPill.textContent = 'INCORRECT · −1';
    revealTitle.textContent = outcome.actuallyDifferent ? 'Missed the Change' : 'False Alarm';
  }

  btnNextLevel.textContent =
    outcome.levelNumber < 10 ? `Continue to Level ${outcome.levelNumber + 1}` : 'View Final Scoreboard';

  document.title = `Level ${outcome.levelNumber} Result | Echo Room`;
  dialogReveal.showModal();
  announce(
    `${revealPill.textContent}. ${outcome.differenceDescription} Score is now ${outcome.totalScoreAfter}.`,
  );
}

function showSummaryDialog(summary: GameCompletionSummary): void {
  activeSummary = summary;
  savedEntryId = null;

  summaryScore.textContent = String(summary.finalScore);
  summaryTimeTag.textContent = `Time: ${formatElapsedTime(summary.totalElapsedSeconds)}`;
  const correctCount = summary.correctCount;

  let rank = 'Keep training your spatial memory — try another run!';
  if (summary.finalScore >= 8) {
    rank = `Photographic Memory! You nailed ${correctCount} of 10 rooms.`;
  } else if (summary.finalScore >= 4) {
    rank = `Sharp Observer! You got ${correctCount} of 10 rooms right.`;
  } else if (summary.finalScore >= 0) {
    rank = `Steady Run — ${correctCount} of 10 rooms right. Watch clocks, angles, and lighting next time!`;
  }
  summaryRank.textContent = rank;

  summaryTbody.replaceChildren();
  for (const item of summary.outcomes) {
    const tr = document.createElement('tr');
    const tdLvl = document.createElement('td');
    tdLvl.textContent = String(item.levelNumber);

    const tdRoom = document.createElement('td');
    tdRoom.textContent = item.levelTitle;

    const tdTruth = document.createElement('td');
    tdTruth.textContent = item.actuallyDifferent ? 'Different' : 'Same';

    const tdAns = document.createElement('td');
    tdAns.textContent =
      item.answer === 'timeout' ? 'Timeout' : item.answer === 'same' ? 'Same' : 'Different';

    const tdDelta = document.createElement('td');
    tdDelta.textContent = item.scoreDelta > 0 ? '+1' : '−1';
    tdDelta.className = item.scoreDelta > 0 ? 'delta-pos' : 'delta-neg';

    tr.append(tdLvl, tdRoom, tdTruth, tdAns, tdDelta);
    summaryTbody.appendChild(tr);
  }

  qualifyCard.hidden = true;
  qualifyError.textContent = '';
  btnSubmitScore.disabled = false;
  btnSubmitScore.textContent = 'Save to Top 20';
  playerNameInput.value = window.localStorage.getItem('echoRoomPlayerName') ?? '';

  setSummaryTab('top20');
  summaryLbStatus.textContent = 'Checking Global Top 20…';
  summaryLbWrap.hidden = true;

  document.title = `Final Score ${summary.finalScore} | Echo Room`;
  dialogSummary.showModal();

  void hydrateSummaryLeaderboard(summary);
}

async function hydrateSummaryLeaderboard(summary: GameCompletionSummary): Promise<void> {
  try {
    const entries = await fetchTopLeaderboard();
    const makesTop20 = qualifiesForLeaderboard(
      entries,
      summary.finalScore,
      summary.totalElapsedSeconds,
    );

    if (entries.length > 0) {
      renderLeaderboardRows(summaryLbTbody, entries, savedEntryId);
      summaryLbWrap.hidden = false;
      summaryLbStatus.textContent = makesTop20
        ? 'Your run beats the Top 20 cutoff — enter your name above to lock it in!'
        : `Global Top 20 (ties broken by fastest time).`;
    } else {
      summaryLbWrap.hidden = true;
      summaryLbStatus.textContent = 'No scores on the board yet — claim #1 above!';
    }

    if (makesTop20) {
      qualifyCard.hidden = false;
      playerNameInput.focus();
      announce('Congratulations! You made the Global Top 20. Enter your name to save your score.');
    }
  } catch {
    summaryLbStatus.textContent = 'Offline — could not reach the Global Top 20 right now.';
    setSummaryTab('run');
  }
}

const engine = new GameEngine(canvasRoot, {
  onHudUpdate: updateHud,
  onTeleportPulse: (active) => {
    teleportOverlay.classList.toggle('is-active', active);
  },
  onLevelComplete: showRevealDialog,
  onGameComplete: showSummaryDialog,
  onAnnounce: announce,
});

function getSelectedStartCameraMode(): CameraMode {
  const checked = dialogStart.querySelector<HTMLInputElement>('input[name="camera-mode"]:checked');
  return checked?.value === 'first-person' ? 'first-person' : 'third-person';
}

// Wire dialog close handlers (and reset returnValue per Modern Web Guidance)
dialogStart.addEventListener('close', () => {
  const val = dialogStart.returnValue;
  dialogStart.returnValue = '';
  if (val === 'start') {
    document.title = 'Level 1 | Echo Room';
    engine.startNewGame(getSelectedStartCameraMode());
    canvasRoot.focus();
  }
});

dialogReveal.addEventListener('close', () => {
  const val = dialogReveal.returnValue;
  dialogReveal.returnValue = '';
  if (val === 'next') {
    engine.advanceAfterReveal();
    canvasRoot.focus();
  }
});

dialogSummary.addEventListener('close', () => {
  const val = dialogSummary.returnValue;
  dialogSummary.returnValue = '';
  if (val === 'restart') {
    document.title = 'Level 1 | Echo Room';
    engine.startNewGame();
    canvasRoot.focus();
  }
});

dialogLeaderboard.addEventListener('close', () => {
  dialogLeaderboard.returnValue = '';
});

btnOpenLeaderboard.addEventListener('click', () => {
  dialogLeaderboard.showModal();
  void loadStandaloneLeaderboard();
});

btnRefreshLeaderboard.addEventListener('click', () => {
  void loadStandaloneLeaderboard();
});

tabTop20.addEventListener('click', () => setSummaryTab('top20'));
tabRun.addEventListener('click', () => setSummaryTab('run'));
for (const tabEl of [tabTop20, tabRun]) {
  tabEl.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const next = tabEl === tabTop20 ? 'run' : 'top20';
      setSummaryTab(next);
      (next === 'top20' ? tabTop20 : tabRun).focus();
    }
  });
}

qualifyForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!activeSummary) return;

  const trimmed = playerNameInput.value.trim();
  if (!trimmed) {
    qualifyError.textContent = 'Please enter your name (1–24 characters).';
    playerNameInput.setAttribute('aria-invalid', 'true');
    playerNameInput.focus();
    return;
  }

  playerNameInput.removeAttribute('aria-invalid');
  qualifyError.textContent = '';
  btnSubmitScore.disabled = true;
  btnSubmitScore.textContent = 'Saving…';

  try {
    window.localStorage.setItem('echoRoomPlayerName', trimmed);
    const created = await submitLeaderboardScore({
      playerName: trimmed,
      score: activeSummary.finalScore,
      correctCount: activeSummary.correctCount,
      elapsedSeconds: activeSummary.totalElapsedSeconds,
      cameraMode: activeSummary.cameraMode,
    });
    savedEntryId = created.id;
    qualifyCard.hidden = true;

    const updatedEntries = await fetchTopLeaderboard();
    renderLeaderboardRows(summaryLbTbody, updatedEntries, savedEntryId);
    summaryLbWrap.hidden = false;
    setSummaryTab('top20');

    const newRank = updatedEntries.findIndex((row) => row.id === savedEntryId) + 1;
    summaryLbStatus.textContent =
      newRank > 0
        ? `Saved! You are ranked #${newRank} on the Global Top 20.`
        : 'Score saved to the Global Leaderboard!';
    announce(summaryLbStatus.textContent);
  } catch {
    qualifyError.textContent = 'Could not save your score right now. Please try again.';
    btnSubmitScore.disabled = false;
    btnSubmitScore.textContent = 'Save to Top 20';
  }
});

// Wire HUD buttons
btnViewMode.addEventListener('click', () => {
  engine.toggleCameraMode();
});

btnMute.addEventListener('click', () => {
  engine.toggleMute();
});

btnSkipStudy.addEventListener('click', () => {
  engine.skipStudyToTeleport();
});

btnSame.addEventListener('click', () => {
  engine.submitAnswer('same');
});

btnDifferent.addEventListener('click', () => {
  engine.submitAnswer('different');
});

// Detect touch devices dynamically (supports phones, tablets, and hybrid touchscreens)
window.addEventListener(
  'pointerdown',
  (e) => {
    if (e.pointerType === 'touch') {
      document.body.classList.add('is-touch');
    }
  },
  { passive: true },
);

// Virtual thumbstick for mobile walking
function updateJoystickFromPointer(clientX: number, clientY: number): void {
  const rect = joystickBase.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const rawDx = clientX - cx;
  const rawDy = clientY - cy;
  const dist = Math.hypot(rawDx, rawDy);
  const clampedDist = Math.min(dist, JOYSTICK_MAX_RADIUS);
  const angle = Math.atan2(rawDy, rawDx);

  const dx = dist > 0.001 ? Math.cos(angle) * clampedDist : 0;
  const dy = dist > 0.001 ? Math.sin(angle) * clampedDist : 0;

  joystickKnob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0px)`;

  // Screen up (-dy) is forward (+1), screen right (+dx) is right (+1)
  const normRight = dx / JOYSTICK_MAX_RADIUS;
  const normForward = -dy / JOYSTICK_MAX_RADIUS;
  engine.setVirtualMove(normForward, normRight);
}

joystickBase.addEventListener('pointerdown', (e) => {
  if (joystickPointerId !== null) return;
  e.stopPropagation();
  joystickPointerId = e.pointerId;
  joystickBase.setPointerCapture(e.pointerId);
  joystickBase.classList.add('is-active');
  updateJoystickFromPointer(e.clientX, e.clientY);
});

joystickBase.addEventListener('pointermove', (e) => {
  if (e.pointerId !== joystickPointerId) return;
  e.stopPropagation();
  updateJoystickFromPointer(e.clientX, e.clientY);
});

function releaseJoystick(e: PointerEvent): void {
  if (e.pointerId !== joystickPointerId) return;
  e.stopPropagation();
  resetJoystickVisual();
  engine.setVirtualMove(0, 0);
}

joystickBase.addEventListener('pointerup', releaseJoystick);
joystickBase.addEventListener('pointercancel', releaseJoystick);

// Keyboard shortcuts for view toggle, mute, and quick answering
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const noDialogOpen =
    !dialogStart.open && !dialogLeaderboard.open && !dialogReveal.open && !dialogSummary.open;
  if (noDialogOpen && (e.key === 'm' || e.key === 'M')) {
    engine.toggleMute();
  }
  if (noDialogOpen && (e.key === 'v' || e.key === 'V')) {
    engine.toggleCameraMode();
  }
  if (engine.getPhase() === 'inspect') {
    if (e.key === '1') {
      engine.submitAnswer('same');
    } else if (e.key === '2') {
      engine.submitAnswer('different');
    }
  }
});

// Open start modal on load
dialogStart.showModal();
