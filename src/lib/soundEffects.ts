export type SoundEffectType =
  | 'tap'
  | 'tab'
  | 'send'
  | 'reaction'
  | 'join'
  | 'success'
  | 'toggleOn'
  | 'toggleOff'
  | 'close'
  | 'delete';

const SFX_STORAGE_KEY = 'watchwith_sfx_enabled_v1';
const LOWPASS_CUTOFF_HZ = 2200;
const GLOBAL_DEBOUNCE_MS = 45;
const SPECIFIC_PRIORITY_WINDOW_MS = 140;
const SPECIFIC_DEBOUNCE_MS = 35;

type SfxSettingListener = (enabled: boolean) => void;

const listeners = new Set<SfxSettingListener>();
let sharedAudioContext: AudioContext | null = null;
let cachedEnabled: boolean | null = null;
let lastAnySfxAt = 0;
let lastSpecificSfxAt = 0;
let lastSpecificType: SoundEffectType | null = null;

function readEnabledFromStorage(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SFX_STORAGE_KEY);
    if (raw === null) return true;
    return raw !== 'false' && raw !== '0';
  } catch {
    return true;
  }
}

export function isSoundEffectsEnabled(): boolean {
  if (cachedEnabled === null) {
    cachedEnabled = readEnabledFromStorage();
  }
  return cachedEnabled;
}

export function setSoundEffectsEnabled(enabled: boolean): void {
  cachedEnabled = Boolean(enabled);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SFX_STORAGE_KEY, cachedEnabled ? 'true' : 'false');
    } catch {
      // Ignore storage quota or private mode restrictions
    }
  }
  listeners.forEach((listener) => {
    try {
      listener(cachedEnabled as boolean);
    } catch {
      // Ignore subscriber errors
    }
  });
}

export function subscribeSoundEffectsSetting(listener: SfxSettingListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getAudioContextConstructor(): (typeof AudioContext) | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return win.AudioContext || win.webkitAudioContext || null;
}

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
      const Ctor = getAudioContextConstructor();
      if (!Ctor) return null;
      sharedAudioContext = new Ctor();
    }
    if (sharedAudioContext.state === 'suspended') {
      void sharedAudioContext.resume().catch(() => {
        // Silently ignore autoplay policy rejections until next user gesture
      });
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

interface ToneSpec {
  type: OscillatorType;
  startFreq: number;
  endFreq: number;
  durationSec: number;
  gain: number;
  delaySec?: number;
  attackSec?: number;
  cutoffHz?: number;
}

function scheduleTone(ctx: AudioContext, spec: ToneSpec): void {
  const now = ctx.currentTime + (spec.delaySec ?? 0);
  const duration = Math.max(0.02, spec.durationSec);
  const attack = Math.min(spec.attackSec ?? 0.004, duration * 0.35);

  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gainNode = ctx.createGain();

  osc.type = spec.type;
  osc.frequency.setValueAtTime(Math.max(40, spec.startFreq), now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, spec.endFreq), now + duration);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(spec.cutoffHz ?? LOWPASS_CUTOFF_HZ, now);
  filter.Q.setValueAtTime(0.7, now);

  gainNode.gain.setValueAtTime(0.0001, now);
  gainNode.gain.linearRampToValueAtTime(spec.gain, now + attack);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(filter);
  filter.connect(gainNode);
  gainNode.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.012);

  osc.onended = () => {
    try {
      osc.disconnect();
      filter.disconnect();
      gainNode.disconnect();
    } catch {
      // Ignore disconnect errors
    }
  };
}

function synthesizeSound(ctx: AudioContext, sfx: SoundEffectType): void {
  switch (sfx) {
    case 'tap':
      scheduleTone(ctx, {
        type: 'triangle',
        startFreq: 540,
        endFreq: 340,
        durationSec: 0.032,
        gain: 0.035,
        attackSec: 0.003
      });
      break;

    case 'tab':
      scheduleTone(ctx, {
        type: 'sine',
        startFreq: 460,
        endFreq: 590,
        durationSec: 0.042,
        gain: 0.038,
        attackSec: 0.004
      });
      break;

    case 'send':
      scheduleTone(ctx, {
        type: 'sine',
        startFreq: 480,
        endFreq: 740,
        durationSec: 0.06,
        gain: 0.042,
        attackSec: 0.004
      });
      break;

    case 'reaction':
      scheduleTone(ctx, {
        type: 'sine',
        startFreq: 620,
        endFreq: 960,
        durationSec: 0.055,
        gain: 0.044,
        attackSec: 0.004
      });
      break;

    case 'join':
      // Soft two-note C5 -> G5 cinema chime
      scheduleTone(ctx, {
        type: 'sine',
        startFreq: 523.25,
        endFreq: 528,
        durationSec: 0.085,
        gain: 0.042,
        delaySec: 0,
        attackSec: 0.006
      });
      scheduleTone(ctx, {
        type: 'sine',
        startFreq: 783.99,
        endFreq: 788,
        durationSec: 0.135,
        gain: 0.046,
        delaySec: 0.068,
        attackSec: 0.008
      });
      break;

    case 'success':
      // Warm two-note C5 -> G5 confirmation chime
      scheduleTone(ctx, {
        type: 'sine',
        startFreq: 523.25,
        endFreq: 530,
        durationSec: 0.09,
        gain: 0.044,
        delaySec: 0,
        attackSec: 0.006
      });
      scheduleTone(ctx, {
        type: 'sine',
        startFreq: 783.99,
        endFreq: 792,
        durationSec: 0.15,
        gain: 0.048,
        delaySec: 0.072,
        attackSec: 0.008
      });
      break;

    case 'toggleOn':
      scheduleTone(ctx, {
        type: 'sine',
        startFreq: 480,
        endFreq: 660,
        durationSec: 0.048,
        gain: 0.04,
        attackSec: 0.004
      });
      break;

    case 'toggleOff':
      scheduleTone(ctx, {
        type: 'sine',
        startFreq: 520,
        endFreq: 360,
        durationSec: 0.048,
        gain: 0.038,
        attackSec: 0.004
      });
      break;

    case 'close':
      scheduleTone(ctx, {
        type: 'triangle',
        startFreq: 360,
        endFreq: 230,
        durationSec: 0.048,
        gain: 0.038,
        attackSec: 0.004
      });
      break;

    case 'delete':
      scheduleTone(ctx, {
        type: 'triangle',
        startFreq: 310,
        endFreq: 210,
        durationSec: 0.068,
        gain: 0.044,
        attackSec: 0.004
      });
      break;
  }
}

function playInternal(sfx: SoundEffectType, fromGlobalListener: boolean): void {
  if (!isSoundEffectsEnabled()) return;

  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();

  if (fromGlobalListener) {
    // Yield to any specific action sound triggered during this click
    if (nowMs - lastSpecificSfxAt < SPECIFIC_PRIORITY_WINDOW_MS) {
      return;
    }
    if (nowMs - lastAnySfxAt < GLOBAL_DEBOUNCE_MS) {
      return;
    }
  } else {
    // Prevent identical rapid-fire stacking, while allowing a specific sound to play cleanly
    if (sfx === lastSpecificType && nowMs - lastSpecificSfxAt < SPECIFIC_DEBOUNCE_MS) {
      return;
    }
    lastSpecificSfxAt = nowMs;
    lastSpecificType = sfx;
  }

  const ctx = ensureAudioContext();
  if (!ctx) return;

  lastAnySfxAt = nowMs;

  const trigger = () => {
    try {
      if (ctx.state === 'running') {
        synthesizeSound(ctx, sfx);
      }
    } catch {
      // Ignore synthesis errors
    }
  };

  if (ctx.state === 'suspended') {
    void ctx
      .resume()
      .then(trigger)
      .catch(() => {
        // Silently ignore autoplay blocks
      });
    return;
  }

  trigger();
}

export function playSfx(sfx: SoundEffectType): void {
  playInternal(sfx, false);
}

const CLOSE_KEYWORDS = [
  'kapat',
  'geri',
  'vazgeç',
  'iptal',
  'close',
  'back',
  'cancel',
  'dismiss',
  'çık'
];

const CLOSE_ICON_NAMES = new Set([
  'close',
  'arrow_back',
  'arrow_back_ios',
  'arrow_back_ios_new',
  'chevron_left',
  'west',
  'cancel',
  'logout'
]);

function isBackOrCloseElement(el: HTMLElement): boolean {
  const explicitSfx = el.getAttribute('data-sfx');
  if (explicitSfx === 'close') return true;

  const label = `${el.getAttribute('aria-label') || ''} ${el.getAttribute('title') || ''}`
    .trim()
    .toLowerCase();
  if (label && CLOSE_KEYWORDS.some((kw) => label.includes(kw))) {
    return true;
  }

  const iconSpans = el.querySelectorAll('.material-symbols-outlined');
  for (let i = 0; i < iconSpans.length; i += 1) {
    const iconName = (iconSpans[i].textContent || '').trim().toLowerCase();
    if (CLOSE_ICON_NAMES.has(iconName)) {
      return true;
    }
  }

  const text = (el.textContent || '').trim().toLowerCase();
  if (text === 'vazgeç' || text === 'kapat' || text === 'iptal' || text === 'geri') {
    return true;
  }

  return false;
}

function isDisabledControl(el: HTMLElement): boolean {
  if (el instanceof HTMLButtonElement && el.disabled) return true;
  if (el.hasAttribute('disabled')) return true;
  if (el.getAttribute('aria-disabled') === 'true') return true;
  return false;
}

export function attachGlobalButtonSfx(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const handleUnlock = () => {
    if (!isSoundEffectsEnabled()) return;
    ensureAudioContext();
  };

  const handleDocumentClick = (event: MouseEvent) => {
    if (!isSoundEffectsEnabled()) return;
    const rawTarget = event.target;
    if (!(rawTarget instanceof Element)) return;

    const interactive = rawTarget.closest<HTMLElement>(
      'button, [role="button"], [role="switch"]'
    );
    if (!interactive) return;
    if (isDisabledControl(interactive)) return;
    if (interactive.closest('[data-sfx="none"]')) return;

    const explicit = interactive.getAttribute('data-sfx') as SoundEffectType | null;
    if (
      explicit &&
      (explicit === 'tap' ||
        explicit === 'tab' ||
        explicit === 'send' ||
        explicit === 'reaction' ||
        explicit === 'join' ||
        explicit === 'success' ||
        explicit === 'toggleOn' ||
        explicit === 'toggleOff' ||
        explicit === 'close' ||
        explicit === 'delete')
    ) {
      playInternal(explicit, true);
      return;
    }

    const sfxType: SoundEffectType = isBackOrCloseElement(interactive) ? 'close' : 'tap';
    playInternal(sfxType, true);
  };

  const handleStorageSync = (event: StorageEvent) => {
    if (event.key === SFX_STORAGE_KEY) {
      cachedEnabled = readEnabledFromStorage();
      listeners.forEach((listener) => {
        try {
          listener(cachedEnabled as boolean);
        } catch {
          // Ignore
        }
      });
    }
  };

  document.addEventListener('pointerdown', handleUnlock, { passive: true, capture: true });
  document.addEventListener('keydown', handleUnlock, { passive: true, capture: true });
  document.addEventListener('click', handleDocumentClick, false);
  window.addEventListener('storage', handleStorageSync);

  return () => {
    document.removeEventListener('pointerdown', handleUnlock, { capture: true });
    document.removeEventListener('keydown', handleUnlock, { capture: true });
    document.removeEventListener('click', handleDocumentClick, false);
    window.removeEventListener('storage', handleStorageSync);
  };
}
