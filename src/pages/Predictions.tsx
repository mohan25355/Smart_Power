import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { ConsumptionChart } from '@/components/dashboard/ConsumptionChart';
import { ForecastTable } from '@/components/dashboard/ForecastTable';
import { SlabBreakdown } from '@/components/dashboard/SlabBreakdown';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { calculateBill, formatCurrency } from '@/lib/tariff';
import { RefreshCw, Loader2, TrendingUp, Sparkles } from 'lucide-react';
import { format, addDays } from 'date-fns';

interface ConsumptionRecord {
  consumption_date: string;
  units_consumed: number;
}

interface Prediction {
  prediction_date: string;
  predicted_units: number;
  predicted_cost: number;
  confidence_score: number;
}

export default function Predictions() {
  const { user, profile } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  
  const [consumptionData, setConsumptionData] = useState<ConsumptionRecord[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      // Fetch consumption data
      const { data: consumption, error: consumptionError } = await supabase
        .from('consumption_data')
        .select('consumption_date, units_consumed')
        .eq('user_id', user?.id)
        .order('consumption_date', { ascending: true });

      if (consumptionError) throw consumptionError;
      setConsumptionData(consumption || []);

      // Fetch predictions
      const { data: preds, error: predsError } = await supabase
        .from('predictions')
        .select('prediction_date, predicted_units, predicted_cost, confidence_score')
        .eq('user_id', user?.id)
        .order('prediction_date', { ascending: true });

      if (predsError) throw predsError;
      setPredictions(preds || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load prediction data',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const generatePredictions = async () => {
    if (consumptionData.length < 7) {
      toast({
        title: 'Insufficient data',
        description: 'Please upload at least 7 days of consumption data',
        variant: 'destructive',
      });
      return;
    }

    setIsGenerating(true);
    try {
      const response = await supabase.functions.invoke('ai-forecast', {
        body: {
          consumptionData: consumptionData.map(d => ({
            date: d.consumption_date,
            units: Number(d.units_consumed),
          })),
          category: profile?.electricity_category || 'domestic',
          userId: user?.id,
        },
      });

      if (response.error) throw response.error;

      toast({
        title: 'Predictions generated!',
        description: 'Your 10-day forecast has been updated',
      });

      // Refresh data
      await fetchData();
    } catch (error) {
      console.error('Error generating predictions:', error);
      toast({
        title: 'Error',
        description: 'Failed to generate predictions. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Prepare chart data with both actual and predicted
  const chartData = [
    ...consumptionData.slice(-14).map((d) => ({
      date: format(new Date(d.consumption_date), 'MMM d'),
      actual: Number(d.units_consumed),
      predicted: undefined as number | undefined,
    })),
    ...predictions.map((p) => ({
      date: format(new Date(p.prediction_date), 'MMM d'),
      actual: undefined as number | undefined,
      predicted: Number(p.predicted_units),
    })),
  ];

  // Prepare forecast data
  const forecastData = predictions.map((p) => ({
    date: new Date(p.prediction_date),
    predictedUnits: Number(p.predicted_units),
    predictedCost: Number(p.predicted_cost),
    confidence: Number(p.confidence_score || 75),
  }));

  // Calculate bill breakdown for predicted usage
  const category = profile?.electricity_category || 'domestic';
  const totalPredictedUnits = predictions.reduce((sum, p) => sum + Number(p.predicted_units), 0);
  const billBreakdown = calculateBill(Math.round(totalPredictedUnits), category);

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-foreground">
              {t.predictions.title}
            </h1>
            <p className="text-muted-foreground mt-1">
              AI-powered electricity consumption and cost predictions
            </p>
          </div>
          <Button
            onClick={generatePredictions}
            disabled={isGenerating || consumptionData.length < 7}
            className="bg-gradient-accent hover:opacity-90"
          >
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t.predictions.generating}
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                {t.predictions.regenerate}
              </>
            )}
          </Button>
        </div>

        {consumptionData.length < 7 ? (
          <div className="bg-card rounded-xl border border-border p-12 text-center">
            <TrendingUp className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">
              Not enough data
            </h3>
            <p className="text-muted-foreground max-w-md mx-auto">
              Please upload at least 7 days of consumption data to generate AI predictions.
              Go to the Upload page to import your electricity usage history.
            </p>
          </div>
        ) : (
          <>
            {/* Chart with predictions */}
            <ConsumptionChart data={chartData} showPrediction />

            {/* Forecast details */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ForecastTable forecasts={forecastData} />
              <SlabBreakdown breakdown={billBreakdown} />
            </div>

            {/* Summary cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-card rounded-xl border border-border p-5">
                <p className="text-sm text-muted-foreground mb-1">Total Predicted Usage</p>
                <p className="text-2xl font-bold text-foreground">
                  {totalPredictedUnits.toFixed(1)} <span className="text-base font-normal text-muted-foreground">kWh</span>
                </p>
              </div>
              <div className="bg-card rounded-xl border border-border p-5">
                <p className="text-sm text-muted-foreground mb-1">Estimated Bill</p>
                <p className="text-2xl font-bold text-foreground">
                  {formatCurrency(billBreakdown.totalAmount)}
                </p>
              </div>
              <div className="bg-card rounded-xl border border-border p-5">
                <p className="text-sm text-muted-foreground mb-1">Avg. Daily Cost</p>
                <p className="text-2xl font-bold text-foreground">
                  {formatCurrency(billBreakdown.totalAmount / 10)}
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
