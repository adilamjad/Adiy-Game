import { GameEngine } from './game/engine';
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

const livePolite = byId<HTMLDivElement>('live-polite');
const liveAssertive = byId<HTMLDivElement>('live-assertive');

const dialogStart = byId<HTMLDialogElement>('dialog-start');
const dialogReveal = byId<HTMLDialogElement>('dialog-reveal');
const dialogSummary = byId<HTMLDialogElement>('dialog-summary');

const revealPill = byId<HTMLSpanElement>('reveal-pill');
const revealLevelTag = byId<HTMLSpanElement>('reveal-level-tag');
const revealTitle = byId<HTMLHeadingElement>('reveal-title');
const revealDescription = byId<HTMLParagraphElement>('reveal-description');
const revealActual = byId<HTMLElement>('reveal-actual');
const revealChoice = byId<HTMLElement>('reveal-choice');
const revealScore = byId<HTMLElement>('reveal-score');
const btnNextLevel = byId<HTMLButtonElement>('btn-next-level');

const summaryScore = byId<HTMLSpanElement>('summary-score');
const summaryRank = byId<HTMLParagraphElement>('summary-rank');
const summaryTbody = byId<HTMLTableSectionElement>('summary-tbody');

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

function updateHud(state: HudState): void {
  const inPlay =
    state.phase === 'study' ||
    state.phase === 'teleporting' ||
    state.phase === 'inspect' ||
    state.phase === 'reveal';

  hudTop.hidden = !inPlay;
  hudBottom.hidden = state.phase !== 'study' && state.phase !== 'inspect';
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

function showSummaryDialog(outcomes: LevelOutcome[], finalScore: number): void {
  summaryScore.textContent = String(finalScore);
  const correctCount = outcomes.filter((o) => o.correct).length;

  let rank = 'Keep training your spatial memory — try another run!';
  if (finalScore >= 8) {
    rank = `Photographic Memory! You nailed ${correctCount} of 10 rooms.`;
  } else if (finalScore >= 4) {
    rank = `Sharp Observer! You got ${correctCount} of 10 rooms right.`;
  } else if (finalScore >= 0) {
    rank = `Steady Run — ${correctCount} of 10 rooms right. Watch clocks, angles, and lighting next time!`;
  }
  summaryRank.textContent = rank;

  summaryTbody.replaceChildren();
  for (const item of outcomes) {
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

  document.title = `Final Score ${finalScore} | Echo Room`;
  dialogSummary.showModal();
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

// Keyboard shortcuts for view toggle, mute, and quick answering
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const noDialogOpen = !dialogStart.open && !dialogReveal.open && !dialogSummary.open;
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
