import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface ConsumptionData {
  date: string;
  units: number;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { consumptionData, category } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    if (!consumptionData || consumptionData.length === 0) {
      return new Response(
        JSON.stringify({ insights: getDefaultInsights() }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Calculate some statistics for the prompt
    const units = consumptionData.map((d: ConsumptionData) => Number(d.units));
    const avgConsumption = units.reduce((a: number, b: number) => a + b, 0) / units.length;
    const maxConsumption = Math.max(...units);
    const minConsumption = Math.min(...units);
    const recentTrend = units.slice(-7);
    const weeklyAvg = recentTrend.reduce((a: number, b: number) => a + b, 0) / recentTrend.length;

    const systemPrompt = `You are an AI energy advisor for Tamil Nadu electricity consumers. 
Analyze the consumption data and provide 3-4 actionable insights.

For each insight, categorize it as one of:
- "tip": General energy saving tip
- "warning": Bill shock or high usage alert  
- "saving": Specific savings opportunity
- "peak": Peak hour usage advice

Consider TANGEDCO tariff slabs for ${category} connections:
- Domestic: 0-100 units free, 101-200 @₹2.25, 201-500 @₹4.50, 501+ @₹6.60
- Commercial: Higher rates starting from ₹5/unit
- Always suggest staying within lower slabs for savings

Respond ONLY with a valid JSON array of insights. No markdown, no explanation.
Each insight must have: type, title (max 50 chars), description (max 150 chars)`;

    const userPrompt = `Consumption data summary for ${category} connection:
- Average daily: ${avgConsumption.toFixed(1)} kWh
- Max daily: ${maxConsumption.toFixed(1)} kWh
- Min daily: ${minConsumption.toFixed(1)} kWh
- Last 7 days average: ${weeklyAvg.toFixed(1)} kWh
- Total records: ${consumptionData.length} days
- Trend: ${weeklyAvg > avgConsumption ? 'Increasing' : weeklyAvg < avgConsumption ? 'Decreasing' : 'Stable'}

Generate personalized energy insights for this Tamil Nadu consumer.`;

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
        temperature: 0.7,
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later.", insights: getDefaultInsights() }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits.", insights: getDefaultInsights() }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      console.error("AI gateway error:", response.status, await response.text());
      return new Response(
        JSON.stringify({ insights: getDefaultInsights() }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return new Response(
        JSON.stringify({ insights: getDefaultInsights() }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse AI response
    try {
      // Clean up potential markdown formatting
      let cleanContent = content.trim();
      if (cleanContent.startsWith("```")) {
        cleanContent = cleanContent.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
      }
      
      const insights = JSON.parse(cleanContent);
      
      return new Response(
        JSON.stringify({ insights }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } catch (parseError) {
      console.error("Failed to parse AI response:", content);
      return new Response(
        JSON.stringify({ insights: getDefaultInsights() }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
  } catch (error) {
    console.error("AI insights error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error", insights: getDefaultInsights() }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function getDefaultInsights() {
  return [
    {
      type: "tip",
      title: "Shift to Off-Peak Hours",
      description: "Run heavy appliances like washing machines and AC between 10 PM - 6 AM to reduce load charges.",
    },
    {
      type: "saving",
      title: "LED Lighting Saves 75%",
      description: "Replace all incandescent bulbs with LED to cut lighting costs by up to 75%.",
    },
    {
      type: "peak",
      title: "5-Star Appliances",
      description: "BEE 5-star rated appliances consume 20-40% less power than standard models.",
    },
  ];
}
