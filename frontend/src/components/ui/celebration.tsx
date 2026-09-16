import { useEffect, useMemo } from 'react';

const EMOJIS = ['⭐', '🎉', '🥳', '🏆', '✨', '🔥', '💧', '🍀', '🎊', '🌟'];

interface CelebrationProps {
  title: string;
  subtitle?: string;
  icon?: string;
  onDone?: () => void;
}

function Celebration({ title, subtitle, icon, onDone }: CelebrationProps) {
  useEffect(() => {
    const t = setTimeout(() => onDone?.(), 3800);
    return () => clearTimeout(t);
  }, [onDone]);

  const pieces = useMemo(
    () =>
      Array.from({ length: 24 }).map((_, i) => ({
        id: i,
        emoji: EMOJIS[Math.floor(Math.random() * EMOJIS.length)],
        left: Math.random() * 100,
        delay: Math.random() * 1.2,
        duration: 3 + Math.random() * 1.5,
        size: 14 + Math.random() * 14,
      })),
    []
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-[100] overflow-hidden">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            fontSize: `${p.size}px`,
          }}
        >
          {p.emoji}
        </span>
      ))}
      <div className="flex h-full items-center justify-center">
        <div className="animate-celebration rounded-2xl border bg-card/95 px-8 py-6 text-center shadow-2xl backdrop-blur">
          <div className="text-5xl">{icon ?? '🎉'}</div>
          <p className="mt-3 text-xl font-bold">{title}</p>
          {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
        </div>
      </div>
    </div>
  );
}

export { Celebration };