import React from 'react';
import { Customer, UploadedFile, SampleSet } from '../types';
import { Classification } from '../services/docClassifier';
import UploadDropzone from './UploadDropzone';

type ClassMap = Record<string, Classification | { status: 'pending' }>;

interface Props {
  customer: Customer;
  files: UploadedFile[];
  classifications: ClassMap;
  onAdd: (files: File[]) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  samples: SampleSet[];
  onLoadSample: (id: string) => void;
  loadingSample: boolean;
  onBack: () => void;
  onRunValidation: () => void;
}

export default function UploadStep({
  customer,
  files,
  classifications,
  onAdd,
  onRemove,
  onClear,
  samples,
  onLoadSample,
  loadingSample,
  onBack,
  onRunValidation,
}: Props) {
  // Which uploaded file (if any) satisfies each required document type.
  const matchFor = (label: string): UploadedFile | null => {
    for (const f of files) {
      const c = classifications[f.id] as Classification | undefined;
      if (c && c.status === 'done' && c.detectedType === label) return f;
    }
    return null;
  };

  const required = customer.requiredDocuments;
  const matchedCount = required.filter((d) => matchFor(d)).length;
  const anyPending = Object.values(classifications).some((c) => c.status === 'pending');
  const missing = required.filter((d) => !matchFor(d));
  const canProceed = files.length > 0 && missing.length === 0 && !anyPending;

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="mb-5 flex items-start justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Upload documents</h2>
          <p className="text-gray-500 mt-0.5 text-sm">
            Validating for <span className="font-medium text-gray-700">{customer.name}</span>. Every required document
            must be present and identifiable in its contents.
          </p>
        </div>
        <button onClick={onBack} className="text-xs text-gray-500 hover:text-gray-800 whitespace-nowrap mt-1">
          ← Change customer
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 min-h-0">
        {/* Required documents checklist */}
        <div className="min-h-0 overflow-y-auto pr-1">
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Required documents</h3>
              <span className="text-[11px] text-gray-400">
                {matchedCount} of {required.length} detected
              </span>
            </div>
            <div className="space-y-2">
              {required.map((label) => {
                const file = matchFor(label);
                return (
                  <div
                    key={label}
                    className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 ${
                      file ? 'border-emerald-200 bg-emerald-50/50' : 'border-gray-200 bg-gray-50'
                    }`}
                  >
                    <span
                      className={`flex items-center justify-center w-5 h-5 rounded-full flex-shrink-0 ${
                        file ? 'bg-emerald-500 text-white' : 'bg-gray-200 text-gray-400'
                      }`}
                    >
                      {file ? (
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm text-gray-800">{label}</div>
                      <div className="text-[11px] text-gray-400 truncate">
                        {file ? `Found in ${file.name}` : 'Not uploaded yet'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {samples.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-2">
                  Or load a sample set
                </p>
                <div className="flex flex-wrap gap-2">
                  {samples.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => onLoadSample(s.id)}
                      disabled={loadingSample}
                      title={s.note}
                      className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-[11px] text-gray-700 hover:border-gray-300 disabled:opacity-50"
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          s.expectedOutcome === 'approved' ? 'bg-emerald-500' : 'bg-red-500'
                        }`}
                      />
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Upload area */}
        <div className="min-h-0 overflow-y-auto pr-1">
          <UploadDropzone
            files={files}
            onAdd={onAdd}
            onRemove={onRemove}
            onClear={onClear}
            classifications={classifications}
          />
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between">
        <p className="text-xs text-gray-400">
          {anyPending
            ? 'Reading uploaded documents…'
            : missing.length > 0
            ? `Still needed: ${missing.join(', ')}`
            : files.length === 0
            ? 'Upload the required documents to continue'
            : 'All required documents detected'}
        </p>
        <button
          onClick={onRunValidation}
          disabled={!canProceed}
          className="rounded-lg bg-brand-500 hover:bg-brand-800 text-white text-sm font-semibold px-6 py-2.5 transition-colors shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Run validation →
        </button>
      </div>
    </div>
  );
}
