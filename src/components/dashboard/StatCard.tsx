import { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  trend?: {
    value: number;
    label: string;
  };
  variant?: 'default' | 'accent' | 'warning' | 'success';
  className?: string;
}

const variantStyles = {
  default: 'bg-card border-border',
  accent: 'bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20',
  warning: 'bg-gradient-to-br from-energy-amber/10 to-energy-amber/5 border-energy-amber/20',
  success: 'bg-gradient-to-br from-accent/10 to-accent/5 border-accent/20',
};

const iconContainerStyles = {
  default: 'bg-muted text-muted-foreground',
  accent: 'bg-primary/20 text-primary',
  warning: 'bg-energy-amber/20 text-energy-amber',
  success: 'bg-accent/20 text-accent',
};

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  variant = 'default',
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border p-5 transition-all hover:shadow-md',
        variantStyles[variant],
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold tracking-tight animate-count-up">{value}</p>
          {subtitle && (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
        <div
          className={cn(
            'p-2.5 rounded-lg',
            iconContainerStyles[variant]
          )}
        >
          {icon}
        </div>
      </div>

      {trend && (
        <div className="mt-3 flex items-center gap-1">
          {trend.value > 0 ? (
            <TrendingUp className="h-3.5 w-3.5 text-accent" />
          ) : trend.value < 0 ? (
            <TrendingDown className="h-3.5 w-3.5 text-energy-red" />
          ) : (
            <Minus className="h-3.5 w-3.5 text-muted-foreground" />
          )}
          <span
            className={cn(
              'text-xs font-medium',
              trend.value > 0 && 'text-accent',
              trend.value < 0 && 'text-energy-red',
              trend.value === 0 && 'text-muted-foreground'
            )}
          >
            {trend.value > 0 ? '+' : ''}{trend.value}%
          </span>
          <span className="text-xs text-muted-foreground">{trend.label}</span>
        </div>
      )}

      {/* Decorative gradient */}
      {variant !== 'default' && (
        <div className="absolute -right-4 -bottom-4 w-24 h-24 rounded-full bg-gradient-glow opacity-50" />
      )}
    </div>
  );
}
