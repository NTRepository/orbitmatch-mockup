import React, { useState, useCallback } from 'react';
import { Customer, UploadedFile, ValidationReport, RuleResult, RuleStatus, Highlight } from '../types';
import FileViewer from './FileViewer';
import { findInPdf } from '../services/pdfHighlight';

interface Props {
  report: ValidationReport;
  customer: Customer;
  files: UploadedFile[];
  onReset: () => void;
  onNotify?: (text: string) => void;
}

function statusDot(status: RuleStatus) {
  if (status === 'pass') return 'bg-emerald-500';
  if (status === 'warning') return 'bg-amber-500';
  return 'bg-red-500';
}

export default function ValidationResults({ report, customer, files, onReset, onNotify }: Props) {
  const [selectedFileId, setSelectedFileId] = useState<string | null>(files[0]?.id ?? null);
  const selectedFile = files.find((f) => f.id === selectedFileId) ?? files[0] ?? null;

  const [highlight, setHighlight] = useState<Highlight | null>(null);
  const [highlightLabel, setHighlightLabel] = useState('');
  const [highlightTone, setHighlightTone] = useState<'error' | 'warning'>('error');
  const [locating, setLocating] = useState(false);
  const [locateMiss, setLocateMiss] = useState(false);

  // Switch the previewed document, clearing any highlight.
  const showFile = useCallback((id: string) => {
    setSelectedFileId(id);
    setHighlight(null);
    setLocateMiss(false);
  }, []);

  // Open the document behind a finding and highlight the offending text.
  const locateRule = useCallback(
    async (r: RuleResult) => {
      const rule = customer.rules.find((x) => x.id === r.ruleId);
      const fileName = r.relatedDocuments.find((d) => files.some((f) => f.name === d)) ?? r.relatedDocuments[0];
      const file = fileName ? files.find((f) => f.name === fileName) ?? null : null;
      if (!file) return;
      setSelectedFileId(file.id);
      setHighlight(null);
      setLocateMiss(false);
      setLocating(true);
      setHighlightLabel(rule?.title ?? r.ruleId);
      setHighlightTone(r.status === 'warning' ? 'warning' : 'error');
      const box = await findInPdf(file.file, [r.locator || '', r.evidence || ''].filter(Boolean));
      setLocating(false);
      if (box) setHighlight(box);
      else setLocateMiss(true);
    },
    [customer.rules, files]
  );

  const ruleById = (id: string) => customer.rules.find((r) => r.id === id);
  const approved = report.overallStatus === 'approved';

  const failed = report.ruleResults.filter((r) => r.status === 'fail');
  const warned = report.ruleResults.filter((r) => r.status === 'warning');
  const passed = report.ruleResults.filter((r) => r.status === 'pass');

  const groups: { key: RuleStatus; label: string; items: RuleResult[]; dot: string }[] = [
    { key: 'fail', label: 'Failed', items: failed, dot: 'bg-red-500' },
    { key: 'warning', label: 'Warnings', items: warned, dot: 'bg-amber-500' },
    { key: 'pass', label: 'Passed', items: passed, dot: 'bg-emerald-500' },
  ];
  const [checkTab, setCheckTab] = useState<RuleStatus>(
    failed.length ? 'fail' : warned.length ? 'warning' : 'pass'
  );
  const activeGroup = groups.find((g) => g.key === checkTab) ?? groups[0];
  const activeItems: RuleResult[] = activeGroup.items;

  const hasFailures = failed.length > 0;
  const [erpDone, setErpDone] = useState(false);
  const refNo = report.referenceNumber?.trim();

  const approveInErp = () => {
    setErpDone(true);
    const prefix = refNo ? `${refNo} — ` : '';
    onNotify?.(hasFailures ? `${prefix}overridden and approved in ERP` : `${prefix}approved in ERP`);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 min-h-0">
      {/* Left: findings */}
      <div className="min-h-0 overflow-y-auto space-y-4 pr-1">
        {/* Overall banner */}
        <div
          className={`rounded-xl px-5 py-4 text-white ${approved ? 'bg-brand-500' : 'bg-red-600'}`}
        >
          <div className="flex items-center gap-2">
            {approved ? (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M4.93 19h14.14a2 2 0 001.74-3L13.74 4a2 2 0 00-3.48 0L3.2 16a2 2 0 001.73 3z" />
              </svg>
            )}
            <span className="text-base font-semibold">{approved ? 'Approved' : 'Rejected'}</span>
            <span className="ml-auto text-[11px] font-medium bg-white/20 rounded-full px-2.5 py-0.5">
              {passed.length} passed · {warned.length} warnings · {failed.length} failed
            </span>
          </div>
          {report.summary && <p className="text-sm text-white/90 mt-2 leading-snug">{report.summary}</p>}
        </div>

        {/* ERP action */}
        {erpDone ? (
          <div className="flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            {refNo ? `${refNo} — ` : ''}
            {hasFailures ? 'overridden and approved in ERP' : 'approved in ERP'}
          </div>
        ) : (
          <button
            onClick={approveInErp}
            className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors ${
              hasFailures ? 'bg-amber-600 hover:bg-amber-700' : 'bg-brand-500 hover:bg-brand-800'
            }`}
          >
            {hasFailures ? 'Override and Approve in ERP' : 'Approve in ERP'}
          </button>
        )}

        {/* Rule results */}
        <div>
          <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Policy checks</h4>
          <div className="flex items-center gap-1 mb-3 border-b border-gray-200">
            {groups.map((g) => (
              <button
                key={g.key}
                onClick={() => setCheckTab(g.key)}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors relative ${
                  checkTab === g.key ? 'text-gray-900' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${g.dot}`} />
                {g.label}
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                    checkTab === g.key ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {g.items.length}
                </span>
                {checkTab === g.key && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-500" />}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            {activeItems.length === 0 && (
              <p className="py-6 text-center text-xs text-gray-400">No {activeGroup.label.toLowerCase()} checks</p>
            )}
            {activeItems.map((r) => {
              const rule = ruleById(r.ruleId);
              const isFail = r.status === 'fail';
              const isWarn = r.status === 'warning';
              return (
                <div
                  key={r.ruleId}
                  onClick={() => (isFail || isWarn) && locateRule(r)}
                  className={`rounded-lg border px-4 py-3 text-xs ${
                    isFail
                      ? 'border-red-200 bg-red-50/60'
                      : isWarn
                      ? 'border-amber-200 bg-amber-50/60'
                      : 'border-gray-200 bg-white'
                  } ${isFail || isWarn ? 'cursor-pointer hover:border-gray-400' : ''}`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${statusDot(r.status)}`} />
                    <span className="font-semibold text-gray-800">{rule?.title ?? r.ruleId}</span>
                    <span
                      className={`ml-auto text-[10px] uppercase tracking-wide font-medium ${
                        isFail ? 'text-red-600' : isWarn ? 'text-amber-600' : 'text-emerald-600'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <p className="text-gray-600 mt-1.5 ml-3.5 leading-snug">{r.finding}</p>
                  {r.evidence && (
                    <p className="text-gray-500 mt-1 ml-3.5 leading-snug">
                      <span className="font-medium text-gray-600">Evidence: </span>
                      {r.evidence}
                    </p>
                  )}
                  {r.relatedDocuments?.length > 0 && (
                    <div className="mt-1.5 ml-3.5 flex flex-wrap gap-1">
                      {r.relatedDocuments.map((d) => {
                        const match = files.find((f) => f.name === d);
                        return (
                          <button
                            key={d}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (match) showFile(match.id);
                            }}
                            className={`text-[10px] rounded px-1.5 py-0.5 ${
                              match
                                ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                : 'bg-gray-50 text-gray-400'
                            }`}
                          >
                            {d}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Extracted document data */}
        {report.documents.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">What the reader extracted</h4>
            <div className="space-y-2">
              {report.documents.map((d) => (
                <div key={d.fileName} className="rounded-lg border border-gray-200 bg-white px-4 py-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-800">{d.detectedType}</span>
                    <button
                      onClick={() => {
                        const match = files.find((f) => f.name === d.fileName);
                        if (match) showFile(match.id);
                      }}
                      className="text-[10px] text-brand-600 hover:underline truncate max-w-[140px]"
                    >
                      {d.fileName}
                    </button>
                  </div>
                  {d.summary && <p className="text-[11px] text-gray-500 mt-1 leading-snug">{d.summary}</p>}
                  {d.keyFields.length > 0 && (
                    <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
                      {d.keyFields.map((kf, i) => (
                        <div key={i} className="text-[11px]">
                          <dt className="text-gray-400">{kf.label}</dt>
                          <dd className="text-gray-700 font-medium">{kf.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={onReset}
          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Validate another batch
        </button>
      </div>

      {/* Right: document viewer */}
      <div className="min-h-0 overflow-hidden rounded-xl border border-gray-200 bg-white flex flex-col">
        <div className="px-4 py-2.5 border-b border-gray-200 flex gap-1 overflow-x-auto">
          {files.map((f) => (
            <button
              key={f.id}
              onClick={() => showFile(f.id)}
              className={`px-3 py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                f.id === selectedFile?.id ? 'bg-brand-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {f.name}
            </button>
          ))}
        </div>
        {(locating || locateMiss) && (
          <div
            className={`px-4 py-1.5 text-[11px] border-b border-gray-100 ${
              locating ? 'text-gray-500' : 'text-amber-600'
            }`}
          >
            {locating ? 'Locating in document…' : "Couldn't pinpoint the exact text — showing the full document."}
          </div>
        )}
        <div className="flex-1 min-h-0">
          <FileViewer
            file={selectedFile}
            highlight={highlight}
            highlightLabel={highlightLabel}
            highlightTone={highlightTone}
          />
        </div>
      </div>
    </div>
  );
}
