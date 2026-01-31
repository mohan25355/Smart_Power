import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import type { BillBreakdown } from '@/lib/tariff';
import { formatCurrency } from '@/lib/tariff';
import { useLanguage } from '@/hooks/useLanguage';

interface SlabBreakdownProps {
  breakdown: BillBreakdown;
}

const COLORS = [
  'hsl(152, 76%, 42%)', // Green - first slab
  'hsl(217, 91%, 50%)', // Blue
  'hsl(38, 92%, 50%)',  // Amber
  'hsl(0, 84%, 60%)',   // Red - highest slab
];

export function SlabBreakdown({ breakdown }: SlabBreakdownProps) {
  const { t } = useLanguage();

  const pieData = breakdown.slabWiseBreakdown.map((slab, index) => ({
    name: `${slab.slab} units`,
    value: slab.amount,
    units: slab.units,
    rate: slab.rate,
  }));

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-card/95 backdrop-blur-sm border border-border rounded-lg p-3 shadow-lg">
          <p className="text-sm font-medium text-foreground mb-1">{data.name}</p>
          <div className="space-y-1 text-sm">
            <p className="text-muted-foreground">
              {data.units} units @ ₹{data.rate}/unit
            </p>
            <p className="font-medium text-foreground">
              {formatCurrency(data.value)}
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-card rounded-xl border border-border p-5">
      <h3 className="text-lg font-semibold text-foreground mb-4">
        {t.predictions.slabBreakdown}
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Pie Chart */}
        <div className="h-[200px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                    strokeWidth={0}
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Breakdown details */}
        <div className="space-y-3">
          {breakdown.slabWiseBreakdown.map((slab, index) => (
            <div
              key={slab.slab}
              className="flex items-center justify-between py-2 border-b border-border last:border-0"
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                />
                <span className="text-sm text-muted-foreground">
                  {slab.slab} units
                </span>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-foreground">
                  {formatCurrency(slab.amount)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {slab.units} units @ ₹{slab.rate}
                </p>
              </div>
            </div>
          ))}

          {/* Summary */}
          <div className="pt-3 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Energy Charge</span>
              <span className="font-medium">{formatCurrency(breakdown.energyCharge)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Fixed Charge</span>
              <span className="font-medium">{formatCurrency(breakdown.fixedCharge)}</span>
            </div>
            {breakdown.freeUnitsDeduction > 0 && (
              <div className="flex justify-between text-sm text-accent">
                <span>Free Units ({breakdown.freeUnitsDeduction})</span>
                <span>-₹0</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Tax (9%)</span>
              <span className="font-medium">{formatCurrency(breakdown.tax)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-border">
              <span className="font-semibold">Total</span>
              <span className="font-bold text-lg">{formatCurrency(breakdown.totalAmount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
