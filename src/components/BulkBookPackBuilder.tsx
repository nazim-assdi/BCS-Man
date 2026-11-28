import { useEffect, useRef, useState } from 'react';
import { BookOpen, CheckCircle2, Database, Loader2, Pause, Play, Sparkles, Target } from 'lucide-react';
import { ALL_SUBJECT_PDFS } from '../data/bcsPdfData';
import { buildOfflineBookPack, type BookPackMode } from '../utils/bookPackGenerator';
import { readOfflineBookPack, saveOfflineBookPack } from '../utils/offlineBookPackStore';

const MODES: BookPackMode[] = ['quiz', 'mock'];
const TOTAL_TASKS = ALL_SUBJECT_PDFS.length * MODES.length;

export function BulkBookPackBuilder() {
  const [running, setRunning] = useState(false);
  const [completedTasks, setCompletedTasks] = useState(0);
  const [current, setCurrent] = useState<{ title: string; mode: BookPackMode; count: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let active = true;
    const countCompleted = async () => {
      let completed = 0;
      for (const pdf of ALL_SUBJECT_PDFS) {
        const pack = await readOfflineBookPack(pdf.id).catch(() => null);
        if ((pack?.quizQuestions?.length ?? 0) >= 500) completed += 1;
        if ((pack?.mockQuestions?.length ?? 0) >= 500) completed += 1;
      }
      if (active) setCompletedTasks(completed);
    };
    void countCompleted();
    return () => { active = false; };
  }, []);

  const pause = () => {
    abortRef.current?.abort();
    setNotice('Generation paused. Already saved batches are safe; press Resume to continue.');
  };

  const runAll = async () => {
    if (running) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true);
    setError(null);
    setNotice('Checking saved packs and resuming from the last saved batch…');
    let completed = 0;
    try {
      for (const pdf of ALL_SUBJECT_PDFS) {
        for (const mode of MODES) {
          if (controller.signal.aborted) throw new DOMException('Generation paused.', 'AbortError');
          let pack = await readOfflineBookPack(pdf.id);
          if (!pack) {
            pack = {
              pdfId: pdf.id,
              quizQuestions: [...(pdf.quizQuestions || [])],
              mockQuestions: [],
              updatedAt: '',
            };
            await saveOfflineBookPack(pack);
          }
          if (mode === 'quiz' && pack.quizQuestions.length === 0 && pdf.quizQuestions?.length) {
            pack = { ...pack, quizQuestions: [...pdf.quizQuestions] };
            await saveOfflineBookPack(pack);
          }
          const existing = mode === 'quiz' ? pack.quizQuestions.length : pack.mockQuestions.length;
          if (existing >= 500) {
            completed += 1;
            setCompletedTasks(completed);
            continue;
          }

          setCurrent({ title: pdf.titleEn, mode, count: existing });
          setNotice('Processing ' + pdf.titleEn + ' · ' + (mode === 'quiz' ? 'Quiz' : 'Mock') + '…');
          await buildOfflineBookPack(pdf, mode, (count) => {
            setCurrent({ title: pdf.titleEn, mode, count });
          }, controller.signal);
          completed += 1;
          setCompletedTasks(completed);
        }
      }
      setCurrent(null);
      setNotice('All possible book packs are complete. Completed ' + completed + ' of ' + TOTAL_TASKS + ' packs.');
    } catch (err) {
      if (controller.signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
        setNotice('Paused. Saved questions will resume from the next batch.');
      } else {
        setError(err instanceof Error ? err.message : 'Could not complete the book question queue.');
      }
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  };

  const liveFraction = current ? Math.min(1, current.count / 500) : 0;
  const progressPercent = Math.round(((completedTasks + liveFraction) / TOTAL_TASKS) * 100);

  return (
    <section className="glass-panel premium-enter overflow-hidden rounded-2xl border border-emerald-200/70 p-5 dark:border-emerald-900/60 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"><Database className="h-5 w-5" /></span>
          <div>
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400"><Sparkles className="h-3.5 w-3.5" /> Full library question builder</p>
            <h2 className="mt-1 font-bangla text-xl font-bold text-slate-900 dark:text-white">সব PDF বইয়ের Quiz + Mock তৈরি করো</h2>
            <p className="mt-1 max-w-2xl font-bangla text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {ALL_SUBJECT_PDFS.length}টি বই × প্রতিটিতে ৫০০ Quiz + ৫০০ Mock। ২০টি করে প্রশ্ন তৈরি হবে, প্রতিটি batch device-এ save হবে। Pause করলে পরে Resume করা যাবে।
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {running ? (
            <button type="button" onClick={pause} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 text-xs font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200"><Pause className="h-4 w-4" /> Pause</button>
          ) : (
            <button type="button" onClick={() => void runAll()} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"><Play className="h-4 w-4" /> {completedTasks ? 'Resume / Continue' : 'Generate all packs'}</button>
          )}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white/80 p-3 dark:border-slate-800 dark:bg-slate-950/60"><BookOpen className="h-4 w-4 text-emerald-700 dark:text-emerald-400" /><p className="mt-2 text-lg font-bold tabular-nums text-slate-900 dark:text-white">{ALL_SUBJECT_PDFS.length}</p><p className="text-[10px] text-slate-500 dark:text-slate-400">PDF books</p></div>
        <div className="rounded-xl border border-slate-200 bg-white/80 p-3 dark:border-slate-800 dark:bg-slate-950/60"><Target className="h-4 w-4 text-emerald-700 dark:text-emerald-400" /><p className="mt-2 text-lg font-bold tabular-nums text-slate-900 dark:text-white">{(ALL_SUBJECT_PDFS.length * 1000).toLocaleString()}</p><p className="text-[10px] text-slate-500 dark:text-slate-400">Target questions</p></div>
        <div className="rounded-xl border border-slate-200 bg-white/80 p-3 dark:border-slate-800 dark:bg-slate-950/60"><CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" /><p className="mt-2 text-lg font-bold tabular-nums text-slate-900 dark:text-white">{completedTasks}/{TOTAL_TASKS}</p><p className="text-[10px] text-slate-500 dark:text-slate-400">Completed packs</p></div>
        <div className="rounded-xl border border-slate-200 bg-white/80 p-3 dark:border-slate-800 dark:bg-slate-950/60"><Loader2 className={`h-4 w-4 text-emerald-700 dark:text-emerald-400 ${running ? 'animate-spin' : ''}`} /><p className="mt-2 text-lg font-bold tabular-nums text-slate-900 dark:text-white">{progressPercent}%</p><p className="text-[10px] text-slate-500 dark:text-slate-400">Queue progress</p></div>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"><div className="h-full rounded-full bg-emerald-600 transition-all duration-300" style={{ width: progressPercent + '%' }} /></div>
      {current && <p className="mt-3 text-xs font-semibold text-slate-700 dark:text-slate-200">{current.title} · {current.mode.toUpperCase()} · {current.count}/500</p>}
      {notice && <p role="status" className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">{notice}</p>}
      {error && <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{error}</p>}
      <p className="mt-3 text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">প্রশ্নের লক্ষ্য ৩৩,০০০। কোনো ছোট/scan PDF থেকে ৫০০টি পৃথক, source-supported প্রশ্ন না পাওয়া গেলে builder বানানো প্রশ্ন যোগ করবে না; সেই pack-এ error দেখাবে। Gemini API connected থাকতে হবে এবং generation চলাকালে app খোলা রাখতে হবে।</p>
    </section>
  );
}
