import React from 'react';

interface Props {
  current: number; // 1-based index of the active step
}

const STEPS = ['Select customer', 'Upload documents', 'Validation'];

export default function StepHeader({ current }: Props) {
  return (
    <div className="flex items-center gap-3">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const active = n === current;
        const done = n < current;
        return (
          <React.Fragment key={label}>
            <div className="flex items-center gap-2">
              <span
                className={`flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-semibold ${
                  active
                    ? 'bg-brand-500 text-white'
                    : done
                    ? 'bg-brand-100 text-brand-700'
                    : 'bg-gray-100 text-gray-400'
                }`}
              >
                {done ? (
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  n
                )}
              </span>
              <span className={`text-xs font-medium ${active ? 'text-gray-900' : 'text-gray-400'}`}>{label}</span>
            </div>
            {n < STEPS.length && <div className="w-8 h-px bg-gray-200" />}
          </React.Fragment>
        );
      })}
    </div>
  );
}
