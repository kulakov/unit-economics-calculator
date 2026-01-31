'use client';

import { useState, useMemo } from 'react';
import { runAllTests, getTestSummary, TestResult } from '@/lib/formula-tests';
import { getDefaultDrivers } from '@/lib/calculations';
import { Drivers } from '@/types/unit-economics';

const CATEGORY_LABELS: Record<string, string> = {
  crosscheck: 'Кросс-чеки',
  sanity: 'Sanity Checks',
  sensitivity: 'Sensitivity Tests',
  extreme: 'Extreme Values',
};

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  crosscheck: 'Одна метрика, два пути расчёта — должны совпасть',
  sanity: 'Проверка границ и логических ограничений',
  sensitivity: 'Изменение драйвера должно пропорционально влиять на метрики',
  extreme: 'Крайние значения не должны ломать модель',
};

export default function TestsPage() {
  const [drivers, setDrivers] = useState<Drivers>(getDefaultDrivers);

  const results = useMemo(() => runAllTests(drivers), [drivers]);
  const summary = useMemo(() => getTestSummary(results), [results]);

  const groupedResults = useMemo(() => {
    const groups: Record<string, TestResult[]> = {};
    for (const r of results) {
      if (!groups[r.category]) groups[r.category] = [];
      groups[r.category].push(r);
    }
    return groups;
  }, [results]);

  const handleDriverChange = (key: keyof Drivers, value: number) => {
    setDrivers(prev => ({ ...prev, [key]: value }));
  };

  return (
    <main className="min-h-screen bg-gray-100 py-8">
      <div className="max-w-5xl mx-auto p-6 bg-white rounded-lg shadow">
        <h1 className="text-2xl font-bold mb-2">Автотесты формул</h1>
        <p className="text-gray-500 mb-6">Проверка корректности всех расчётов калькулятора</p>

        {/* Summary */}
        <div className={`p-4 rounded-lg mb-6 ${summary.failed === 0 ? 'bg-green-100' : 'bg-red-100'}`}>
          <div className="text-2xl font-bold">
            {summary.failed === 0 ? (
              <span className="text-green-600">✓ Все тесты пройдены</span>
            ) : (
              <span className="text-red-600">✗ {summary.failed} из {summary.total} тестов провалено</span>
            )}
          </div>
          <div className="text-sm text-gray-600 mt-1">
            Пройдено: {summary.passed} / {summary.total}
          </div>
        </div>

        {/* Driver inputs for custom testing */}
        <details className="mb-6">
          <summary className="cursor-pointer text-blue-500 hover:underline">
            Изменить драйверы для тестирования
          </summary>
          <div className="mt-4 grid grid-cols-3 gap-4 p-4 bg-gray-50 rounded">
            {(Object.entries(drivers) as [keyof Drivers, number][]).map(([key, value]) => (
              <div key={key}>
                <label className="text-xs text-gray-500">{key}</label>
                <input
                  type="number"
                  value={value}
                  onChange={(e) => handleDriverChange(key, parseFloat(e.target.value) || 0)}
                  step={key === 'ctr' || key === 'c1' || key === 'c2' ? 0.01 : 1}
                  className="w-full p-2 border rounded text-sm font-mono"
                />
              </div>
            ))}
            <button
              onClick={() => setDrivers(getDefaultDrivers())}
              className="col-span-3 p-2 bg-gray-200 rounded hover:bg-gray-300 text-sm"
            >
              Сбросить к значениям по умолчанию
            </button>
          </div>
        </details>

        {/* Test results by category */}
        {Object.entries(groupedResults).map(([category, tests]) => {
          const categoryPassed = tests.every(t => t.passed);
          return (
            <section key={category} className="mb-6">
              <h2 className={`text-lg font-semibold mb-1 ${categoryPassed ? 'text-green-600' : 'text-red-600'}`}>
                {categoryPassed ? '✓' : '✗'} {CATEGORY_LABELS[category]}
              </h2>
              <p className="text-sm text-gray-500 mb-3">{CATEGORY_DESCRIPTIONS[category]}</p>

              <div className="space-y-2">
                {tests.map((test, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded border ${
                      test.passed
                        ? 'bg-green-50 border-green-200'
                        : 'bg-red-50 border-red-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className={`font-medium ${test.passed ? 'text-green-700' : 'text-red-700'}`}>
                          {test.passed ? '✓' : '✗'} {test.name}
                        </span>
                        <div className="text-xs text-gray-500">{test.description}</div>
                      </div>
                      <div className="text-right font-mono text-sm">
                        <div className="text-gray-500">Ожидалось: {test.expected}</div>
                        <div className={test.passed ? 'text-green-600' : 'text-red-600'}>
                          Получено: {test.actual}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}

        {/* Navigation */}
        <div className="mt-8 text-center space-x-4">
          <a href="/" className="text-blue-500 hover:underline">← Калькулятор</a>
          <span className="text-gray-300">|</span>
          <a href="/formulas" className="text-blue-500 hover:underline">Формулы</a>
        </div>
      </div>
    </main>
  );
}
