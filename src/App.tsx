import { apiFetch } from './utils/apiClient';
import { useEffect, useState } from 'react';
import { DailyUpdateView } from './components/DailyUpdateView';
import { GeminiApiSettings } from './components/GeminiApiSettings';
import { HeaderNav } from './components/HeaderNav';
import { HomeDashboard } from './components/HomeDashboard';
import { JobCircularsView } from './components/JobCircularsView';
import { PdfLibraryView } from './components/PdfLibraryView';
import { PremiumModal } from './components/PremiumModal';
import { StudyExamView } from './components/StudyExamView';
import type {
  AppTab,
  DailyUpdateItem,
  ExamTrack,
  JobCircularItem,
  MistakeEntry,
  PastQuestionItem,
  StudySubTab,
} from './types/bcs';
import { calculateDeadlineDaysLeft, mergePastQuestionArchives } from './utils/bcsEngine';

const STORAGE_KEYS = {
  theme: 'bcsman_theme_v1',
  bookmarks: 'bcsman_bookmarks_v1',
  mistakes: 'bcsman_mistakes_v1',
  premium: 'bcsman_premium_v1',
  savedPdfs: 'bcsman_saved_pdfs_v1',
  solvedStats: 'bcsman_solved_stats_v1',
  dailyGoal: 'bcsman_daily_goal_v1',
  onlinePastQs: 'bcsman_online_past_qs_v1',
  dailyUpdates: 'bcsman_daily_updates_v1',
  jobCirculars: 'bcsman_job_circulars_v1',
};

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}


function getBangladeshTodayIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [showGeminiSettings, setShowGeminiSettings] = useState(false);
  const [studySubTab, setStudySubTab] = useState<StudySubTab>('subjects');
  const [requestedExamTrack, setRequestedExamTrack] = useState<ExamTrack | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = window.localStorage.getItem(STORAGE_KEYS.theme);
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [dailyUpdates, setDailyUpdates] = useState<DailyUpdateItem[]>(() =>
    readJsonStorage<DailyUpdateItem[]>(STORAGE_KEYS.dailyUpdates, [])
  );
  const [jobCirculars, setJobCirculars] = useState<JobCircularItem[]>(() =>
    readJsonStorage<JobCircularItem[]>(STORAGE_KEYS.jobCirculars, []).filter(
      (job) => Boolean(job.deadlineDate) && job.deadlineDate >= getBangladeshTodayIso()
    )
  );

  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() =>
    readJsonStorage<string[]>(STORAGE_KEYS.bookmarks, ['du-2026-11-27-1'])
  );

  const [savedPdfIds, setSavedPdfIds] = useState<string[]>(() =>
    readJsonStorage<string[]>(STORAGE_KEYS.savedPdfs, ['pdf-ba-constitution', 'pdf-bn-grammar'])
  );

  const [solvedStats, setSolvedStats] = useState<{ solved: number; correct: number }>(() =>
    readJsonStorage<{ solved: number; correct: number }>(STORAGE_KEYS.solvedStats, {
      solved: 12,
      correct: 10,
    })
  );

  const [dailyGoal, setDailyGoal] = useState<number>(() => {
    const raw = window.localStorage.getItem(STORAGE_KEYS.dailyGoal);
    const parsed = raw ? Number.parseInt(raw, 10) : 30;
    return Number.isFinite(parsed) && parsed >= 10 ? parsed : 30;
  });

  const [mistakes, setMistakes] = useState<MistakeEntry[]>(() =>
    readJsonStorage<MistakeEntry[]>(STORAGE_KEYS.mistakes, [
      {
        id: 'seed-mistake-1',
        question: 'বাংলাদেশের সংবিধানের কোন অনুচ্ছেদে ‘ন্যায়পাল’ (Ombudsman) নিয়োগের বিধান রয়েছে?',
        options: ['অনুচ্ছেদ ৭০', 'অনুচ্ছেদ ৭৭', 'অনুচ্ছেদ ৮৮', 'অনুচ্ছেদ ১০২'],
        correctIndex: 1,
        selectedIndex: 0,
        explanation:
          'সংবিধানের ৭৭ অনুচ্ছেদে সংসদ কর্তৃক আইন দ্বারা ন্যায়পাল (Ombudsman) পদ প্রতিষ্ঠার বিধান বর্ণিত রয়েছে।',
        subject: 'Bangladesh Affairs',
        loggedAt: '2026-11-26T09:30:00Z',
        source: 'Question Bank',
      },
    ])
  );

  const [onlinePastQuestions, setOnlinePastQuestions] = useState<PastQuestionItem[]>(() =>
    readJsonStorage<PastQuestionItem[]>(STORAGE_KEYS.onlinePastQs, [])
  );

  const [isPremium, setIsPremium] = useState<boolean>(
    () => window.localStorage.getItem(STORAGE_KEYS.premium) === 'true'
  );
  const [showPremiumModal, setShowPremiumModal] = useState(false);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem(STORAGE_KEYS.theme, theme);
  }, [theme]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarkedIds));
  }, [bookmarkedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.dailyUpdates, JSON.stringify(dailyUpdates.slice(0, 100)));
    } catch {
      // Retain in-memory updates if the browser storage quota is exceeded.
    }
  }, [dailyUpdates]);

  useEffect(() => {
    try {
      const activeJobs = jobCirculars.filter(
        (job) => Boolean(job.deadlineDate) && job.deadlineDate >= getBangladeshTodayIso()
      );
      window.localStorage.setItem(STORAGE_KEYS.jobCirculars, JSON.stringify(activeJobs));
    } catch {
      // Retain in-memory circulars if the browser storage quota is exceeded.
    }
  }, [jobCirculars]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.savedPdfs, JSON.stringify(savedPdfIds));
  }, [savedPdfIds]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.solvedStats, JSON.stringify(solvedStats));
  }, [solvedStats]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.dailyGoal, String(dailyGoal));
  }, [dailyGoal]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.mistakes, JSON.stringify(mistakes));
  }, [mistakes]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.onlinePastQs, JSON.stringify(onlinePastQuestions));
  }, [onlinePastQuestions]);

  // Auto-sync live Bangladesh Daily Updates & Govt Job Circulars on mount
  useEffect(() => {
    let active = true;
    async function syncLiveFeeds() {
      const [updatesRes, jobsRes] = await Promise.allSettled([
        apiFetch('/api/live/daily-updates').then((r) => (r.ok ? r.json() : null)),
        apiFetch('/api/live/jobs').then((r) => (r.ok ? r.json() : null)),
      ]);
      if (!active) return;
      setJobCirculars((prev) => prev.filter((job) => Boolean(job.deadlineDate) && job.deadlineDate >= getBangladeshTodayIso()));

      if (updatesRes.status === 'fulfilled' && Array.isArray(updatesRes.value?.updates) && updatesRes.value.updates.length > 0) {
        const incoming = updatesRes.value.updates as DailyUpdateItem[];
        setDailyUpdates((prev) => {
          const seen = new Set(prev.map((u) => u.titleBn.trim()));
          const fresh = incoming.filter((u) => !seen.has(u.titleBn.trim()));
          return fresh.length > 0 ? [...fresh, ...prev] : prev;
        });
      }

      if (jobsRes.status === 'fulfilled' && Array.isArray(jobsRes.value?.circulars) && jobsRes.value.circulars.length > 0) {
        const incoming = jobsRes.value.circulars as JobCircularItem[];
        setJobCirculars((prev) => {
          const seen = new Set(prev.map((j) => j.circularUrl || j.id));
          const fresh = incoming.filter((j) => !seen.has(j.circularUrl || j.id));
          return (fresh.length > 0 ? [...fresh, ...prev] : prev).filter(
            (job) => Boolean(job.deadlineDate) && job.deadlineDate >= getBangladeshTodayIso()
          );
        });
      }
    }
    void syncLiveFeeds();
    const refreshTimer = window.setInterval(() => void syncLiveFeeds(), 6 * 60 * 60 * 1000);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
    };
  }, []);

  const handleToggleBookmark = (id: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSavePdf = (id: string) => {
    setSavedPdfIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleMcqAttempted = (isCorrect: boolean) => {
    setSolvedStats((prev) => ({
      solved: prev.solved + 1,
      correct: prev.correct + (isCorrect ? 1 : 0),
    }));
  };

  const handleAddDailyUpdate = (item: DailyUpdateItem) => {
    setDailyUpdates((prev) => {
      const filtered = prev.filter((p) => p.titleBn.trim() !== item.titleBn.trim());
      return [item, ...filtered];
    });
  };

  const handleAddJobs = (newJobs: JobCircularItem[]) => {
    setJobCirculars((prev) => {
      const newTitles = new Set(newJobs.map((j) => j.postName.trim()));
      const filtered = prev.filter((p) => !newTitles.has(p.postName.trim()));
      return [...newJobs, ...filtered];
    });
  };

  const handleAddOnlinePastQuestions = (incoming: PastQuestionItem[]) => {
    setOnlinePastQuestions((prev) => mergePastQuestionArchives(prev, incoming));
  };

  const handleRecordMistake = (entry: Omit<MistakeEntry, 'id' | 'loggedAt'>) => {
    setMistakes((prev) => {
      if (prev.some((m) => m.question === entry.question)) return prev;
      return [
        {
          ...entry,
          id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          loggedAt: new Date().toISOString(),
        },
        ...prev,
      ];
    });
  };

  const handleRemoveMistake = (id: string) => {
    setMistakes((prev) => prev.filter((m) => m.id !== id));
  };

  const handleNavigate = (tab: AppTab, subTab?: StudySubTab) => {
    setActiveTab(tab);
    if (subTab) {
      setStudySubTab(subTab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePracticeRelatedExam = (track: ExamTrack) => {
    setRequestedExamTrack(track);
    setStudySubTab('mock-test');
    setActiveTab('study-exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeJobsCount = jobCirculars.filter(
    (j) => !calculateDeadlineDaysLeft(j.deadlineDate).isExpired
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <HeaderNav
        activeTab={activeTab}
        onSelectTab={(tab) => handleNavigate(tab)}
        onStartMockTest={() => handleNavigate('study-exam', 'mock-test')}
        onOpenApiSettings={() => setShowGeminiSettings(true)}
      />
      <GeminiApiSettings open={showGeminiSettings} onClose={() => setShowGeminiSettings(false)} />

      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 md:pb-12 lg:px-8">
        {activeTab === 'dashboard' && (
          <HomeDashboard
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            streakDays={14}
            mistakesCount={mistakes.length}
            bookmarkedCount={bookmarkedIds.length}
            savedPdfCount={savedPdfIds.length}
            dailyUpdateCount={dailyUpdates.length}
            activeJobsCount={activeJobsCount}
            solvedCount={solvedStats.solved}
            correctCount={solvedStats.correct}
            dailyGoal={dailyGoal}
            isPremium={isPremium}
            onOpenPremium={() => setShowPremiumModal(true)}
            onNavigate={handleNavigate}
          />
        )}

        {activeTab === 'daily-update' && (
          <DailyUpdateView
            updates={dailyUpdates}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
            onAddUpdate={handleAddDailyUpdate}
            onRecordMistake={handleRecordMistake}
            onMcqAttempted={handleMcqAttempted}
          />
        )}

        {activeTab === 'job-circulars' && (
          <JobCircularsView
            jobs={jobCirculars}
            onAddJobs={handleAddJobs}
            onPracticeRelatedExam={handlePracticeRelatedExam}
          />
        )}

        {activeTab === 'pdf-library' && (
          <PdfLibraryView
            savedPdfIds={savedPdfIds}
            onToggleSavePdf={handleToggleSavePdf}
            onlinePastQuestions={onlinePastQuestions}
            onAddOnlinePastQuestions={handleAddOnlinePastQuestions}
            onRecordMistake={handleRecordMistake}
            onMcqAttempted={handleMcqAttempted}
          />
        )}

        {activeTab === 'study-exam' && (
          <StudyExamView
            activeSubTab={studySubTab}
            onSelectSubTab={setStudySubTab}
            mistakes={mistakes}
            onRecordMistake={handleRecordMistake}
            onRemoveMistake={handleRemoveMistake}
            savedPdfIds={savedPdfIds}
            onToggleSavePdf={handleToggleSavePdf}
            solvedCount={solvedStats.solved}
            correctCount={solvedStats.correct}
            dailyGoal={dailyGoal}
            onChangeDailyGoal={setDailyGoal}
            onMcqAttempted={handleMcqAttempted}
            requestedExamTrack={requestedExamTrack}
            onClearRequestedExamTrack={() => setRequestedExamTrack(null)}
          />
        )}
      </main>

      <footer className="hidden border-t border-slate-200 bg-white py-6 text-xs text-slate-500 md:block dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <span>BCS Man · 10th–46th BCS, Primary, NTRCA, PDF Library &amp; All Govt Jobs</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => handleNavigate('pdf-library')}
              className="hover:text-slate-900 dark:hover:text-white"
            >
              Online PDF Library
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('study-exam', 'subjects')}
              className="hover:text-slate-900 dark:hover:text-white"
            >
              Subject AI Voice &amp; Chat
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('study-exam', 'mock-test')}
              className="hover:text-slate-900 dark:hover:text-white"
            >
              Mock &amp; Quiz Engine
            </button>
            <button
              type="button"
              onClick={() => setShowPremiumModal(true)}
              className="hover:text-slate-900 dark:hover:text-white"
            >
              bKash / Nagad Pro
            </button>
          </div>
        </div>
      </footer>

      <PremiumModal
        isOpen={showPremiumModal}
        isPremium={isPremium}
        onClose={() => setShowPremiumModal(false)}
        onActivatePremium={() => {
          setIsPremium(true);
          window.localStorage.setItem(STORAGE_KEYS.premium, 'true');
        }}
      />
    </div>
  );
}
