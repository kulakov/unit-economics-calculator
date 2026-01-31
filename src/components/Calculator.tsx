'use client';

import { useState, useCallback, useEffect } from 'react';
import { Scenario, Drivers, Currency, convertCurrency, MONETARY_DRIVER_KEYS, Metrics } from '@/types/unit-economics';
import { createScenario, getDefaultDrivers, calculateMetrics, calculateCrossChecks, calculateDeviation } from '@/lib/calculations';
import { ScenarioRow } from './ScenarioRow';
import { ExcelUploader } from './ExcelUploader';
import { MappingConfirmation } from './MappingConfirmation';
import { BenchmarkFinder } from './BenchmarkFinder';
import { CurrencySelector } from './CurrencySelector';
import { ParseResult } from '@/lib/excel-parser';

// Encode state to URL-safe string
function encodeState(scenarios: Scenario[], currency: Currency): string {
  const data = {
    v: 1,
    c: currency,
    s: scenarios.map((s) => ({
      n: s.name,
      b: s.isBase,
      d: s.drivers,
    })),
  };
  return btoa(JSON.stringify(data));
}

// Decode state from URL string
function decodeState(hash: string): { scenarios: Scenario[]; currency: Currency } | null {
  try {
    const data = JSON.parse(atob(hash));
    if (data.v !== 1) return null;

    const scenarios: Scenario[] = data.s.map((s: { n: string; b: boolean; d: Drivers }, i: number) =>
      createScenario(s.n, s.d, s.b || i === 0)
    );

    return { scenarios, currency: data.c || 'EUR' };
  } catch {
    return null;
  }
}

export function Calculator() {
  const [scenarios, setScenarios] = useState<Scenario[]>(() => [
    createScenario('База', getDefaultDrivers(), true),
  ]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [showBenchmarkFinder, setShowBenchmarkFinder] = useState(false);
  const [currency, setCurrency] = useState<Currency>('EUR');
  const [selectedMetric, setSelectedMetric] = useState<keyof Metrics | null>(null);

  // Конвертация всех сценариев при смене валюты
  const handleCurrencyChange = useCallback((newCurrency: Currency) => {
    if (newCurrency === currency) return;

    setScenarios((prev) =>
      prev.map((s) => {
        const newDrivers = { ...s.drivers };
        // Конвертируем только денежные поля
        for (const key of MONETARY_DRIVER_KEYS) {
          newDrivers[key] = convertCurrency(s.drivers[key], currency, newCurrency);
        }
        const newMetrics = calculateMetrics(newDrivers);
        const newCrossChecks = calculateCrossChecks(newDrivers, newMetrics);
        return { ...s, drivers: newDrivers, metrics: newMetrics, crossChecks: newCrossChecks };
      })
    );

    setCurrency(newCurrency);
  }, [currency]);

  const baseScenario = scenarios.find((s) => s.isBase)!;

  const handleDriverChange = useCallback((scenarioId: string, key: keyof Drivers, value: number) => {
    setScenarios((prev) =>
      prev.map((s) => {
        if (s.id !== scenarioId) return s;
        const newDrivers = { ...s.drivers, [key]: value };
        const newMetrics = calculateMetrics(newDrivers);
        const newCrossChecks = calculateCrossChecks(newDrivers, newMetrics);
        return { ...s, drivers: newDrivers, metrics: newMetrics, crossChecks: newCrossChecks };
      })
    );
  }, []);

  const handleNameChange = useCallback((scenarioId: string, name: string) => {
    setScenarios((prev) =>
      prev.map((s) => (s.id === scenarioId ? { ...s, name } : s))
    );
  }, []);

  const handleCopy = useCallback((scenarioId: string) => {
    const source = scenarios.find((s) => s.id === scenarioId);
    if (!source) return;

    const newScenario = createScenario(
      `Копия: ${source.name}`,
      { ...source.drivers },
      false,
      source.id
    );
    setScenarios((prev) => [...prev, newScenario]);
    setEditingId(newScenario.id);
  }, [scenarios]);

  const handleDelete = useCallback((scenarioId: string) => {
    setScenarios((prev) => prev.filter((s) => s.id !== scenarioId));
  }, []);

  const handleExcelParsed = useCallback((result: ParseResult) => {
    setParseResult(result);
  }, []);

  const handleMappingConfirm = useCallback((confirmedDrivers: Partial<Drivers>) => {
    // Создаём новый сценарий из подтверждённых данных
    const fullDrivers: Drivers = {
      ...getDefaultDrivers(),
      ...confirmedDrivers,
    };
    const newScenario = createScenario(
      'Импорт из Excel',
      fullDrivers,
      scenarios.length === 1 && scenarios[0].isBase, // Если только база — заменяем
    );

    if (scenarios.length === 1 && scenarios[0].isBase) {
      setScenarios([newScenario]);
    } else {
      setScenarios((prev) => [...prev, newScenario]);
    }
    setParseResult(null);
    setEditingId(newScenario.id);
  }, [scenarios]);

  const handleMappingCancel = useCallback(() => {
    setParseResult(null);
  }, []);

  const handleApplyBenchmarks = useCallback((benchmarks: Partial<Drivers>) => {
    // Применяем бенчмарки к базовому сценарию
    setScenarios((prev) =>
      prev.map((s) => {
        if (!s.isBase) return s;
        const newDrivers = { ...s.drivers, ...benchmarks };
        const newMetrics = calculateMetrics(newDrivers);
        const newCrossChecks = calculateCrossChecks(newDrivers, newMetrics);
        return { ...s, drivers: newDrivers, metrics: newMetrics, crossChecks: newCrossChecks };
      })
    );
  }, []);

  return (
    <div className="max-w-7xl mx-auto p-4">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Калькулятор юнит-экономики</h1>
        <CurrencySelector value={currency} onChange={handleCurrencyChange} />
      </div>

      {/* Actions */}
      <div className="flex gap-4 mb-6">
        <ExcelUploader onParsed={handleExcelParsed} />
        <button
          type="button"
          onClick={() => setShowBenchmarkFinder(true)}
          className="flex-shrink-0 px-6 py-4 bg-gradient-to-r from-purple-500 to-indigo-500 text-white rounded-lg hover:from-purple-600 hover:to-indigo-600 transition-all shadow-md hover:shadow-lg"
        >
          <div className="text-lg font-medium">🔍 Найти референсы</div>
          <div className="text-xs opacity-80">Бенчмарки по индустрии</div>
        </button>
      </div>

      {/* Mapping Confirmation Modal */}
      {parseResult && (
        <MappingConfirmation
          parseResult={parseResult}
          onConfirm={handleMappingConfirm}
          onCancel={handleMappingCancel}
        />
      )}

      {/* Benchmark Finder Modal */}
      {showBenchmarkFinder && (
        <BenchmarkFinder
          onApplyBenchmarks={handleApplyBenchmarks}
          onClose={() => setShowBenchmarkFinder(false)}
          currency={currency}
        />
      )}

      {/* Scenarios */}
      <div className="space-y-4 mt-6">
        {scenarios.map((scenario) => {
          const deviation = scenario.isBase
            ? undefined
            : calculateDeviation(scenario, baseScenario);

          return (
            <div key={scenario.id}>
              <ScenarioRow
                scenario={scenario}
                deviation={deviation}
                currency={currency}
                onDriverChange={(key, value) => handleDriverChange(scenario.id, key, value)}
                onNameChange={(name) => handleNameChange(scenario.id, name)}
                onCopy={() => handleCopy(scenario.id)}
                onDelete={scenario.isBase ? undefined : () => handleDelete(scenario.id)}
                isEditing={editingId === scenario.id || scenario.isBase}
                selectedMetric={selectedMetric}
                onMetricClick={(key) => setSelectedMetric(prev => prev === key ? null : key)}
              />
              {editingId === scenario.id && !scenario.isBase && (
                <button
                  onClick={() => setEditingId(null)}
                  className="mt-2 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                >
                  Готово
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-8 p-4 bg-gray-50 rounded-lg text-sm">
        <h3 className="font-semibold mb-2">Легенда</h3>
        <div className="flex flex-wrap gap-4">
          <span className="flex items-center gap-1">
            <span className="w-4 h-4 bg-green-100 border border-green-300 rounded"></span>
            Улучшение
          </span>
          <span className="flex items-center gap-1">
            <span className="w-4 h-4 bg-red-100 border border-red-300 rounded"></span>
            Ухудшение
          </span>
          <span className="flex items-center gap-1">
            <span className="text-yellow-500">★</span>
            Ключевые метрики (LTV, Прибыль, Маржа/год)
          </span>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-6 text-center text-sm text-gray-500 space-x-4">
        <a
          href="/formulas"
          className="hover:text-blue-500 hover:underline"
        >
          Формулы
        </a>
        <span>•</span>
        <a
          href="/tests"
          className="hover:text-blue-500 hover:underline"
        >
          Автотесты
        </a>
        <span>•</span>
        <a
          href="/unit-economics-template.csv"
          download
          className="hover:text-blue-500 hover:underline"
        >
          Скачать для Sheets
        </a>
        <span>•</span>
        <a
          href="https://kulakov.github.io/claude-artifacts/"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-blue-500 hover:underline"
        >
          Другие инструменты →
        </a>
      </div>
    </div>
  );
}
