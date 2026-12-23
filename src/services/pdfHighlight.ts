import { pdfjs } from 'react-pdf';
import { Highlight } from '../types';

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

function normalize(s: string): string {
  return s.toLowerCase().replace(/\s+/g, ' ').trim();
}

interface ItemSpan {
  start: number;
  end: number;
  box: Highlight;
}

// A per-file cache so repeated clicks don't re-parse the PDF.
const cache = new WeakMap<File, Promise<{ page: number; concat: string; spans: ItemSpan[] }[]>>();

async function buildIndex(file: File) {
  const buf = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
  const pages: { page: number; concat: string; spans: ItemSpan[] }[] = [];
  const maxPages = Math.min(pdf.numPages, 15);
  for (let p = 1; p <= maxPages; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    let concat = '';
    const spans: ItemSpan[] = [];
    for (const raw of content.items as unknown[]) {
      const it = raw as { str?: string; width?: number; height?: number; transform: number[] };
      const str = it.str || '';
      if (!str.trim()) continue;
      // Map the item's transform into top-left viewport coordinates (scale 1 = PDF points).
      const tx = pdfjs.Util.transform(viewport.transform, it.transform);
      const height = Math.hypot(tx[2], tx[3]) || it.height || 10;
      const box: Highlight = {
        page: p,
        x: tx[4],
        y: tx[5] - height, // tx[5] is the baseline; move up to the top of the glyphs
        w: it.width || str.length * height * 0.5,
        h: height,
      };
      const start = concat.length;
      concat += normalize(str) + ' ';
      spans.push({ start, end: concat.length, box });
    }
    pages.push({ page: p, concat, spans });
  }
  return pages;
}

/**
 * Find the first occurrence of any of the query strings in the PDF and return a
 * highlight box (union of the text items that span the match). Returns null if
 * nothing matches. Coordinates are PDF points, top-left origin.
 */
export async function findInPdf(file: File, queries: string[]): Promise<Highlight | null> {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (!isPdf) return null;

  const cleaned = queries.map(normalize).filter((q) => q.length >= 2);
  if (!cleaned.length) return null;

  let indexPromise = cache.get(file);
  if (!indexPromise) {
    indexPromise = buildIndex(file).catch(() => []);
    cache.set(file, indexPromise);
  }
  const pages = await indexPromise;

  for (const q of cleaned) {
    for (const pg of pages) {
      const idx = pg.concat.indexOf(q);
      if (idx < 0) continue;
      const qEnd = idx + q.length;
      const hit = pg.spans.filter((s) => s.start < qEnd && s.end > idx).map((s) => s.box);
      if (!hit.length) continue;
      const minX = Math.min(...hit.map((b) => b.x));
      const minY = Math.min(...hit.map((b) => b.y));
      const maxX = Math.max(...hit.map((b) => b.x + b.w));
      const maxY = Math.max(...hit.map((b) => b.y + b.h));
      // Pad the box so the highlight sits comfortably around the text.
      const padX = 5;
      const padY = 4;
      return {
        page: pg.page,
        x: Math.max(0, minX - padX),
        y: Math.max(0, minY - padY),
        w: maxX - minX + padX * 2,
        h: maxY - minY + padY * 2,
      };
    }
  }
  return null;
}
