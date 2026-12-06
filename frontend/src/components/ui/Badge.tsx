import { badgeStyles } from '../../lib/design';
import type { BadgeType } from '../../lib/design';

interface BadgeProps {
  type?: BadgeType;
  children: React.ReactNode;
  className?: string;
}

export function Badge({ type = 'default', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`${badgeStyles[type]} inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${className}`}
    >
      {children}
    </span>
  );
}