import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface ConsumptionData {
  date: string;
  units: number;
}

// TANGEDCO tariff rates
const tariffRates: Record<string, { slabs: { start: number; end: number | null; rate: number }[]; fixedCharge: number }> = {
  domestic: {
    slabs: [
      { start: 0, end: 100, rate: 0 },
      { start: 101, end: 200, rate: 2.25 },
      { start: 201, end: 500, rate: 4.50 },
      { start: 501, end: null, rate: 6.60 },
    ],
    fixedCharge: 50,
  },
  commercial: {
    slabs: [
      { start: 0, end: 100, rate: 5.00 },
      { start: 101, end: 500, rate: 7.50 },
      { start: 501, end: null, rate: 9.00 },
    ],
    fixedCharge: 200,
  },
  hostel: {
    slabs: [
      { start: 0, end: 200, rate: 3.50 },
      { start: 201, end: null, rate: 5.50 },
    ],
    fixedCharge: 100,
  },
  shop: {
    slabs: [
      { start: 0, end: 100, rate: 4.50 },
      { start: 101, end: 500, rate: 6.50 },
      { start: 501, end: null, rate: 8.00 },
    ],
    fixedCharge: 150,
  },
};

function calculateDailyCost(units: number, category: string): number {
  const tariff = tariffRates[category] || tariffRates.domestic;
  let cost = 0;
  let remaining = units;

  for (const slab of tariff.slabs) {
    if (remaining <= 0) break;
    const slabEnd = slab.end ?? Infinity;
    const slabUnits = Math.min(remaining, slabEnd - slab.start + 1);
    cost += slabUnits * slab.rate;
    remaining -= slabUnits;
  }

  // Add proportional fixed charge (monthly / 30)
  cost += tariff.fixedCharge / 30;
  
  // Add 9% electricity duty
  cost *= 1.09;

  return cost;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { consumptionData, category, userId } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Supabase configuration missing");
    }

    if (!consumptionData || consumptionData.length < 7) {
      return new Response(
        JSON.stringify({ error: "At least 7 days of consumption data required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Generating forecast for user ${userId} with ${consumptionData.length} days of data`);

    // Calculate statistics for the AI prompt
    const units = consumptionData.map((d: ConsumptionData) => Number(d.units));
    const avgConsumption = units.reduce((a: number, b: number) => a + b, 0) / units.length;
    const stdDev = Math.sqrt(units.reduce((sum: number, u: number) => sum + Math.pow(u - avgConsumption, 2), 0) / units.length);
    
    // Get last 7 days for recent trend
    const recentUnits = units.slice(-7);
    const recentAvg = recentUnits.reduce((a: number, b: number) => a + b, 0) / recentUnits.length;
    
    // Day of week patterns
    const dayPatterns = new Array(7).fill(0).map(() => ({ sum: 0, count: 0 }));
    consumptionData.forEach((d: ConsumptionData, i: number) => {
      const dayOfWeek = new Date(d.date).getDay();
      dayPatterns[dayOfWeek].sum += Number(d.units);
      dayPatterns[dayOfWeek].count++;
    });
    const dayAvgs = dayPatterns.map(p => p.count > 0 ? p.sum / p.count : avgConsumption);

    const systemPrompt = `You are an AI electricity consumption forecasting model for Tamil Nadu.
Based on historical consumption data, predict the next 10 days of electricity usage.

Consider:
- Recent consumption trend
- Day-of-week patterns (weekends vs weekdays)
- Average consumption with some natural variation
- Tamil Nadu climate and typical usage patterns

IMPORTANT: Respond ONLY with a valid JSON array of 10 numbers representing predicted daily kWh consumption.
No explanations, no markdown, just the array like: [12.5, 13.2, 11.8, ...]
Values should be realistic (between ${Math.max(0, avgConsumption - 2 * stdDev).toFixed(1)} and ${(avgConsumption + 2 * stdDev).toFixed(1)} kWh based on the data).`;

    const userPrompt = `Historical consumption data (${consumptionData.length} days):
- Overall average: ${avgConsumption.toFixed(2)} kWh/day
- Standard deviation: ${stdDev.toFixed(2)} kWh
- Last 7 days average: ${recentAvg.toFixed(2)} kWh/day
- Day-of-week averages: Sun=${dayAvgs[0].toFixed(1)}, Mon=${dayAvgs[1].toFixed(1)}, Tue=${dayAvgs[2].toFixed(1)}, Wed=${dayAvgs[3].toFixed(1)}, Thu=${dayAvgs[4].toFixed(1)}, Fri=${dayAvgs[5].toFixed(1)}, Sat=${dayAvgs[6].toFixed(1)}
- Recent trend: ${recentAvg > avgConsumption ? 'Increasing' : recentAvg < avgConsumption ? 'Decreasing' : 'Stable'}
- Last 5 days: ${units.slice(-5).map((u: number) => u.toFixed(1)).join(', ')} kWh

Today is ${new Date().toLocaleDateString('en-IN', { weekday: 'long' })}.
Predict consumption for the next 10 days starting tomorrow.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.5,
        max_tokens: 200,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("No response from AI");
    }

    console.log("AI response:", content);

    // Parse AI response
    let predictions: number[];
    try {
      let cleanContent = content.trim();
      if (cleanContent.startsWith("```")) {
        cleanContent = cleanContent.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
      }
      predictions = JSON.parse(cleanContent);
      
      if (!Array.isArray(predictions) || predictions.length !== 10) {
        throw new Error("Invalid prediction format");
      }
      
      // Validate and clamp predictions to reasonable range
      predictions = predictions.map((p: number) => {
        const val = Number(p);
        if (isNaN(val)) return avgConsumption;
        return Math.max(0, Math.min(val, avgConsumption * 3));
      });
    } catch (parseError) {
      console.error("Failed to parse AI response, using fallback:", parseError);
      // Fallback: Generate predictions based on statistics
      predictions = [];
      const today = new Date();
      for (let i = 1; i <= 10; i++) {
        const futureDate = new Date(today);
        futureDate.setDate(futureDate.getDate() + i);
        const dayOfWeek = futureDate.getDay();
        const dayFactor = dayAvgs[dayOfWeek] / avgConsumption;
        const variation = (Math.random() - 0.5) * stdDev * 0.5;
        const prediction = recentAvg * dayFactor + variation;
        predictions.push(Math.max(0, prediction));
      }
    }

    // Calculate costs for each prediction
    const predictionRecords = predictions.map((units: number, index: number) => {
      const date = new Date();
      date.setDate(date.getDate() + index + 1);
      const cost = calculateDailyCost(units, category || 'domestic');
      const confidence = 85 - (index * 2); // Confidence decreases for further predictions
      
      return {
        user_id: userId,
        prediction_date: date.toISOString().split('T')[0],
        predicted_units: parseFloat(units.toFixed(2)),
        predicted_cost: parseFloat(cost.toFixed(2)),
        confidence_score: confidence,
        model_used: 'gemini-3-flash',
      };
    });

    // Save predictions to database
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    
    // Delete existing predictions for this user
    await supabase
      .from('predictions')
      .delete()
      .eq('user_id', userId);

    // Insert new predictions
    const { error: insertError } = await supabase
      .from('predictions')
      .insert(predictionRecords);

    if (insertError) {
      console.error("Failed to save predictions:", insertError);
      throw new Error("Failed to save predictions");
    }

    console.log(`Saved ${predictionRecords.length} predictions for user ${userId}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        predictions: predictionRecords,
        message: "10-day forecast generated successfully"
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("AI forecast error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
