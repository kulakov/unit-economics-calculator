'use client';

import { useState } from 'react';
import { Drivers, DRIVER_LABELS, DRIVER_FORMATS } from '@/types/unit-economics';
import { ParseResult, FoundValue, DriverMapping } from '@/lib/excel-parser';
import { formatValue } from '@/lib/calculations';

interface MappingConfirmationProps {
  parseResult: ParseResult;
  onConfirm: (drivers: Partial<Drivers>) => void;
  onCancel: () => void;
}

export function MappingConfirmation({ parseResult, onConfirm, onCancel }: MappingConfirmationProps) {
  const { mappings, unmatchedValues } = parseResult;

  // Состояние для каждого драйвера: выбранное значение или null
  const [selectedValues, setSelectedValues] = useState<Record<keyof Drivers, number | null>>(() => {
    const initial: Partial<Record<keyof Drivers, number | null>> = {};
    mappings.forEach((m) => {
      initial[m.driver] = m.found?.value ?? null;
    });
    return initial as Record<keyof Drivers, number | null>;
  });

  // Какие драйверы в режиме выбора из списка
  const [selectingFrom, setSelectingFrom] = useState<keyof Drivers | null>(null);

  // Ручной ввод
  const [manualInput, setManualInput] = useState<Record<keyof Drivers, string>>(() => {
    const initial: Partial<Record<keyof Drivers, string>> = {};
    mappings.forEach((m) => {
      initial[m.driver] = '';
    });
    return initial as Record<keyof Drivers, string>;
  });

  const handleConfirm = () => {
    const confirmedDrivers: Partial<Drivers> = {};
    for (const [key, value] of Object.entries(selectedValues)) {
      if (value !== null) {
        confirmedDrivers[key as keyof Drivers] = value;
      }
    }
    onConfirm(confirmedDrivers);
  };

  const selectValue = (driver: keyof Drivers, value: FoundValue) => {
    setSelectedValues((prev) => ({ ...prev, [driver]: value.value }));
    setSelectingFrom(null);
  };

  const handleManualInputChange = (driver: keyof Drivers, input: string) => {
    setManualInput((prev) => ({ ...prev, [driver]: input }));
  };

  const applyManualInput = (driver: keyof Drivers) => {
    const input = manualInput[driver];
    const num = parseFloat(input);
    if (!isNaN(num) && input.trim() !== '') {
      setSelectedValues((prev) => ({ ...prev, [driver]: num }));
    }
  };

  const clearValue = (driver: keyof Drivers) => {
    setSelectedValues((prev) => ({ ...prev, [driver]: null }));
    setManualInput((prev) => ({ ...prev, [driver]: '' }));
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.7) return 'text-green-600 bg-green-100';
    if (confidence >= 0.4) return 'text-yellow-600 bg-yellow-100';
    if (confidence > 0) return 'text-orange-600 bg-orange-100';
    return 'text-gray-500 bg-gray-100';
  };

  const foundCount = mappings.filter((m) => m.found !== null).length;
  const totalCount = mappings.length;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-auto">
        {/* Header */}
        <div className="p-6 border-b sticky top-0 bg-white z-10">
          <h2 className="text-xl font-bold">Импорт из Excel</h2>
          <p className="text-gray-500 text-sm mt-1">
            Найдено {foundCount} из {totalCount} параметров. Проверьте и дополните.
          </p>
        </div>

        <div className="p-6 space-y-3">
          {mappings.map((mapping) => (
            <MappingRow
              key={mapping.driver}
              mapping={mapping}
              selectedValue={selectedValues[mapping.driver]}
              manualInput={manualInput[mapping.driver]}
              isSelectingFrom={selectingFrom === mapping.driver}
              unmatchedValues={unmatchedValues}
              onSelect={(v) => selectValue(mapping.driver, v)}
              onManualInputChange={(v) => handleManualInputChange(mapping.driver, v)}
              onApplyManualInput={() => applyManualInput(mapping.driver)}
              onClear={() => clearValue(mapping.driver)}
              onStartSelect={() => setSelectingFrom(mapping.driver)}
              onCancelSelect={() => setSelectingFrom(null)}
              getConfidenceColor={getConfidenceColor}
            />
          ))}
        </div>

        {/* Footer */}
        <div className="p-6 border-t sticky bottom-0 bg-white flex justify-between items-center">
          <div className="text-sm text-gray-500">
            Выбрано: {Object.values(selectedValues).filter((v) => v !== null).length} из {totalCount}
          </div>
          <div className="flex gap-3">
            <button
              onClick={onCancel}
              className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
            >
              Отмена
            </button>
            <button
              onClick={handleConfirm}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              Импортировать
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Отдельный компонент для строки маппинга
function MappingRow({
  mapping,
  selectedValue,
  manualInput,
  isSelectingFrom,
  unmatchedValues,
  onSelect,
  onManualInputChange,
  onApplyManualInput,
  onClear,
  onStartSelect,
  onCancelSelect,
  getConfidenceColor,
}: {
  mapping: DriverMapping;
  selectedValue: number | null;
  manualInput: string;
  isSelectingFrom: boolean;
  unmatchedValues: FoundValue[];
  onSelect: (v: FoundValue) => void;
  onManualInputChange: (v: string) => void;
  onApplyManualInput: () => void;
  onClear: () => void;
  onStartSelect: () => void;
  onCancelSelect: () => void;
  getConfidenceColor: (c: number) => string;
}) {
  const hasValue = selectedValue !== null;
  const wasFound = mapping.found !== null;

  return (
    <div
      className={`p-4 rounded-lg border ${
        hasValue
          ? wasFound && mapping.confidence >= 0.7
            ? 'bg-green-50 border-green-200'
            : 'bg-yellow-50 border-yellow-200'
          : 'bg-gray-50 border-gray-200'
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        {/* Left: Driver info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-medium">{mapping.label}</span>
            {wasFound && (
              <span className={`text-xs px-2 py-0.5 rounded ${getConfidenceColor(mapping.confidence)}`}>
                {Math.round(mapping.confidence * 100)}%
              </span>
            )}
            {!wasFound && (
              <span className="text-xs px-2 py-0.5 rounded bg-gray-200 text-gray-600">
                не найдено
              </span>
            )}
          </div>

          {/* Context from Excel */}
          {mapping.found && (
            <div className="text-xs text-gray-500 mb-2 truncate">
              📍 {mapping.found.context || 'Без контекста'}
              <span className="text-gray-400 ml-1">({mapping.found.sheet}, {mapping.found.cell})</span>
            </div>
          )}
        </div>

        {/* Right: Value input */}
        <div className="flex items-center gap-2">
          {hasValue ? (
            <>
              <div className="text-right">
                <div className="font-mono font-medium">
                  {formatValue(selectedValue, DRIVER_FORMATS[mapping.driver])}
                </div>
                <div className="text-xs text-gray-400">
                  raw: {selectedValue}
                </div>
              </div>
              <button
                onClick={onClear}
                className="p-1 text-gray-400 hover:text-red-500"
                title="Очистить"
              >
                ✕
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <input
                type="number"
                placeholder="Ввести..."
                value={manualInput}
                onChange={(e) => onManualInputChange(e.target.value)}
                onBlur={onApplyManualInput}
                onKeyDown={(e) => e.key === 'Enter' && onApplyManualInput()}
                className="w-24 px-2 py-1 border rounded text-sm font-mono"
                step={DRIVER_FORMATS[mapping.driver] === 'percent' ? 0.001 : 1}
              />
              <button
                onClick={onStartSelect}
                className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
              >
                Выбрать из файла
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Alternatives */}
      {mapping.alternatives.length > 0 && !isSelectingFrom && hasValue && (
        <div className="mt-2 pt-2 border-t border-gray-200">
          <div className="text-xs text-gray-500 mb-1">Альтернативы:</div>
          <div className="flex flex-wrap gap-1">
            {mapping.alternatives.slice(0, 3).map((alt, i) => (
              <button
                key={i}
                onClick={() => onSelect(alt)}
                className="text-xs px-2 py-0.5 bg-gray-100 hover:bg-gray-200 rounded"
              >
                {alt.value} ({alt.context.slice(0, 20)}...)
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Value selector dropdown */}
      {isSelectingFrom && (
        <div className="mt-3 p-3 bg-white border rounded-lg shadow-lg">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium">Выберите значение из файла:</span>
            <button onClick={onCancelSelect} className="text-gray-400 hover:text-gray-600">✕</button>
          </div>
          <div className="max-h-48 overflow-auto space-y-1">
            {unmatchedValues.length === 0 ? (
              <div className="text-sm text-gray-500">Нет доступных значений</div>
            ) : (
              unmatchedValues.map((val, i) => (
                <button
                  key={i}
                  onClick={() => onSelect(val)}
                  className="w-full text-left p-2 hover:bg-blue-50 rounded flex justify-between items-center"
                >
                  <span className="font-mono">{val.value}</span>
                  <span className="text-xs text-gray-500 truncate ml-2 max-w-xs">
                    {val.context || `${val.sheet}:${val.cell}`}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Re-export for backwards compatibility
export type { DriverMapping as MappingProposal };
