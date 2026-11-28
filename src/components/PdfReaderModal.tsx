import { useEffect, useMemo, useState } from 'react';
import {
  BookCheck,
  Bookmark,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Globe,
  HelpCircle,
  Loader2,
  Maximize2,
  Minimize2,
  Printer,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { PREVIOUS_YEARS_QB } from '../data/bcsData';
import type { MistakeEntry, PastQuestionItem, PracticeMcq, SubjectPdfResource } from '../types/bcs';
import {
  evaluateInstantMcq,
  formatPastQuestionsAsStudySheet,
  getArchiveQuestionsForPdf,
} from '../utils/bcsEngine';
import { PdfCanvasViewer } from './PdfCanvasViewer';
import { OfflineBookPacks } from './OfflineBookPacks';

export type PdfReaderTab = 'pdf' | 'notes' | 'archive' | 'quiz';

interface PdfReaderModalProps {
  pdf: SubjectPdfResource | null;
  initialTab?: PdfReaderTab;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onClose: () => void;
  allPastQuestions?: PastQuestionItem[];
  onAddOnlinePastQuestions?: (items: PastQuestionItem[]) => void;
  onRecordMistake?: (entry: Omit<MistakeEntry, 'id' | 'loggedAt'>) => void;
  onMcqAttempted?: (isCorrect: boolean) => void;
}

export function PdfReaderModal({
  pdf,
  initialTab = 'pdf',
  isSaved,
  onToggleSave,
  onClose,
  allPastQuestions = PREVIOUS_YEARS_QB,
  onAddOnlinePastQuestions,
  onRecordMistake,
  onMcqAttempted,
}: PdfReaderModalProps) {
  const [activeTab, setActiveTab] = useState<PdfReaderTab>(initialTab);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [aiQuestions, setAiQuestions] = useState<PracticeMcq[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [onlineSearching, setOnlineSearching] = useState(false);
  const [onlineNotice, setOnlineNotice] = useState<string | null>(null);

  useEffect(() => {
    if (pdf) {
      setActiveTab(initialTab);
      setAnswers({});
      setAiQuestions([]);
      setAiError(null);
      setOnlineNotice(null);
    }
  }, [pdf?.id, initialTab]);

  const archiveQuestions = useMemo(() => {
    if (!pdf) return [];
    return getArchiveQuestionsForPdf(pdf, allPastQuestions);
  }, [pdf, allPastQuestions]);

  if (!pdf) return null;

  const quizPool: PracticeMcq[] = [...pdf.quizQuestions, ...aiQuestions];
  const answeredCount = quizPool.filter((q) => answers[q.id] !== undefined).length;
  const correctCount = quizPool.filter((q) => answers[q.id] === q.correctIndex).length;

  const handleSelectOption = (mcq: PracticeMcq, optionIdx: number) => {
    if (answers[mcq.id] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [mcq.id]: optionIdx }));
    const isCorrect = optionIdx === mcq.correctIndex;
    onMcqAttempted?.(isCorrect);
    if (!isCorrect && onRecordMistake) {
      onRecordMistake({
        question: mcq.question,
        options: mcq.options,
        correctIndex: mcq.correctIndex,
        selectedIndex: optionIdx,
        explanation: mcq.explanation,
        subject: mcq.subject || pdf.subjectName,
        source: 'Question Bank',
      });
    }
  };

  const handleGenerateAiPdfMcqs = async () => {
    if (aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const pdfContext = [
        ...pdf.highlights,
        ...pdf.studySections.flatMap((s) => [s.heading, ...s.content]),
      ]
        .join(' ')
        .slice(0, 1500);

      const resp = await fetch('/api/gemini/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectId: pdf.subjectId,
          subjectName: pdf.subjectName,
          examTrack: pdf.examTrackTag || 'BCS',
          topic: pdf.titleBn,
          pdfTitle: pdf.titleBn,
          pdfContext,
          count: 5,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not generate AI MCQs for this PDF.');
      }
      const mapped: PracticeMcq[] = Array.isArray(data.questions)
        ? data.questions.map((q: Omit<PracticeMcq, 'id'>, idx: number) => ({
            id: `${pdf.id}-ai-${Date.now()}-${idx}`,
            subject: q.subject || pdf.subjectName,
            question: q.question,
            options: q.options,
            correctIndex: q.correctIndex,
            explanation: q.explanation,
          }))
        : [];
      if (mapped.length > 0) {
        setAiQuestions((prev) => [...prev, ...mapped]);
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach AI PDF Quiz generator.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSearchOnlinePastQs = async () => {
    if (onlineSearching) return;
    setOnlineSearching(true);
    setOnlineNotice(null);
    setAiError(null);
    try {
      const resp = await fetch('/api/gemini/online-past-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examTrack: pdf.examTrackTag || 'All',
          examQuery: pdf.titleEn,
          subjectId: pdf.id.startsWith('pdf-qb-') ? undefined : pdf.subjectId,
          subjectName: pdf.id.startsWith('pdf-qb-') ? 'All' : pdf.subjectName,
          existingQuestions: archiveQuestions.slice(0, 20).map((q) => q.question),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not fetch online past exam questions.');
      }
      const found: PastQuestionItem[] = Array.isArray(data.questions) ? data.questions : [];
      if (found.length > 0) {
        onAddOnlinePastQuestions?.(found);
        setOnlineNotice(`Added ${found.length} verified online past questions with answers & explanations.`);
      } else {
        setOnlineNotice('No additional unique questions returned for this filter.');
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to search online past questions.');
    } finally {
      setOnlineSearching(false);
    }
  };

  const handleDownloadNotes = () => {
    const qaSheet = formatPastQuestionsAsStudySheet(
      `${pdf.titleBn} (${pdf.titleEn}) — Solved Question Bank`,
      archiveQuestions
    );
    const lines = [
      `${pdf.titleBn} (${pdf.titleEn})`,
      `Subject: ${pdf.subjectName} | Source: ${pdf.source} | Category: ${pdf.category}`,
      `Original App PDF: ${pdf.localPdfUrl}`,
      `Online Official URL: ${pdf.onlineUrl}`,
      '',
      '=== Key Highlights ===',
      ...pdf.highlights.map((h) => `- ${h}`),
      '',
      ...pdf.studySections.flatMap((sec) => [
        `## ${sec.heading}`,
        ...sec.content.map((c) => `* ${c}`),
        '',
      ]),
      qaSheet,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pdf.id}-full-solved-notes.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const optionLetters = ['A', 'B', 'C', 'D'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-reader-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 sm:p-4 backdrop-blur-sm"
    >
      <div
        className={`flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900 ${
          isFullscreen ? 'h-[96vh] w-[98vw] max-w-none' : 'max-h-[94vh] w-full max-w-5xl'
        }`}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {pdf.subjectName} · {pdf.category} · {pdf.pages} · {pdf.sizeLabel}
            </p>
            <h2
              id="pdf-reader-title"
              className="mt-1 font-bangla text-lg font-bold text-slate-900 sm:text-xl dark:text-white"
            >
              {pdf.titleBn}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {pdf.titleEn} · Source: {pdf.source}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              aria-label={isFullscreen ? 'Exit fullscreen PDF reader' : 'Expand fullscreen PDF reader'}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close PDF reader"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-6 py-2.5 dark:border-slate-800 dark:bg-slate-950">
          <div role="tablist" aria-label="PDF study modes" className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-900">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'pdf'}
              onClick={() => setActiveTab('pdf')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'pdf'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Original PDF Viewer
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'archive'}
              onClick={() => setActiveTab('archive')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'archive'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <BookCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Solved Q&amp;A ({archiveQuestions.length})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'notes'}
              onClick={() => setActiveTab('notes')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'notes'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Chapter Notes
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'quiz'}
              onClick={() => setActiveTab('quiz')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'quiz'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              PDF Quiz ({quizPool.length} Qs)
            </button>
          </div>

          <a
            href={pdf.localPdfUrl}
            download={`${pdf.id}.pdf`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download Original .PDF
          </a>
        </div>

        {/* Tab Panels */}
        <div
          className={`flex-1 p-5 sm:p-6 ${
            activeTab === 'pdf' ? 'overflow-hidden' : 'overflow-y-auto'
          }`}
        >
          {activeTab === 'pdf' && (
            <PdfCanvasViewer url={pdf.localPdfUrl} title={pdf.titleEn} expanded={isFullscreen} />
          )}

          {activeTab === 'archive' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                <div>
                  <p className="font-bangla text-sm font-bold text-slate-900 dark:text-white">
                    বিগত পরীক্ষার সকল প্রশ্ন ও ব্যাখ্যাসহ উত্তর ({archiveQuestions.length}টি সমাধান)
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                    Verified BCS, Primary, NTRCA &amp; Bank past questions linked with this book
                  </p>
                </div>

                <button
                  type="button"
                  disabled={onlineSearching}
                  onClick={() => void handleSearchOnlinePastQs()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  {onlineSearching ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Globe className="h-3.5 w-3.5" />
                  )}
                  Search Online &amp; Add More Past Qs
                </button>
              </div>

              {onlineNotice && (
                <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
                  {onlineNotice}
                </p>
              )}

              {aiError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
                  {aiError}
                </p>
              )}

              <div className="space-y-3.5">
                {archiveQuestions.map((q, idx) => (
                  <article
                    key={q.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                        {q.bcsBatch} · {q.examTrack}
                      </span>
                      <span>{q.subjectName}</span>
                    </div>

                    <p className="mt-1.5 font-bangla text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                      {idx + 1}. {q.question}
                    </p>

                    <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2 font-bangla text-xs">
                      {q.options.map((opt, oi) => {
                        const isRight = oi === q.correctIndex;
                        return (
                          <div
                            key={oi}
                            className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                              isRight
                                ? 'border-emerald-600 bg-emerald-50 font-semibold text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-200'
                                : 'border-slate-200 bg-slate-50/70 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                            }`}
                          >
                            <span>
                              {optionLetters[oi] ?? oi + 1}. {opt}
                            </span>
                            {isRight && (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <p className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-bangla text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                      <span className="font-semibold text-slate-900 dark:text-white">উত্তর ও ব্যাখ্যা: </span>
                      {q.explanation}
                    </p>

                    {q.sourceLinks && q.sourceLinks.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                        {q.sourceLinks.slice(0, 2).map((src, sIdx) => (
                          <a
                            key={sIdx}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 hover:text-emerald-700 hover:underline dark:hover:text-emerald-400"
                          >
                            {src.title}
                            <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'notes' && (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <FileText className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  Key Exam Takeaways
                </div>
                <ul className="mt-2.5 space-y-1.5 font-bangla text-sm text-slate-700 dark:text-slate-200">
                  {pdf.highlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-700 dark:bg-emerald-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-4">
                {pdf.studySections.map((section, sIdx) => (
                  <section
                    key={sIdx}
                    className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <h3 className="font-bangla text-base font-bold text-slate-900 dark:text-white">
                      {section.heading}
                    </h3>
                    <ul className="mt-3 space-y-2.5 font-bangla text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
                      {section.content.map((line, lIdx) => (
                        <li key={lIdx} className="flex items-start gap-2.5">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400 dark:bg-slate-500" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'quiz' && (
            <div className="space-y-5">
              <OfflineBookPacks pdf={pdf} onMcqAttempted={onMcqAttempted} onRecordMistake={onRecordMistake} />
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                <div>
                  <p className="font-bangla text-sm font-bold text-slate-900 dark:text-white">
                    এই PDF ভিত্তিক অনুশীলন কুইজ ({quizPool.length}টি প্রশ্ন)
                  </p>
                  <p className="mt-0.5 text-xs tabular-nums text-slate-600 dark:text-slate-300">
                    Answered: {answeredCount}/{quizPool.length} · Correct: {correctCount} · Wrong answers auto-save to AI Mistake Book
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {answeredCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setAnswers({})}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Retry Quiz
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={() => void handleGenerateAiPdfMcqs()}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    AI Generate +5 MCQs from This PDF
                  </button>
                </div>
              </div>

              {aiError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
                  {aiError}
                </p>
              )}

              {quizPool.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                  No preset questions loaded for this PDF yet. Click AI Generate +5 MCQs above to create questions instantly.
                </div>
              ) : (
                <div className="space-y-5">
                  {quizPool.map((mcq, mIdx) => {
                    const chosen = answers[mcq.id];
                    const isAnswered = chosen !== undefined;
                    const feedback = isAnswered
                      ? evaluateInstantMcq(mcq.options, mcq.correctIndex, chosen)
                      : null;
                    return (
                      <div
                        key={mcq.id}
                        className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950/60"
                      >
                        <p className="font-bangla text-base font-semibold text-slate-900 dark:text-white">
                          {mIdx + 1}. {mcq.question}
                        </p>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {mcq.options.map((opt, optIdx) => {
                            const isCorrectOpt = optIdx === mcq.correctIndex;
                            const isSelected = chosen === optIdx;
                            let btnStyle =
                              'border-slate-200 bg-slate-50 text-slate-800 hover:border-emerald-600/50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200';
                            if (isAnswered) {
                              if (isCorrectOpt) {
                                btnStyle =
                                  'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200';
                              } else if (isSelected) {
                                btnStyle =
                                  'border-red-600 bg-red-50 text-red-900 dark:border-red-500 dark:bg-red-950/60 dark:text-red-200';
                              } else {
                                btnStyle =
                                  'border-slate-200 bg-white text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500';
                              }
                            }

                            return (
                              <button
                                key={optIdx}
                                type="button"
                                disabled={isAnswered}
                                onClick={() => handleSelectOption(mcq, optIdx)}
                                className={`flex min-h-[44px] items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-left font-bangla text-sm font-medium transition-colors ${btnStyle}`}
                              >
                                <span>{opt}</span>
                                {isAnswered && isCorrectOpt && (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                                    <CheckCircle2 className="h-4 w-4" />
                                    সঠিক
                                  </span>
                                )}
                                {isAnswered && isSelected && !isCorrectOpt && (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400 shrink-0">
                                    <XCircle className="h-4 w-4" />
                                    Wrong
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {feedback && (
                          <div
                            className={`rounded-xl border p-4 font-bangla text-sm leading-relaxed ${
                              feedback.isCorrect
                                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                                : 'border-red-200 bg-red-50/70 text-red-950 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200'
                            }`}
                          >
                            <div className="flex flex-wrap items-center gap-2 font-semibold">
                              {feedback.isCorrect ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                              ) : (
                                <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                              )}
                              <span>{feedback.statusTextBn}</span>
                              {!feedback.isCorrect && (
                                <span className="text-xs font-normal">
                                  (আপনার উত্তর: {feedback.selectedLabel} · সঠিক উত্তর: {feedback.correctLabel})
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 text-slate-700 dark:text-slate-300">
                              <span className="font-semibold">ব্যাখ্যা: </span>
                              {mcq.explanation}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleSave(pdf.id)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                isSaved
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
              {isSaved ? 'Saved to Shelf' : 'Save PDF'}
            </button>

            <button
              type="button"
              onClick={handleDownloadNotes}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download Notes + Q&amp;A (.txt)
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print
            </button>
          </div>

          <a
            href={pdf.onlineUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Official Online Portal
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
