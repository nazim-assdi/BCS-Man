import { useEffect, useMemo, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { BookOpen, CheckCircle2, ChevronLeft, ChevronRight, CloudDownload, Loader2, RefreshCw, Sparkles, Target, XCircle } from 'lucide-react';
import type { MistakeEntry, PracticeMcq, SubjectPdfResource } from '../types/bcs';
import { readOfflineBookPack, saveOfflineBookPack, type OfflineBookQuestionPack } from '../utils/offlineBookPackStore';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

type PackMode = 'quiz' | 'mock';

interface OfflineBookPacksProps {
  pdf: SubjectPdfResource;
  onMcqAttempted?: (isCorrect: boolean) => void;
  onRecordMistake?: (entry: Omit<MistakeEntry, 'id' | 'loggedAt'>) => void;
}

const TARGET_QUESTIONS = 500;
const BATCH_SIZE = 20;
const PAGE_SIZE = 10;

function validateQuestions(input: unknown, pdfId: string, mode: PackMode): PracticeMcq[] {
  if (!Array.isArray(input)) return [];
  const questions: PracticeMcq[] = [];
  for (const [index, raw] of input.entries()) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const question = typeof item.question === 'string' ? item.question.trim() : '';
    const options = Array.isArray(item.options) ? item.options.map((value) => String(value).trim()) : [];
    const correctIndex = Number(item.correctIndex);
    const explanation = typeof item.explanation === 'string' ? item.explanation.trim() : '';
    if (!question || options.length !== 4 || options.some((value) => !value) ||
      new Set(options.map((value) => value.toLocaleLowerCase())).size !== 4 ||
      !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3 || !explanation) continue;
    questions.push({
      id: typeof item.id === 'string' && item.id ? item.id : pdfId + '-' + mode + '-' + Date.now() + '-' + index,
      question,
      options,
      correctIndex,
      explanation,
      subject: typeof item.subject === 'string' ? item.subject : pdfId,
    });
  }
  return questions;
}

async function extractPdfText(url: string): Promise<string> {
  const loadingTask = pdfjsLib.getDocument({ url });
  const document = await loadingTask.promise;
  try {
    const pages: string[] = [];
    let totalLength = 0;
    for (let pageNumber = 1; pageNumber <= document.numPages && totalLength < 50000; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter(Boolean)
        .join(' ');
      if (pageText.trim()) {
        pages.push('[Page ' + pageNumber + '] ' + pageText);
        totalLength += pageText.length;
      }
      page.cleanup();
    }
    return pages.join('\n').slice(0, 50000);
  } finally {
    await loadingTask.destroy();
  }
}

export function OfflineBookPacks({ pdf, onMcqAttempted, onRecordMistake }: OfflineBookPacksProps) {
  const [pack, setPack] = useState<OfflineBookQuestionPack>({
    pdfId: pdf.id,
    quizQuestions: [],
    mockQuestions: [],
    updatedAt: '',
  });
  const [mode, setMode] = useState<PackMode>('quiz');
  const [busy, setBusy] = useState<PackMode | null>(null);
  const [progress, setProgress] = useState(0);
  const [loadingSaved, setLoadingSaved] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [page, setPage] = useState(0);
  const [mockSubmitted, setMockSubmitted] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingSaved(true);
    setAnswers({});
    setPage(0);
    setMockSubmitted(false);
    setError(null);
    readOfflineBookPack(pdf.id)
      .then((saved) => {
        if (active && saved) setPack(saved);
        else if (active) setPack({ pdfId: pdf.id, quizQuestions: [...(pdf.quizQuestions || [])], mockQuestions: [], updatedAt: '' });
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Offline data could not be loaded.');
      })
      .finally(() => {
        if (active) setLoadingSaved(false);
      });
    return () => { active = false; };
  }, [pdf.id]);

  const questions = mode === 'quiz' ? pack.quizQuestions : pack.mockQuestions;
  const totalPages = Math.max(1, Math.ceil(questions.length / PAGE_SIZE));
  const visibleQuestions = useMemo(
    () => questions.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE),
    [questions, page]
  );
  const answeredCount = questions.filter((question) => answers[question.id] !== undefined).length;
  const correctCount = questions.filter((question) => answers[question.id] === question.correctIndex).length;

  const generatePack = async (targetMode: PackMode) => {
    if (busy) return;
    const existing = targetMode === 'quiz' ? pack.quizQuestions : pack.mockQuestions;
    if (existing.length >= TARGET_QUESTIONS) {
      setNotice('এই বইয়ের ' + (targetMode === 'quiz' ? 'Quiz' : 'Mock') + ' pack ইতিমধ্যে ৫০০টি প্রশ্নে পূর্ণ।');
      return;
    }
    setBusy(targetMode);
    setMode(targetMode);
    setProgress(existing.length);
    setError(null);
    setNotice('PDF থেকে অধ্যায়ভিত্তিক text পড়া হচ্ছে…');
    try {
      const sourceText = await extractPdfText(pdf.localPdfUrl);
      if (sourceText.trim().length < 350) {
        throw new Error('এই PDF-তে পড়ার মতো text layer পাওয়া যায়নি। নির্ভরযোগ্য প্রশ্ন বানাতে scan/OCR করা PDF এখনো সমর্থিত নয়।');
      }
      let current = [...existing];
      const known = new Set(current.map((item) => item.question.trim().toLocaleLowerCase()));
      let stalledBatches = 0;
      while (current.length < TARGET_QUESTIONS) {
        const nextCount = Math.min(BATCH_SIZE, TARGET_QUESTIONS - current.length);
        const batchOffset = Math.floor(current.length / BATCH_SIZE) * 11000;
        const context = sourceText.length <= 14000
          ? sourceText
          : (sourceText.slice(batchOffset % sourceText.length, (batchOffset % sourceText.length) + 14000) +
            (batchOffset % sourceText.length + 14000 > sourceText.length
              ? sourceText.slice(0, (batchOffset % sourceText.length + 14000) - sourceText.length)
              : ''));

        const response = await fetch('/api/gemini/generate-book-pack', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: targetMode,
            count: nextCount,
            pdfTitle: pdf.titleBn + ' — ' + pdf.titleEn,
            subjectName: pdf.subjectName,
            sourceText: context,
            existingQuestions: [
              ...(targetMode === 'quiz' ? pack.mockQuestions : pack.quizQuestions).slice(-100).map((item) => item.question),
              ...current.slice(-100).map((item) => item.question),
            ],
          }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'প্রশ্ন তৈরি করা যায়নি।');
        const validated = validateQuestions(data.questions, pdf.id, targetMode)
          .filter((item) => {
            const key = item.question.trim().toLocaleLowerCase();
            if (known.has(key)) return false;
            known.add(key);
            return true;
          })
          .slice(0, nextCount);

        if (validated.length === 0) {
          stalledBatches += 1;
          if (stalledBatches >= 2) {
            throw new Error('নতুন ও যাচাইযোগ্য প্রশ্ন পাওয়া বন্ধ হয়েছে। তৈরি হওয়া প্রশ্নগুলো offline-এ সংরক্ষিত আছে; পরে আবার চালাতে পারবেন।');
          }
          continue;
        }

        stalledBatches = 0;
        current = [...current, ...validated].slice(0, TARGET_QUESTIONS);
        const nextPack: OfflineBookQuestionPack = {
          ...pack,
          pdfId: pdf.id,
          [targetMode === 'quiz' ? 'quizQuestions' : 'mockQuestions']: current,
          updatedAt: new Date().toISOString(),
        };
        await saveOfflineBookPack(nextPack);
        setPack(nextPack);
        setProgress(current.length);
        setPage(0);
        setNotice(targetMode === 'quiz'
          ? 'Quiz প্রশ্ন তৈরি হচ্ছে এবং প্রতিটি batch offline-এ save হচ্ছে।'
          : 'Mock প্রশ্ন তৈরি হচ্ছে এবং প্রতিটি batch offline-এ save হচ্ছে।');
      }
      setNotice('সম্পন্ন: ' + current.length + 'টি ' + (targetMode === 'quiz' ? 'Quiz' : 'Mock') + ' প্রশ্ন offline-এ সংরক্ষিত।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'প্রশ্ন তৈরি করতে সমস্যা হয়েছে।');
    } finally {
      setBusy(null);
    }
  };

  const chooseAnswer = (question: PracticeMcq, optionIndex: number) => {
    if (mockSubmitted || (mode === 'quiz' && answers[question.id] !== undefined)) return;
    setAnswers((previous) => ({ ...previous, [question.id]: optionIndex }));
    if (mode === 'quiz') {
      const isCorrect = optionIndex === question.correctIndex;
      onMcqAttempted?.(isCorrect);
      if (!isCorrect) {
        onRecordMistake?.({
          question: question.question,
          options: question.options,
          correctIndex: question.correctIndex,
          selectedIndex: optionIndex,
          explanation: question.explanation,
          subject: question.subject || pdf.subjectName,
          source: 'Question Bank',
        });
      }
    }
  };

  const submitMock = () => {
    if (mockSubmitted || mode !== 'mock') return;
    for (const question of questions) {
      const selected = answers[question.id];
      if (selected === undefined) continue;
      const isCorrect = selected === question.correctIndex;
      onMcqAttempted?.(isCorrect);
      if (!isCorrect) {
        onRecordMistake?.({
          question: question.question,
          options: question.options,
          correctIndex: question.correctIndex,
          selectedIndex: selected,
          explanation: question.explanation,
          subject: question.subject || pdf.subjectName,
          source: 'Mock Test',
        });
      }
    }
    setMockSubmitted(true);
  };

  return (
    <section className="space-y-4 rounded-2xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50/80 via-white to-slate-50 p-4 shadow-sm dark:border-emerald-900/60 dark:from-emerald-950/30 dark:via-slate-900 dark:to-slate-950 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
            <Sparkles className="h-4 w-4" /> Offline question studio
          </p>
          <h3 className="mt-1 font-bangla text-lg font-bold text-slate-900 dark:text-white">প্রতিটি বইয়ের ৫০০ Quiz + ৫০০ Mock</h3>
          <p className="mt-1 max-w-2xl font-bangla text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            আসল PDF text থেকে প্রশ্ন তৈরি হবে। প্রতিটি batch সঙ্গে সঙ্গে এই device-এ save হবে, তাই তৈরি হয়ে গেলে internet ছাড়াই পড়তে পারবেন।
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => { setMode('quiz'); setPage(0); setAnswers({}); setMockSubmitted(false); }} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold ${mode === 'quiz' ? 'bg-emerald-700 text-white' : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'}`}>
            <BookOpen className="h-3.5 w-3.5" /> Quiz ({pack.quizQuestions.length}/500)
          </button>
          <button type="button" onClick={() => { setMode('mock'); setPage(0); setAnswers({}); setMockSubmitted(false); }} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold ${mode === 'mock' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'}`}>
            <Target className="h-3.5 w-3.5" /> Mock ({pack.mockQuestions.length}/500)
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/80 bg-white/85 p-3 dark:border-slate-800 dark:bg-slate-950/70">
        <div className="min-w-0 flex-1">
          <p className="font-bangla text-sm font-semibold text-slate-900 dark:text-white">
            {mode === 'quiz' ? 'বইভিত্তিক অনুশীলন প্রশ্ন' : 'বইভিত্তিক Mock প্রশ্ন'}
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: ((questions.length / TARGET_QUESTIONS) * 100) + '%' }} />
          </div>
          <p className="mt-1 text-[11px] tabular-nums text-slate-500 dark:text-slate-400">{questions.length} / 500 saved offline</p>
        </div>
        <button type="button" disabled={Boolean(busy) || loadingSaved || questions.length >= TARGET_QUESTIONS} onClick={() => void generatePack(mode)} className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-55 dark:bg-emerald-600 dark:hover:bg-emerald-500">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : questions.length ? <RefreshCw className="h-4 w-4" /> : <CloudDownload className="h-4 w-4" />}
          {busy ? 'Generating ' + progress + '/500' : questions.length ? 'Continue to 500' : 'Build 500 offline'}
        </button>
      </div>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 font-bangla text-xs text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">{error}</p>}
      {notice && <p aria-live="polite" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 font-bangla text-xs text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">{notice}</p>}

      {loadingSaved ? (
        <div className="flex items-center gap-2 py-6 text-xs text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Offline question pack load হচ্ছে…</div>
      ) : questions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 p-6 text-center dark:border-slate-700 dark:bg-slate-950/40">
          <BookOpen className="mx-auto h-7 w-7 text-emerald-700 dark:text-emerald-400" />
          <p className="mt-2 font-bangla text-sm font-semibold text-slate-800 dark:text-slate-100">এই বইয়ের প্রশ্ন pack এখনো তৈরি হয়নি</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Build বাটনে চাপ দিলে ২০টি করে প্রশ্ন তৈরি ও offline save হবে।</p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>প্রশ্ন {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, questions.length)} · উত্তর {answeredCount} · সঠিক {correctCount}</span>
            <span>Page {page + 1} / {totalPages}</span>
          </div>
          <div className="space-y-3">
            {visibleQuestions.map((question, index) => {
              const chosen = answers[question.id];
              const answered = chosen !== undefined;
              const showFeedback = answered && (mode === 'quiz' || mockSubmitted);
              return (
                <article key={question.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/70">
                  <p className="font-bangla text-sm font-semibold leading-relaxed text-slate-900 dark:text-white">{page * PAGE_SIZE + index + 1}. {question.question}</p>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {question.options.map((option, optionIndex) => (
                      <button key={optionIndex} type="button" disabled={(mode === 'quiz' && answered) || mockSubmitted} onClick={() => chooseAnswer(question, optionIndex)} className={`min-h-10 rounded-lg border px-3 py-2 text-left font-bangla text-xs transition-colors ${showFeedback && optionIndex === question.correctIndex ? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200' : showFeedback && optionIndex === chosen ? 'border-red-500 bg-red-50 text-red-900 dark:bg-red-950/50 dark:text-red-200' : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'}`}>
                        <span className="mr-2 font-bold">{String.fromCharCode(65 + optionIndex)}.</span>{option}
                      </button>
                    ))}
                  </div>
                  {showFeedback && <div className="mt-3 rounded-lg bg-slate-50 p-3 font-bangla text-xs leading-relaxed text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    <p className="font-semibold">{chosen === question.correctIndex ? <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400"><CheckCircle2 className="h-3.5 w-3.5" /> সঠিক উত্তর</span> : <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400"><XCircle className="h-3.5 w-3.5" /> সঠিক উত্তর: {String.fromCharCode(65 + question.correctIndex)}</span>}</p>
                    <p className="mt-1">{question.explanation}</p>
                  </div>}
                </article>
              );
            })}
          </div>
          {mode === 'mock' && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/70">
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{mockSubmitted ? 'Mock result' : 'Mock exam in progress'}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{mockSubmitted ? 'সঠিক ' + correctCount + ' / উত্তর ' + answeredCount : 'উত্তর দেওয়া হয়েছে ' + answeredCount + ' / ' + questions.length + ' · Submit করলে score ও ব্যাখ্যা দেখাবে'}</p>
              </div>
              {!mockSubmitted ? (
                <button type="button" disabled={answeredCount === 0} onClick={submitMock} className="min-h-10 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-900">Submit Mock</button>
              ) : (
                <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">{answeredCount ? Math.round((correctCount / answeredCount) * 100) : 0}% score</span>
              )}
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <button type="button" disabled={page === 0} onClick={() => setPage((value) => Math.max(0, value - 1))} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold disabled:opacity-40 dark:border-slate-700"><ChevronLeft className="h-4 w-4" /> Previous</button>
            <button type="button" disabled={page + 1 >= totalPages} onClick={() => setPage((value) => Math.min(totalPages - 1, value + 1))} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold disabled:opacity-40 dark:border-slate-700">Next <ChevronRight className="h-4 w-4" /></button>
          </div>
        </>
      )}
      <p className="text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">AI-তৈরি প্রশ্নগুলো source PDF text থেকে তৈরি হলেও পরীক্ষার আগে মূল বইয়ের সঙ্গে মিলিয়ে নিন। ৫০০ পূর্ণ না হওয়া পর্যন্ত নতুন batch তৈরি করতে হবে।</p>
    </section>
  );
}
