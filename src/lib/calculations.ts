import { Drivers, Metrics, CrossChecks, Scenario, Deviation, LOWER_IS_BETTER, Currency, CURRENCIES } from '@/types/unit-economics';
import { v4 as uuidv4 } from 'uuid';

// Расчёт всех метрик из драйверов
export function calculateMetrics(drivers: Drivers): Metrics {
  const { ua, cpc, ctr, c1, c2, avgCheck, cogs, apCount, fixedCosts } = drivers;

  // Воронка
  const visits = ua * ctr;
  const leads = visits * c1;
  const customers = leads * c2;
  const throughCR = c1 * c2;

  // Стоимость и маржа
  const cpa = cpc / c1 / c2;
  const margin = avgCheck - cogs;
  const marginPerYear = margin * apCount;

  // Окупаемость и LTV
  const paybackSales = cpa / margin;
  const ltv = marginPerYear - cpa;

  // P&L
  const channelRevenue = ltv * customers;
  const profit = channelRevenue - fixedCosts;
  const breakEvenCustomers = fixedCosts / ltv;

  return {
    visits,
    leads,
    customers,
    throughCR,
    cpa,
    margin,
    marginPerYear,
    paybackSales,
    ltv,
    channelRevenue,
    profit,
    breakEvenCustomers,
  };
}

// Кросс-чеки для верификации
export function calculateCrossChecks(drivers: Drivers, metrics: Metrics): CrossChecks {
  const { ua, cpc, ctr, c1, c2 } = drivers;

  // Альтернативный расчёт CPA
  // CPA = Total Ad Spend / Customers = (Clicks × CPC) / Customers = (UA × CTR × CPC) / Customers
  const cpaAlternative = metrics.customers > 0
    ? (ua * ctr * cpc) / metrics.customers
    : 0;
  const cpaMatch = Math.abs(metrics.cpa - cpaAlternative) < 0.01;

  // Альтернативный расчёт клиентов (сквозной)
  const customersAlternative = ua * ctr * c1 * c2;
  const customersMatch = Math.abs(metrics.customers - customersAlternative) < 0.01;

  // Revenue check
  const revenueFromCustomers = metrics.customers * drivers.avgCheck * drivers.apCount;

  return {
    cpaAlternative,
    cpaMatch,
    revenueFromCustomers,
    customersAlternative,
    customersMatch,
  };
}

// Создать сценарий
export function createScenario(
  name: string,
  drivers: Drivers,
  isBase: boolean = false,
  parentId?: string
): Scenario {
  const metrics = calculateMetrics(drivers);
  const crossChecks = calculateCrossChecks(drivers, metrics);

  return {
    id: uuidv4(),
    name,
    drivers,
    metrics,
    crossChecks,
    isBase,
    parentId,
  };
}

// Базовые драйверы по умолчанию (в EUR, типичный B2C e-commerce EU)
export function getDefaultDrivers(): Drivers {
  return {
    ua: 50000,        // 50k охват (impressions)
    cpc: 0.8,         // €0.80 за клик (EU e-commerce)
    ctr: 0.035,       // 3.5% CTR
    c1: 0.06,         // 6% клик→лид
    c2: 0.03,         // 3% лид→продажа
    avgCheck: 65,     // €65 средний чек
    cogs: 30,         // €30 себестоимость
    apCount: 4,       // 4 покупки в год
    fixedCosts: 30000, // €30k/год постоянных затрат
  };
}

// Рассчитать отклонение сценария от базы
export function calculateDeviation(scenario: Scenario, base: Scenario): Deviation {
  const driverChanges: Deviation['driverChanges'] = {};
  const metricChanges: Deviation['metricChanges'] = {};

  // Анализ изменений драйверов
  (Object.keys(scenario.drivers) as (keyof Drivers)[]).forEach((key) => {
    const value = scenario.drivers[key];
    const baseValue = base.drivers[key];
    const delta = value - baseValue;
    const deltaPct = baseValue !== 0 ? (delta / baseValue) * 100 : 0;

    if (Math.abs(delta) > 0.0001) {
      // Определяем, улучшает ли изменение итоговые метрики
      // Это упрощённая логика — в реальности зависит от контекста
      const improves = determineIfDriverChangeImproves(key, delta, scenario, base);

      driverChanges[key] = { value, delta, deltaPct, improves };
    }
  });

  // Анализ изменений метрик
  (Object.keys(scenario.metrics) as (keyof Metrics)[]).forEach((key) => {
    const value = scenario.metrics[key];
    const baseValue = base.metrics[key];
    const delta = value - baseValue;
    const deltaPct = baseValue !== 0 ? (delta / baseValue) * 100 : 0;

    // Для метрик "меньше = лучше" инвертируем логику
    const lowerIsBetter = LOWER_IS_BETTER.includes(key);
    const improved = lowerIsBetter ? delta < 0 : delta > 0;

    metricChanges[key] = { value, delta, deltaPct, improved };
  });

  return { driverChanges, metricChanges };
}

// Определить, улучшает ли изменение драйвера итоговые метрики
function determineIfDriverChangeImproves(
  driverKey: keyof Drivers,
  delta: number,
  scenario: Scenario,
  base: Scenario
): boolean {
  // Главные критерии: LTV и Profit
  const ltvImproved = scenario.metrics.ltv > base.metrics.ltv;
  const profitImproved = scenario.metrics.profit > base.metrics.profit;

  // Если оба улучшились — точно хорошо
  if (ltvImproved && profitImproved) return true;

  // Если оба ухудшились — точно плохо
  if (!ltvImproved && !profitImproved) return false;

  // Смешанный случай — смотрим на конкретный драйвер
  // Для CPC, COGS, fixedCosts — снижение обычно хорошо
  if (['cpc', 'cogs', 'fixedCosts'].includes(driverKey)) {
    return delta < 0;
  }

  // Для конверсий и APCount — рост обычно хорош
  if (['ctr', 'c1', 'c2', 'apCount'].includes(driverKey)) {
    return delta > 0;
  }

  // Для UA и avgCheck — зависит от контекста, смотрим на profit
  return profitImproved;
}

// Форматирование чисел
export function formatValue(
  value: number,
  format: 'number' | 'currency' | 'percent',
  currency: Currency = 'EUR'
): string {
  if (!isFinite(value)) return '—';

  const currencyInfo = CURRENCIES[currency];

  switch (format) {
    case 'currency':
      return new Intl.NumberFormat(currencyInfo.locale, {
        style: 'currency',
        currency: currency,
        maximumFractionDigits: 0,
      }).format(value);
    case 'percent':
      return `${(value * 100).toFixed(2)}%`;
    case 'number':
    default:
      return new Intl.NumberFormat('ru-RU', {
        maximumFractionDigits: 2,
      }).format(value);
  }
}

// Расчёт плеча (чувствительности) каждого драйвера
// Показывает, на сколько % изменится Profit при изменении драйвера на 10%
export interface DriverLeverage {
  key: keyof Drivers;
  profitElasticity: number; // % изменения Profit на 10% изменения драйвера
  ltvElasticity: number;    // % изменения LTV на 10% изменения драйвера
  direction: 'increase' | 'decrease'; // в какую сторону двигать для улучшения
  priority: 'high' | 'medium' | 'low';
}

export function calculateLeverage(drivers: Drivers): DriverLeverage[] {
  const baseMetrics = calculateMetrics(drivers);
  const leverages: DriverLeverage[] = [];

  const driverKeys: (keyof Drivers)[] = ['ua', 'cpc', 'ctr', 'c1', 'c2', 'avgCheck', 'cogs', 'apCount', 'fixedCosts'];

  for (const key of driverKeys) {
    // Изменяем драйвер на +10%
    const increasedDrivers = { ...drivers, [key]: drivers[key] * 1.1 };
    const increasedMetrics = calculateMetrics(increasedDrivers);

    // Изменяем драйвер на -10%
    const decreasedDrivers = { ...drivers, [key]: drivers[key] * 0.9 };
    const decreasedMetrics = calculateMetrics(decreasedDrivers);

    // Считаем эластичность (% изменения Profit / 10%)
    const profitChangeUp = baseMetrics.profit !== 0
      ? ((increasedMetrics.profit - baseMetrics.profit) / Math.abs(baseMetrics.profit)) * 100
      : 0;
    const profitChangeDown = baseMetrics.profit !== 0
      ? ((decreasedMetrics.profit - baseMetrics.profit) / Math.abs(baseMetrics.profit)) * 100
      : 0;

    const ltvChangeUp = baseMetrics.ltv !== 0
      ? ((increasedMetrics.ltv - baseMetrics.ltv) / Math.abs(baseMetrics.ltv)) * 100
      : 0;
    const ltvChangeDown = baseMetrics.ltv !== 0
      ? ((decreasedMetrics.ltv - baseMetrics.ltv) / Math.abs(baseMetrics.ltv)) * 100
      : 0;

    // Определяем направление для улучшения
    const increaseIsBetter = profitChangeUp > profitChangeDown;
    const direction = increaseIsBetter ? 'increase' : 'decrease';

    const profitElasticity = increaseIsBetter ? profitChangeUp : -profitChangeDown;
    const ltvElasticity = increaseIsBetter ? ltvChangeUp : -ltvChangeDown;

    // Приоритет на основе абсолютной величины эластичности
    const absElasticity = Math.abs(profitElasticity);
    let priority: 'high' | 'medium' | 'low';
    if (absElasticity > 20) priority = 'high';
    else if (absElasticity > 5) priority = 'medium';
    else priority = 'low';

    leverages.push({
      key,
      profitElasticity: Math.round(profitElasticity * 10) / 10,
      ltvElasticity: Math.round(ltvElasticity * 10) / 10,
      direction,
      priority,
    });
  }

  // Сортируем по абсолютному влиянию на Profit
  leverages.sort((a, b) => Math.abs(b.profitElasticity) - Math.abs(a.profitElasticity));

  return leverages;
}

// Форматирование дельты
export function formatDelta(
  delta: number,
  format: 'number' | 'currency' | 'percent',
  currency: Currency = 'EUR'
): string {
  const prefix = delta > 0 ? '+' : '';
  return prefix + formatValue(delta, format, currency);
}
