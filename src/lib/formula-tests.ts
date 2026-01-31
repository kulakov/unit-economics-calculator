import { Drivers, Metrics } from '@/types/unit-economics';
import { calculateMetrics, getDefaultDrivers } from './calculations';

export interface TestResult {
  name: string;
  description: string;
  expected: string;
  actual: string;
  passed: boolean;
  category: 'crosscheck' | 'sanity' | 'sensitivity' | 'extreme';
}

// Допустимая погрешность для сравнения чисел
const EPSILON = 0.01;

function approxEqual(a: number, b: number, epsilon = EPSILON): boolean {
  if (!isFinite(a) || !isFinite(b)) return false;
  return Math.abs(a - b) < epsilon || Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b)) < epsilon;
}

// === КРОСС-ЧЕКИ ===

function testCpaCrossCheck(drivers: Drivers, metrics: Metrics): TestResult {
  // CPA путь 1: CPC / C1 / C2
  const cpa1 = drivers.cpc / drivers.c1 / drivers.c2;
  // CPA путь 2: (UA × CTR × CPC) / Клиенты
  const cpa2 = metrics.customers > 0 ? (drivers.ua * drivers.ctr * drivers.cpc) / metrics.customers : 0;

  return {
    name: 'CPA кросс-чек',
    description: 'CPC÷C1÷C2 = (UA×CTR×CPC)÷Клиенты',
    expected: cpa1.toFixed(2),
    actual: cpa2.toFixed(2),
    passed: approxEqual(cpa1, cpa2),
    category: 'crosscheck',
  };
}

function testCustomersCrossCheck(drivers: Drivers, metrics: Metrics): TestResult {
  // Клиенты путь 1: из metrics
  const customers1 = metrics.customers;
  // Клиенты путь 2: UA × CTR × C1 × C2
  const customers2 = drivers.ua * drivers.ctr * drivers.c1 * drivers.c2;

  return {
    name: 'Клиенты кросс-чек',
    description: 'UA×CTR×C1×C2 = Лиды×C2',
    expected: customers1.toFixed(2),
    actual: customers2.toFixed(2),
    passed: approxEqual(customers1, customers2),
    category: 'crosscheck',
  };
}

function testMarginCrossCheck(drivers: Drivers, metrics: Metrics): TestResult {
  // Маржа путь 1: из metrics
  const margin1 = metrics.margin;
  // Маржа путь 2: AvP - CoGS
  const margin2 = drivers.avgCheck - drivers.cogs;

  return {
    name: 'Маржа кросс-чек',
    description: 'AvP - CoGS = Маржа',
    expected: margin1.toFixed(2),
    actual: margin2.toFixed(2),
    passed: approxEqual(margin1, margin2),
    category: 'crosscheck',
  };
}

function testMarginPerYearCrossCheck(drivers: Drivers, metrics: Metrics): TestResult {
  // Годовая маржа путь 1: из metrics
  const marginYear1 = metrics.marginPerYear;
  // Годовая маржа путь 2: Маржа × AP
  const marginYear2 = metrics.margin * drivers.apCount;

  return {
    name: 'Годовая маржа кросс-чек',
    description: 'Маржа × AP = Годовая маржа',
    expected: marginYear1.toFixed(2),
    actual: marginYear2.toFixed(2),
    passed: approxEqual(marginYear1, marginYear2),
    category: 'crosscheck',
  };
}

function testLtvCrossCheck(drivers: Drivers, metrics: Metrics): TestResult {
  // LTV путь 1: из metrics
  const ltv1 = metrics.ltv;
  // LTV путь 2: Годовая маржа - CPA
  const ltv2 = metrics.marginPerYear - metrics.cpa;

  return {
    name: 'LTV кросс-чек',
    description: 'Годовая маржа - CPA = LTV',
    expected: ltv1.toFixed(2),
    actual: ltv2.toFixed(2),
    passed: approxEqual(ltv1, ltv2),
    category: 'crosscheck',
  };
}

function testProfitCrossCheck(drivers: Drivers, metrics: Metrics): TestResult {
  // Прибыль путь 1: из metrics
  const profit1 = metrics.profit;
  // Прибыль путь 2: LTV × Клиенты - Fix
  const profit2 = metrics.ltv * metrics.customers - drivers.fixedCosts;

  return {
    name: 'Прибыль кросс-чек',
    description: 'LTV × Клиенты - Fix = Прибыль',
    expected: profit1.toFixed(2),
    actual: profit2.toFixed(2),
    passed: approxEqual(profit1, profit2),
    category: 'crosscheck',
  };
}

// === SANITY CHECKS ===

function testConversionBounds(drivers: Drivers): TestResult[] {
  const results: TestResult[] = [];

  const conversions = [
    { name: 'CTR', value: drivers.ctr },
    { name: 'C1', value: drivers.c1 },
    { name: 'C2', value: drivers.c2 },
  ];

  for (const conv of conversions) {
    const inBounds = conv.value >= 0 && conv.value <= 1;
    results.push({
      name: `${conv.name} в пределах 0-100%`,
      description: `${conv.name} должен быть между 0 и 1`,
      expected: '0 ≤ x ≤ 1',
      actual: (conv.value * 100).toFixed(2) + '%',
      passed: inBounds,
      category: 'sanity',
    });
  }

  return results;
}

function testPositiveValues(drivers: Drivers, metrics: Metrics): TestResult[] {
  const results: TestResult[] = [];

  const positiveChecks = [
    { name: 'CPC', value: drivers.cpc },
    { name: 'AvP', value: drivers.avgCheck },
    { name: 'CoGS', value: drivers.cogs },
    { name: 'CPA', value: metrics.cpa },
    { name: 'Клиенты', value: metrics.customers },
  ];

  for (const check of positiveChecks) {
    results.push({
      name: `${check.name} ≥ 0`,
      description: `${check.name} не может быть отрицательным`,
      expected: '≥ 0',
      actual: check.value.toFixed(2),
      passed: check.value >= 0,
      category: 'sanity',
    });
  }

  return results;
}

function testMarginLessThanPrice(drivers: Drivers, metrics: Metrics): TestResult {
  return {
    name: 'Маржа < Средний чек',
    description: 'Маржа не может превышать цену',
    expected: `< ${drivers.avgCheck.toFixed(2)}`,
    actual: metrics.margin.toFixed(2),
    passed: metrics.margin <= drivers.avgCheck,
    category: 'sanity',
  };
}

// === SENSITIVITY TESTS ===

function testApSensitivity(drivers: Drivers): TestResult {
  const base = calculateMetrics(drivers);
  const doubled = calculateMetrics({ ...drivers, apCount: drivers.apCount * 2 });

  // Годовая маржа должна удвоиться при удвоении AP
  const expectedMarginYear = base.marginPerYear * 2;
  const actualMarginYear = doubled.marginPerYear;

  return {
    name: 'AP ×2 → Годовая маржа ×2',
    description: 'При удвоении AP годовая маржа должна удвоиться',
    expected: expectedMarginYear.toFixed(2),
    actual: actualMarginYear.toFixed(2),
    passed: approxEqual(expectedMarginYear, actualMarginYear),
    category: 'sensitivity',
  };
}

function testAvgCheckSensitivity(drivers: Drivers): TestResult {
  const base = calculateMetrics(drivers);
  const increased = calculateMetrics({ ...drivers, avgCheck: drivers.avgCheck + 10 });

  // Маржа должна увеличиться на 10
  const expectedMargin = base.margin + 10;
  const actualMargin = increased.margin;

  return {
    name: 'AvP +10 → Маржа +10',
    description: 'При увеличении чека на 10, маржа должна вырасти на 10',
    expected: expectedMargin.toFixed(2),
    actual: actualMargin.toFixed(2),
    passed: approxEqual(expectedMargin, actualMargin),
    category: 'sensitivity',
  };
}

function testCogsSensitivity(drivers: Drivers): TestResult {
  const base = calculateMetrics(drivers);
  const increased = calculateMetrics({ ...drivers, cogs: drivers.cogs + 5 });

  // Маржа должна уменьшиться на 5
  const expectedMargin = base.margin - 5;
  const actualMargin = increased.margin;

  return {
    name: 'CoGS +5 → Маржа -5',
    description: 'При увеличении себестоимости на 5, маржа должна упасть на 5',
    expected: expectedMargin.toFixed(2),
    actual: actualMargin.toFixed(2),
    passed: approxEqual(expectedMargin, actualMargin),
    category: 'sensitivity',
  };
}

// === EXTREME VALUE TESTS ===

function testZeroConversion(): TestResult {
  const drivers = { ...getDefaultDrivers(), c1: 0 };
  const metrics = calculateMetrics(drivers);

  return {
    name: 'C1=0 → Клиенты=0',
    description: 'При нулевой конверсии не должно быть клиентов',
    expected: '0',
    actual: metrics.customers.toFixed(2),
    passed: metrics.customers === 0,
    category: 'extreme',
  };
}

function testZeroAp(): TestResult {
  const drivers = { ...getDefaultDrivers(), apCount: 0 };
  const metrics = calculateMetrics(drivers);

  return {
    name: 'AP=0 → Годовая маржа=0',
    description: 'При нуле покупок годовая маржа должна быть нулём',
    expected: '0',
    actual: metrics.marginPerYear.toFixed(2),
    passed: metrics.marginPerYear === 0,
    category: 'extreme',
  };
}

function testFullConversion(): TestResult {
  const drivers = { ...getDefaultDrivers(), c2: 1 };
  const metrics = calculateMetrics(drivers);

  // Все лиды должны стать клиентами
  const expectedCustomers = metrics.leads;

  return {
    name: 'C2=100% → Клиенты=Лиды',
    description: 'При 100% конверсии все лиды становятся клиентами',
    expected: expectedCustomers.toFixed(2),
    actual: metrics.customers.toFixed(2),
    passed: approxEqual(expectedCustomers, metrics.customers),
    category: 'extreme',
  };
}

function testZeroMargin(): TestResult {
  const drivers = { ...getDefaultDrivers(), cogs: getDefaultDrivers().avgCheck };
  const metrics = calculateMetrics(drivers);

  return {
    name: 'CoGS=AvP → Маржа=0',
    description: 'При себестоимости равной цене маржа нулевая',
    expected: '0',
    actual: metrics.margin.toFixed(2),
    passed: approxEqual(metrics.margin, 0),
    category: 'extreme',
  };
}

// === MAIN TEST RUNNER ===

export function runAllTests(drivers?: Drivers): TestResult[] {
  const d = drivers || getDefaultDrivers();
  const m = calculateMetrics(d);

  const results: TestResult[] = [
    // Кросс-чеки
    testCpaCrossCheck(d, m),
    testCustomersCrossCheck(d, m),
    testMarginCrossCheck(d, m),
    testMarginPerYearCrossCheck(d, m),
    testLtvCrossCheck(d, m),
    testProfitCrossCheck(d, m),

    // Sanity checks
    ...testConversionBounds(d),
    ...testPositiveValues(d, m),
    testMarginLessThanPrice(d, m),

    // Sensitivity tests
    testApSensitivity(d),
    testAvgCheckSensitivity(d),
    testCogsSensitivity(d),

    // Extreme value tests
    testZeroConversion(),
    testZeroAp(),
    testFullConversion(),
    testZeroMargin(),
  ];

  return results;
}

export function getTestSummary(results: TestResult[]): { passed: number; failed: number; total: number } {
  const passed = results.filter(r => r.passed).length;
  return {
    passed,
    failed: results.length - passed,
    total: results.length,
  };
}
