// Драйверы модели (входные параметры, которые можно менять)
export interface Drivers {
  ua: number;           // UA Емкость канала
  cpc: number;          // CPC Стоимость клика
  ctr: number;          // CTR (доля, не процент: 0.034 = 3.4%)
  c1: number;           // C1 конверсия клик→лид
  c2: number;           // C2 конверсия лид→продажа
  avgCheck: number;     // AvP Средний чек
  cogs: number;         // CoGS Себестоимость
  apCount: number;      // Среднее кол-во платежей в год
  fixedCosts: number;   // Постоянные затраты за год
}

// Вычисляемые метрики
export interface Metrics {
  visits: number;           // Визиты = UA × CTR
  leads: number;            // Лиды = Визиты × C1
  customers: number;        // Клиенты = Лиды × C2
  throughCR: number;        // Сквозная CR = C1 × C2
  cpa: number;              // CPA = CPC / C1 / C2
  margin: number;           // Маржа = AvP - CoGS
  marginPerYear: number;    // Маржа/клиент/год = Маржа × APCount
  paybackSales: number;     // На какой продаже окупается = CPA / Маржа
  ltv: number;              // LTV = Маржа/год - CPA
  channelRevenue: number;   // Доход от канала = LTV × Клиенты
  profit: number;           // Прибыль = Доход - Fix
  breakEvenCustomers: number; // BE клиентов = Fix / LTV
}

// Кросс-чеки для верификации расчётов
export interface CrossChecks {
  cpaAlternative: number;      // CPA = (UA × CPC) / Клиенты
  cpaMatch: boolean;
  revenueFromCustomers: number; // Revenue = Клиенты × AvP × APCount
  customersAlternative: number; // Клиенты = UA × CTR × C1 × C2
  customersMatch: boolean;
}

// Сценарий (база или гипотеза)
export interface Scenario {
  id: string;
  name: string;
  drivers: Drivers;
  metrics: Metrics;
  crossChecks: CrossChecks;
  isBase: boolean;
  parentId?: string; // ID сценария, от которого скопировано
}

// Отклонение от базы для каждой метрики
export interface Deviation {
  driverChanges: Partial<Record<keyof Drivers, {
    value: number;
    delta: number;
    deltaPct: number;
    improves: boolean; // улучшает ли итоговые метрики
  }>>;
  metricChanges: Partial<Record<keyof Metrics, {
    value: number;
    delta: number;
    deltaPct: number;
    improved: boolean;
  }>>;
}

// Названия метрик на русском (короткие для карточек)
export const DRIVER_LABELS: Record<keyof Drivers, string> = {
  ua: 'UA',
  cpc: 'CPC',
  ctr: 'CTR',
  c1: 'C1',
  c2: 'C2',
  avgCheck: 'AvP',
  cogs: 'CoGS',
  apCount: 'AP',
  fixedCosts: 'Fix',
};

// Полные названия для тултипов и подсказок
export const DRIVER_LABELS_FULL: Record<keyof Drivers, string> = {
  ua: 'UA Емкость канала',
  cpc: 'CPC Стоимость клика',
  ctr: 'CTR Click-through rate',
  c1: 'C1 (клик→лид)',
  c2: 'C2 (лид→продажа)',
  avgCheck: 'Средний чек (AvP)',
  cogs: 'Себестоимость (CoGS)',
  apCount: 'Платежей в год (AP)',
  fixedCosts: 'Постоянные затраты',
};

export const METRIC_LABELS: Record<keyof Metrics, string> = {
  visits: 'Визиты',
  leads: 'Лиды',
  customers: 'Клиенты',
  throughCR: 'Сквозная CR',
  cpa: 'CPA',
  margin: 'Маржа',
  marginPerYear: 'Маржа/клиент/год',
  paybackSales: 'Окупаемость (продаж)',
  ltv: 'LTV',
  channelRevenue: 'Доход от канала',
  profit: 'Прибыль/год',
  breakEvenCustomers: 'BE клиентов',
};

// Какие метрики "меньше = лучше"
export const LOWER_IS_BETTER: (keyof Metrics)[] = [
  'cpa',
  'paybackSales',
  'breakEvenCustomers',
];

// Ключевые метрики для особого внимания
export const KEY_METRICS: (keyof Metrics)[] = [
  'ltv',
  'profit',
  'marginPerYear',
];

// Форматирование значений
export const DRIVER_FORMATS: Record<keyof Drivers, 'number' | 'currency' | 'percent'> = {
  ua: 'number',
  cpc: 'currency',
  ctr: 'percent',
  c1: 'percent',
  c2: 'percent',
  avgCheck: 'currency',
  cogs: 'currency',
  apCount: 'number',
  fixedCosts: 'currency',
};

export const METRIC_FORMATS: Record<keyof Metrics, 'number' | 'currency' | 'percent'> = {
  visits: 'number',
  leads: 'number',
  customers: 'number',
  throughCR: 'percent',
  cpa: 'currency',
  margin: 'currency',
  marginPerYear: 'currency',
  paybackSales: 'number',
  ltv: 'currency',
  channelRevenue: 'currency',
  profit: 'currency',
  breakEvenCustomers: 'number',
};

// Валюты (должны быть объявлены перед функциями, использующими их)
export type Currency = 'EUR' | 'USD' | 'RUB';

export const CURRENCIES: Record<Currency, { symbol: string; name: string; locale: string; rateToEur: number }> = {
  EUR: { symbol: '€', name: 'Евро', locale: 'de-DE', rateToEur: 1 },
  USD: { symbol: '$', name: 'Доллар', locale: 'en-US', rateToEur: 0.92 },      // 1 USD ≈ 0.92 EUR
  RUB: { symbol: '₽', name: 'Рубль', locale: 'ru-RU', rateToEur: 0.0093 },     // 1 RUB ≈ 0.0093 EUR (~107 RUB/EUR)
};

// Конвертация между валютами
export function convertCurrency(value: number, from: Currency, to: Currency): number {
  if (from === to) return value;
  const valueInEur = value * CURRENCIES[from].rateToEur;
  return valueInEur / CURRENCIES[to].rateToEur;
}

// Список денежных полей в драйверах
export const MONETARY_DRIVER_KEYS: (keyof Drivers)[] = ['cpc', 'avgCheck', 'cogs', 'fixedCosts'];

// Единицы измерения для отображения (с динамической валютой)
export const getDriverUnits = (currency: Currency): Record<keyof Drivers, string> => {
  const sym = CURRENCIES[currency].symbol;
  return {
    ua: 'чел.',
    cpc: sym,
    ctr: '%',
    c1: '%',
    c2: '%',
    avgCheck: sym,
    cogs: sym,
    apCount: 'шт./год',
    fixedCosts: `${sym}/год`,
  };
};

export const getMetricUnits = (currency: Currency): Record<keyof Metrics, string> => {
  const sym = CURRENCIES[currency].symbol;
  return {
    visits: 'чел.',
    leads: 'чел.',
    customers: 'чел.',
    throughCR: '%',
    cpa: sym,
    margin: sym,
    marginPerYear: `${sym}/год`,
    paybackSales: 'покупок',
    ltv: sym,
    channelRevenue: sym,
    profit: `${sym}/год`,
    breakEvenCustomers: 'чел.',
  };
};

// Для обратной совместимости (по умолчанию EUR)
export const DRIVER_UNITS = getDriverUnits('EUR');
export const METRIC_UNITS = getMetricUnits('EUR');

// Подсказки для драйверов
export const DRIVER_HINTS: Record<keyof Drivers, string> = {
  ua: 'Сколько людей потенциально увидят рекламу',
  cpc: 'Сколько платите за один клик',
  ctr: 'Какой % кликает на рекламу',
  c1: 'Какой % посетителей становится лидами',
  c2: 'Какой % лидов покупает',
  avgCheck: 'Средняя сумма одной покупки',
  cogs: 'Себестоимость одной продажи',
  apCount: 'Сколько раз клиент платит за год',
  fixedCosts: 'Аренда, зарплаты, подписки и т.д.',
};

// Контекст для поиска референсов
export interface BenchmarkContext {
  region: 'ru' | 'us' | 'eu' | 'global';
  industry: string;
  businessModel: 'b2b' | 'b2c' | 'b2b2c';
  avgTicket: 'low' | 'medium' | 'high'; // <$50, $50-500, >$500
  channel: 'google' | 'facebook' | 'organic' | 'mixed';
}

export const REGIONS = {
  ru: 'Россия',
  us: 'США',
  eu: 'Европа',
  global: 'Глобально',
};

export const BUSINESS_MODELS = {
  b2b: 'B2B (бизнесу)',
  b2c: 'B2C (потребителям)',
  b2b2c: 'B2B2C (смешанный)',
};

export const CHANNELS = {
  google: 'Google Ads',
  facebook: 'Facebook/Instagram',
  organic: 'Органика/SEO',
  mixed: 'Микс каналов',
};

// Зависимости метрик от драйверов (для подсветки)
export const METRIC_DEPENDENCIES: Record<keyof Metrics, {
  drivers: (keyof Drivers)[];
  formula: string;
}> = {
  visits: { drivers: ['ua', 'ctr'], formula: 'UA × CTR' },
  leads: { drivers: ['ua', 'ctr', 'c1'], formula: 'Визиты × C1' },
  customers: { drivers: ['ua', 'ctr', 'c1', 'c2'], formula: 'Лиды × C2' },
  throughCR: { drivers: ['c1', 'c2'], formula: 'C1 × C2' },
  cpa: { drivers: ['cpc', 'c1', 'c2'], formula: 'CPC ÷ C1 ÷ C2' },
  margin: { drivers: ['avgCheck', 'cogs'], formula: 'AvP - CoGS' },
  marginPerYear: { drivers: ['avgCheck', 'cogs', 'apCount'], formula: 'Маржа × AP' },
  paybackSales: { drivers: ['cpc', 'c1', 'c2', 'avgCheck', 'cogs'], formula: 'CPA ÷ Маржа' },
  ltv: { drivers: ['avgCheck', 'cogs', 'apCount', 'cpc', 'c1', 'c2'], formula: 'Годовая маржа - CPA' },
  channelRevenue: { drivers: ['ua', 'ctr', 'c1', 'c2', 'avgCheck', 'cogs', 'apCount', 'cpc'], formula: 'LTV × Клиенты' },
  profit: { drivers: ['ua', 'ctr', 'c1', 'c2', 'avgCheck', 'cogs', 'apCount', 'cpc', 'fixedCosts'], formula: 'Доход - Fix' },
  breakEvenCustomers: { drivers: ['fixedCosts', 'avgCheck', 'cogs', 'apCount', 'cpc', 'c1', 'c2'], formula: 'Fix ÷ LTV' },
};

