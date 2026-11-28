import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ChevronLeft, ChevronRight, ExternalLink, Loader2, ZoomIn, ZoomOut } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfCanvasViewerProps {
  url: string;
  title: string;
  expanded?: boolean;
}

export function PdfCanvasViewer({ url, title, expanded = false }: PdfCanvasViewerProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const pagesHostRef = useRef<HTMLDivElement | null>(null);
  const pageNodesRef = useRef<HTMLDivElement[]>([]);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1.3);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

    async function renderPdf() {
      const container = pagesHostRef.current;
      if (!container) return;

      setLoading(true);
      setError(null);
      setCurrentPage(1);
      pageNodesRef.current = [];
      container.innerHTML = '';

      try {
        loadingTask = pdfjsLib.getDocument({ url });
        const pdfDoc = await loadingTask.promise;
        if (cancelled) {
          await loadingTask.destroy();
          return;
        }

        setNumPages(pdfDoc.numPages);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
          if (cancelled) break;
          const page = await pdfDoc.getPage(pageNum);
          const viewport = page.getViewport({ scale });

          const pageWrapper = document.createElement('div');
          pageWrapper.className =
            'mx-auto mb-5 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm dark:border-slate-700';
          pageWrapper.style.width = `${Math.floor(viewport.width)}px`;
          pageWrapper.style.maxWidth = '100%';
          pageWrapper.dataset.pageNumber = String(pageNum);

          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(viewport.width * dpr);
          canvas.height = Math.floor(viewport.height * dpr);
          canvas.style.width = '100%';
          canvas.style.height = 'auto';
          canvas.style.display = 'block';
          canvas.setAttribute('aria-label', `${title} - Page ${pageNum}`);

          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            await page.render({
              canvasContext: ctx,
              viewport,
              canvas,
            }).promise;
          }

          const pageBadge = document.createElement('div');
          pageBadge.className =
            'border-t border-slate-100 bg-slate-50 px-3 py-1.5 text-center font-mono text-[11px] text-slate-500';
          pageBadge.textContent = `Page ${pageNum} of ${pdfDoc.numPages}`;

          pageWrapper.appendChild(canvas);
          pageWrapper.appendChild(pageBadge);
          container.appendChild(pageWrapper);
          pageNodesRef.current.push(pageWrapper);
        }

        await pdfDoc.cleanup();
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to render PDF preview.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void renderPdf();

    return () => {
      cancelled = true;
      if (loadingTask) {
        void loadingTask.destroy();
      }
    };
  }, [url, scale, title]);

  const handleJumpToPage = (targetPage: number) => {
    if (numPages === 0) return;
    const clamped = Math.max(1, Math.min(numPages, targetPage));
    setCurrentPage(clamped);
    const scroller = scrollContainerRef.current;
    const node = pageNodesRef.current[clamped - 1];
    if (scroller && node) {
      scroller.scrollTo({ top: Math.max(0, node.offsetTop - 12), behavior: 'smooth' });
    }
  };

  const handleScrollSync = () => {
    const scroller = scrollContainerRef.current;
    if (!scroller || pageNodesRef.current.length === 0) return;
    const scrollTop = scroller.scrollTop + 40;
    let active = 1;
    for (let i = 0; i < pageNodesRef.current.length; i++) {
      const node = pageNodesRef.current[i];
      if (node.offsetTop <= scrollTop) {
        active = i + 1;
      } else {
        break;
      }
    }
    setCurrentPage(active);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-slate-600 dark:text-slate-300">
            Full Bundled Book ·{' '}
            <span className="font-mono font-semibold text-slate-900 dark:text-white" data-testid="pdf-page-count">
              {numPages > 0 ? `${numPages} Pages` : 'Loading...'}
            </span>
          </span>

          {numPages > 1 && (
            <div className="flex items-center gap-1 border-l border-slate-200 pl-2 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleJumpToPage(currentPage - 1)}
                disabled={currentPage <= 1}
                aria-label="Previous PDF page"
                className="inline-flex min-h-[28px] items-center justify-center rounded border border-slate-200 bg-white px-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[74px] text-center font-mono text-[11px] text-slate-700 dark:text-slate-300">
                Page {currentPage}/{numPages}
              </span>
              <button
                type="button"
                onClick={() => handleJumpToPage(currentPage + 1)}
                disabled={currentPage >= numPages}
                aria-label="Next PDF page"
                className="inline-flex min-h-[28px] items-center justify-center rounded border border-slate-200 bg-white px-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.85, Number((s - 0.15).toFixed(2))))}
            aria-label="Zoom out PDF"
            className="inline-flex min-h-[32px] items-center justify-center rounded-md border border-slate-200 bg-white px-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[46px] text-center font-mono text-[11px] text-slate-700 dark:text-slate-300">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2, Number((s + 0.15).toFixed(2))))}
            aria-label="Zoom in PDF"
            className="inline-flex min-h-[32px] items-center justify-center rounded-md border border-slate-200 bg-white px-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-2 inline-flex min-h-[32px] items-center gap-1 font-semibold text-emerald-700 hover:underline dark:text-emerald-400 whitespace-nowrap"
          >
            Open in New Tab
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div
        ref={scrollContainerRef}
        onScroll={handleScrollSync}
        className={`relative overflow-y-auto rounded-xl border border-slate-200 bg-slate-200/70 p-4 dark:border-slate-800 dark:bg-slate-950 ${
          expanded ? 'h-[66vh] min-h-[480px]' : 'h-[54vh] min-h-[380px]'
        }`}
      >
        {loading && (
          <div className="flex min-h-[340px] items-center justify-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-700 dark:text-emerald-400" />
            Rendering full multi-page Bangla PDF...
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
            {error} — You can still open or download the original `.pdf` using the buttons above.
          </div>
        )}

        <div ref={pagesHostRef} data-testid="pdf-canvas-pages" />
      </div>
    </div>
  );
}
