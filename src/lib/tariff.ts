// TANGEDCO Tariff Engine - Tamil Nadu Electricity Board tariff calculations

export type ElectricityCategory = 'domestic' | 'commercial' | 'hostel' | 'shop';

export interface TariffSlab {
  slabStart: number;
  slabEnd: number | null;
  ratePerUnit: number;
  fixedCharge: number;
  freeUnits: number;
}

export interface BillBreakdown {
  totalUnits: number;
  slabWiseBreakdown: {
    slab: string;
    units: number;
    rate: number;
    amount: number;
  }[];
  energyCharge: number;
  fixedCharge: number;
  freeUnitsDeduction: number;
  totalBeforeTax: number;
  tax: number;
  totalAmount: number;
}

// Default TANGEDCO tariff slabs (can be updated from database)
const defaultTariffs: Record<ElectricityCategory, TariffSlab[]> = {
  domestic: [
    { slabStart: 0, slabEnd: 100, ratePerUnit: 0, fixedCharge: 0, freeUnits: 100 },
    { slabStart: 101, slabEnd: 200, ratePerUnit: 2.25, fixedCharge: 50, freeUnits: 0 },
    { slabStart: 201, slabEnd: 500, ratePerUnit: 4.50, fixedCharge: 100, freeUnits: 0 },
    { slabStart: 501, slabEnd: null, ratePerUnit: 6.60, fixedCharge: 150, freeUnits: 0 },
  ],
  commercial: [
    { slabStart: 0, slabEnd: 100, ratePerUnit: 5.00, fixedCharge: 100, freeUnits: 0 },
    { slabStart: 101, slabEnd: 500, ratePerUnit: 7.50, fixedCharge: 200, freeUnits: 0 },
    { slabStart: 501, slabEnd: null, ratePerUnit: 9.00, fixedCharge: 300, freeUnits: 0 },
  ],
  hostel: [
    { slabStart: 0, slabEnd: 200, ratePerUnit: 3.50, fixedCharge: 75, freeUnits: 0 },
    { slabStart: 201, slabEnd: null, ratePerUnit: 5.50, fixedCharge: 125, freeUnits: 0 },
  ],
  shop: [
    { slabStart: 0, slabEnd: 100, ratePerUnit: 4.50, fixedCharge: 80, freeUnits: 0 },
    { slabStart: 101, slabEnd: 500, ratePerUnit: 6.50, fixedCharge: 150, freeUnits: 0 },
    { slabStart: 501, slabEnd: null, ratePerUnit: 8.00, fixedCharge: 250, freeUnits: 0 },
  ],
};

export function calculateBill(
  units: number,
  category: ElectricityCategory,
  customTariffs?: TariffSlab[]
): BillBreakdown {
  const tariffs = customTariffs || defaultTariffs[category];
  const slabWiseBreakdown: BillBreakdown['slabWiseBreakdown'] = [];
  
  let remainingUnits = units;
  let energyCharge = 0;
  let fixedCharge = 0;
  let freeUnitsDeduction = 0;
  
  // Determine which slab applies (for fixed charge)
  let applicableSlab = tariffs[0];
  for (const slab of tariffs) {
    if (units >= slab.slabStart) {
      applicableSlab = slab;
    }
  }
  fixedCharge = applicableSlab.fixedCharge;
  
  // Calculate slab-wise charges
  for (const slab of tariffs) {
    if (remainingUnits <= 0) break;
    
    const slabStart = slab.slabStart;
    const slabEnd = slab.slabEnd ?? Infinity;
    const slabRange = slabEnd - slabStart + 1;
    
    // Calculate units in this slab
    let unitsInSlab = 0;
    if (units >= slabStart) {
      if (slab.slabEnd === null) {
        unitsInSlab = Math.max(0, units - slabStart + 1);
      } else {
        unitsInSlab = Math.min(slabRange, remainingUnits);
      }
    }
    
    if (unitsInSlab > 0) {
      // Apply free units for first slab if applicable
      let chargeableUnits = unitsInSlab;
      if (slab.freeUnits > 0 && units <= slab.slabEnd!) {
        freeUnitsDeduction = Math.min(slab.freeUnits, unitsInSlab);
        chargeableUnits = Math.max(0, unitsInSlab - freeUnitsDeduction);
      }
      
      const amount = chargeableUnits * slab.ratePerUnit;
      energyCharge += amount;
      
      slabWiseBreakdown.push({
        slab: slab.slabEnd ? `${slab.slabStart}-${slab.slabEnd}` : `${slab.slabStart}+`,
        units: unitsInSlab,
        rate: slab.ratePerUnit,
        amount,
      });
      
      remainingUnits -= unitsInSlab;
    }
  }
  
  const totalBeforeTax = energyCharge + fixedCharge;
  const tax = totalBeforeTax * 0.09; // 9% electricity duty
  const totalAmount = totalBeforeTax + tax;
  
  return {
    totalUnits: units,
    slabWiseBreakdown,
    energyCharge,
    fixedCharge,
    freeUnitsDeduction,
    totalBeforeTax,
    tax,
    totalAmount,
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function getCategoryLabel(category: ElectricityCategory): string {
  const labels: Record<ElectricityCategory, string> = {
    domestic: 'Domestic',
    commercial: 'Commercial',
    hostel: 'Hostel',
    shop: 'Shop',
  };
  return labels[category];
}

export { defaultTariffs };
