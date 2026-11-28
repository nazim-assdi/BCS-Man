import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Crown,
  FileText,
  Flame,
  History,
  Moon,
  RotateCw,
  Sparkles,
  Sun,
  Target,
  Timer,
} from 'lucide-react';
import {
  DAILY_FLASHCARDS,
  MOCK_EXAM_PRESETS,
  PREVIOUS_YEARS_QB,
} from '../data/bcsData';
import { ALL_SUBJECT_PDFS } from '../data/bcsPdfData';
import type { AppTab, StudySubTab } from '../types/bcs';

interface HomeDashboardProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  streakDays: number;
  mistakesCount: number;
  bookmarkedCount: number;
  savedPdfCount: number;
  dailyUpdateCount: number;
  activeJobsCount: number;
  solvedCount: number;
  correctCount: number;
  dailyGoal: number;
  isPremium: boolean;
  onOpenPremium: () => void;
  onNavigate: (tab: AppTab, subTab?: StudySubTab) => void;
}

export function HomeDashboard({
  theme,
  onToggleTheme,
  streakDays,
  mistakesCount,
  bookmarkedCount,
  savedPdfCount,
  dailyUpdateCount,
  activeJobsCount,
  solvedCount,
  correctCount,
  dailyGoal,
  isPremium,
  onOpenPremium,
  onNavigate,
}: HomeDashboardProps) {
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const currentCard = DAILY_FLASHCARDS[cardIndex];
  const accuracyPercent = solvedCount > 0 ? Math.round((correctCount / solvedCount) * 100) : 0;
  const goalProgressPercent = Math.min(100, Math.round((solvedCount / Math.max(1, dailyGoal)) * 100));

  const handleNextCard = () => {
    setIsFlipped(false);
    setCardIndex((prev) => (prev + 1) % DAILY_FLASHCARDS.length);
  };

  const handlePrevCard = () => {
    setIsFlipped(false);
    setCardIndex((prev) => (prev - 1 + DAILY_FLASHCARDS.length) % DAILY_FLASHCARDS.length);
  };

  return (
    <div className="space-y-8">
      {/* Workspace Utility Strip (Theme, Streak, Daily Goal Progress, Premium Status) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
            <Flame className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span className="tabular-nums">{streakDays}</span> Day Streak
          </span>
          <button
            type="button"
            onClick={() => onNavigate('study-exam', 'study-planner')}
            className="inline-flex items-center gap-1.5 font-medium text-emerald-700 hover:underline dark:text-emerald-400 tabular-nums whitespace-nowrap"
          >
            <Target className="h-4 w-4" aria-hidden="true" />
            Goal: {solvedCount}/{dailyGoal} MCQs ({goalProgressPercent}%)
          </button>
          <span className="tabular-nums whitespace-nowrap">
            Accuracy: {accuracyPercent}%
          </span>
          <span className="tabular-nums whitespace-nowrap">
            {mistakesCount} {mistakesCount === 1 ? 'Mistake' : 'Mistakes'}
          </span>
          <span className="tabular-nums whitespace-nowrap">
            {bookmarkedCount} Saved Updates · {savedPdfCount} PDFs
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenPremium}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Crown className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            {isPremium ? 'Pro Active' : 'Upgrade via bKash / Nagad'}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                Light Mode
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-slate-700" aria-hidden="true" />
                Dark Mode
              </>
            )}
          </button>
        </div>
      </div>

      {/* Quick Access Grid (6 Core Learning Modules) */}
      <section aria-labelledby="quick-access-heading" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="quick-access-heading" className="text-lg font-semibold text-slate-900 dark:text-white">
            Complete Learning Modules
          </h2>
          <span className="font-bangla text-xs text-slate-500 dark:text-slate-400">
            সম্পূর্ণ প্রস্তুতি ও অনুশীলন মডিউল
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              titleBn: 'বিষয়ভিত্তিক নোট ও AI টিউটর',
              titleEn: '9 Core Subjects + Voice & Chat',
              meta: 'Syllabus Checklist · Subject PDFs · AI Tutor',
              icon: BookOpen,
              action: () => onNavigate('study-exam', 'subjects'),
            },
            {
              titleBn: 'অনলাইন স্টাডি PDF লাইব্রেরি',
              titleEn: 'Online Subject PDF Library',
              meta: `${ALL_SUBJECT_PDFS.length} Curated NCTB, Constitution & Handnote PDFs`,
              icon: FileText,
              action: () => onNavigate('pdf-library'),
            },
            {
              titleBn: 'মডেল টেস্ট ও আনলিমিটেড কুইজ',
              titleEn: 'Mock & AI Quiz Engine',
              meta: `${MOCK_EXAM_PRESETS.length} Presets · Instant Wrong Feedback · AI +10 Quiz`,
              icon: Timer,
              action: () => onNavigate('study-exam', 'mock-test'),
            },
            {
              titleBn: 'বিগত প্রশ্নব্যাংক আর্কাইভ',
              titleEn: 'Previous Years Question Bank',
              meta: `${PREVIOUS_YEARS_QB.length}+ MCQs · 10th–46th BCS · Primary · NTRCA`,
              icon: History,
              action: () => onNavigate('study-exam', 'question-bank'),
            },
            {
              titleBn: 'দৈনিক আপডেট ও শিক্ষা সংবাদ',
              titleEn: 'AI Daily Update & Education',
              meta: `${dailyUpdateCount} Briefings · Current Affairs · Practice MCQs`,
              icon: Sparkles,
              action: () => onNavigate('daily-update'),
            },
            {
              titleBn: 'সকল সরকারি চাকরির খবর',
              titleEn: 'All Govt Job Circulars',
              meta: `${activeJobsCount} Active Circulars · BCS, Bank, Primary, NTRCA`,
              icon: Briefcase,
              action: () => onNavigate('job-circulars'),
            },
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.titleEn}
                type="button"
                onClick={tile.action}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-emerald-600/50 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500/50 dark:hover:bg-slate-800/80"
              >
                <div className="flex items-center justify-between">
                  <Icon className="h-5 w-5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  <ArrowRight
                    className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-700 dark:group-hover:text-emerald-400"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-4">
                  <div className="font-bangla text-base font-semibold text-slate-900 dark:text-white">
                    {tile.titleBn}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                    {tile.titleEn}
                  </div>
                  <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">{tile.meta}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Daily Flashcard Widget & Smart Revision Bridge */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Daily High-Yield Flashcard
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {currentCard.subject} · Card {cardIndex + 1} of {DAILY_FLASHCARDS.length}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevCard}
                className="min-h-[40px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={handleNextCard}
                className="min-h-[40px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Next Card
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsFlipped((f) => !f)}
            aria-label="Flip flashcard to reveal answer"
            className="mt-4 flex min-h-[190px] w-full flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-6 text-left transition-colors hover:border-emerald-600/40 dark:border-slate-800 dark:bg-slate-950"
          >
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-bangla font-medium text-emerald-700 dark:text-emerald-400">
                {isFlipped ? 'উত্তর ও মনে রাখার কৌশল' : currentCard.frontTitle}
              </span>
              <span className="inline-flex items-center gap-1">
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                Tap to {isFlipped ? 'see question' : 'reveal answer'}
              </span>
            </div>

            <div className="my-4">
              {!isFlipped ? (
                <p className="font-bangla text-lg font-semibold leading-relaxed text-slate-900 dark:text-white">
                  {currentCard.frontPrompt}
                </p>
              ) : (
                <div className="space-y-3">
                  <p className="font-bangla text-xl font-bold text-emerald-700 dark:text-emerald-400">
                    {currentCard.backAnswer}
                  </p>
                  <p className="font-bangla text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {currentCard.memoryTip}
                  </p>
                </div>
              )}
            </div>

            <div className="text-xs text-slate-400 dark:text-slate-500">
              High-yield BCS Prelims recall deck
            </div>
          </button>
        </div>

        {/* Smart Revision, Mistake Book & Study Planner Bridge */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Smart Revision, Battle &amp; Routine
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Talk with the AI Subject Tutor inside any subject, review wrong answers logged automatically in your Mistake Book, track Pomodoro study hours, or compete in 1v1 quiz battles.
            </p>

            <div className="divide-y divide-slate-100 border-t border-b border-slate-100 dark:divide-slate-800 dark:border-slate-800">
              <button
                type="button"
                onClick={() => onNavigate('study-exam', 'subjects')}
                className="flex min-h-[48px] w-full items-center justify-between py-2.5 text-left text-sm font-medium text-slate-800 hover:text-emerald-700 dark:text-slate-200 dark:hover:text-emerald-400"
              >
                <span>9 Subjects AI Voice, Chat &amp; PDFs</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">Talk now →</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('study-exam', 'mistake-book')}
                className="flex min-h-[48px] w-full items-center justify-between py-2.5 text-left text-sm font-medium text-slate-800 hover:text-emerald-700 dark:text-slate-200 dark:hover:text-emerald-400"
              >
                <span>AI Mistake Book (Wrong Answer Log)</span>
                <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
                  {mistakesCount} logged →
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('study-exam', 'study-planner')}
                className="flex min-h-[48px] w-full items-center justify-between py-2.5 text-left text-sm font-medium text-slate-800 hover:text-emerald-700 dark:text-slate-200 dark:hover:text-emerald-400"
              >
                <span>Pomodoro Timer &amp; Study Routine</span>
                <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
                  {solvedCount}/{dailyGoal} today →
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('study-exam', 'quiz-battle')}
                className="flex min-h-[48px] w-full items-center justify-between py-2.5 text-left text-sm font-medium text-slate-800 hover:text-emerald-700 dark:text-slate-200 dark:hover:text-emerald-400"
              >
                <span>1v1 Live Quiz Battle</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">Join arena →</span>
              </button>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Badges: Constitution Pro · 7-Day Consistency</span>
            <button
              type="button"
              onClick={() => onNavigate('study-exam', 'mock-test')}
              className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              Exam Archive →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
