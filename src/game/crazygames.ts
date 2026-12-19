interface CrazyGamesSettings {
  muteAudio?: boolean;
  disableChat?: boolean;
}

interface CrazyGamesGameModule {
  settings?: CrazyGamesSettings;
  loadingStart?: () => void;
  loadingStop?: () => void;
  gameplayStart?: () => void;
  gameplayStop?: () => void;
  happytime?: () => void;
  addSettingsChangeListener?: (listener: (settings: CrazyGamesSettings) => void) => void;
}

interface CrazyGamesSDK {
  environment?: 'crazygames' | 'local' | 'disabled';
  init: () => Promise<void>;
  game?: CrazyGamesGameModule;
}

declare global {
  interface Window {
    CrazyGames?: {
      SDK?: CrazyGamesSDK;
    };
  }
}

export class CrazyGamesBridge {
  private ready = false;
  private gameplayActive = false;
  private pendingLoadingStop = false;
  private muteHandler: ((forcedMute: boolean) => void) | null = null;

  public async init(onMuteChange: (forcedMute: boolean) => void): Promise<void> {
    this.muteHandler = onMuteChange;
    const sdk = window.CrazyGames?.SDK;
    if (!sdk || typeof sdk.init !== 'function') {
      return;
    }

    try {
      await sdk.init();
      if (sdk.environment === 'disabled') {
        return;
      }
      this.ready = true;

      // Signal initial load complete if the 3D scene already mounted
      sdk.game?.loadingStart?.();
      if (this.pendingLoadingStop) {
        sdk.game?.loadingStop?.();
        this.pendingLoadingStop = false;
      }

      // Sync initial SDK muteAudio setting and subscribe to live updates
      const initialMute = Boolean(sdk.game?.settings?.muteAudio);
      onMuteChange(initialMute);
      sdk.game?.addSettingsChangeListener?.((settings) => {
        if (typeof settings?.muteAudio === 'boolean') {
          this.muteHandler?.(settings.muteAudio);
        }
      });
    } catch {
      // Safe no-op outside CrazyGames (GitHub Pages, Itch.io, Poki, offline)
      this.ready = false;
    }
  }

  public notifyLoaded(): void {
    if (!this.ready) {
      this.pendingLoadingStop = true;
      return;
    }
    try {
      window.CrazyGames?.SDK?.game?.loadingStop?.();
    } catch {
      // Ignore
    }
  }

  public gameplayStart(): void {
    if (!this.ready || this.gameplayActive) return;
    this.gameplayActive = true;
    try {
      window.CrazyGames?.SDK?.game?.gameplayStart?.();
    } catch {
      // Ignore
    }
  }

  public gameplayStop(): void {
    if (!this.ready || !this.gameplayActive) return;
    this.gameplayActive = false;
    try {
      window.CrazyGames?.SDK?.game?.gameplayStop?.();
    } catch {
      // Ignore
    }
  }

  public happytime(): void {
    if (!this.ready) return;
    try {
      window.CrazyGames?.SDK?.game?.happytime?.();
    } catch {
      // Ignore
    }
  }
}
