import { apiFetch } from '../utils/apiClient';
import { useMemo, useState } from 'react';
import {
  Bookmark,
  Calendar,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Loader2,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  DailyUpdateCategory,
  DailyUpdateItem,
  MistakeEntry,
  PracticeMcq,
} from '../types/bcs';
import { evaluateInstantMcq, filterDailyUpdates } from '../utils/bcsEngine';

interface DailyUpdateViewProps {
  updates: DailyUpdateItem[];
  bookmarkedIds: string[];
  onToggleBookmark: (id: string) => void;
  onAddUpdate: (item: DailyUpdateItem) => void;
  onRecordMistake: (mistake: Omit<MistakeEntry, 'id' | 'loggedAt'>) => void;
  onMcqAttempted?: (isCorrect: boolean) => void;
}

const SYLLABUS_TAGS = [
  'All',
  'Education',
  'BangladeshAffairs',
  'International',
  'Economy',
  'Constitution',
  'ScienceTech',
  'Environment',
];

export function DailyUpdateView({
  updates,
  bookmarkedIds,
  onToggleBookmark,
  onAddUpdate,
  onRecordMistake,
  onMcqAttempted,
}: DailyUpdateViewProps) {
  const [selectedDate, setSelectedDate] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<DailyUpdateCategory | 'All'>('All');
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [onlyBookmarked, setOnlyBookmarked] = useState<boolean>(false);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // AI Generator state
  const [aiCategory, setAiCategory] = useState<DailyUpdateCategory>('Daily Education');
  const [aiTopic, setAiTopic] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const availableDates = useMemo(() => {
    const dates = Array.from(new Set(updates.map((u) => u.date))).sort((a, b) =>
      b.localeCompare(a)
    );
    return ['All', ...dates];
  }, [updates]);

  const filteredUpdates = useMemo(
    () =>
      filterDailyUpdates(updates, {
        date: selectedDate,
        categoryType: selectedCategory,
        tag: selectedTag,
        bookmarkedIds,
        onlyBookmarked,
      }),
    [updates, selectedDate, selectedCategory, selectedTag, bookmarkedIds, onlyBookmarked]
  );

  const handleAnswerMcq = (mcq: PracticeMcq, optionIdx: number) => {
    if (mcqAnswers[mcq.id] !== undefined) return;
    setMcqAnswers((prev) => ({ ...prev, [mcq.id]: optionIdx }));
    const isCorrect = optionIdx === mcq.correctIndex;
    onMcqAttempted?.(isCorrect);
    if (!isCorrect) {
      onRecordMistake({
        question: mcq.question,
        options: mcq.options,
        correctIndex: mcq.correctIndex,
        selectedIndex: optionIdx,
        explanation: mcq.explanation,
        subject: mcq.subject || 'Current Affairs',
        source: 'Daily Update',
      });
    }
  };

  const handleGenerateAiBriefing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await apiFetch('/api/gemini/daily-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryType: aiCategory,
          focusTopic: aiTopic.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to generate AI daily briefing.');
      }
      const mcqs: PracticeMcq[] = (data.practiceMcqs || []).map(
        (m: Omit<PracticeMcq, 'id'>, idx: number) => ({
          ...m,
          id: `${data.id}-mcq-${idx}`,
        })
      );
      onAddUpdate({
        ...data,
        practiceMcqs: mcqs,
      });
      setAiTopic('');
      setSelectedCategory('All');
      setSelectedTag('All');
      setSelectedDate('All');
      setOnlyBookmarked(false);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach AI Daily Update service.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Editorial Header Split */}
      <section className="grid grid-cols-1 gap-6 overflow-hidden rounded-2xl border border-slate-200 bg-white lg:grid-cols-12 lg:items-stretch dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Live headlines + source-linked study briefings
            </p>
            <h1 className="mt-1 font-bangla text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white [text-wrap:balance]">
              আজকের আপডেট ও ডেইলি এডুকেশন (AI Daily Update)
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              বাংলাদেশ ও আন্তর্জাতিক সংবাদ, শিক্ষা-সংক্রান্ত ঘোষণা এবং মূল সূত্রের link এক জায়গায়। শুধু headline থেকে কোনো তথ্য বা quiz answer অনুমান করা হয় না।
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950">
              {(['All', 'Daily Education', 'Current Affairs'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {cat === 'Daily Education' && <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />}
                  {cat === 'All' ? 'All Briefings' : cat}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setOnlyBookmarked((b) => !b)}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                onlyBookmarked
                  ? 'border-emerald-700 bg-emerald-700 text-white dark:border-emerald-600 dark:bg-emerald-600'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              Saved ({bookmarkedIds.length})
            </button>
          </div>
        </div>

        <div className="relative min-h-[200px] bg-slate-100 lg:col-span-5 dark:bg-slate-950">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/bcs_education_campus_1795849431429.jpg"
              alt="Heritage brick university architecture in Bangladesh at golden hour"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="h-full w-full object-cover lg:h-full"
            />
          ) : (
            <div className="flex h-full min-h-[200px] items-center justify-center bg-emerald-900 text-white">
              <GraduationCap className="h-10 w-10 text-emerald-300" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 text-white">
            <p className="font-bangla text-sm font-semibold">
              দৈনিক শিক্ষা সংবাদ, পরীক্ষা রুটিন ও কারেন্ট অ্যাফেয়ার্স একসাথে
            </p>
          </div>
        </div>
      </section>

      {/* Source-linked Daily Update & Education Briefing */}
      <form
        onSubmit={handleGenerateAiBriefing}
        className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="shrink-0">
            <label htmlFor="ai-update-cat" className="sr-only">
              Briefing Type
            </label>
            <select
              id="ai-update-cat"
              value={aiCategory}
              onChange={(e) => setAiCategory(e.target.value as DailyUpdateCategory)}
              className="min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="Daily Education">AI Daily Education (শিক্ষা সংবাদ)</option>
              <option value="Current Affairs">AI Current Affairs (আজকের আপডেট)</option>
            </select>
          </div>

          <label htmlFor="ai-update-topic" className="sr-only">
            Optional topic or paste news text
          </label>
          <input
            id="ai-update-topic"
            type="text"
            value={aiTopic}
            onChange={(e) => setAiTopic(e.target.value)}
            placeholder="Optional topic (e.g. ৪৭তম বিসিএস সিলেবাস, প্রাইমারি পরীক্ষা, বাজেট ২০২৬)..."
            className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />

          <button
            type="submit"
            disabled={aiLoading}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap shrink-0 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Fetch Live BD News &amp; Briefing
          </button>
        </div>

        {aiError && (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
            {aiError}
          </p>
        )}
      </form>

      {/* Filters: Date Picker & Syllabus Tag Segmented Bar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <Calendar className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          <label htmlFor="daily-date-filter" className="sr-only">
            Filter by Date
          </label>
          <select
            id="daily-date-filter"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {availableDates.map((d) => (
              <option key={d} value={d}>
                {d === 'All' ? 'All Dates' : d}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
          {SYLLABUS_TAGS.map((tag) => {
            const active = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {tag === 'All' ? 'All Tags' : `#${tag}`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Feed */}
      {filteredUpdates.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-base font-medium text-slate-800 dark:text-slate-200">
            No daily updates match your selected filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedDate('All');
              setSelectedCategory('All');
              setSelectedTag('All');
              setOnlyBookmarked(false);
            }}
            className="mt-4 min-h-[40px] rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredUpdates.map((item) => {
            const isBookmarked = bookmarkedIds.includes(item.id);
            return (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                {/* Unboxed Metadata Line */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {item.categoryType ?? 'Current Affairs'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{item.date}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.source}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">
                      {item.syllabusTags.map((t) => `#${t}`).join(' · ')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.readMinutes} min read</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(item.id)}
                    aria-label={isBookmarked ? `Remove bookmark for ${item.titleEn}` : `Bookmark ${item.titleEn}`}
                    className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border transition-colors ${
                      isBookmarked
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Bookmark className="h-4 w-4" fill={isBookmarked ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <h2 className="mt-3 font-bangla text-xl font-bold text-slate-900 dark:text-white">
                  {item.titleBn}
                </h2>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{item.titleEn}</p>

                {/* Quick Summary */}
                <div className="mt-5 space-y-2.5">
                  <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Quick Summary (Exam Focus)
                  </h3>
                  <ul className="space-y-2 font-bangla text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
                    {item.summaryPoints.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-700 dark:bg-emerald-400" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Daily Practice MCQs with Unmistakable Wrong/Correct Feedback */}
                {item.practiceMcqs.length > 0 && (
                  <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
                    <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Daily Practice MCQs ({item.practiceMcqs.length})
                    </h3>
                    <div className="mt-4 space-y-5">
                      {item.practiceMcqs.map((mcq, mIdx) => {
                        const chosen = mcqAnswers[mcq.id];
                        const isAnswered = chosen !== undefined;
                        const feedback = isAnswered
                          ? evaluateInstantMcq(mcq.options, mcq.correctIndex, chosen)
                          : null;
                        return (
                          <div key={mcq.id} className="space-y-3">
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
                                    onClick={() => handleAnswerMcq(mcq, optIdx)}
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
                                      (আপনার উত্তর: {feedback.selectedLabel} · সঠিক উত্তর: {feedback.correctLabel} · AI Mistake Book-এ যুক্ত)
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
                  </div>
                )}

                {(item.sourceUrl || (item.groundingSources && item.groundingSources.length > 0)) && (
                  <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3.5 text-xs dark:border-slate-800">
                    {item.sourceUrl && (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700/30 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                      >
                        মূল সংবাদ / বিজ্ঞপ্তি খুলুন
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                    {item.groundingSources && item.groundingSources.length > 0 && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">Source Links:</span>
                        {item.groundingSources.map((src, sIdx) => (
                          <a
                            key={sIdx}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-emerald-700 hover:underline dark:text-emerald-400"
                          >
                            {src.title}
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
