import * as XLSX from 'xlsx';
import { Drivers, DRIVER_LABELS } from '@/types/unit-economics';

// Найденное числовое значение с контекстом
export interface FoundValue {
  value: number;
  context: string;      // Текст из соседних ячеек
  sheet: string;
  cell: string;
  row: number;
  col: number;
}

// Результат маппинга одного драйвера
export interface DriverMapping {
  driver: keyof Drivers;
  label: string;
  found: FoundValue | null;
  confidence: number;        // 0-1, насколько уверены в маппинге
  needsConfirmation: boolean;
  alternatives: FoundValue[]; // Другие возможные значения
}

// Полный результат парсинга
export interface ParseResult {
  mappings: DriverMapping[];
  unmatchedValues: FoundValue[]; // Числа, которые не удалось заматчить
  allValues: FoundValue[];       // Все найденные числа
}

// Расширенные ключевые слова для распознавания
const DRIVER_KEYWORDS: Record<keyof Drivers, string[]> = {
  ua: ['ua', 'емкость', 'capacity', 'трафик', 'traffic', 'охват', 'reach', 'visitors', 'визиты', 'посетители', 'users', 'пользователи', 'mau', 'dau'],
  cpc: ['cpc', 'стоимость клика', 'cost per click', 'цена клика', 'click cost'],
  ctr: ['ctr', 'click through', 'кликабельность', 'click rate'],
  c1: ['c1', 'cr1', 'конверсия в лид', 'регистрация', 'signup', 'registration', 'клик в лид', 'conversion to lead'],
  c2: ['c2', 'cr2', 'конверсия в продажу', 'в клиент', 'конверсия лид', 'conversion to sale', 'purchase rate', 'оплата'],
  avgCheck: ['avp', 'средний чек', 'average check', 'average price', 'arpu', 'arpc', 'arppu', 'mrr', 'price', 'цена', 'тариф', 'стоимость подписки', 'subscription'],
  cogs: ['cogs', 'себестоимость', 'cost of goods', 'затраты на товар', 'средние затраты', 'variable cost', 'переменные', 'cost per', 'стоимость на'],
  apCount: ['apcount', 'кол-во платежей', 'количество платежей', 'частота', 'frequency', 'повторные', 'retention', 'lifetime', 'months', 'месяцев'],
  fixedCosts: ['постоянные', 'fixed', 'фикс', 'накладные', 'overhead', 'opex', 'операционные'],
};

// Извлечь контекст (текст из соседних ячеек)
function getContext(sheet: XLSX.WorkSheet, row: number, col: number): string {
  const contexts: string[] = [];

  // Проверяем ячейки слева, сверху, и по диагонали
  const positions = [
    [row, col - 1],     // слева
    [row, col - 2],     // 2 слева
    [row - 1, col],     // сверху
    [row - 1, col - 1], // диагональ
    [row, col + 1],     // справа (для заголовков)
    [row + 1, col],     // снизу
  ];

  for (const [r, c] of positions) {
    if (r < 1 || c < 1) continue;
    const cellAddress = XLSX.utils.encode_cell({ r: r - 1, c: c - 1 });
    const cell = sheet[cellAddress];
    if (cell && typeof cell.v === 'string' && cell.v.trim()) {
      contexts.push(cell.v.trim());
    }
  }

  return contexts.join(' | ');
}

// Найти все числовые значения в файле
function findAllValues(workbook: XLSX.WorkBook): FoundValue[] {
  const values: FoundValue[] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1');

    for (let row = range.s.r; row <= range.e.r; row++) {
      for (let col = range.s.c; col <= range.e.c; col++) {
        const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
        const cell = sheet[cellAddress];

        if (cell && cell.t === 'n' && typeof cell.v === 'number') {
          const context = getContext(sheet, row + 1, col + 1);
          values.push({
            value: cell.v,
            context,
            sheet: sheetName,
            cell: cellAddress,
            row: row + 1,
            col: col + 1,
          });
        }
      }
    }
  }

  return values;
}

// Оценить совпадение контекста с ключевыми словами
function matchScore(context: string, keywords: string[]): number {
  const normalizedContext = context.toLowerCase();
  let maxScore = 0;

  for (const keyword of keywords) {
    if (normalizedContext.includes(keyword)) {
      // Чем длиннее ключевое слово, тем выше уверенность
      const score = 0.5 + (keyword.length / normalizedContext.length) * 0.5;
      maxScore = Math.max(maxScore, Math.min(score, 0.95));
    }
  }

  return maxScore;
}

// Определить, похоже ли значение на процент
function looksLikePercent(value: number, context: string): boolean {
  const ctx = context.toLowerCase();
  if (ctx.includes('%') || ctx.includes('процент') || ctx.includes('конверсия') || ctx.includes('ctr') || ctx.includes('cr')) {
    return true;
  }
  // Значения 0-1 или 0-100 могут быть процентами
  return (value > 0 && value <= 1) || (value > 1 && value <= 100);
}

// Нормализовать процентное значение к доле (0-1)
function normalizePercent(value: number): { value: number; wasPercent: boolean } {
  if (value > 1 && value <= 100) {
    return { value: value / 100, wasPercent: true };
  }
  return { value, wasPercent: false };
}

// Основная функция парсинга
export function parseExcelFile(file: ArrayBuffer): ParseResult {
  const workbook = XLSX.read(file, { type: 'array' });
  const allValues = findAllValues(workbook);

  const mappings: DriverMapping[] = [];
  const usedValues = new Set<string>(); // cell addresses

  // Для каждого драйвера ищем лучшее совпадение
  for (const [driver, keywords] of Object.entries(DRIVER_KEYWORDS)) {
    const driverKey = driver as keyof Drivers;
    let bestMatch: FoundValue | null = null;
    let bestScore = 0;
    const alternatives: FoundValue[] = [];

    for (const foundValue of allValues) {
      if (usedValues.has(`${foundValue.sheet}:${foundValue.cell}`)) continue;

      const score = matchScore(foundValue.context, keywords);

      if (score > 0) {
        if (score > bestScore) {
          if (bestMatch) {
            alternatives.push(bestMatch);
          }
          bestMatch = foundValue;
          bestScore = score;
        } else {
          alternatives.push(foundValue);
        }
      }
    }

    // Нормализуем проценты для соответствующих полей
    let finalValue = bestMatch?.value ?? null;
    const isPercentField = ['ctr', 'c1', 'c2'].includes(driverKey);

    if (bestMatch && isPercentField && looksLikePercent(bestMatch.value, bestMatch.context)) {
      const normalized = normalizePercent(bestMatch.value);
      finalValue = normalized.value;
    }

    if (bestMatch) {
      usedValues.add(`${bestMatch.sheet}:${bestMatch.cell}`);
    }

    mappings.push({
      driver: driverKey,
      label: DRIVER_LABELS[driverKey],
      found: bestMatch ? { ...bestMatch, value: finalValue! } : null,
      confidence: bestScore,
      needsConfirmation: bestScore < 0.7 || bestScore === 0,
      alternatives: alternatives.slice(0, 5), // Топ-5 альтернатив
    });
  }

  // Собираем незаматченные значения
  const unmatchedValues = allValues.filter(
    v => !usedValues.has(`${v.sheet}:${v.cell}`)
  );

  return {
    mappings,
    unmatchedValues,
    allValues,
  };
}
