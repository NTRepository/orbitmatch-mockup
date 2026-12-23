import React from 'react';
import { Customer } from '../types';

interface Props {
  customers: Customer[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  disabled?: boolean;
}

export default function CustomerPicker({ customers, selectedId, onSelect, disabled }: Props) {
  return (
    <div className="space-y-2">
      {customers.map((c) => {
        const active = c.id === selectedId;
        return (
          <button
            key={c.id}
            disabled={disabled}
            onClick={() => onSelect(c.id)}
            className={`w-full text-left rounded-lg border px-4 py-3 transition-colors ${
              active ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500' : 'border-gray-200 bg-white hover:border-gray-300'
            } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-900">{c.name}</span>
              {active && (
                <span className="w-4 h-4 rounded-full bg-brand-500 flex items-center justify-center">
                  <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-0.5">{c.industry} · {c.region}</p>
          </button>
        );
      })}
    </div>
  );
}
