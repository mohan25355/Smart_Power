import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/dashboard/StatCard';
import { ConsumptionChart } from '@/components/dashboard/ConsumptionChart';
import { SlabBreakdown } from '@/components/dashboard/SlabBreakdown';
import { AIInsights } from '@/components/dashboard/AIInsights';
import { ForecastTable } from '@/components/dashboard/ForecastTable';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { calculateBill, formatCurrency } from '@/lib/tariff';
import { Zap, TrendingUp, IndianRupee, Leaf, Loader2 } from 'lucide-react';
import { format, addDays, subDays } from 'date-fns';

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

export default function Dashboard() {
  const { profile, user } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  
  const [consumptionData, setConsumptionData] = useState<ConsumptionRecord[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingInsights, setIsGeneratingInsights] = useState(false);
  const [insights, setInsights] = useState<any[]>([]);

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

      // Generate insights if we have data
      if (consumption && consumption.length > 0) {
        generateInsights(consumption);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load dashboard data',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const generateInsights = async (data: ConsumptionRecord[]) => {
    setIsGeneratingInsights(true);
    try {
      const response = await supabase.functions.invoke('ai-insights', {
        body: {
          consumptionData: data,
          category: profile?.electricity_category || 'domestic',
        },
      });

      if (response.error) throw response.error;
      setInsights(response.data?.insights || []);
    } catch (error) {
      console.error('Error generating insights:', error);
      // Set default insights
      setInsights([
        {
          type: 'tip',
          title: 'Peak Hours Alert',
          description: 'Consider shifting high-power appliances to off-peak hours (10 PM - 6 AM) to save on costs.',
        },
        {
          type: 'saving',
          title: 'Savings Opportunity',
          description: 'Using LED lights can reduce your lighting costs by up to 75%.',
        },
      ]);
    } finally {
      setIsGeneratingInsights(false);
    }
  };

  // Calculate statistics
  const totalUnits = consumptionData.reduce((sum, d) => sum + Number(d.units_consumed), 0);
  const avgDaily = consumptionData.length > 0 ? totalUnits / consumptionData.length : 0;
  const category = profile?.electricity_category || 'domestic';
  const billBreakdown = calculateBill(Math.round(totalUnits), category);

  // Prepare chart data
  const chartData = consumptionData.slice(-30).map((d) => ({
    date: format(new Date(d.consumption_date), 'MMM d'),
    actual: Number(d.units_consumed),
  }));

  // Prepare forecast data
  const forecastData = predictions.map((p) => ({
    date: new Date(p.prediction_date),
    predictedUnits: Number(p.predicted_units),
    predictedCost: Number(p.predicted_cost),
    confidence: Number(p.confidence_score || 75),
  }));

  // Calculate predicted bill for next 10 days
  const predictedTotalUnits = predictions.reduce((sum, p) => sum + Number(p.predicted_units), 0);
  const predictedBill = calculateBill(Math.round(predictedTotalUnits), category);

  // Potential savings (10% reduction target)
  const potentialSavings = predictedBill.totalAmount * 0.1;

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
              {t.dashboard.welcome}, {profile?.full_name?.split(' ')[0] || 'User'}
            </h1>
            <p className="text-muted-foreground">
              {format(new Date(), 'EEEE, MMMM d, yyyy')}
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="px-3 py-1 rounded-full bg-accent/10 text-accent font-medium capitalize">
              {profile?.electricity_category || 'Domestic'} Connection
            </span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title={t.dashboard.totalConsumption}
            value={`${totalUnits.toFixed(1)} kWh`}
            subtitle={t.dashboard.last30Days}
            icon={<Zap className="h-5 w-5" />}
            trend={{ value: 5, label: 'vs last month' }}
            variant="accent"
          />
          <StatCard
            title={t.dashboard.avgDaily}
            value={`${avgDaily.toFixed(1)} kWh`}
            subtitle="Per day average"
            icon={<TrendingUp className="h-5 w-5" />}
            variant="default"
          />
          <StatCard
            title={t.dashboard.predictedBill}
            value={formatCurrency(predictedBill.totalAmount)}
            subtitle={t.dashboard.next10Days}
            icon={<IndianRupee className="h-5 w-5" />}
            variant="warning"
          />
          <StatCard
            title={t.dashboard.savingsPotential}
            value={formatCurrency(potentialSavings)}
            subtitle="With smart usage"
            icon={<Leaf className="h-5 w-5" />}
            variant="success"
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <ConsumptionChart data={chartData} />
          </div>
          <div>
            <AIInsights
              insights={insights}
              isLoading={isGeneratingInsights}
              onRefresh={() => generateInsights(consumptionData)}
            />
          </div>
        </div>

        {/* Forecast & Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {forecastData.length > 0 ? (
            <ForecastTable forecasts={forecastData} />
          ) : (
            <div className="bg-card rounded-xl border border-border p-8 flex items-center justify-center">
              <div className="text-center space-y-3">
                <TrendingUp className="h-12 w-12 text-muted-foreground/50 mx-auto" />
                <p className="text-muted-foreground">
                  Upload consumption data and generate predictions to see your 10-day forecast
                </p>
              </div>
            </div>
          )}
          <SlabBreakdown breakdown={billBreakdown} />
        </div>
      </div>
    </DashboardLayout>
  );
}
