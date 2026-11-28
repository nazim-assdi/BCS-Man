import { apiFetch } from '../utils/apiClient';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  CheckSquare,
  Download,
  ExternalLink,
  FileText,
  HelpCircle,
  History,
  Loader2,
  MessageSquare,
  Play,
  Send,
  Sparkles,
  Square,
  Swords,
  Timer,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  BCS_CORE_SUBJECTS,
  MOCK_EXAM_PRESETS,
  MOCK_EXAM_QUESTIONS,
  PREVIOUS_YEARS_QB,
} from '../data/bcsData';
import type {
  ExamQuestion,
  ExamResultSummary,
  ExamTrack,
  MistakeEntry,
  MockExamPreset,
  StudySubTab,
  SubjectPdfResource,
} from '../types/bcs';
import {
  buildQuizQuestions,
  calculateExamResult,
  evaluateInstantMcq,
  filterPastQuestions,
} from '../utils/bcsEngine';
import { PdfReaderModal, type PdfReaderTab } from './PdfReaderModal';
import { StudyPlannerPanel } from './StudyPlannerPanel';
import { SubjectAiTutor } from './SubjectAiTutor';

interface StudyExamViewProps {
  activeSubTab: StudySubTab;
  onSelectSubTab: (sub: StudySubTab) => void;
  mistakes: MistakeEntry[];
  onRecordMistake: (mistake: Omit<MistakeEntry, 'id' | 'loggedAt'>) => void;
  onRemoveMistake: (id: string) => void;
  savedPdfIds: string[];
  onToggleSavePdf: (id: string) => void;
  solvedCount: number;
  correctCount: number;
  dailyGoal: number;
  onChangeDailyGoal: (goal: number) => void;
  onMcqAttempted: (isCorrect: boolean) => void;
  requestedExamTrack?: ExamTrack | null;
  onClearRequestedExamTrack?: () => void;
}

const SUB_TABS: Array<{ id: StudySubTab; label: string; icon: typeof BookOpen }> = [
  { id: 'subjects', label: '9 Core Subjects', icon: BookOpen },
  { id: 'question-bank', label: 'Question Bank', icon: History },
  { id: 'mock-test', label: 'Mock & Quiz Engine', icon: Timer },
  { id: 'mistake-book', label: 'AI Mistake Book', icon: AlertCircle },
  { id: 'doubt-solver', label: 'AI Doubt Solver', icon: MessageSquare },
  { id: 'quiz-battle', label: '1v1 Quiz Battle', icon: Swords },
  { id: 'study-planner', label: 'Study Planner', icon: CalendarCheck2 },
];

const EXAM_TRACKS: Array<{ id: ExamTrack; label: string }> = [
  { id: 'All', label: 'All Exams' },
  { id: 'BCS', label: 'BCS (10th–46th)' },
  { id: 'Primary', label: 'Primary Teacher' },
  { id: 'NTRCA', label: 'NTRCA (নিবন্ধন)' },
  { id: 'Bank & Govt', label: 'Bank & Govt' },
];

export function StudyExamView({
  activeSubTab,
  onSelectSubTab,
  mistakes,
  onRecordMistake,
  onRemoveMistake,
  savedPdfIds,
  onToggleSavePdf,
  solvedCount,
  correctCount,
  dailyGoal,
  onChangeDailyGoal,
  onMcqAttempted,
  requestedExamTrack,
  onClearRequestedExamTrack,
}: StudyExamViewProps) {
  // 1. Subject Notes, Topics & Per-Subject PDFs State
  const [selectedSubjectId, setSelectedSubjectId] = useState(BCS_CORE_SUBJECTS[0].id);
  const [studyImgFailed, setStudyImgFailed] = useState(false);
  const [activePdf, setActivePdf] = useState<SubjectPdfResource | null>(null);
  const [initialPdfTab, setInitialPdfTab] = useState<PdfReaderTab>('pdf');
  const [checkedTopics, setCheckedTopics] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem('bcsman_subject_topics_v1');
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    window.localStorage.setItem('bcsman_subject_topics_v1', JSON.stringify(checkedTopics));
  }, [checkedTopics]);

  // 2. Question Bank State
  const [qbTrack, setQbTrack] = useState<ExamTrack>('All');
  const [qbSubject, setQbSubject] = useState('All');
  const [qbBatch, setQbBatch] = useState('All');
  const [qbSearch, setQbSearch] = useState('');
  const [qbAnswers, setQbAnswers] = useState<Record<string, number>>({});

  // 3. Mock Test & Quiz Engine State
  const [customTrack, setCustomTrack] = useState<ExamTrack>('All');
  const [customSubjectId, setCustomSubjectId] = useState<string>('All');
  const [customNegMark, setCustomNegMark] = useState<number>(0.5);
  const [customMode, setCustomMode] = useState<'practice' | 'exam'>('practice');
  const [customLimit, setCustomLimit] = useState<number>(20);
  const [aiGeneratedQuestions, setAiGeneratedQuestions] = useState<ExamQuestion[]>([]);
  const [aiQuizLoading, setAiQuizLoading] = useState(false);
  const [aiQuizError, setAiQuizError] = useState<string | null>(null);

  const [activeExamTitle, setActiveExamTitle] = useState<string>('BCS & Archive Model Test');
  const [activeExamQuestions, setActiveExamQuestions] = useState<ExamQuestion[]>(
    MOCK_EXAM_QUESTIONS.slice(0, 20)
  );
  const [activeNegMark, setActiveNegMark] = useState<number>(0.5);
  const [activeQuizMode, setActiveQuizMode] = useState<'practice' | 'exam'>('practice');
  const [examStarted, setExamStarted] = useState(false);
  const [examAnswers, setExamAnswers] = useState<Record<string, number>>({});
  const [examSecondsLeft, setExamSecondsLeft] = useState(1200);
  const [examResult, setExamResult] = useState<ExamResultSummary | null>(null);

  // Sync external track request (e.g. from Job Circulars "Practice Mock")
  useEffect(() => {
    if (requestedExamTrack) {
      setCustomTrack(requestedExamTrack);
      setExamStarted(false);
      onClearRequestedExamTrack?.();
    }
  }, [requestedExamTrack, onClearRequestedExamTrack]);

  // 4. Mistake Book AI Quiz State
  const [revisionQuiz, setRevisionQuiz] = useState<ExamQuestion[] | null>(null);
  const [revisionAnswers, setRevisionAnswers] = useState<Record<string, number>>({});
  const [revisionLoading, setRevisionLoading] = useState(false);
  const [revisionError, setRevisionError] = useState<string | null>(null);

  // 5. AI Doubt Solver State
  const [doubtSubject, setDoubtSubject] = useState('Bangla Language & Literature');
  const [doubtInput, setDoubtInput] = useState('');
  const [doubtHistory, setDoubtHistory] = useState<Array<{ role: 'user' | 'model'; text: string }>>([]);
  const [doubtLoading, setDoubtLoading] = useState(false);
  const [doubtError, setDoubtError] = useState<string | null>(null);

  // 6. 1v1 Live Quiz Battle State
  const battleQuestions = useMemo(() => MOCK_EXAM_QUESTIONS.slice(0, 8), []);
  const [battleActive, setBattleActive] = useState(false);
  const [battleRound, setBattleRound] = useState(0);
  const [battleUserScore, setBattleUserScore] = useState(0);
  const [battleOpponentScore, setBattleOpponentScore] = useState(0);
  const [battleFinished, setBattleFinished] = useState(false);
  const [battleSelectedOption, setBattleSelectedOption] = useState<number | null>(null);
  const [battleRoundOpponentCorrect, setBattleRoundOpponentCorrect] = useState<boolean>(false);

  // Combined Extra + Archive pool
  const extraMockPool = useMemo(
    () => [...aiGeneratedQuestions, ...MOCK_EXAM_QUESTIONS],
    [aiGeneratedQuestions]
  );

  // Mock Exam Countdown Timer
  useEffect(() => {
    if (!examStarted || examResult) return;
    if (examSecondsLeft <= 0) {
      const res = calculateExamResult(activeExamQuestions, examAnswers, {}, activeNegMark);
      setExamResult(res);
      return;
    }
    const timer = window.setInterval(() => {
      setExamSecondsLeft((s) => s - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [examStarted, examResult, examSecondsLeft, examAnswers, activeExamQuestions, activeNegMark]);

  const activeSubject = useMemo(
    () => BCS_CORE_SUBJECTS.find((s) => s.id === selectedSubjectId) ?? BCS_CORE_SUBJECTS[0],
    [selectedSubjectId]
  );

  const getSubjectCompletion = (subj: (typeof BCS_CORE_SUBJECTS)[number]) => {
    const customCheckedCount = subj.topicsList.filter(
      (t) => checkedTopics[`${subj.id}::${t}`]
    ).length;
    if (customCheckedCount === 0) {
      return Math.round((subj.completedTopics / subj.topicsCount) * 100);
    }
    return Math.min(
      100,
      Math.round(((subj.completedTopics + customCheckedCount) / (subj.topicsCount + subj.topicsList.length)) * 100)
    );
  };

  const availableBatches = useMemo(() => {
    const set = new Set(
      PREVIOUS_YEARS_QB.filter((q) => qbTrack === 'All' || q.examTrack === qbTrack).map(
        (q) => q.bcsBatch
      )
    );
    return ['All', ...Array.from(set)];
  }, [qbTrack]);

  const filteredQb = useMemo(
    () =>
      filterPastQuestions(PREVIOUS_YEARS_QB, {
        subjectId: qbSubject,
        examTrack: qbTrack,
        bcsBatch: qbBatch,
        search: qbSearch,
      }),
    [qbSubject, qbTrack, qbBatch, qbSearch]
  );

  const customBuiltQuestions = useMemo(
    () =>
      buildQuizQuestions(PREVIOUS_YEARS_QB, extraMockPool, {
        subjectId: customSubjectId,
        examTrack: customTrack,
        limit: customLimit > 0 ? customLimit : undefined,
      }),
    [extraMockPool, customSubjectId, customTrack, customLimit]
  );

  const launchExamSession = (
    questions: ExamQuestion[],
    title: string,
    negativeMark: number,
    durationMinutes: number,
    mode: 'practice' | 'exam' = 'practice'
  ) => {
    if (questions.length === 0) return;
    setActiveExamQuestions(questions);
    setActiveExamTitle(title);
    setActiveNegMark(negativeMark);
    setActiveQuizMode(mode);
    setExamAnswers({});
    setExamResult(null);
    setExamSecondsLeft(Math.max(60, durationMinutes * 60));
    setExamStarted(true);
    onSelectSubTab('mock-test');
  };

  const handleStartPreset = (preset: MockExamPreset) => {
    const qs = buildQuizQuestions(PREVIOUS_YEARS_QB, extraMockPool, {
      subjectId: preset.subjectId,
      examTrack: preset.examTrack,
    });
    launchExamSession(
      qs,
      preset.titleBn,
      preset.negativeMark,
      preset.durationMinutes,
      preset.mode ?? 'exam'
    );
  };

  const handleStartCustomQuiz = () => {
    const subjObj = BCS_CORE_SUBJECTS.find((s) => s.id === customSubjectId);
    const subjLabel = subjObj ? subjObj.nameBn : 'সকল বিষয়';
    const trackLabel = EXAM_TRACKS.find((t) => t.id === customTrack)?.label ?? 'All Exams';
    const durationMin = Math.max(5, customBuiltQuestions.length);
    launchExamSession(
      customBuiltQuestions,
      `${subjLabel} · ${trackLabel}`,
      customNegMark,
      durationMin,
      customMode
    );
  };

  const handleGenerateAiQuiz = async () => {
    if (aiQuizLoading) return;
    setAiQuizLoading(true);
    setAiQuizError(null);
    const subjObj = BCS_CORE_SUBJECTS.find((s) => s.id === customSubjectId);
    try {
      const resp = await apiFetch('/api/gemini/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectId: customSubjectId,
          subjectName: subjObj ? `${subjObj.nameEn} (${subjObj.nameBn})` : 'All 9 Core BCS Subjects',
          examTrack: customTrack === 'All' ? 'BCS, Primary Teacher & NTRCA' : customTrack,
          count: 10,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to generate AI mock questions.');
      }
      const generated = (data.questions || []) as ExamQuestion[];
      if (generated.length > 0) {
        setAiGeneratedQuestions((prev) => [...generated, ...prev]);
        launchExamSession(
          generated,
          `AI Fresh Quiz · ${subjObj ? subjObj.nameBn : 'সকল বিষয়'} (${generated.length} Qs)`,
          customNegMark,
          Math.max(10, generated.length),
          'practice'
        );
      }
    } catch (err) {
      setAiQuizError(err instanceof Error ? err.message : 'Unable to reach AI Quiz service.');
    } finally {
      setAiQuizLoading(false);
    }
  };

  const handleSelectExamAnswer = (q: ExamQuestion, oIdx: number) => {
    if (activeQuizMode === 'practice') {
      if (examAnswers[q.id] !== undefined) return;
      setExamAnswers((prev) => ({ ...prev, [q.id]: oIdx }));
      const isCorrect = oIdx === q.correctIndex;
      onMcqAttempted(isCorrect);
      if (!isCorrect) {
        onRecordMistake({
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          selectedIndex: oIdx,
          explanation: q.explanation,
          subject: q.subject,
          source: 'Mock Test',
        });
      }
    } else {
      setExamAnswers((prev) => ({ ...prev, [q.id]: oIdx }));
    }
  };

  const handleSubmitMockExam = () => {
    const totalBudget = Math.max(60, activeExamQuestions.length * 60);
    const timeSpent = Math.max(1, totalBudget - examSecondsLeft);
    const perQ: Record<string, number> = {};
    const avg = Math.max(1, Math.round(timeSpent / activeExamQuestions.length));
    for (const q of activeExamQuestions) {
      if (examAnswers[q.id] !== undefined) {
        perQ[q.id] = avg;
      }
      const chosen = examAnswers[q.id];
      if (activeQuizMode === 'exam' && chosen !== undefined) {
        const isCorrect = chosen === q.correctIndex;
        onMcqAttempted(isCorrect);
        if (!isCorrect) {
          onRecordMistake({
            question: q.question,
            options: q.options,
            correctIndex: q.correctIndex,
            selectedIndex: chosen,
            explanation: q.explanation,
            subject: q.subject,
            source: 'Mock Test',
          });
        }
      }
    }
    setExamResult(calculateExamResult(activeExamQuestions, examAnswers, perQ, activeNegMark));
  };

  const handleGenerateRevisionQuiz = async () => {
    if (mistakes.length === 0) return;
    setRevisionLoading(true);
    setRevisionError(null);
    setRevisionQuiz(null);
    setRevisionAnswers({});
    try {
      const resp = await apiFetch('/api/gemini/mistake-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mistakes: mistakes.slice(0, 5).map((m) => ({
            subject: m.subject,
            question: m.question,
            explanation: m.explanation,
          })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to generate revision quiz.');
      }
      const mapped: ExamQuestion[] = (data.questions || []).map(
        (q: Omit<ExamQuestion, 'id'>, idx: number) => ({
          ...q,
          id: `rev-${Date.now()}-${idx}`,
        })
      );
      setRevisionQuiz(mapped);
    } catch (err) {
      setRevisionError(err instanceof Error ? err.message : 'Unable to reach AI service.');
    } finally {
      setRevisionLoading(false);
    }
  };

  const handleAskDoubt = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = doubtInput.trim();
    if (!trimmed || doubtLoading) return;

    const nextHistory = [...doubtHistory, { role: 'user' as const, text: trimmed }];
    setDoubtHistory(nextHistory);
    setDoubtInput('');
    setDoubtLoading(true);
    setDoubtError(null);

    try {
      const resp = await apiFetch('/api/gemini/doubt-solver', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          subject: doubtSubject,
          history: doubtHistory,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Gemini AI tutor request failed.');
      }
      setDoubtHistory([...nextHistory, { role: 'model', text: data.answer }]);
    } catch (err) {
      setDoubtError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setDoubtLoading(false);
    }
  };

  const handleBattleAnswer = (optionIdx: number) => {
    if (battleSelectedOption !== null) return;
    const q = battleQuestions[battleRound];
    const userRight = optionIdx === q.correctIndex;
    const opponentRight = battleRound % 3 !== 1;
    setBattleSelectedOption(optionIdx);
    setBattleRoundOpponentCorrect(opponentRight);
    if (userRight) setBattleUserScore((s) => s + 1);
    if (opponentRight) setBattleOpponentScore((s) => s + 1);
    onMcqAttempted(userRight);
    if (!userRight) {
      onRecordMistake({
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        selectedIndex: optionIdx,
        explanation: q.explanation,
        subject: q.subject,
        source: 'Quiz Battle',
      });
    }
  };

  const handleNextBattleRound = () => {
    setBattleSelectedOption(null);
    if (battleRound + 1 >= battleQuestions.length) {
      setBattleFinished(true);
    } else {
      setBattleRound((r) => r + 1);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Header + Sub-Navigation */}
      <div className="space-y-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            10th–46th BCS · Primary Teacher · NTRCA · {PREVIOUS_YEARS_QB.length + aiGeneratedQuestions.length}+ MCQs &amp; Subject PDFs
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            Study, Subject PDFs, Question Bank &amp; Mock Engine
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
          {SUB_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectSubTab(tab.id)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {tab.label}
                {tab.id === 'mistake-book' && mistakes.length > 0 && (
                  <span className="tabular-nums text-emerald-700 dark:text-emerald-400">
                    ({mistakes.length})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. 9 CORE BCS SUBJECTS + PDFs + TOPIC TRACKER + SUBJECT AI VOICE & CHAT */}
      {activeSubTab === 'subjects' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-2">
            <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              9 Core Subjects (Notes · PDFs · AI Tutor)
            </h2>
            <div className="space-y-1.5">
              {BCS_CORE_SUBJECTS.map((subj) => {
                const isSelected = subj.id === activeSubject.id;
                const pct = getSubjectCompletion(subj);
                return (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => setSelectedSubjectId(subj.id)}
                    className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/70 dark:border-emerald-500 dark:bg-emerald-950/40'
                        : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bangla text-sm font-semibold text-slate-900 dark:text-white">
                        {subj.nameBn}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400">
                        {subj.marksAllocation}m
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>{subj.nameEn} · {subj.pdfResources.length} PDFs</span>
                      <span className="tabular-nums">{pct}%</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-8 space-y-5">
            {/* Subject Hero Card */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <div className="grid grid-cols-1 sm:grid-cols-12">
                <div className="sm:col-span-5 bg-slate-100 dark:bg-slate-950">
                  {!studyImgFailed ? (
                    <img
                      src="/src/assets/images/bcs_study_desk_1795845845899.jpg"
                      alt="Organized BCS reference books and study notebook"
                      referrerPolicy="no-referrer"
                      onError={() => setStudyImgFailed(true)}
                      className="h-48 w-full object-cover sm:h-full"
                    />
                  ) : (
                    <div className="flex h-48 items-center justify-center bg-slate-200 dark:bg-slate-800">
                      <BookOpen className="h-8 w-8 text-slate-500" />
                    </div>
                  )}
                </div>
                <div className="flex flex-col justify-between p-6 sm:col-span-7">
                  <div>
                    <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      Syllabus Weight: {activeSubject.marksAllocation} Marks · {activeSubject.pdfResources.length} Online Study PDFs
                    </p>
                    <h2 className="mt-1 font-bangla text-2xl font-bold text-slate-900 dark:text-white">
                      {activeSubject.nameBn}
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{activeSubject.nameEn}</p>
                    <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-emerald-700 transition-all dark:bg-emerald-500"
                        style={{ width: `${getSubjectCompletion(activeSubject)}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const subjQs = buildQuizQuestions(PREVIOUS_YEARS_QB, extraMockPool, {
                          subjectId: activeSubject.id,
                          examTrack: 'All',
                        });
                        launchExamSession(
                          subjQs,
                          `${activeSubject.nameBn} · Instant Practice Quiz`,
                          0.5,
                          Math.max(5, subjQs.length),
                          'practice'
                        );
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      Take {activeSubject.nameEn.split(' ')[0]} Quiz
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const subjQs = buildQuizQuestions(PREVIOUS_YEARS_QB, extraMockPool, {
                          subjectId: activeSubject.id,
                          examTrack: 'All',
                        });
                        launchExamSession(
                          subjQs,
                          `${activeSubject.nameBn} · Timed Model Test`,
                          0.5,
                          Math.max(5, subjQs.length),
                          'exam'
                        );
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                      Timed Mock
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Online Study PDFs for This Subject */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div>
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    Online Textbooks, Syllabus &amp; Formula PDFs
                  </p>
                  <h3 className="mt-0.5 font-bangla text-lg font-bold text-slate-900 dark:text-white">
                    {activeSubject.nameBn} — পড়ার জন্য অনলাইন PDF সমূহ ({activeSubject.pdfResources.length})
                  </h3>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                {activeSubject.pdfResources.map((pdf) => (
                  <div
                    key={pdf.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {pdf.category} · {pdf.pages} · {pdf.sizeLabel}
                      </p>
                      <h4 className="mt-1 font-bangla text-sm font-bold text-slate-900 dark:text-white">
                        {pdf.titleBn}
                      </h4>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{pdf.source}</p>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setInitialPdfTab('pdf');
                          setActivePdf(pdf);
                        }}
                        className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        Open PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setInitialPdfTab('quiz');
                          setActivePdf(pdf);
                        }}
                        className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg border border-emerald-700/30 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 whitespace-nowrap"
                      >
                        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Quiz ({pdf.quizQuestions.length})
                      </button>
                      <a
                        href={pdf.localPdfUrl}
                        download={`${pdf.id}.pdf`}
                        aria-label={`Download ${pdf.titleEn} PDF`}
                        className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        .PDF
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Embedded Subject AI Voice & Chat Tutor */}
            <SubjectAiTutor subject={activeSubject} />

            {/* Interactive Syllabus Topic Tracker */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="font-bangla text-base font-bold text-slate-900 dark:text-white">
                সিলেবাস অধ্যায় চেকলিস্ট (Mark Completed Topics)
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activeSubject.topicsList.map((topic) => {
                  const key = `${activeSubject.id}::${topic}`;
                  const done = !!checkedTopics[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        setCheckedTopics((prev) => ({ ...prev, [key]: !prev[key] }))
                      }
                      className={`flex min-h-[42px] items-center gap-2.5 rounded-lg border px-3 py-2 text-left font-bangla text-xs transition-colors ${
                        done
                          ? 'border-emerald-600/40 bg-emerald-50/70 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                      }`}
                    >
                      {done ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      <span>{topic}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Subject Notes */}
            {activeSubject.keyNotes.map((note, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <h3 className="font-bangla text-lg font-bold text-slate-900 dark:text-white">
                  {note.title}
                </h3>
                <ul className="mt-3 space-y-2.5 font-bangla text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
                  {note.points.map((pt, pIdx) => (
                    <li key={pIdx} className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-700 dark:bg-emerald-400" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. PREVIOUS YEARS QUESTION BANK (112+ QUESTIONS WITH EXPLICIT WRONG/CORRECT) */}
      {activeSubTab === 'question-bank' && (
        <div className="space-y-5">
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950">
                {EXAM_TRACKS.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => {
                      setQbTrack(track.id);
                      setQbBatch('All');
                    }}
                    className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      qbTrack === track.id
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    {track.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={filteredQb.length === 0}
                onClick={() => {
                  const qs = buildQuizQuestions(filteredQb, [], {});
                  launchExamSession(
                    qs,
                    `Archive Practice Quiz (${filteredQb.length} Qs)`,
                    0.5,
                    Math.max(5, qs.length),
                    'practice'
                  );
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Practice Filtered as Quiz ({filteredQb.length})
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                aria-label="Filter Question Bank by Subject"
                value={qbSubject}
                onChange={(e) => setQbSubject(e.target.value)}
                className="min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="All">All 9 Subjects</option>
                {BCS_CORE_SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameBn} ({s.nameEn})
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter Question Bank by Exam Batch"
                value={qbBatch}
                onChange={(e) => setQbBatch(e.target.value)}
                className="min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium dark:border-slate-700 dark:bg-slate-950"
              >
                {availableBatches.map((b) => (
                  <option key={b} value={b}>
                    {b === 'All' ? 'All Exam Batches & Years' : b}
                  </option>
                ))}
              </select>

              <input
                type="text"
                aria-label="Search question bank"
                value={qbSearch}
                onChange={(e) => setQbSearch(e.target.value)}
                placeholder="Search question keyword..."
                className="min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="space-y-4">
            {filteredQb.map((q, idx) => {
              const chosen = qbAnswers[q.id];
              const answered = chosen !== undefined;
              const feedback = answered
                ? evaluateInstantMcq(q.options, q.correctIndex, chosen)
                : null;
              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
                >
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {q.bcsBatch} · {q.examTrack} · {q.subjectName}
                  </p>
                  <h3 className="mt-2 font-bangla text-base font-semibold text-slate-900 dark:text-white">
                    {idx + 1}. {q.question}
                  </h3>

                  <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((opt, oIdx) => {
                      const isCorrect = oIdx === q.correctIndex;
                      const isChosen = chosen === oIdx;
                      let cls =
                        'border-slate-200 bg-slate-50 text-slate-800 hover:border-emerald-600/50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200';
                      if (answered) {
                        if (isCorrect) {
                          cls =
                            'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200';
                        } else if (isChosen) {
                          cls =
                            'border-red-600 bg-red-50 text-red-900 dark:border-red-500 dark:bg-red-950/60 dark:text-red-200';
                        } else {
                          cls =
                            'border-slate-200 bg-white text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500';
                        }
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={answered}
                          onClick={() => {
                            setQbAnswers((prev) => ({ ...prev, [q.id]: oIdx }));
                            const right = oIdx === q.correctIndex;
                            onMcqAttempted(right);
                            if (!right) {
                              onRecordMistake({
                                question: q.question,
                                options: q.options,
                                correctIndex: q.correctIndex,
                                selectedIndex: oIdx,
                                explanation: q.explanation,
                                subject: q.subjectName,
                                source: 'Question Bank',
                              });
                            }
                          }}
                          className={`flex min-h-[44px] items-center justify-between gap-2 rounded-lg border px-4 py-2 text-left font-bangla text-sm font-medium transition-colors ${cls}`}
                        >
                          <span>{opt}</span>
                          {answered && isCorrect && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                              <CheckCircle2 className="h-4 w-4" />
                              সঠিক
                            </span>
                          )}
                          {answered && isChosen && !isCorrect && (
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
                      className={`mt-4 rounded-xl border p-4 font-bangla text-sm leading-relaxed ${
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
                        {q.explanation}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. EXPANDED MOCK & QUIZ ENGINE (112+ ARCHIVE + AI QUIZ GENERATOR + INSTANT WRONG FEEDBACK) */}
      {activeSubTab === 'mock-test' && (
        <div className="space-y-6">
          {!examStarted ? (
            <div className="space-y-6">
              {/* Custom Subject + Exam Track + AI Unlimited Quiz Builder */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Custom Subject, Exam Archive &amp; AI Unlimited Quiz Builder
                </p>
                <h2 className="mt-1 font-bangla text-2xl font-bold text-slate-900 dark:text-white">
                  সব বিষয়ের বিসিএস, প্রাইমারি ও নিবন্ধন মক টেস্ট ও কুইজ
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
                  Choose any of the 9 core subjects, pick Instant Quiz Mode (immediate Wrong/Correct answer reveal) or Timed Exam Mode, or generate fresh AI mock questions anytime.
                </p>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <div>
                    <label
                      htmlFor="custom-exam-track"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Exam Archive
                    </label>
                    <select
                      id="custom-exam-track"
                      value={customTrack}
                      onChange={(e) => setCustomTrack(e.target.value as ExamTrack)}
                      className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium dark:border-slate-700 dark:bg-slate-950"
                    >
                      {EXAM_TRACKS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="custom-subject-select"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Subject (All 9)
                    </label>
                    <select
                      id="custom-subject-select"
                      value={customSubjectId}
                      onChange={(e) => setCustomSubjectId(e.target.value)}
                      className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium dark:border-slate-700 dark:bg-slate-950"
                    >
                      <option value="All">All 9 Subjects (Combined)</option>
                      {BCS_CORE_SUBJECTS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nameBn} ({s.nameEn})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="custom-quiz-mode"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Feedback Mode
                    </label>
                    <select
                      id="custom-quiz-mode"
                      value={customMode}
                      onChange={(e) => setCustomMode(e.target.value as 'practice' | 'exam')}
                      className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium dark:border-slate-700 dark:bg-slate-950"
                    >
                      <option value="practice">Practice Quiz (Instant Wrong/Right)</option>
                      <option value="exam">Timed Exam (Review on Submit)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="custom-limit-select"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Question Count
                    </label>
                    <select
                      id="custom-limit-select"
                      value={String(customLimit)}
                      onChange={(e) => setCustomLimit(Number(e.target.value))}
                      className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium dark:border-slate-700 dark:bg-slate-950"
                    >
                      <option value="10">10 Questions</option>
                      <option value="20">20 Questions</option>
                      <option value="40">40 Questions</option>
                      <option value="0">All Available MCQs</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="custom-neg-mark"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Negative Marking
                    </label>
                    <select
                      id="custom-neg-mark"
                      value={String(customNegMark)}
                      onChange={(e) => setCustomNegMark(Number(e.target.value))}
                      className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium dark:border-slate-700 dark:bg-slate-950"
                    >
                      <option value="0.5">-0.50 (BCS Standard)</option>
                      <option value="0.25">-0.25 (Primary / NTRCA)</option>
                      <option value="0">0.00 (No Deduction)</option>
                    </select>
                  </div>
                </div>

                {aiQuizError && (
                  <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
                    {aiQuizError}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                    Ready in Pool: <strong className="text-slate-900 dark:text-white">{customBuiltQuestions.length}</strong> MCQs
                  </span>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={aiQuizLoading}
                      onClick={() => void handleGenerateAiQuiz()}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-600/40 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 dark:bg-emerald-950/50 dark:text-emerald-300"
                    >
                      {aiQuizLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                      AI Generate +10 Fresh MCQs
                    </button>

                    <button
                      type="button"
                      disabled={customBuiltQuestions.length === 0}
                      onClick={handleStartCustomQuiz}
                      className="min-h-[44px] rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      Start {customMode === 'practice' ? 'Quiz' : 'Mock'} ({customBuiltQuestions.length} Qs)
                    </button>
                  </div>
                </div>
              </div>

              {/* Ready-Made Exam Archive & Subject Marathon Presets */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {MOCK_EXAM_PRESETS.map((preset) => {
                  const count = buildQuizQuestions(PREVIOUS_YEARS_QB, extraMockPool, {
                    subjectId: preset.subjectId,
                    examTrack: preset.examTrack,
                  }).length;
                  return (
                    <div
                      key={preset.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div>
                        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                          {preset.titleEn} · {count} MCQs · -{preset.negativeMark.toFixed(2)} negative
                        </p>
                        <h3 className="mt-1.5 font-bangla text-lg font-bold text-slate-900 dark:text-white">
                          {preset.titleBn}
                        </h3>
                        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                          {preset.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleStartPreset(preset)}
                        className="mt-5 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-900 transition-colors hover:border-emerald-600 hover:bg-emerald-700 hover:text-white dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:hover:bg-emerald-600"
                      >
                        <Play className="h-4 w-4" aria-hidden="true" />
                        Begin {preset.mode === 'practice' ? 'Practice Quiz' : 'Exam'} ({preset.durationMinutes} min)
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : examResult ? (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
                  <div>
                    <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      Exam Analytics Report · {activeExamTitle}
                    </p>
                    <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                      Net Score: <span className="font-mono tabular-nums">{examResult.netScore}</span> / {examResult.totalQuestions}
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setExamStarted(false)}
                      className="min-h-[42px] rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Choose Another Exam
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        launchExamSession(
                          activeExamQuestions,
                          activeExamTitle,
                          activeNegMark,
                          Math.max(5, activeExamQuestions.length),
                          activeQuizMode
                        )
                      }
                      className="min-h-[42px] rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      Retake Exam
                    </button>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                    <div className="text-xs text-slate-500 dark:text-slate-400">Correct</div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {examResult.correct}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                    <div className="text-xs text-slate-500 dark:text-slate-400">Wrong</div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-red-700 dark:text-red-400">
                      {examResult.wrong}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Negative (-{activeNegMark.toFixed(2)}/wrong)
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-red-700 dark:text-red-400">
                      -{examResult.negativeDeduction.toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                    <div className="text-xs text-slate-500 dark:text-slate-400">Accuracy</div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                      {examResult.accuracyPercent}%
                    </div>
                  </div>
                </div>

                {/* Subject-wise Breakdown */}
                <div className="mt-6 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Subject-Wise Performance Breakdown
                  </h3>
                  <div className="space-y-3">
                    {examResult.subjectBreakdown.map((sub) => (
                      <div key={sub.subject} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {sub.subject}
                          </span>
                          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {sub.correct}/{sub.total} correct · Net {sub.netMarks} ({sub.accuracyPercent}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-emerald-700 dark:bg-emerald-500"
                            style={{ width: `${sub.accuracyPercent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Answer Review (Explicitly displays Your Wrong Answer vs Correct Answer) */}
              <div className="space-y-4">
                {activeExamQuestions.map((q, idx) => {
                  const chosen = examAnswers[q.id];
                  const isRight = chosen === q.correctIndex;
                  return (
                    <div
                      key={q.id}
                      className={`rounded-2xl border bg-white p-5 dark:bg-slate-900 ${
                        chosen !== undefined && !isRight
                          ? 'border-red-300 dark:border-red-900'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">
                          {q.examLabel ? `${q.examLabel} · ` : ''}
                          {q.subject}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            chosen === undefined
                              ? 'text-slate-500'
                              : isRight
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-700 dark:text-red-400'
                          }`}
                        >
                          {chosen === undefined ? (
                            'Unattempted (0.00)'
                          ) : isRight ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" /> সঠিক (Correct +1.00)
                            </>
                          ) : (
                            <>
                              <XCircle className="h-3.5 w-3.5" /> ভুল উত্তর (Wrong -{activeNegMark.toFixed(2)})
                            </>
                          )}
                        </span>
                      </div>
                      <p className="mt-2 font-bangla text-base font-semibold text-slate-900 dark:text-white">
                        {idx + 1}. {q.question}
                      </p>
                      {chosen !== undefined && !isRight && (
                        <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 font-bangla text-sm font-medium text-red-800 dark:bg-red-950/50 dark:text-red-300">
                          আপনার ভুল উত্তর: {q.options[chosen]}
                        </p>
                      )}
                      <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 font-bangla text-sm font-medium text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                        সঠিক উত্তর: {q.options[q.correctIndex]}
                      </p>
                      <p className="mt-2 font-bangla text-sm text-slate-600 dark:text-slate-300">
                        {q.explanation}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Exam Control Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <div className="font-bangla text-sm font-bold text-slate-900 dark:text-white">
                    {activeExamTitle}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Mode:{' '}
                    <strong className="text-slate-800 dark:text-slate-200">
                      {activeQuizMode === 'practice' ? 'Instant Wrong/Right' : 'Timed Exam'}
                    </strong>{' '}
                    · Answered:{' '}
                    <span className="font-mono font-bold tabular-nums text-slate-800 dark:text-slate-200">
                      {Object.keys(examAnswers).length} / {activeExamQuestions.length}
                    </span>{' '}
                    · Negative: -{activeNegMark.toFixed(2)}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 font-mono text-base font-bold tabular-nums text-red-700 dark:text-red-400">
                    <Timer className="h-4 w-4" aria-hidden="true" />
                    {formatTimer(examSecondsLeft)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setExamStarted(false)}
                    className="min-h-[40px] rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Exit
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmitMockExam}
                    className="min-h-[42px] rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                  >
                    Submit Exam
                  </button>
                </div>
              </div>

              {/* Exam Questions */}
              <div className="space-y-4">
                {activeExamQuestions.map((q, idx) => {
                  const chosen = examAnswers[q.id];
                  const isInstantEvaluated = activeQuizMode === 'practice' && chosen !== undefined;
                  const instantFeedback = isInstantEvaluated
                    ? evaluateInstantMcq(q.options, q.correctIndex, chosen)
                    : null;

                  return (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Question {idx + 1} · {q.examLabel ? `${q.examLabel} · ` : ''}
                        {q.subject}
                      </p>
                      <h3 className="mt-1.5 font-bangla text-base font-semibold text-slate-900 dark:text-white">
                        {q.question}
                      </h3>
                      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {q.options.map((opt, oIdx) => {
                          const selected = chosen === oIdx;
                          const isCorrectOpt = oIdx === q.correctIndex;
                          let cls =
                            'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200';
                          if (isInstantEvaluated) {
                            if (isCorrectOpt) {
                              cls =
                                'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200';
                            } else if (selected) {
                              cls =
                                'border-red-600 bg-red-50 text-red-900 dark:border-red-500 dark:bg-red-950/60 dark:text-red-200';
                            } else {
                              cls =
                                'border-slate-200 bg-white text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500';
                            }
                          } else if (selected) {
                            cls =
                              'border-emerald-700 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200';
                          }

                          return (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={isInstantEvaluated}
                              onClick={() => handleSelectExamAnswer(q, oIdx)}
                              className={`flex min-h-[44px] items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-left font-bangla text-sm font-medium transition-colors ${cls}`}
                            >
                              <span>{opt}</span>
                              {isInstantEvaluated && isCorrectOpt && (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                                  <CheckCircle2 className="h-4 w-4" />
                                  সঠিক
                                </span>
                              )}
                              {isInstantEvaluated && selected && !isCorrectOpt && (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400 shrink-0">
                                  <XCircle className="h-4 w-4" />
                                  Wrong
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {instantFeedback && (
                        <div
                          className={`mt-4 rounded-xl border p-4 font-bangla text-sm leading-relaxed ${
                            instantFeedback.isCorrect
                              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                              : 'border-red-200 bg-red-50/70 text-red-950 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200'
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-2 font-semibold">
                            {instantFeedback.isCorrect ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                            ) : (
                              <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                            )}
                            <span>{instantFeedback.statusTextBn}</span>
                            {!instantFeedback.isCorrect && (
                              <span className="text-xs font-normal">
                                (আপনার উত্তর: {instantFeedback.selectedLabel} · সঠিক উত্তর: {instantFeedback.correctLabel})
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-slate-700 dark:text-slate-300">
                            <span className="font-semibold">ব্যাখ্যা: </span>
                            {q.explanation}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. SMART ERROR LOG (AI MISTAKE BOOK) */}
      {activeSubTab === 'mistake-book' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                AI Mistake Book (Smart Error Log)
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Wrong answers from Daily Updates, Question Bank, Mock Tests, and 1v1 Battles are captured here for AI targeted revision.
              </p>
            </div>
            <button
              type="button"
              disabled={mistakes.length === 0 || revisionLoading}
              onClick={handleGenerateRevisionQuiz}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {revisionLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              Generate AI Revision Quiz
            </button>
          </div>

          {revisionError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
              {revisionError}
            </div>
          )}

          {revisionQuiz && (
            <div className="space-y-4 rounded-2xl border border-emerald-600/40 bg-emerald-50/40 p-6 dark:border-emerald-500/40 dark:bg-emerald-950/20">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                AI Targeted Revision Quiz ({revisionQuiz.length} Questions)
              </h3>
              {revisionQuiz.map((q, idx) => {
                const chosen = revisionAnswers[q.id];
                const answered = chosen !== undefined;
                const feedback = answered
                  ? evaluateInstantMcq(q.options, q.correctIndex, chosen)
                  : null;
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <p className="text-xs text-emerald-700 dark:text-emerald-400">{q.subject}</p>
                    <p className="mt-1 font-bangla text-base font-semibold text-slate-900 dark:text-white">
                      {idx + 1}. {q.question}
                    </p>
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {q.options.map((opt, oIdx) => {
                        const isCorrect = oIdx === q.correctIndex;
                        const isChosen = chosen === oIdx;
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={answered}
                            onClick={() =>
                              setRevisionAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                            }
                            className={`flex min-h-[42px] items-center justify-between gap-2 rounded-lg border px-3.5 py-2 text-left font-bangla text-sm ${
                              answered
                                ? isCorrect
                                  ? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                                  : isChosen
                                    ? 'border-red-600 bg-red-50 text-red-900 dark:bg-red-950/50 dark:text-red-200'
                                    : 'border-slate-200 text-slate-400 dark:border-slate-800'
                                : 'border-slate-200 bg-slate-50 hover:border-emerald-600/50 dark:border-slate-800 dark:bg-slate-950'
                            }`}
                          >
                            <span>{opt}</span>
                            {answered && isCorrect && (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                            )}
                            {answered && isChosen && !isCorrect && (
                              <XCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {feedback && (
                      <div
                        className={`mt-3 rounded-lg border p-3 font-bangla text-sm ${
                          feedback.isCorrect
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                            : 'border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200'
                        }`}
                      >
                        <strong>{feedback.statusTextBn}:</strong> {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {mistakes.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
              <p className="text-base font-medium text-slate-800 dark:text-slate-200">
                No mistakes logged yet. Take a Mock Test or answer Daily Update MCQs to track weak areas.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {mistakes.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {m.subject} · {m.source} · {m.loggedAt.slice(0, 10)}
                    </p>
                    <button
                      type="button"
                      onClick={() => onRemoveMistake(m.id)}
                      aria-label="Mark mistake resolved"
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-md px-2.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Clear
                    </button>
                  </div>
                  <p className="mt-2 font-bangla text-base font-semibold text-slate-900 dark:text-white">
                    {m.question}
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                    <div className="rounded-lg bg-red-50 p-2.5 font-bangla text-red-800 dark:bg-red-950/40 dark:text-red-300">
                      আপনার ভুল উত্তর: {m.options[m.selectedIndex] ?? 'N/A'}
                    </div>
                    <div className="rounded-lg bg-emerald-50 p-2.5 font-bangla text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                      সঠিক উত্তর: {m.options[m.correctIndex]}
                    </div>
                  </div>
                  <p className="mt-3 font-bangla text-sm text-slate-600 dark:text-slate-300">
                    {m.explanation}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. AI DOUBT SOLVER */}
      {activeSubTab === 'doubt-solver' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                AI Doubt Solver (BCS, Primary &amp; NTRCA Mentor)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ask math shortcuts, Bangla/English grammar rules, or constitutional questions in Bangla or English.
              </p>
            </div>
            <select
              aria-label="Select Doubt Subject"
              value={doubtSubject}
              onChange={(e) => setDoubtSubject(e.target.value)}
              className="min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
            >
              {BCS_CORE_SUBJECTS.map((s) => (
                <option key={s.id} value={s.nameEn}>
                  {s.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div className="my-5 max-h-[380px] min-h-[220px] space-y-4 overflow-y-auto pr-1">
            {doubtHistory.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  Try a quick sample question:
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[
                    'সমাস ও কারকের মধ্যে মূল পার্থক্য সহজ উদাহরণসহ বুঝিয়ে দিন।',
                    'Explain the shortcut formula for clock angle problems in BCS Mental Ability.',
                    'সংবিধানের ৭০ অনুচ্ছেদের মূল বিধান কী?',
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setDoubtInput(sample)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-left font-bangla text-xs text-slate-700 hover:border-emerald-600/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              doubtHistory.map((msg, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl p-4 font-bangla text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'ml-auto max-w-[85%] bg-emerald-700 text-white'
                      : 'mr-auto max-w-[90%] border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200'
                  }`}
                >
                  {msg.text}
                </div>
              ))
            )}
          </div>

          {doubtError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
              {doubtError}
            </div>
          )}

          <form onSubmit={handleAskDoubt} className="flex gap-3">
            <label htmlFor="doubt-input" className="sr-only">
              Enter your BCS doubt
            </label>
            <input
              id="doubt-input"
              type="text"
              value={doubtInput}
              onChange={(e) => setDoubtInput(e.target.value)}
              placeholder="আপনার প্রশ্ন লিখুন (বাংলা বা ইংরেজিতে)..."
              className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="submit"
              disabled={doubtLoading || !doubtInput.trim()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {doubtLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Ask Mentor
            </button>
          </form>
        </div>
      )}

      {/* 6. 1v1 LIVE QUIZ BATTLE (WITH EXPLICIT ROUND WRONG/CORRECT FEEDBACK) */}
      {activeSubTab === 'quiz-battle' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Real-Time Matchmaking Arena
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                1v1 Live BCS Quiz Battle ({battleQuestions.length} Rounds)
              </h2>
            </div>
            <div className="flex items-center gap-6 font-mono text-sm tabular-nums">
              <span>
                You: <strong className="text-emerald-700 dark:text-emerald-400">{battleUserScore}</strong>
              </span>
              <span className="text-slate-400">vs</span>
              <span>
                Tariqul (DU): <strong>{battleOpponentScore}</strong>
              </span>
            </div>
          </div>

          {!battleActive ? (
            <div className="py-8 text-center">
              <p className="mx-auto max-w-md text-sm text-slate-600 dark:text-slate-300">
                Compete head-to-head in an {battleQuestions.length}-question rapid BCS Prelims sprint with immediate Wrong/Correct answer reveal after every round.
              </p>
              <button
                type="button"
                onClick={() => {
                  setBattleActive(true);
                  setBattleRound(0);
                  setBattleUserScore(0);
                  setBattleOpponentScore(0);
                  setBattleFinished(false);
                  setBattleSelectedOption(null);
                }}
                className="mt-5 min-h-[46px] rounded-xl bg-emerald-700 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Find Match &amp; Start Battle
              </button>
            </div>
          ) : battleFinished ? (
            <div className="py-8 text-center space-y-4">
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                {battleUserScore > battleOpponentScore
                  ? 'Victory! You won the 1v1 Battle'
                  : battleUserScore === battleOpponentScore
                    ? 'Draw Match!'
                    : 'Tariqul edged ahead this round'}
              </h3>
              <p className="font-mono text-sm tabular-nums text-slate-600 dark:text-slate-300">
                Final Score: You {battleUserScore} — {battleOpponentScore} Tariqul
              </p>
              <button
                type="button"
                onClick={() => {
                  setBattleRound(0);
                  setBattleUserScore(0);
                  setBattleOpponentScore(0);
                  setBattleFinished(false);
                  setBattleSelectedOption(null);
                }}
                className="min-h-[44px] rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Play Rematch
              </button>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Round {battleRound + 1} of {battleQuestions.length} · {battleQuestions[battleRound].subject}
                </span>
              </div>
              <h3 className="font-bangla text-lg font-semibold text-slate-900 dark:text-white">
                {battleQuestions[battleRound].question}
              </h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {battleQuestions[battleRound].options.map((opt, idx) => {
                  const q = battleQuestions[battleRound];
                  const answered = battleSelectedOption !== null;
                  const isCorrectOpt = idx === q.correctIndex;
                  const isChosen = battleSelectedOption === idx;
                  let cls =
                    'border-slate-200 bg-slate-50 text-slate-800 hover:border-emerald-600 hover:bg-emerald-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-emerald-950/40';
                  if (answered) {
                    if (isCorrectOpt) {
                      cls =
                        'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200';
                    } else if (isChosen) {
                      cls =
                        'border-red-600 bg-red-50 text-red-900 dark:border-red-500 dark:bg-red-950/60 dark:text-red-200';
                    }
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={answered}
                      onClick={() => handleBattleAnswer(idx)}
                      className={`flex min-h-[46px] items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left font-bangla text-sm font-medium transition-colors ${cls}`}
                    >
                      <span>{opt}</span>
                      {answered && isCorrectOpt && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                      )}
                      {answered && isChosen && !isCorrectOpt && (
                        <XCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              {battleSelectedOption !== null && (
                <div
                  className={`rounded-xl border p-4 font-bangla text-sm ${
                    battleSelectedOption === battleQuestions[battleRound].correctIndex
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                      : 'border-red-200 bg-red-50 text-red-950 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      {battleSelectedOption === battleQuestions[battleRound].correctIndex ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                          সঠিক উত্তর (+1 Point)!
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                          ভুল উত্তর (Wrong)! সঠিক উত্তর: {battleQuestions[battleRound].options[battleQuestions[battleRound].correctIndex]}
                        </>
                      )}
                    </span>
                    <span className="text-xs">
                      Tariqul: {battleRoundOpponentCorrect ? '+1 Correct' : 'Wrong (+0)'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-slate-700 dark:text-slate-300">
                    {battleQuestions[battleRound].explanation}
                  </p>
                  <button
                    type="button"
                    onClick={handleNextBattleRound}
                    className="mt-3 min-h-[40px] rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    {battleRound + 1 >= battleQuestions.length ? 'View Final Match Result' : 'Next Round →'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 7. STUDY PLANNER & POMODORO FOCUS TIMER */}
      {activeSubTab === 'study-planner' && (
        <StudyPlannerPanel
          solvedCount={solvedCount}
          correctCount={correctCount}
          dailyGoal={dailyGoal}
          onChangeDailyGoal={onChangeDailyGoal}
        />
      )}

      {/* Per-Subject In-App PDF Reader Modal */}
      <PdfReaderModal
        pdf={activePdf}
        initialTab={initialPdfTab}
        isSaved={activePdf ? savedPdfIds.includes(activePdf.id) : false}
        onToggleSave={onToggleSavePdf}
        onClose={() => setActivePdf(null)}
        onRecordMistake={onRecordMistake}
        onMcqAttempted={onMcqAttempted}
      />
    </div>
  );
}
