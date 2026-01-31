import { Zap } from 'lucide-react';

interface LogoProps {
  className?: string;
  showText?: boolean;
}

export function Logo({ className = '', showText = true }: LogoProps) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="relative">
        <div className="absolute inset-0 bg-accent/30 blur-xl rounded-full" />
        <div className="relative bg-gradient-accent p-2 rounded-xl">
          <Zap className="h-6 w-6 text-accent-foreground" fill="currentColor" />
        </div>
      </div>
      {showText && (
        <div className="flex flex-col">
          <span className="text-lg font-bold tracking-tight text-black dark:text-white">
            SmartPower
          </span>
          <span className="text-[10px] text-muted-foreground -mt-1">
            Tamil Nadu
          </span>
        </div>
      )}
    </div>
  );
}
