import React from 'react';
import { Customer } from '../types';

interface Props {
  customer: Customer | null;
}

export default function PolicyPanel({ customer }: Props) {
  if (!customer) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-6 h-full flex items-center justify-center">
        <p className="text-sm text-gray-400">Select a customer to see their validation policy</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <h3 className="text-sm font-semibold text-gray-900">{customer.name}</h3>
      <p className="text-xs text-gray-500 mt-0.5">{customer.blurb}</p>

      <div className="mt-4">
        <h4 className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-2">Required documents</h4>
        <div className="flex flex-wrap gap-1.5">
          {customer.requiredDocuments.map((d) => (
            <span key={d} className="inline-flex items-center rounded-full bg-gray-100 text-gray-700 text-[11px] px-2.5 py-1">
              {d}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <h4 className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Policy rules ({customer.rules.length})
        </h4>
        <div className="space-y-2">
          {customer.rules.map((r) => (
            <div key={r.id} className="flex items-start gap-2.5 text-xs">
              <span
                className={`mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                  r.severity === 'error' ? 'bg-red-500' : 'bg-amber-500'
                }`}
              />
              <div>
                <span className="font-medium text-gray-800">{r.title}</span>
                <span
                  className={`ml-2 text-[10px] uppercase tracking-wide ${
                    r.severity === 'error' ? 'text-red-500' : 'text-amber-600'
                  }`}
                >
                  {r.severity === 'error' ? 'Required' : 'Advisory'}
                </span>
                <p className="text-gray-500 mt-0.5 leading-snug">{r.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
