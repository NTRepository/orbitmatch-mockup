import React, { useState, useRef, useEffect } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { UploadedFile, Highlight } from '../types';

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface Props {
  file: UploadedFile | null;
  highlight?: Highlight | null;
  highlightLabel?: string;
  highlightTone?: 'error' | 'warning';
}

export default function FileViewer({ file, highlight, highlightLabel, highlightTone = 'error' }: Props) {
  const [numPages, setNumPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(500);
  const [pdfPageWidth, setPdfPageWidth] = useState(595); // native width in points

  useEffect(() => {
    setCurrentPage(1);
    setNumPages(1);
  }, [file?.id]);

  // Jump to the highlighted page when a highlight arrives.
  useEffect(() => {
    if (highlight) setCurrentPage(highlight.page);
  }, [highlight]);

  const measure = () => {
    if (containerRef.current) setContainerWidth(containerRef.current.clientWidth);
  };

  if (!file) {
    return (
      <div className="flex items-center justify-center h-full min-h-[300px] text-sm text-gray-400">
        Select a document to preview
      </div>
    );
  }

  const isPdf = file.mimeType === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const scale = (containerWidth - 24) / pdfPageWidth;
  const toneBorder = highlightTone === 'warning' ? 'border-amber-500' : 'border-red-500';
  const toneFill = highlightTone === 'warning' ? 'bg-amber-400/20' : 'bg-red-500/15';
  const toneLabelBg = highlightTone === 'warning' ? 'bg-amber-500' : 'bg-red-600';

  return (
    <div className="flex flex-col h-full min-h-0">
      {isPdf && numPages > 1 && (
        <div className="px-4 py-2 border-b border-gray-200 flex items-center gap-2 text-xs text-gray-500">
          <span className="font-medium">Page</span>
          <input
            type="number"
            min={1}
            max={numPages}
            value={currentPage}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              if (!isNaN(v)) setCurrentPage(Math.min(numPages, Math.max(1, v)));
            }}
            className="w-12 border border-gray-300 rounded-md px-2 py-1 text-center text-gray-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
          />
          <span>of {numPages}</span>
        </div>
      )}

      <div className="flex-1 overflow-auto bg-gray-50 p-3" ref={containerRef} onLoad={measure}>
        {isPdf ? (
          <div className="relative inline-block mx-auto">
            <Document
              file={file.objectUrl}
              onLoadSuccess={({ numPages: n }) => {
                setNumPages(n);
                measure();
              }}
              loading={<div className="flex items-center justify-center h-64 text-sm text-gray-400">Loading PDF…</div>}
              error={<div className="flex items-center justify-center h-64 text-sm text-gray-400">Failed to load PDF</div>}
            >
              <Page
                pageNumber={currentPage}
                width={containerWidth - 24}
                renderTextLayer={false}
                renderAnnotationLayer={false}
                className="shadow-sm"
                onLoadSuccess={(page) => setPdfPageWidth(page.originalWidth || page.width)}
              />
            </Document>

            {highlight && highlight.page === currentPage && (
              <div
                className={`absolute border-2 ${toneBorder} ${toneFill} rounded-sm pointer-events-none`}
                style={{
                  left: highlight.x * scale,
                  top: highlight.y * scale,
                  width: highlight.w * scale,
                  height: highlight.h * scale,
                }}
              >
                {highlightLabel && (
                  <div
                    className={`absolute -top-6 left-0 ${toneLabelBg} text-white text-[10px] font-medium px-2 py-0.5 rounded whitespace-nowrap shadow-sm`}
                  >
                    {highlightLabel}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <img src={file.objectUrl} alt={file.name} className="max-w-full mx-auto shadow-sm rounded" />
        )}
      </div>
    </div>
  );
}
