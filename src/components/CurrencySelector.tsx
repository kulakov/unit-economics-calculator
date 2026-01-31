'use client';

import { Currency, CURRENCIES } from '@/types/unit-economics';

interface CurrencySelectorProps {
  value: Currency;
  onChange: (currency: Currency) => void;
}

export function CurrencySelector({ value, onChange }: CurrencySelectorProps) {
  return (
    <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
      {(Object.keys(CURRENCIES) as Currency[]).map((currency) => (
        <button
          key={currency}
          type="button"
          onClick={() => onChange(currency)}
          className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
            value === currency
              ? 'bg-white shadow text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          {CURRENCIES[currency].symbol} {currency}
        </button>
      ))}
    </div>
  );
}
