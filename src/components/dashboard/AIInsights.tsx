import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';
import { Lightbulb, AlertTriangle, TrendingDown, Clock, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Insight {
  type: 'tip' | 'warning' | 'saving' | 'peak';
  title: string;
  description: string;
}

interface AIInsightsProps {
  insights: Insight[];
  isLoading?: boolean;
  onRefresh?: () => void;
}

const insightIcons = {
  tip: Lightbulb,
  warning: AlertTriangle,
  saving: TrendingDown,
  peak: Clock,
};

const insightStyles = {
  tip: 'bg-primary/10 text-primary border-primary/20',
  warning: 'bg-energy-amber/10 text-energy-amber border-energy-amber/20',
  saving: 'bg-accent/10 text-accent border-accent/20',
  peak: 'bg-energy-red/10 text-energy-red border-energy-red/20',
};

export function AIInsights({ insights, isLoading, onRefresh }: AIInsightsProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-card rounded-xl border border-border p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-gradient-accent">
            <Sparkles className="h-4 w-4 text-accent-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            {t.dashboard.aiInsights}
          </h3>
        </div>
        {onRefresh && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onRefresh}
            disabled={isLoading}
            className="text-muted-foreground hover:text-foreground"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <div className="text-center space-y-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
            <p className="text-sm text-muted-foreground">
              Generating AI insights...
            </p>
          </div>
        </div>
      ) : insights.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-sm text-muted-foreground">
            Upload consumption data to receive AI-powered insights
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {insights.map((insight, index) => {
            const Icon = insightIcons[insight.type];
            return (
              <div
                key={index}
                className={cn(
                  'flex gap-3 p-3 rounded-lg border transition-all hover:shadow-sm',
                  insightStyles[insight.type],
                  'animate-fade-in'
                )}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex-shrink-0 mt-0.5">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium">{insight.title}</p>
                  <p className="text-xs opacity-80 mt-0.5">{insight.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
