export const INK = '#1B2A41';

export function Eyes({ y = 50, gap = 11, r = 3.4, color = INK }: { y?: number; gap?: number; r?: number; color?: string }) {
  return (
    <g>
      <circle cx={50 - gap} cy={y} r={r} fill={color} />
      <circle cx={50 + gap} cy={y} r={r} fill={color} />
      <circle cx={50 - gap + 1.1} cy={y - 1.2} r={r * 0.36} fill="#fff" />
      <circle cx={50 + gap + 1.1} cy={y - 1.2} r={r * 0.36} fill="#fff" />
    </g>
  );
}

export function Smile({ y = 60, w = 7, color = INK }: { y?: number; w?: number; color?: string }) {
  return <path d={`M${50 - w} ${y} Q50 ${y + 7} ${50 + w} ${y}`} stroke={color} strokeWidth={2.4} strokeLinecap="round" fill="none" />;
}

export function Cheeks({ y = 57, gap = 16, color = '#F36FB6' }: { y?: number; gap?: number; color?: string }) {
  return (
    <g opacity={0.5}>
      <ellipse cx={50 - gap} cy={y} rx={4.2} ry={2.8} fill={color} />
      <ellipse cx={50 + gap} cy={y} rx={4.2} ry={2.8} fill={color} />
    </g>
  );
}

export function Shoulders({ color, stroke }: { color: string; stroke?: string }) {
  return <path d="M14 104 C14 82 32 74 50 74 C68 74 86 82 86 104Z" fill={color} {...(stroke ? { stroke, strokeWidth: 1.5 } : {})} />;
}

export function Star({ cx, cy, r, fill }: { cx: number; cy: number; r: number; fill: string }) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? r : r * 0.45;
    return `${(cx + Math.cos(angle) * radius).toFixed(1)},${(cy + Math.sin(angle) * radius).toFixed(1)}`;
  }).join(' ');
  return <polygon points={points} fill={fill} />;
}
