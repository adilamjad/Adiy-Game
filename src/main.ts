import { CrazyGamesBridge } from './game/crazygames';
import { GameEngine, type GameCompletionSummary } from './game/engine';
import {
  fetchTopLeaderboard,
  formatElapsedTime,
  qualifiesForLeaderboard,
  submitLeaderboardScore,
  type LeaderboardEntry,
} from './game/leaderboard';
import type { CameraMode, GameMode, HudState, LevelOutcome } from './game/types';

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
const hudLives = byId<HTMLSpanElement>('hud-lives');
const hudRoomPhase = byId<HTMLSpanElement>('hud-room-phase');
const hudTimerCard = hudRoomPhase.closest('.hud-timer-card') as HTMLDivElement;
const hudTimerValue = byId<HTMLSpanElement>('hud-timer-value');
const hudTimerBar = byId<HTMLDivElement>('hud-timer-bar');
const hudScoreValue = byId<HTMLSpanElement>('hud-score-value');
const hudStreakBadge = byId<HTMLSpanElement>('hud-streak-badge');

const btnViewMode = byId<HTMLButtonElement>('btn-view-mode');
const hudViewLabel = byId<HTMLSpanElement>('hud-view-label');
const controlsHint = byId<HTMLParagraphElement>('controls-hint');
const btnMute = byId<HTMLButtonElement>('btn-mute');
const btnEndGame = byId<HTMLButtonElement>('btn-end-game');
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
const dialogEndConfirm = byId<HTMLDialogElement>('dialog-end-confirm');
const endConfirmCopy = byId<HTMLParagraphElement>('end-confirm-copy');
const dialogLeaderboard = byId<HTMLDialogElement>('dialog-leaderboard');
const dialogReveal = byId<HTMLDialogElement>('dialog-reveal');
const dialogSummary = byId<HTMLDialogElement>('dialog-summary');

const btnOpenLeaderboard = byId<HTMLButtonElement>('btn-open-leaderboard');
const btnRefreshLeaderboard = byId<HTMLButtonElement>('btn-refresh-leaderboard');
const lbTabClassic = byId<HTMLButtonElement>('lb-tab-classic');
const lbTabEndless = byId<HTMLButtonElement>('lb-tab-endless');
const lbModalStatus = byId<HTMLParagraphElement>('lb-modal-status');
const lbModalTableWrap = byId<HTMLDivElement>('lb-modal-table-wrap');
const lbModalTbody = byId<HTMLTableSectionElement>('lb-modal-tbody');

const revealPill = byId<HTMLSpanElement>('reveal-pill');
const revealLevelTag = byId<HTMLSpanElement>('reveal-level-tag');
const revealTitle = byId<HTMLHeadingElement>('reveal-title');
const revealDescription = byId<HTMLParagraphElement>('reveal-description');
const revealBreakdown = byId<HTMLUListElement>('reveal-breakdown');
const revealActual = byId<HTMLElement>('reveal-actual');
const revealChoice = byId<HTMLElement>('reveal-choice');
const revealScore = byId<HTMLElement>('reveal-score');
const btnRevealEnd = byId<HTMLButtonElement>('btn-reveal-end');
const btnNextLevel = byId<HTMLButtonElement>('btn-next-level');

const summaryKicker = byId<HTMLSpanElement>('summary-kicker');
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
let standaloneLbMode: GameMode = 'classic';

function formatSeconds(sec: number): string {
  const clamped = Math.max(0, Math.ceil(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatPoints(pts: number): string {
  return pts.toLocaleString('en-US');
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
  for (const dlg of [dialogLeaderboard, dialogEndConfirm]) {
    let pressedOutside = false;
    dlg.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e, dlg);
    });
    dlg.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e, dlg)) {
        dlg.close();
      }
    });
  }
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
    tdScore.textContent = `${formatPoints(entry.score)} pts`;

    const tdLevels = document.createElement('td');
    tdLevels.textContent = String(entry.levels_completed);

    const tdTime = document.createElement('td');
    tdTime.textContent = formatElapsedTime(entry.elapsed_seconds);

    const tdView = document.createElement('td');
    const chip = document.createElement('span');
    chip.className = 'view-chip';
    chip.textContent = entry.camera_mode === 'first-person' ? '1st' : '3rd';
    tdView.appendChild(chip);

    tr.append(tdRank, tdName, tdScore, tdLevels, tdTime, tdView);
    tbody.appendChild(tr);
  });
}

function setStandaloneLbTab(mode: GameMode): void {
  standaloneLbMode = mode;
  const isClassic = mode === 'classic';
  lbTabClassic.classList.toggle('is-active', isClassic);
  lbTabClassic.setAttribute('aria-selected', String(isClassic));
  lbTabEndless.classList.toggle('is-active', !isClassic);
  lbTabEndless.setAttribute('aria-selected', String(!isClassic));
  void loadStandaloneLeaderboard();
}

async function loadStandaloneLeaderboard(): Promise<void> {
  const modeLabel = standaloneLbMode === 'classic' ? 'Classic (10 Levels)' : 'Endless (Infinite)';
  lbModalStatus.textContent = `Loading ${modeLabel} Top 20…`;
  lbModalTableWrap.hidden = true;
  const { entries, source } = await fetchTopLeaderboard(standaloneLbMode);
  const scopeLabel = source === 'global' ? 'Global' : 'Local (offline/sandbox)';
  if (entries.length === 0) {
    lbModalStatus.textContent = `No ${modeLabel} ${scopeLabel.toLowerCase()} scores yet — be the first to claim #1!`;
    return;
  }
  lbModalStatus.textContent = `${scopeLabel} Top ${entries.length} · ${modeLabel} (ties broken by fastest run).`;
  renderLeaderboardRows(lbModalTbody, entries, savedEntryId);
  lbModalTableWrap.hidden = false;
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

  hudLevelBadge.textContent =
    state.totalLevels !== null ? `LVL ${state.levelNumber}/${state.totalLevels}` : `LVL ${state.levelNumber} · ∞`;
  hudLevelTitle.textContent = state.levelTitle;
  hudDifficulty.textContent = state.difficultyLabel;

  if (state.livesRemaining !== null && state.maxLives !== null) {
    hudLives.hidden = false;
    const filled = '♥'.repeat(state.livesRemaining);
    const empty = '♡'.repeat(Math.max(0, state.maxLives - state.livesRemaining));
    hudLives.textContent = filled + empty;
    hudLives.setAttribute('aria-label', `${state.livesRemaining} of ${state.maxLives} lives remaining`);
  } else {
    hudLives.hidden = true;
  }

  hudRoomPhase.textContent = state.roomLabel;
  hudTimerValue.textContent = formatSeconds(state.timeRemaining);
  hudScoreValue.textContent = formatPoints(state.score);

  if (state.streak >= 2) {
    hudStreakBadge.hidden = false;
    hudStreakBadge.textContent = `${state.streak}×`;
  } else {
    hudStreakBadge.hidden = true;
  }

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
  hudViewLabel.innerHTML = isFirstPerson
    ? '1st<span class="hud-view-suffix"> Person</span>'
    : '3rd<span class="hud-view-suffix"> Person</span>';
  controlsHint.innerHTML = isFirstPerson
    ? '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / Arrows to walk · Drag mouse or <kbd>Q</kbd>/<kbd>E</kbd> to look · <kbd>V</kbd> for 3rd-Person'
    : '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / Arrows to walk · Drag mouse or <kbd>Q</kbd>/<kbd>E</kbd> to orbit · Scroll to zoom · <kbd>V</kbd> for 1st-Person';

  btnMute.setAttribute('aria-pressed', String(state.muted));
  btnMute.setAttribute('aria-label', state.muted ? 'Unmute audio' : 'Mute audio');
  soundWave1.style.opacity = state.muted ? '0.15' : '1';
  soundWave2.style.opacity = state.muted ? '0.15' : '1';
}

function showRevealDialog(outcome: LevelOutcome, isRunOver: boolean): void {
  crazyGames.gameplayStop();
  if (outcome.correct && outcome.streakAfter >= 3) {
    crazyGames.happytime();
  }
  revealLevelTag.textContent = `Level ${outcome.levelNumber} · ${outcome.levelTitle}`;
  revealActual.textContent = outcome.actuallyDifferent ? 'Different' : 'Same';
  revealChoice.textContent =
    outcome.answer === 'timeout'
      ? 'Timed Out'
      : outcome.answer === 'same'
        ? 'Same'
        : 'Different';
  revealScore.textContent = `${formatPoints(outcome.totalScoreAfter)} pts`;
  revealDescription.textContent = outcome.differenceDescription;

  revealBreakdown.replaceChildren();
  const b = outcome.breakdown;
  if (outcome.correct) {
    revealPill.className = 'verdict-pill verdict-correct';
    revealPill.textContent = `CORRECT · +${formatPoints(b.totalDelta)}`;
    revealTitle.textContent = outcome.actuallyDifferent ? 'Great Catch!' : 'Spot-On Memory!';

    const addChip = (text: string, cls = '') => {
      const li = document.createElement('li');
      if (cls) li.className = cls;
      li.textContent = text;
      revealBreakdown.appendChild(li);
    };
    addChip(`Base +${b.basePoints}`);
    if (b.roomASpeedBonus > 0) addChip(`Room A Speed +${b.roomASpeedBonus}`);
    if (b.roomBSpeedBonus > 0) addChip(`Room B Speed +${b.roomBSpeedBonus}`);
    if (b.streakBonus > 0) addChip(`Streak ${outcome.streakAfter}× +${b.streakBonus}`, 'chip-streak');
  } else {
    revealPill.className = 'verdict-pill verdict-wrong';
    revealPill.textContent =
      outcome.answer === 'timeout' ? 'TIME EXPIRED · −100' : 'INCORRECT · −100';
    revealTitle.textContent =
      outcome.answer === 'timeout'
        ? 'Out of Time'
        : outcome.actuallyDifferent
          ? 'Missed the Change'
          : 'False Alarm';

    const li = document.createElement('li');
    li.className = 'chip-penalty';
    li.textContent =
      engine.getGameMode() === 'endless'
        ? 'Penalty −100 pts · −1 Life ♥'
        : 'Penalty −100 pts · Streak reset';
    revealBreakdown.appendChild(li);
  }

  btnRevealEnd.hidden = isRunOver;
  btnNextLevel.textContent = isRunOver
    ? 'View Final Scoreboard'
    : `Continue to Level ${outcome.levelNumber + 1}`;

  document.title = `Level ${outcome.levelNumber} Result | Echo Room`;
  dialogReveal.showModal();
  announce(
    `${revealPill.textContent}. ${outcome.differenceDescription} Total score is ${outcome.totalScoreAfter} points.`,
  );
}

function showSummaryDialog(summary: GameCompletionSummary): void {
  crazyGames.gameplayStop();
  if (!summary.endedEarly && summary.finalScore >= 1000) {
    crazyGames.happytime();
  }
  activeSummary = summary;
  savedEntryId = null;

  const modeLabel = summary.gameMode === 'classic' ? 'CLASSIC 10-LEVEL' : 'ENDLESS MODE';
  summaryKicker.textContent = summary.endedEarly
    ? `${modeLabel} · ENDED EARLY`
    : summary.outOfLives
      ? `${modeLabel} · OUT OF LIVES`
      : `${modeLabel} · COMPLETE`;
  summaryScore.textContent = formatPoints(summary.finalScore);
  summaryTimeTag.textContent = `${summary.levelsCompleted} lvls · ${formatElapsedTime(summary.totalElapsedSeconds)}`;

  let rank = `Completed ${summary.levelsCompleted} level${summary.levelsCompleted === 1 ? '' : 's'} (${summary.correctCount} correct).`;
  if (summary.endedEarly && summary.gameMode === 'classic') {
    rank = `Ended early after ${summary.levelsCompleted} of 10 rooms (${summary.correctCount} correct). Finish all 10 levels to qualify for the Classic Global Top 20.`;
  } else if (summary.endedEarly && summary.gameMode === 'endless' && summary.levelsCompleted === 0) {
    rank = 'Ended before completing Level 1. Complete at least 1 room to post a score!';
  } else if (summary.finalScore >= 1800) {
    rank = `Master Recall! ${summary.correctCount} of ${summary.levelsCompleted} rooms nailed at blazing speed.`;
  } else if (summary.finalScore >= 900) {
    rank = `Sharp Observer! ${summary.correctCount} of ${summary.levelsCompleted} rooms right.`;
  }
  summaryRank.textContent = rank;

  summaryTbody.replaceChildren();
  if (summary.outcomes.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 5;
    td.textContent = 'No levels completed in this run.';
    tr.appendChild(td);
    summaryTbody.appendChild(tr);
  } else {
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
      tdDelta.textContent = item.scoreDelta >= 0 ? `+${formatPoints(item.scoreDelta)}` : `−${formatPoints(Math.abs(item.scoreDelta))}`;
      tdDelta.className = item.scoreDelta >= 0 ? 'delta-pos' : 'delta-neg';

      tr.append(tdLvl, tdRoom, tdTruth, tdAns, tdDelta);
      summaryTbody.appendChild(tr);
    }
  }

  tabTop20.textContent =
    summary.gameMode === 'classic' ? 'Classic Top 20' : 'Endless Top 20';

  qualifyCard.hidden = true;
  qualifyError.textContent = '';
  btnSubmitScore.disabled = false;
  btnSubmitScore.textContent = 'Save to Top 20';
  try {
    playerNameInput.value = window.localStorage.getItem('echoRoomPlayerName') ?? '';
  } catch {
    playerNameInput.value = '';
  }

  setSummaryTab('top20');
  summaryLbStatus.textContent = 'Checking Global Top 20…';
  summaryLbWrap.hidden = true;

  document.title = `Final Score ${formatPoints(summary.finalScore)} | Echo Room`;
  dialogSummary.showModal();

  void hydrateSummaryLeaderboard(summary);
}

async function hydrateSummaryLeaderboard(summary: GameCompletionSummary): Promise<void> {
  const modeName = summary.gameMode === 'classic' ? 'Classic' : 'Endless';
  const { entries, source } = await fetchTopLeaderboard(summary.gameMode);
  const scope = source === 'global' ? 'Global' : 'Local';
  tabTop20.textContent = `${modeName} ${scope} Top 20`;

  const makesTop20 =
    summary.eligibleForLeaderboard &&
    qualifiesForLeaderboard(entries, summary.finalScore, summary.totalElapsedSeconds);

  if (entries.length > 0) {
    renderLeaderboardRows(summaryLbTbody, entries, savedEntryId);
    summaryLbWrap.hidden = false;
    summaryLbStatus.textContent = makesTop20
      ? `Your run beats the ${modeName} ${scope} Top 20 cutoff — enter your name above to lock it in!`
      : summary.eligibleForLeaderboard
        ? `${modeName} ${scope} Top 20 (ties broken by fastest completion time).`
        : `${modeName} ${scope} Top 20 (unranked early exit).`;
  } else {
    summaryLbWrap.hidden = true;
    summaryLbStatus.textContent = makesTop20
      ? `No ${modeName} ${scope.toLowerCase()} scores yet — claim #1 above!`
      : `No ${modeName} ${scope.toLowerCase()} scores yet.`;
  }

  if (makesTop20) {
    qualifyCard.hidden = false;
    playerNameInput.focus();
    announce(
      `Congratulations! You made the ${modeName} ${scope} Top 20. Enter your name to save your score.`,
    );
  }
}

const crazyGames = new CrazyGamesBridge();

const engine = new GameEngine(canvasRoot, {
  onHudUpdate: updateHud,
  onTeleportPulse: (active) => {
    teleportOverlay.classList.toggle('is-active', active);
  },
  onLevelComplete: showRevealDialog,
  onGameComplete: showSummaryDialog,
  onAnnounce: announce,
});

void crazyGames.init((forcedMute) => {
  engine.setSdkForcedMute(forcedMute);
});
crazyGames.notifyLoaded();

function getSelectedStartOptions(): { cameraMode: CameraMode; gameMode: GameMode } {
  const camChecked = dialogStart.querySelector<HTMLInputElement>('input[name="camera-mode"]:checked');
  const modeChecked = dialogStart.querySelector<HTMLInputElement>('input[name="game-mode"]:checked');
  return {
    cameraMode: camChecked?.value === 'first-person' ? 'first-person' : 'third-person',
    gameMode: modeChecked?.value === 'endless' ? 'endless' : 'classic',
  };
}

function openEndGameConfirm(): void {
  const phase = engine.getPhase();
  if (phase === 'title' || phase === 'summary') return;
  engine.setPaused(true);
  crazyGames.gameplayStop();
  endConfirmCopy.textContent =
    engine.getGameMode() === 'classic'
      ? 'You can view your current run summary, but ending Classic Mode before Level 10 will not rank on the Classic Global Top 20.'
      : 'Ending Endless Mode now will cash out your current points and check if you made the Endless Global Top 20!';
  dialogEndConfirm.showModal();
}

// Wire dialog close handlers (and reset returnValue per Modern Web Guidance)
dialogStart.addEventListener('close', () => {
  const val = dialogStart.returnValue;
  dialogStart.returnValue = '';
  if (val === 'start') {
    const opts = getSelectedStartOptions();
    document.title = 'Level 1 | Echo Room';
    engine.startNewGame(opts);
    crazyGames.gameplayStart();
    canvasRoot.focus();
  }
});

dialogEndConfirm.addEventListener('close', () => {
  const val = dialogEndConfirm.returnValue;
  dialogEndConfirm.returnValue = '';
  if (val === 'end') {
    if (dialogReveal.open) dialogReveal.close();
    engine.endGameEarly();
  } else {
    engine.setPaused(false);
    const p = engine.getPhase();
    if (p === 'study' || p === 'inspect' || p === 'teleporting') {
      crazyGames.gameplayStart();
    }
    canvasRoot.focus();
  }
});

dialogReveal.addEventListener('close', () => {
  const val = dialogReveal.returnValue;
  dialogReveal.returnValue = '';
  if (val === 'next') {
    engine.advanceAfterReveal();
    const p = engine.getPhase();
    if (p === 'study' || p === 'inspect') {
      crazyGames.gameplayStart();
    }
    canvasRoot.focus();
  }
});

dialogSummary.addEventListener('close', () => {
  const val = dialogSummary.returnValue;
  dialogSummary.returnValue = '';
  if (val === 'restart') {
    document.title = 'Level 1 | Echo Room';
    engine.startNewGame();
    crazyGames.gameplayStart();
    canvasRoot.focus();
  } else if (val === 'menu') {
    crazyGames.gameplayStop();
    document.title = 'Echo Room — 3D Memory Challenge';
    dialogStart.showModal();
  }
});

dialogLeaderboard.addEventListener('close', () => {
  dialogLeaderboard.returnValue = '';
});

btnOpenLeaderboard.addEventListener('click', () => {
  const selectedMode = getSelectedStartOptions().gameMode;
  dialogLeaderboard.showModal();
  setStandaloneLbTab(selectedMode);
});

btnRefreshLeaderboard.addEventListener('click', () => {
  void loadStandaloneLeaderboard();
});

lbTabClassic.addEventListener('click', () => setStandaloneLbTab('classic'));
lbTabEndless.addEventListener('click', () => setStandaloneLbTab('endless'));
for (const tabEl of [lbTabClassic, lbTabEndless]) {
  tabEl.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const next: GameMode = tabEl === lbTabClassic ? 'endless' : 'classic';
      setStandaloneLbTab(next);
      (next === 'classic' ? lbTabClassic : lbTabEndless).focus();
    }
  });
}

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
    try {
      window.localStorage.setItem('echoRoomPlayerName', trimmed);
    } catch {
      // Ignore storage access errors in strict sandboxed iframes
    }
    const { entry: created, source: submitSource } = await submitLeaderboardScore({
      playerName: trimmed,
      score: activeSummary.finalScore,
      correctCount: activeSummary.correctCount,
      levelsCompleted: activeSummary.levelsCompleted,
      elapsedSeconds: activeSummary.totalElapsedSeconds,
      cameraMode: activeSummary.cameraMode,
      gameMode: activeSummary.gameMode,
    });
    savedEntryId = created.id;
    qualifyCard.hidden = true;

    const { entries: updatedEntries, source: listSource } = await fetchTopLeaderboard(
      activeSummary.gameMode,
    );
    const scope = submitSource === 'global' && listSource === 'global' ? 'Global' : 'Local';
    renderLeaderboardRows(summaryLbTbody, updatedEntries, savedEntryId);
    summaryLbWrap.hidden = false;
    setSummaryTab('top20');

    const newRank = updatedEntries.findIndex((row) => row.id === savedEntryId) + 1;
    const modeName = activeSummary.gameMode === 'classic' ? 'Classic' : 'Endless';
    summaryLbStatus.textContent =
      newRank > 0
        ? `Saved! You are ranked #${newRank} on the ${modeName} ${scope} Top 20.`
        : `Score saved to the ${modeName} ${scope} Leaderboard!`;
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

btnEndGame.addEventListener('click', () => {
  openEndGameConfirm();
});

btnRevealEnd.addEventListener('click', () => {
  openEndGameConfirm();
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

// Prevent iframe host-page scrolling on wheel / Space / Arrow keys (CrazyGames HTML5 QA)
window.addEventListener(
  'wheel',
  (e) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('dialog[open], .summary-table-wrap')) {
      return;
    }
    e.preventDefault();
  },
  { passive: false },
);

// Keyboard shortcuts for view toggle, mute, and quick answering
window.addEventListener(
  'keydown',
  (e) => {
    const active = document.activeElement;
    const typingInField =
      active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement;

    if (
      !typingInField &&
      (e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight')
    ) {
      const noDialogOpenForScroll =
        !dialogStart.open &&
        !dialogEndConfirm.open &&
        !dialogLeaderboard.open &&
        !dialogReveal.open &&
        !dialogSummary.open;
      if (noDialogOpenForScroll) {
        e.preventDefault();
      }
    }

    if (e.repeat) return;
    const noDialogOpen =
      !dialogStart.open &&
      !dialogEndConfirm.open &&
      !dialogLeaderboard.open &&
      !dialogReveal.open &&
      !dialogSummary.open;
    if (noDialogOpen && (e.key === 'm' || e.key === 'M')) {
      engine.toggleMute();
    }
    if (noDialogOpen && (e.key === 'v' || e.key === 'V')) {
      engine.toggleCameraMode();
    }
    if (noDialogOpen && engine.getPhase() === 'inspect') {
      if (e.key === '1') {
        engine.submitAnswer('same');
      } else if (e.key === '2') {
        engine.submitAnswer('different');
      }
    }
  },
  { passive: false },
);

// Open start modal on load
dialogStart.showModal();
