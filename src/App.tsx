import React, { useCallback, useState } from 'react';
import { UploadedFile, ValidationReport } from './types';
import { customers, getCustomer } from './data/customers';
import { sampleSetsForCustomer } from './data/sampleSets';
import { validateDocuments } from './services/gemini';
import { classifyFile, Classification } from './services/docClassifier';
import CustomerStep from './components/CustomerStep';
import UploadStep from './components/UploadStep';
import ValidationResults from './components/ValidationResults';
import StepHeader from './components/StepHeader';
import Toast, { ToastMessage } from './components/Toast';

type Step = 'customer' | 'upload' | 'validating' | 'results';
type ClassMap = Record<string, Classification | { status: 'pending' }>;

let idCounter = 0;
const nextId = () => `f_${Date.now()}_${idCounter++}`;

function toUploaded(file: File): UploadedFile {
  return {
    id: nextId(),
    file,
    name: file.name,
    mimeType: file.type || 'application/pdf',
    sizeBytes: file.size,
    objectUrl: URL.createObjectURL(file),
  };
}

function App() {
  const [step, setStep] = useState<Step>('customer');
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [classifications, setClassifications] = useState<ClassMap>({});
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [loadingSample, setLoadingSample] = useState(false);

  const customer = customerId ? getCustomer(customerId) ?? null : null;

  const pushToast = useCallback((text: string) => {
    setToasts((prev) => [...prev, { id: `t_${Date.now()}_${Math.random()}`, text }]);
  }, []);
  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Read + classify a file against the current customer's required documents.
  const classify = useCallback((uploaded: UploadedFile, labels: string[]) => {
    setClassifications((prev) => ({ ...prev, [uploaded.id]: { status: 'pending' } }));
    classifyFile(uploaded.file, labels).then((result) => {
      setClassifications((prev) => ({ ...prev, [uploaded.id]: result }));
    });
  }, []);

  const addFiles = useCallback(
    (incoming: File[]) => {
      const accepted = incoming.filter(
        (f) => f.type === 'application/pdf' || f.type.startsWith('image/') || f.name.toLowerCase().endsWith('.pdf')
      );
      if (accepted.length < incoming.length) {
        pushToast('Some files were skipped — only PDF and image files are supported.');
      }
      const uploaded = accepted.map(toUploaded);
      setFiles((prev) => [...prev, ...uploaded]);
      const labels = customer?.requiredDocuments ?? [];
      uploaded.forEach((u) => classify(u, labels));
    },
    [pushToast, customer, classify]
  );

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target) URL.revokeObjectURL(target.objectUrl);
      return prev.filter((f) => f.id !== id);
    });
    setClassifications((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const clearFiles = useCallback(() => {
    setFiles((prev) => {
      prev.forEach((f) => URL.revokeObjectURL(f.objectUrl));
      return [];
    });
    setClassifications({});
  }, []);

  const loadSample = useCallback(
    async (setId: string) => {
      const set = sampleSetsForCustomer(customerId || '').find((s) => s.id === setId);
      if (!set) return;
      setLoadingSample(true);
      try {
        const loaded: UploadedFile[] = [];
        for (const f of set.files) {
          const res = await fetch(f.url);
          if (!res.ok) throw new Error(`Could not load ${f.name}`);
          const blob = await res.blob();
          loaded.push(toUploaded(new File([blob], f.name, { type: blob.type || 'application/pdf' })));
        }
        clearFiles();
        setFiles(loaded);
        const labels = customer?.requiredDocuments ?? [];
        loaded.forEach((u) => classify(u, labels));
        pushToast(`Loaded sample: ${set.label}`);
      } catch (e) {
        pushToast(e instanceof Error ? e.message : 'Failed to load sample set');
      } finally {
        setLoadingSample(false);
      }
    },
    [customerId, clearFiles, pushToast, customer, classify]
  );

  const selectCustomer = useCallback(
    (id: string) => {
      setCustomerId(id);
      // Re-classify any already-uploaded files against the new customer's requirements.
      const labels = getCustomer(id)?.requiredDocuments ?? [];
      setFiles((prev) => {
        prev.forEach((u) => classify(u, labels));
        return prev;
      });
    },
    [classify]
  );

  const runValidation = useCallback(async () => {
    if (!customer || files.length === 0) return;
    setStep('validating');
    setError(null);
    try {
      const result = await validateDocuments(customer, files);
      setReport(result);
      setStep('results');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Validation failed');
      setStep('upload');
    }
  }, [customer, files]);

  const startOver = useCallback(() => {
    clearFiles();
    setReport(null);
    setError(null);
    setStep('customer');
  }, [clearFiles]);

  const currentStepNumber = step === 'customer' ? 1 : step === 'results' ? 3 : 2;

  return (
    <div className="h-screen flex flex-col bg-gray-50/50 overflow-hidden">
      <header className="border-b border-gray-200 bg-white sticky top-0 z-10">
        <div className="mx-auto px-8 py-3 flex items-center justify-between" style={{ maxWidth: '1400px' }}>
          <img src={`${process.env.PUBLIC_URL}/OrbitMATCH logo.svg`} alt="OrbitMATCH" className="h-9" />
          <StepHeader current={currentStepNumber} />
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600 font-medium hidden sm:inline">S. Khanna</span>
            <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold">
              SK
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 min-h-0 flex flex-col mx-auto px-8 py-6 w-full" style={{ maxWidth: '1400px' }}>
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{error}</div>
        )}

        {step === 'customer' && (
          <CustomerStep
            customers={customers}
            selectedId={customerId}
            onSelect={selectCustomer}
            onContinue={() => setStep('upload')}
          />
        )}

        {(step === 'upload' || step === 'validating') && customer && (
          <>
            {step === 'validating' && (
              <div className="mb-4 flex items-center gap-2 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800">
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Reading documents with Gemini and checking them against {customer.name}'s policy…
              </div>
            )}
            <div className={step === 'validating' ? 'opacity-50 pointer-events-none flex-1 min-h-0 flex flex-col' : 'flex-1 min-h-0 flex flex-col'}>
              <UploadStep
                customer={customer}
                files={files}
                classifications={classifications}
                onAdd={addFiles}
                onRemove={removeFile}
                onClear={clearFiles}
                samples={sampleSetsForCustomer(customer.id)}
                onLoadSample={loadSample}
                loadingSample={loadingSample}
                onBack={() => setStep('customer')}
                onRunValidation={runValidation}
              />
            </div>
          </>
        )}

        {step === 'results' && report && customer && (
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold tracking-tight">
                  Validation result{report.referenceNumber ? ` · ${report.referenceNumber}` : ''}
                </h2>
                <p className="text-gray-500 mt-0.5 text-sm">
                  {customer.name} ·{' '}
                  {new Date(report.generatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              <button
                onClick={startOver}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Start over
              </button>
            </div>
            <ValidationResults
              report={report}
              customer={customer}
              files={files}
              onReset={startOver}
              onNotify={pushToast}
            />
          </div>
        )}
      </main>

      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
