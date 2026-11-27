import { memo } from 'react';
import { cn } from '@/utils/cn';
import { resolveAvatar } from './avatars';

type PlayerAvatarProps = {
  avatarId?: string | null | undefined;
  /** Seed untuk avatar default (mis. playerId). */
  seed?: string;
  /** Ukuran piksel (lebar = tinggi). */
  size?: number;
  /** Bingkai bercahaya warna aksen karakter. */
  ring?: boolean;
  /** Animasi idle halus (bob). Dimatikan otomatis pada mode lite/reduced. */
  idle?: boolean;
  label?: string;
  className?: string;
};

function PlayerAvatarImpl({ avatarId, seed = '', size = 48, ring = false, idle = false, label, className }: PlayerAvatarProps) {
  const avatar = resolveAvatar(avatarId, seed);
  return (
    <span
      role="img"
      aria-label={label ?? `Karakter ${avatar.name}`}
      className={cn('lq-avatar relative inline-block shrink-0 overflow-hidden rounded-full', idle && 'lq-avatar-idle', className)}
      style={{
        width: size,
        height: size,
        backgroundColor: avatar.bg,
        boxShadow: ring ? `0 0 0 ${Math.max(2, size / 22)}px #fff, 0 0 ${size / 3}px ${avatar.accent}` : '0 6px 14px -8px rgba(2, 10, 30, 0.55)',
      }}
    >
      <svg viewBox="0 0 100 100" aria-hidden focusable="false" className="block h-full w-full">
        <circle cx={34} cy={16} r={46} fill="#fff" opacity={0.2} />
        {avatar.art()}
      </svg>
      <span className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-black/20" aria-hidden />
    </span>
  );
}

export const PlayerAvatar = memo(PlayerAvatarImpl);
