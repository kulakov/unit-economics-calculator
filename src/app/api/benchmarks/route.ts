import { NextRequest, NextResponse } from 'next/server';

type AIProvider = 'anthropic' | 'openai' | 'gemini';

interface BenchmarkRequest {
  description: string;
  region: string;
  businessModel: string;
  channel: string;
  quality?: 'median' | 'average' | 'top25' | 'top10';
  apiKey?: string;
  provider?: AIProvider;
}

export async function POST(request: NextRequest) {
  const body: BenchmarkRequest = await request.json();

  const { description, region, businessModel, channel, quality = 'median', apiKey: userApiKey, provider = 'anthropic' } = body;

  const qualityDesc = {
    median: 'median (50th percentile, typical results)',
    average: 'average (mean across the market)',
    top25: 'top 25% performers (75th percentile)',
    top10: 'top 10% performers (90th percentile, best-in-class)',
  }[quality];

  // Формируем контекст для поиска
  const regionName = {
    ru: 'Russia',
    us: 'United States',
    eu: 'Europe',
    global: 'global',
  }[region] || 'global';

  const modelName = {
    b2b: 'B2B',
    b2c: 'B2C',
    plg: 'PLG (Product-Led Growth)',
  }[businessModel] || 'B2B';

  const channelName = {
    google: 'Google Ads',
    facebook: 'Facebook/Instagram Ads',
    linkedin: 'LinkedIn Ads',
    organic: 'organic SEO',
    mixed: 'mixed digital marketing channels',
  }[channel] || 'digital marketing';

  const prompt = `I need marketing benchmarks for this business:

"${description}"

Context:
- Region: ${regionName}
- Sales model: ${modelName}
- Main acquisition channel: ${channelName}
- Quality level: ${qualityDesc}

Based on your knowledge of similar businesses and industry benchmarks (WordStream, LocaliQ, HubSpot, FirstPageSage, etc.), provide realistic metrics at the ${qualityDesc} level:

- CPC (cost per click) in USD for ${channelName}
- CTR (click-through rate) as decimal
- C1 (visitor to lead/signup conversion rate) as decimal
- C2 (lead/signup to paying customer conversion rate) as decimal
- apCount (average purchases/renewals per customer per year)

Consider:
- For PLG/SaaS: C1 is signup rate, C2 is free-to-paid conversion
- For ${regionName}: adjust CPC accordingly (US is highest, Russia is ~25% of US)
- For ${channelName}: LinkedIn is 2-3x more expensive than Google for B2B
- For ${qualityDesc}: adjust all metrics accordingly (top performers have higher CTR, C1, C2 and lower CPC)

Return ONLY valid JSON:
{
  "cpc": number,
  "ctr": number,
  "c1": number,
  "c2": number,
  "apCount": number,
  "sources": ["source name"]
}`;

  try {
    if (!userApiKey) {
      return NextResponse.json({
        benchmarks: getStaticBenchmarks(description, businessModel, region, channel, quality),
        source: 'static',
      });
    }

    let content = '';

    if (provider === 'anthropic') {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': userApiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1024,
          messages: [{ role: 'user', content: prompt }],
        }),
      });

      if (!response.ok) throw new Error('Anthropic API error');
      const data = await response.json();
      content = data.content[0]?.text || '';

    } else if (provider === 'openai') {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userApiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          max_tokens: 1024,
          messages: [{ role: 'user', content: prompt }],
        }),
      });

      if (!response.ok) throw new Error('OpenAI API error');
      const data = await response.json();
      content = data.choices[0]?.message?.content || '';

    } else if (provider === 'gemini') {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${userApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );

      if (!response.ok) throw new Error('Gemini API error');
      const data = await response.json();
      content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const benchmarks = JSON.parse(jsonMatch[0]);
      return NextResponse.json({
        benchmarks,
        source: 'ai-search',
      });
    }

    throw new Error('Could not parse response');
  } catch (error) {
    console.error('Benchmark search error:', error);
    return NextResponse.json({
      benchmarks: getStaticBenchmarks(description, businessModel, region, channel, quality),
      source: 'static-fallback',
    });
  }
}

// Определяем тип бизнеса по описанию
function detectBusinessType(description: string): string {
  const lower = description.toLowerCase();

  if (lower.includes('saas') || lower.includes('подписк') || lower.includes('subscription')) return 'saas';
  if (lower.includes('ai') || lower.includes('ml') || lower.includes('ии') || lower.includes('код') || lower.includes('code')) return 'ai-dev-tools';
  if (lower.includes('ecommerce') || lower.includes('магазин') || lower.includes('shop') || lower.includes('store')) return 'ecommerce';
  if (lower.includes('fintech') || lower.includes('финанс') || lower.includes('банк') || lower.includes('payment')) return 'fintech';
  if (lower.includes('education') || lower.includes('курс') || lower.includes('обучен') || lower.includes('learn')) return 'education';
  if (lower.includes('health') || lower.includes('здоров') || lower.includes('медиц')) return 'healthcare';

  return 'saas'; // default for tech startups
}

// Статические бенчмарки как fallback
function getStaticBenchmarks(
  description: string,
  businessModel: string,
  region: string,
  channel: string,
  quality: 'median' | 'average' | 'top25' | 'top10' = 'median'
) {
  const businessType = detectBusinessType(description);

  // Базовые значения (USD, US baseline)
  const baseData: Record<string, Record<string, { cpc: number; ctr: number; c1: number; c2: number; apCount: number }>> = {
    'ai-dev-tools': {
      b2b: { cpc: 5.0, ctr: 0.02, c1: 0.08, c2: 0.12, apCount: 12 },
      b2c: { cpc: 2.5, ctr: 0.03, c1: 0.15, c2: 0.05, apCount: 12 },
      plg: { cpc: 3.0, ctr: 0.025, c1: 0.12, c2: 0.03, apCount: 12 }, // PLG: high signup, low conversion
    },
    saas: {
      b2b: { cpc: 4.5, ctr: 0.025, c1: 0.05, c2: 0.15, apCount: 12 },
      b2c: { cpc: 2.0, ctr: 0.035, c1: 0.08, c2: 0.06, apCount: 12 },
      plg: { cpc: 2.5, ctr: 0.03, c1: 0.10, c2: 0.025, apCount: 12 },
    },
    ecommerce: {
      b2b: { cpc: 1.8, ctr: 0.025, c1: 0.04, c2: 0.20, apCount: 4 },
      b2c: { cpc: 0.9, ctr: 0.04, c1: 0.06, c2: 0.025, apCount: 3 },
      plg: { cpc: 1.0, ctr: 0.035, c1: 0.08, c2: 0.03, apCount: 4 },
    },
    fintech: {
      b2b: { cpc: 6.0, ctr: 0.02, c1: 0.03, c2: 0.08, apCount: 12 },
      b2c: { cpc: 3.5, ctr: 0.03, c1: 0.05, c2: 0.03, apCount: 12 },
      plg: { cpc: 4.0, ctr: 0.025, c1: 0.06, c2: 0.02, apCount: 12 },
    },
    education: {
      b2b: { cpc: 3.5, ctr: 0.035, c1: 0.06, c2: 0.10, apCount: 2 },
      b2c: { cpc: 2.4, ctr: 0.045, c1: 0.10, c2: 0.04, apCount: 2 },
      plg: { cpc: 2.0, ctr: 0.04, c1: 0.15, c2: 0.02, apCount: 2 },
    },
    healthcare: {
      b2b: { cpc: 3.2, ctr: 0.03, c1: 0.04, c2: 0.12, apCount: 6 },
      b2c: { cpc: 2.6, ctr: 0.04, c1: 0.08, c2: 0.06, apCount: 4 },
      plg: { cpc: 2.8, ctr: 0.035, c1: 0.10, c2: 0.04, apCount: 4 },
    },
  };

  const model = businessModel as 'b2b' | 'b2c' | 'plg';
  const typeData = baseData[businessType] || baseData.saas;
  const base = typeData[model] || typeData.b2b;

  // Региональные множители для CPC
  const regionMult: Record<string, number> = {
    ru: 0.25,
    us: 1.0,
    eu: 0.85,
    global: 0.7,
  };

  // Канальные множители
  const channelMult: Record<string, { cpc: number; ctr: number }> = {
    google: { cpc: 1.0, ctr: 1.0 },
    facebook: { cpc: 0.6, ctr: 0.7 },
    linkedin: { cpc: 2.5, ctr: 0.5 }, // LinkedIn дороже но качественнее для B2B
    organic: { cpc: 0.1, ctr: 1.5 },
    mixed: { cpc: 0.75, ctr: 0.9 },
  };

  // Множители качества (лучшие имеют выше конверсии, ниже CPC)
  const qualityMult: Record<string, { cpc: number; conversions: number }> = {
    median: { cpc: 1.0, conversions: 1.0 },
    average: { cpc: 0.95, conversions: 1.1 },
    top25: { cpc: 0.75, conversions: 1.5 },
    top10: { cpc: 0.6, conversions: 2.0 },
  };

  const rMult = regionMult[region] || 1.0;
  const cMult = channelMult[channel] || { cpc: 1.0, ctr: 1.0 };
  const qMult = qualityMult[quality] || qualityMult.median;

  return {
    cpc: Number((base.cpc * rMult * cMult.cpc * qMult.cpc).toFixed(2)),
    ctr: Number((base.ctr * cMult.ctr * qMult.conversions).toFixed(4)),
    c1: Number((base.c1 * qMult.conversions).toFixed(4)),
    c2: Number((base.c2 * qMult.conversions).toFixed(4)),
    apCount: base.apCount,
    sources: ['WordStream 2024', 'FirstPageSage', 'Industry averages'],
  };
}
