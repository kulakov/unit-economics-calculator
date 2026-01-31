'use client';

import { useCallback, useState } from 'react';
import { ParseResult, parseExcelFile } from '@/lib/excel-parser';

interface ExcelUploaderProps {
  onParsed: (result: ParseResult) => void;
}

export function ExcelUploader({ onParsed }: ExcelUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parseExcel = useCallback((file: File) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result as ArrayBuffer;
        const result = parseExcelFile(data);

        // Даже если ничего не заматчилось, показываем UI с возможностью выбрать вручную
        setError(null);
        onParsed(result);
      } catch (err) {
        setError(`Ошибка чтения файла: ${err instanceof Error ? err.message : 'Unknown error'}`);
      }
    };

    reader.readAsArrayBuffer(file);
  }, [onParsed]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls'))) {
      parseExcel(file);
    } else {
      setError('Пожалуйста, загрузите файл Excel (.xlsx или .xls)');
    }
  }, [parseExcel]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      parseExcel(file);
    }
  }, [parseExcel]);

  return (
    <div className="flex-1">
      <div
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors h-full flex flex-col justify-center ${
          isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
        }`}
      >
        <div className="text-gray-500 mb-2">
          📊 Перетащите Excel файл сюда или
        </div>
        <label className="cursor-pointer">
          <span className="text-blue-500 hover:text-blue-600 underline">выберите файл</span>
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileSelect}
            className="hidden"
          />
        </label>
        <div className="text-xs text-gray-400 mt-2">
          Найдём что сможем, остальное уточним у вас
        </div>
      </div>

      {error && (
        <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
          {error}
        </div>
      )}
    </div>
  );
}
