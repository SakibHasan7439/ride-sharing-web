/**
 * Deterministic avatar colors from a display name.
 * Same name → same palette; different people stay visually distinct in lists.
 */

export type AvatarTone = {
  background: string;
  foreground: string;
  border: string;
};

/** Soft dark-mode chips — readable on near-black surfaces, not brand-only teal. */
const AVATAR_TONES: readonly AvatarTone[] = [
  {
    background: 'rgba(45, 212, 191, 0.16)',
    foreground: '#2DD4BF',
    border: 'rgba(45, 212, 191, 0.35)',
  },
  {
    background: 'rgba(96, 165, 250, 0.18)',
    foreground: '#60A5FA',
    border: 'rgba(96, 165, 250, 0.38)',
  },
  {
    background: 'rgba(251, 146, 60, 0.18)',
    foreground: '#FB923C',
    border: 'rgba(251, 146, 60, 0.38)',
  },
  {
    background: 'rgba(167, 139, 250, 0.18)',
    foreground: '#A78BFA',
    border: 'rgba(167, 139, 250, 0.38)',
  },
  {
    background: 'rgba(244, 114, 182, 0.18)',
    foreground: '#F472B6',
    border: 'rgba(244, 114, 182, 0.38)',
  },
  {
    background: 'rgba(52, 211, 153, 0.18)',
    foreground: '#34D399',
    border: 'rgba(52, 211, 153, 0.38)',
  },
  {
    background: 'rgba(251, 191, 36, 0.18)',
    foreground: '#FBBF24',
    border: 'rgba(251, 191, 36, 0.38)',
  },
  {
    background: 'rgba(248, 113, 113, 0.18)',
    foreground: '#F87171',
    border: 'rgba(248, 113, 113, 0.38)',
  },
  {
    background: 'rgba(56, 189, 248, 0.18)',
    foreground: '#38BDF8',
    border: 'rgba(56, 189, 248, 0.38)',
  },
  {
    background: 'rgba(232, 121, 249, 0.18)',
    foreground: '#E879F9',
    border: 'rgba(232, 121, 249, 0.38)',
  },
] as const;

function hashName(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

export function avatarToneForName(name: string): AvatarTone {
  const key = name.trim().toLowerCase() || '?';
  return AVATAR_TONES[hashName(key) % AVATAR_TONES.length]!;
}

export function avatarInitial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '?';
}
