'use client';

import { Scenario, Deviation, Drivers, Metrics, DRIVER_LABELS, DRIVER_LABELS_FULL, METRIC_LABELS, DRIVER_FORMATS, METRIC_FORMATS, KEY_METRICS, DRIVER_HINTS, Currency, getDriverUnits, getMetricUnits, METRIC_DEPENDENCIES } from '@/types/unit-economics';
import { formatValue, formatDelta, calculateLeverage, DriverLeverage } from '@/lib/calculations';
import { useMemo } from 'react';

interface ScenarioRowProps {
  scenario: Scenario;
  deviation?: Deviation;
  currency: Currency;
  onDriverChange: (key: keyof Drivers, value: number) => void;
  onNameChange: (name: string) => void;
  onCopy: () => void;
  onDelete?: () => void;
  isEditing: boolean;
  selectedMetric?: keyof Metrics | null;
  onMetricClick?: (key: keyof Metrics) => void;
}

export function ScenarioRow({
  scenario,
  deviation,
  currency,
  onDriverChange,
  onNameChange,
  onCopy,
  onDelete,
  isEditing,
  selectedMetric,
  onMetricClick,
}: ScenarioRowProps) {
  const { drivers, metrics, crossChecks, name, isBase } = scenario;
  const driverUnits = getDriverUnits(currency);
  const metricUnits = getMetricUnits(currency);

  // Считаем плечо только для базового сценария
  const leverages = useMemo(() => {
    if (!isBase) return null;
    return calculateLeverage(drivers);
  }, [isBase, drivers]);

  const getLeverageForDriver = (key: keyof Drivers): DriverLeverage | undefined => {
    return leverages?.find((l) => l.key === key);
  };

  // Проверка, подсвечен ли драйвер
  const isDriverHighlighted = (driverKey: keyof Drivers): boolean => {
    if (!selectedMetric) return false;
    return METRIC_DEPENDENCIES[selectedMetric].drivers.includes(driverKey);
  };

  return (
    <div className={`border rounded-lg p-4 ${isBase ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-white'}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {isBase ? (
            <span className="px-2 py-1 bg-blue-500 text-white text-xs rounded">БАЗА</span>
          ) : (
            <span className="px-2 py-1 bg-gray-200 text-gray-700 text-xs rounded">ГИПОТЕЗА</span>
          )}
          {isEditing ? (
            <input
              type="text"
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              className="font-semibold text-lg border-b border-gray-300 focus:border-blue-500 outline-none bg-transparent"
            />
          ) : (
            <span className="font-semibold text-lg">{name}</span>
          )}
        </div>
        <div className="flex gap-2">
          <button
            onClick={onCopy}
            className="px-3 py-1 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200"
          >
            + Копировать
          </button>
          {onDelete && !isBase && (
            <button
              onClick={onDelete}
              className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200"
            >
              Удалить
            </button>
          )}
        </div>
      </div>

      {/* Drivers Row */}
      <div className="mb-4">
        <div className="text-xs text-gray-500 mb-1 font-medium">ДРАЙВЕРЫ (ручки)</div>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {(Object.keys(drivers) as (keyof Drivers)[]).map((key) => {
            const change = deviation?.driverChanges[key];
            const hasChange = change && Math.abs(change.delta) > 0.0001;
            const leverage = getLeverageForDriver(key);
            const isHighLeverage = leverage?.priority === 'high';
            const isHighlighted = isDriverHighlighted(key);

            let bgColor = 'bg-white border-gray-200';
            if (isHighlighted) {
              bgColor = 'bg-purple-100 border-purple-400 ring-2 ring-purple-300';
            } else if (hasChange) {
              bgColor = change.improves
                ? 'bg-green-100 border-green-300'
                : 'bg-red-100 border-red-300';
            } else if (isBase && isHighLeverage) {
              bgColor = 'bg-amber-50 border-amber-200';
            }

            return (
              <div key={key} className={`p-2 rounded border min-w-[90px] flex-shrink-0 transition-all duration-200 ${bgColor}`} title={`${DRIVER_LABELS_FULL[key]}: ${DRIVER_HINTS[key]}`}>
                <div className="text-xs text-gray-500 flex items-center gap-1 font-medium">
                  {isBase && isHighLeverage && <span className="text-amber-500">⚡</span>}
                  {DRIVER_LABELS[key]}
                </div>
                <div className="text-[10px] text-gray-400 -mt-0.5 mb-0.5">{driverUnits[key]}</div>
                {isEditing ? (
                  <input
                    type="number"
                    value={DRIVER_FORMATS[key] === 'percent' ? (drivers[key] * 100).toFixed(2) : drivers[key]}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value) || 0;
                      onDriverChange(key, DRIVER_FORMATS[key] === 'percent' ? val / 100 : val);
                    }}
                    step={DRIVER_FORMATS[key] === 'percent' ? 0.1 : 1}
                    className="w-full font-mono text-sm border rounded px-1 py-0.5"
                    title={DRIVER_LABELS_FULL[key]}
                  />
                ) : (
                  <div className="font-mono text-sm font-medium">
                    {formatValue(drivers[key], DRIVER_FORMATS[key], currency)}
                  </div>
                )}
                {hasChange && (
                  <div className={`text-xs ${change.improves ? 'text-green-600' : 'text-red-600'}`}>
                    {formatDelta(change.delta, DRIVER_FORMATS[key], currency)}
                  </div>
                )}
                {isBase && leverage && (
                  <div className={`text-[9px] mt-0.5 ${isHighLeverage ? 'text-amber-600 font-medium' : 'text-gray-400'}`}>
                    {leverage.direction === 'increase' ? '↑' : '↓'}{Math.abs(leverage.profitElasticity)}%
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Metrics Row */}
      <div className="mb-4">
        <div className="text-xs text-gray-500 mb-1 font-medium flex items-center gap-2">
          ВЫЧИСЛЯЕМЫЕ
          <span className="text-gray-400 font-normal">(клик → показать формулу и драйверы)</span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {(Object.keys(metrics) as (keyof Metrics)[]).map((key) => {
            const change = deviation?.metricChanges[key];
            const isKey = KEY_METRICS.includes(key);
            const hasChange = change && Math.abs(change.delta) > 0.0001;
            const isSelected = selectedMetric === key;

            let bgColor = 'bg-gray-50 border-gray-200';
            if (isSelected) {
              bgColor = 'bg-purple-200 border-purple-500 ring-2 ring-purple-400';
            } else if (hasChange) {
              bgColor = change.improved
                ? 'bg-green-100 border-green-300'
                : 'bg-red-100 border-red-300';
            }
            if (isKey && !isSelected) {
              bgColor = hasChange
                ? change.improved
                  ? 'bg-green-200 border-green-400'
                  : 'bg-red-200 border-red-400'
                : 'bg-blue-50 border-blue-200';
            }

            return (
              <div
                key={key}
                className={`p-2 rounded border min-w-[100px] flex-shrink-0 cursor-pointer hover:shadow-md transition-all duration-200 ${bgColor}`}
                title={`${METRIC_LABELS[key]} — нажми для подсветки драйверов`}
                onClick={() => onMetricClick?.(key)}
              >
                <div className="text-xs text-gray-500 flex items-center gap-1">
                  {isKey && <span className="text-yellow-500">★</span>}
                  {METRIC_LABELS[key]}
                </div>
                <div className="text-[10px] text-gray-400 -mt-0.5 mb-0.5">{metricUnits[key]}</div>
                <div className={`font-mono text-sm ${isKey ? 'font-bold' : 'font-medium'}`}>
                  {formatValue(metrics[key], METRIC_FORMATS[key], currency)}
                </div>
                {isSelected && (
                  <div className="text-xs text-purple-700 font-mono mt-1 bg-purple-50 px-1 rounded">
                    = {METRIC_DEPENDENCIES[key].formula}
                  </div>
                )}
                {hasChange && !isSelected && (
                  <div className={`text-xs ${change.improved ? 'text-green-600' : 'text-red-600'}`}>
                    {formatDelta(change.delta, METRIC_FORMATS[key], currency)}
                    <span className="ml-1">({change.deltaPct > 0 ? '+' : ''}{change.deltaPct.toFixed(1)}%)</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Cross-checks */}
      <div className="text-xs text-gray-400 flex gap-4">
        <span className={crossChecks.cpaMatch ? 'text-green-500' : 'text-red-500'}>
          CPA check: {crossChecks.cpaMatch ? '✓' : '✗'}
        </span>
        <span className={crossChecks.customersMatch ? 'text-green-500' : 'text-red-500'}>
          Customers check: {crossChecks.customersMatch ? '✓' : '✗'}
        </span>
        <span>
          Revenue (alt): {formatValue(crossChecks.revenueFromCustomers, 'currency', currency)}
        </span>
      </div>
    </div>
  );
}
