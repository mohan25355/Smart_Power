import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { formatCurrency } from '@/lib/tariff';
import { useLanguage } from '@/hooks/useLanguage';
import { format } from 'date-fns';

interface ForecastDay {
  date: Date;
  predictedUnits: number;
  predictedCost: number;
  confidence: number;
}

interface ForecastTableProps {
  forecasts: ForecastDay[];
}

export function ForecastTable({ forecasts }: ForecastTableProps) {
  const { t } = useLanguage();

  const getConfidenceBadge = (confidence: number) => {
    if (confidence >= 80) {
      return <Badge variant="default" className="bg-accent text-accent-foreground">High</Badge>;
    } else if (confidence >= 60) {
      return <Badge variant="secondary">Medium</Badge>;
    }
    return <Badge variant="outline">Low</Badge>;
  };

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-5 border-b border-border">
        <h3 className="text-lg font-semibold text-foreground">
          {t.dashboard.predictions}
        </h3>
        <p className="text-sm text-muted-foreground">
          AI-powered daily consumption and cost predictions
        </p>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[140px]">Date</TableHead>
              <TableHead className="text-right">Predicted Units</TableHead>
              <TableHead className="text-right">Estimated Cost</TableHead>
              <TableHead className="text-right">{t.predictions.confidence}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {forecasts.map((forecast, index) => (
              <TableRow
                key={index}
                className="animate-fade-in"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <TableCell className="font-medium">
                  {format(forecast.date, 'EEE, MMM d')}
                </TableCell>
                <TableCell className="text-right">
                  <span className="font-mono">
                    {forecast.predictedUnits.toFixed(1)} kWh
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <span className="font-mono font-medium text-foreground">
                    {formatCurrency(forecast.predictedCost)}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  {getConfidenceBadge(forecast.confidence)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Summary */}
      <div className="p-5 border-t border-border bg-muted/30">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            10-Day Total Estimate
          </span>
          <div className="text-right">
            <span className="text-lg font-bold">
              {formatCurrency(
                forecasts.reduce((sum, f) => sum + f.predictedCost, 0)
              )}
            </span>
            <span className="text-sm text-muted-foreground ml-2">
              ({forecasts.reduce((sum, f) => sum + f.predictedUnits, 0).toFixed(1)} kWh)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
