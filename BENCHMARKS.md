# Источники бенчмарков

Документ описывает все захардкоженные значения в калькуляторе и их источники.

## Основные источники данных

| Источник | URL | Что берём |
|----------|-----|-----------|
| WordStream | https://www.wordstream.com/blog/ws/2016/02/29/google-adwords-industry-benchmarks | CPC, CTR по индустриям |
| LocaliQ | https://www.localiq.com/blog/search-advertising-benchmarks/ | Google Ads бенчмарки 2024 |
| FirstPageSage | https://firstpagesage.com/seo-blog/b2b-saas-conversion-rate-benchmarks/ | B2B SaaS конверсии |
| HubSpot | https://www.hubspot.com/marketing-statistics | Маркетинг статистика |
| Unbounce | https://unbounce.com/conversion-benchmark-report/ | Landing page конверсии |
| Recurly | https://recurly.com/research/churn-rate-benchmarks/ | SaaS churn и retention |

---

## Бенчмарки по типам бизнеса

### AI/Dev Tools (SaaS для разработчиков)

| Метрика | B2B | B2C | PLG | Источник |
|---------|-----|-----|-----|----------|
| CPC | $5.00 | $2.50 | $3.00 | WordStream Tech Industry |
| CTR | 2.0% | 3.0% | 2.5% | WordStream |
| C1 (visitor→lead) | 8% | 15% | 12% | FirstPageSage B2B SaaS |
| C2 (lead→customer) | 12% | 5% | 3% | FirstPageSage |
| AP (покупок/год) | 12 | 12 | 12 | SaaS = месячные подписки |

**Примечания:**
- PLG имеет высокий signup rate (C1), но низкую конверсию в платящих (C2)
- Источник PLG конверсий: https://openviewpartners.com/blog/product-led-growth-benchmarks/

### SaaS (общий)

| Метрика | B2B | B2C | PLG | Источник |
|---------|-----|-----|-----|----------|
| CPC | $4.50 | $2.00 | $2.50 | WordStream |
| CTR | 2.5% | 3.5% | 3.0% | WordStream |
| C1 | 5% | 8% | 10% | Unbounce Conversion Report |
| C2 | 15% | 6% | 2.5% | FirstPageSage |
| AP | 12 | 12 | 12 | Месячные подписки |

### E-commerce

| Метрика | B2B | B2C | PLG | Источник |
|---------|-----|-----|-----|----------|
| CPC | $1.80 | $0.90 | $1.00 | WordStream Retail |
| CTR | 2.5% | 4.0% | 3.5% | WordStream |
| C1 | 4% | 6% | 8% | Statista E-commerce |
| C2 | 20% | 2.5% | 3% | Shopify benchmarks |
| AP | 4 | 3 | 4 | Среднее для retail |

**Источники:**
- https://www.shopify.com/blog/ecommerce-statistics
- https://www.statista.com/statistics/439576/online-shopper-conversion-rate-worldwide/

### Fintech

| Метрика | B2B | B2C | PLG | Источник |
|---------|-----|-----|-----|----------|
| CPC | $6.00 | $3.50 | $4.00 | WordStream Finance |
| CTR | 2.0% | 3.0% | 2.5% | WordStream |
| C1 | 3% | 5% | 6% | Industry average |
| C2 | 8% | 3% | 2% | Высокий friction |
| AP | 12 | 12 | 12 | Подписки/транзакции |

**Примечания:**
- Fintech имеет самый высокий CPC из-за высокой конкуренции
- Низкая C2 из-за compliance и KYC требований

### Education (EdTech)

| Метрика | B2B | B2C | PLG | Источник |
|---------|-----|-----|-----|----------|
| CPC | $3.50 | $2.40 | $2.00 | WordStream Education |
| CTR | 3.5% | 4.5% | 4.0% | Выше среднего |
| C1 | 6% | 10% | 15% | Unbounce |
| C2 | 10% | 4% | 2% | Course completion rates |
| AP | 2 | 2 | 2 | Курсы покупают 1-2 раза в год |

### Healthcare

| Метрика | B2B | B2C | PLG | Источник |
|---------|-----|-----|-----|----------|
| CPC | $3.20 | $2.60 | $2.80 | WordStream Health |
| CTR | 3.0% | 4.0% | 3.5% | WordStream |
| C1 | 4% | 8% | 10% | Industry average |
| C2 | 12% | 6% | 4% | Varies by service |
| AP | 6 | 4 | 4 | Depends on service type |

---

## Региональные коэффициенты для CPC

| Регион | Множитель | Источник |
|--------|-----------|----------|
| США | 1.0 (базовый) | WordStream US data |
| Европа | 0.85 | Статистика Google Ads EU |
| Россия | 0.25 | Яндекс.Директ, MyTarget |
| Глобально | 0.70 | Среднее взвешенное |

**Источники:**
- https://www.wordstream.com/blog/ws/2019/10/16/google-ads-benchmarks-by-country
- https://yandex.ru/adv/research

---

## Канальные коэффициенты

| Канал | CPC множитель | CTR множитель | Источник |
|-------|---------------|---------------|----------|
| Google Ads | 1.0 | 1.0 | Базовый |
| Facebook/Instagram | 0.6 | 0.7 | Meta Ads benchmarks |
| LinkedIn | 2.5 | 0.5 | LinkedIn Marketing Solutions |
| Organic/SEO | 0.1 | 1.5 | Ahrefs, SEMrush data |
| Mixed | 0.75 | 0.9 | Weighted average |

**Источники:**
- https://business.linkedin.com/marketing-solutions/blog/linkedin-ads/2023/linkedin-advertising-benchmarks
- https://www.facebook.com/business/help/metrics-glossary

---

## Качество (перформанс уровень)

| Уровень | CPC множитель | Конверсии множитель | Описание |
|---------|---------------|---------------------|----------|
| Median | 1.0 | 1.0 | 50-й перцентиль |
| Average | 0.95 | 1.1 | Среднее по рынку |
| Top 25% | 0.75 | 1.5 | 75-й перцентиль |
| Top 10% | 0.60 | 2.0 | 90-й перцентиль |

**Источник:** FirstPageSage performance tiers

---

## Дополнительные источники

### SaaS метрики
- **OpenView Partners** — PLG benchmarks: https://openviewpartners.com/blog/product-led-growth-benchmarks/
- **ProfitWell** — SaaS metrics: https://www.profitwell.com/recur/all/saas-benchmarks
- **ChartMogul** — SaaS benchmarks: https://chartmogul.com/resources/saas-benchmarks-report/

### E-commerce
- **Shopify** — E-commerce stats: https://www.shopify.com/blog/ecommerce-statistics
- **Klaviyo** — E-commerce benchmarks: https://www.klaviyo.com/marketing-resources/ecommerce-industry-benchmarks

### Advertising
- **Google Ads Help** — Benchmark data: https://support.google.com/google-ads/answer/2375431
- **SpyFu** — PPC benchmarks: https://www.spyfu.com/blog/google-ads-benchmarks/

---

## Как обновлять данные

1. Проверяй источники раз в квартал
2. WordStream и LocaliQ публикуют годовые отчёты
3. При расхождении более 20% — обновляй базовые значения
4. Логируй изменения в этом документе

---

*Последнее обновление: Январь 2026*
