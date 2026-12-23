import React from 'react';
import { Customer } from '../types';
import CustomerPicker from './CustomerPicker';
import PolicyPanel from './PolicyPanel';

interface Props {
  customers: Customer[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onContinue: () => void;
}

export default function CustomerStep({ customers, selectedId, onSelect, onContinue }: Props) {
  const customer = customers.find((c) => c.id === selectedId) ?? null;

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="mb-5">
        <h2 className="text-xl font-semibold tracking-tight">Select a customer</h2>
        <p className="text-gray-500 mt-0.5 text-sm">
          Each customer has its own document requirements and validation policy.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 min-h-0">
        <div className="min-h-0 overflow-y-auto pr-1">
          <CustomerPicker customers={customers} selectedId={selectedId} onSelect={onSelect} />
        </div>
        <div className="min-h-0 overflow-y-auto pr-1">
          <PolicyPanel customer={customer} />
        </div>
      </div>

      <div className="mt-5 flex justify-end">
        <button
          onClick={onContinue}
          disabled={!customer}
          className="rounded-lg bg-brand-500 hover:bg-brand-800 text-white text-sm font-semibold px-6 py-2.5 transition-colors shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Continue to documents →
        </button>
      </div>
    </div>
  );
}
