'use client';

import { useState, useEffect } from 'react';
import { Drivers, DRIVER_LABELS, getDriverUnits, Currency } from '@/types/unit-economics';

interface BenchmarkFinderProps {
  onApplyBenchmarks: (benchmarks: Partial<Drivers>) => void;
  onClose: () => void;
  currency: Currency;
}

type Step = 'describe' | 'details' | 'searching' | 'results';

const API_KEY_STORAGE = 'benchmark_api_key';
const API_PROVIDER_STORAGE = 'benchmark_api_provider';

type AIProvider = 'anthropic' | 'openai' | 'gemini';

const PROVIDERS: Record<AIProvider, { label: string; placeholder: string; keyUrl: string }> = {
  anthropic: { label: 'Anthropic (Claude)', placeholder: 'sk-ant-api...', keyUrl: 'https://console.anthropic.com/settings/keys' },
  openai: { label: 'OpenAI (GPT)', placeholder: 'sk-...', keyUrl: 'https://platform.openai.com/api-keys' },
  gemini: { label: 'Google (Gemini)', placeholder: 'AIza...', keyUrl: 'https://aistudio.google.com/apikey' },
};

const REGIONS = {
  eu: 'Европа',
  us: 'США',
  ru: 'Россия',
  global: 'Глобально',
};

const CHANNELS = {
  google: 'Google Ads',
  facebook: 'Facebook/Instagram',
  linkedin: 'LinkedIn Ads',
  organic: 'Органика/SEO',
  mixed: 'Микс каналов',
};

const MODELS = {
  b2b: 'B2B (продаём бизнесу)',
  b2c: 'B2C (продаём потребителям)',
  plg: 'PLG (продукт продаёт сам)',
};

const QUALITY_LEVELS = {
  median: { label: 'Медианные', desc: '50-й перцентиль — типичный результат' },
  average: { label: 'Средние', desc: 'Среднее по рынку' },
  top25: { label: 'Топ 25%', desc: 'Хорошие результаты' },
  top10: { label: 'Топ 10%', desc: 'Лучшие в нише' },
};

type QualityLevel = 'median' | 'average' | 'top25' | 'top10';

interface SearchContext {
  description: string;
  region: string;
  channel: string;
  model: string;
  quality: QualityLevel;
}

interface BenchmarkResult {
  cpc: number;
  ctr: number;
  c1: number;
  c2: number;
  apCount: number;
  sources?: string[];
}

export function BenchmarkFinder({ onApplyBenchmarks, onClose, currency }: BenchmarkFinderProps) {
  const [step, setStep] = useState<Step>('describe');
  const [context, setContext] = useState<SearchContext>({
    description: '',
    region: 'eu',
    channel: 'mixed',
    model: 'b2b',
    quality: 'median',
  });
  const [benchmarks, setBenchmarks] = useState<BenchmarkResult | null>(null);
  const [selectedFields, setSelectedFields] = useState<Set<keyof Drivers>>(new Set());
  const [searchSource, setSearchSource] = useState<string>('');
  const [apiKey, setApiKey] = useState<string>('');
  const [provider, setProvider] = useState<AIProvider>('anthropic');
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);

  const driverUnits = getDriverUnits(currency);

  // Load API key and provider from localStorage on mount
  useEffect(() => {
    const savedKey = localStorage.getItem(API_KEY_STORAGE);
    const savedProvider = localStorage.getItem(API_PROVIDER_STORAGE) as AIProvider | null;
    if (savedKey) setApiKey(savedKey);
    if (savedProvider && PROVIDERS[savedProvider]) setProvider(savedProvider);
  }, []);

  const saveApiKey = (key: string) => {
    setApiKey(key);
    if (key) {
      localStorage.setItem(API_KEY_STORAGE, key);
    } else {
      localStorage.removeItem(API_KEY_STORAGE);
    }
  };

  const saveProvider = (p: AIProvider) => {
    setProvider(p);
    localStorage.setItem(API_PROVIDER_STORAGE, p);
    // Очищаем ключ при смене провайдера (разные форматы)
    saveApiKey('');
  };

  const searchBenchmarks = async () => {
    setStep('searching');

    try {
      const response = await fetch('/api/benchmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: context.description,
          region: context.region,
          channel: context.channel,
          businessModel: context.model,
          quality: context.quality,
          apiKey: apiKey || undefined,
          provider: apiKey ? provider : undefined,
        }),
      });

      const data = await response.json();
      setBenchmarks(data.benchmarks);
      setSearchSource(data.source);
      setSelectedFields(new Set(['cpc', 'ctr', 'c1', 'c2', 'apCount'] as (keyof Drivers)[]));
      setStep('results');
    } catch (error) {
      console.error('Search error:', error);
      setBenchmarks({
        cpc: 2.5,
        ctr: 0.03,
        c1: 0.05,
        c2: 0.08,
        apCount: 6,
        sources: ['Fallback estimates'],
      });
      setSearchSource('error-fallback');
      setStep('results');
    }
  };

  const toggleField = (field: keyof Drivers) => {
    setSelectedFields((prev) => {
      const next = new Set(prev);
      if (next.has(field)) {
        next.delete(field);
      } else {
        next.add(field);
      }
      return next;
    });
  };

  const handleApply = () => {
    if (!benchmarks) return;
    const selected: Partial<Drivers> = {};
    if (selectedFields.has('cpc' as keyof Drivers)) selected.cpc = benchmarks.cpc;
    if (selectedFields.has('ctr' as keyof Drivers)) selected.ctr = benchmarks.ctr;
    if (selectedFields.has('c1' as keyof Drivers)) selected.c1 = benchmarks.c1;
    if (selectedFields.has('c2' as keyof Drivers)) selected.c2 = benchmarks.c2;
    if (selectedFields.has('apCount' as keyof Drivers)) selected.apCount = benchmarks.apCount;
    onApplyBenchmarks(selected);
    onClose();
  };

  const formatBenchmarkValue = (key: string, value: number) => {
    if (['ctr', 'c1', 'c2'].includes(key)) {
      return `${(value * 100).toFixed(2)}%`;
    }
    if (key === 'cpc') {
      return `${value.toFixed(2)} ${driverUnits.cpc}`;
    }
    return value.toString();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-auto">
        {/* Header */}
        <div className="p-6 border-b flex justify-between items-center sticky top-0 bg-white">
          <h2 className="text-xl font-bold">🔍 Найти бенчмарки</h2>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        <div className="p-6">
          {/* Step 1: Describe your business */}
          {step === 'describe' && (
            <div>
              <h3 className="font-medium mb-2">Опишите ваш бизнес</h3>
              <p className="text-sm text-gray-500 mb-4">
                Чем конкретнее опишете, тем точнее будут бенчмарки
              </p>
              <textarea
                value={context.description}
                onChange={(e) => setContext({ ...context, description: e.target.value })}
                placeholder="Например: AI-powered code editor для разработчиков, похожий на Replit. Подписочная модель $20/месяц, основная аудитория — инди-разработчики и небольшие команды."
                className="w-full p-3 border rounded-lg h-32 resize-none"
              />
              <button
                type="button"
                onClick={() => setStep('details')}
                disabled={context.description.length < 10}
                className="mt-4 w-full p-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
              >
                Далее
              </button>
            </div>
          )}

          {/* Step 2: Details */}
          {step === 'details' && (
            <div className="space-y-6">
              {/* API Key section */}
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm">
                    <span className="font-medium">AI-поиск: </span>
                    {apiKey ? (
                      <span className="text-green-600">{PROVIDERS[provider].label} ✓</span>
                    ) : (
                      <span className="text-gray-500">выключен (статика)</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowApiKeyInput(!showApiKeyInput)}
                    className="text-xs text-blue-500 hover:underline"
                  >
                    {showApiKeyInput ? 'Скрыть' : apiKey ? 'Изменить' : 'Добавить ключ'}
                  </button>
                </div>
                {showApiKeyInput && (
                  <div className="mt-3 space-y-3">
                    {/* Provider selector */}
                    <div className="flex gap-1">
                      {(Object.entries(PROVIDERS) as [AIProvider, typeof PROVIDERS[AIProvider]][]).map(([id, { label }]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => saveProvider(id)}
                          className={`flex-1 px-2 py-1.5 text-xs rounded border transition-colors ${
                            provider === id
                              ? 'border-blue-500 bg-blue-50 text-blue-700'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          {label.split(' ')[0]}
                        </button>
                      ))}
                    </div>
                    <input
                      type="password"
                      value={apiKey}
                      onChange={(e) => saveApiKey(e.target.value)}
                      placeholder={PROVIDERS[provider].placeholder}
                      className="w-full p-2 text-sm border rounded"
                    />
                    <p className="text-xs text-gray-400">
                      {PROVIDERS[provider].label} ключ для умного поиска. Хранится локально.{' '}
                      <a
                        href={PROVIDERS[provider].keyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-500 hover:underline"
                      >
                        Получить ключ →
                      </a>
                    </p>
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-medium mb-3">Регион</h3>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(REGIONS).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setContext({ ...context, region: id })}
                      className={`p-3 rounded-lg border-2 text-left transition-colors ${
                        context.region === id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-medium mb-3">Модель продаж</h3>
                <div className="space-y-2">
                  {Object.entries(MODELS).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setContext({ ...context, model: id })}
                      className={`w-full p-3 rounded-lg border-2 text-left transition-colors ${
                        context.model === id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-medium mb-3">Основной канал</h3>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(CHANNELS).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setContext({ ...context, channel: id })}
                      className={`p-3 rounded-lg border-2 text-left transition-colors ${
                        context.channel === id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-medium mb-3">Уровень бенчмарков</h3>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.entries(QUALITY_LEVELS) as [QualityLevel, typeof QUALITY_LEVELS[QualityLevel]][]).map(([id, { label, desc }]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setContext({ ...context, quality: id })}
                      className={`p-3 rounded-lg border-2 text-left transition-colors ${
                        context.quality === id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="font-medium">{label}</div>
                      <div className="text-xs text-gray-500">{desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('describe')}
                  className="flex-1 p-3 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Назад
                </button>
                <button
                  type="button"
                  onClick={searchBenchmarks}
                  className="flex-1 p-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  Найти бенчмарки
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Searching */}
          {step === 'searching' && (
            <div className="text-center py-12">
              <div className="animate-spin text-4xl mb-4">🔍</div>
              <div className="text-lg font-medium">Ищем бенчмарки...</div>
              <div className="text-sm text-gray-500 mt-2 max-w-sm mx-auto">
                {context.description.slice(0, 100)}...
              </div>
            </div>
          )}

          {/* Step 4: Results */}
          {step === 'results' && benchmarks && (
            <div>
              <div className="mb-4">
                <h3 className="font-medium">Найденные бенчмарки</h3>
                <p className="text-sm text-gray-500">
                  {searchSource === 'ai-search' && 'На основе актуальных данных из открытых источников'}
                  {searchSource === 'static' && 'На основе средних значений по индустрии'}
                  {searchSource === 'static-fallback' && 'Примерные значения (нет доступа к поиску)'}
                </p>
                {benchmarks.sources && (
                  <p className="text-xs text-gray-400 mt-1">
                    Источники: {benchmarks.sources.join(', ')}
                  </p>
                )}
              </div>

              <div className="space-y-2 mb-6">
                {(['cpc', 'ctr', 'c1', 'c2', 'apCount'] as const).map((key) => {
                  const value = benchmarks[key];
                  if (value === undefined) return null;

                  return (
                    <label
                      key={key}
                      className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedFields.has(key as keyof Drivers) ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={selectedFields.has(key as keyof Drivers)}
                          onChange={() => toggleField(key as keyof Drivers)}
                          className="w-4 h-4"
                        />
                        <div>
                          <div className="font-medium">{DRIVER_LABELS[key as keyof Drivers]}</div>
                          <div className="text-xs text-gray-500">{driverUnits[key as keyof Drivers]}</div>
                        </div>
                      </div>
                      <div className="font-mono font-bold text-lg">
                        {formatBenchmarkValue(key, value)}
                      </div>
                    </label>
                  );
                })}
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('details')}
                  className="flex-1 p-3 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Изменить параметры
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  disabled={selectedFields.size === 0}
                  className="flex-1 p-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
                >
                  Применить ({selectedFields.size})
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
