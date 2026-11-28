import type {
  DailyUpdateCategory,
  DailyUpdateItem,
  EducationLevel,
  ExamQuestion,
  ExamResultSummary,
  ExamTrack,
  InstantMcqFeedback,
  JobCategory,
  JobCircularItem,
  PastQuestionItem,
  PdfResourceCategory,
  SubjectPdfResource,
  SubjectScoreBreakdown,
} from '../types/bcs';

export const NEGATIVE_MARK_PER_WRONG = 0.5;

export interface CountdownBreakdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

export function calculateCountdown(targetIsoDate: string, nowMs: number = Date.now()): CountdownBreakdown {
  const targetMs = new Date(targetIsoDate).getTime();
  if (Number.isNaN(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, isPast: false };
}

const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => BANGLA_DIGITS[Number(digit)] ?? digit);
}

export interface DeadlineStatus {
  daysLeft: number;
  labelBn: string;
  isUrgent: boolean;
  isExpired: boolean;
}

export function calculateDeadlineDaysLeft(deadlineDate: string, nowMs: number = Date.now()): DeadlineStatus {
  const endOfDayMs = new Date(`${deadlineDate}T23:59:59`).getTime();
  if (Number.isNaN(endOfDayMs)) {
    return { daysLeft: 0, labelBn: 'তারিখ নির্ধারিত নয়', isUrgent: false, isExpired: true };
  }
  const diffMs = endOfDayMs - nowMs;
  if (diffMs < 0) {
    return { daysLeft: -1, labelBn: 'আবেদনের সময় শেষ', isUrgent: false, isExpired: true };
  }
  const daysLeft = Math.floor(diffMs / 86400000);
  if (daysLeft === 0) {
    return { daysLeft: 0, labelBn: 'আজই আবেদনের শেষ দিন', isUrgent: true, isExpired: false };
  }
  return {
    daysLeft,
    labelBn: `আর মাত্র ${toBanglaDigits(daysLeft)} দিন বাকি`,
    isUrgent: daysLeft <= 7,
    isExpired: false,
  };
}

export function evaluateInstantMcq(
  options: string[],
  correctIndex: number,
  selectedIndex: number
): InstantMcqFeedback {
  const isCorrect = selectedIndex === correctIndex;
  const selectedLabel = options[selectedIndex] ?? 'N/A';
  const correctLabel = options[correctIndex] ?? 'N/A';
  return {
    isCorrect,
    selectedIndex,
    correctIndex,
    selectedLabel,
    correctLabel,
    statusTextBn: isCorrect ? 'সঠিক উত্তর!' : 'ভুল উত্তর (Wrong)',
    statusTextEn: isCorrect ? 'Correct' : 'Wrong',
  };
}

export function calculateExamResult(
  questions: ExamQuestion[],
  answers: Record<string, number>,
  timeSpentByQuestion: Record<string, number> = {},
  negativeMarkPerWrong: number = NEGATIVE_MARK_PER_WRONG
): ExamResultSummary {
  let correct = 0;
  let wrong = 0;
  let unattempted = 0;
  let totalSecondsSpent = 0;

  const bySubject = new Map<
    string,
    { total: number; correct: number; wrong: number; unattempted: number }
  >();

  for (const q of questions) {
    const selected = answers[q.id];
    const spent = timeSpentByQuestion[q.id] ?? 0;
    totalSecondsSpent += spent;

    const bucket = bySubject.get(q.subject) ?? { total: 0, correct: 0, wrong: 0, unattempted: 0 };
    bucket.total += 1;

    if (selected === undefined || selected === null) {
      unattempted += 1;
      bucket.unattempted += 1;
    } else if (selected === q.correctIndex) {
      correct += 1;
      bucket.correct += 1;
    } else {
      wrong += 1;
      bucket.wrong += 1;
    }
    bySubject.set(q.subject, bucket);
  }

  const attempted = correct + wrong;
  const grossMarks = correct;
  const negativeDeduction = Number((wrong * negativeMarkPerWrong).toFixed(2));
  const netScore = Number((grossMarks - negativeDeduction).toFixed(2));
  const accuracyPercent = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;

  const subjectBreakdown: SubjectScoreBreakdown[] = Array.from(bySubject.entries()).map(
    ([subject, stats]) => {
      const subAttempted = stats.correct + stats.wrong;
      return {
        subject,
        total: stats.total,
        correct: stats.correct,
        wrong: stats.wrong,
        unattempted: stats.unattempted,
        netMarks: Number((stats.correct - stats.wrong * negativeMarkPerWrong).toFixed(2)),
        accuracyPercent: subAttempted > 0 ? Math.round((stats.correct / subAttempted) * 100) : 0,
      };
    }
  );

  return {
    totalQuestions: questions.length,
    attempted,
    correct,
    wrong,
    unattempted,
    grossMarks,
    negativeDeduction,
    netScore,
    accuracyPercent,
    totalSecondsSpent,
    subjectBreakdown,
  };
}

export interface PastQuestionFilterCriteria {
  subjectId?: string;
  examTrack?: ExamTrack;
  bcsBatch?: string;
  search?: string;
}

export function filterPastQuestions(
  questions: PastQuestionItem[],
  criteria: PastQuestionFilterCriteria
): PastQuestionItem[] {
  const query = (criteria.search ?? '').trim().toLowerCase();
  return questions.filter((q) => {
    if (criteria.subjectId && criteria.subjectId !== 'All' && q.subjectId !== criteria.subjectId) {
      return false;
    }
    if (criteria.examTrack && criteria.examTrack !== 'All' && q.examTrack !== criteria.examTrack) {
      return false;
    }
    if (criteria.bcsBatch && criteria.bcsBatch !== 'All' && q.bcsBatch !== criteria.bcsBatch) {
      return false;
    }
    if (query) {
      const haystack = `${q.question} ${q.subjectName} ${q.bcsBatch} ${q.explanation}`.toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

export function buildQuizQuestions(
  pastQuestions: PastQuestionItem[],
  extraMockQuestions: ExamQuestion[],
  options: {
    subjectId?: string;
    examTrack?: ExamTrack;
    bcsBatch?: string;
    limit?: number;
  }
): ExamQuestion[] {
  const normalizedFromPast: ExamQuestion[] = pastQuestions.map((q) => ({
    id: q.id,
    subjectId: q.subjectId,
    subject: q.subjectName,
    examTrack: q.examTrack,
    examLabel: q.bcsBatch,
    question: q.question,
    options: q.options,
    correctIndex: q.correctIndex,
    explanation: q.explanation,
  }));

  const seenQuestions = new Set(normalizedFromPast.map((q) => q.question));
  const combined: ExamQuestion[] = [
    ...normalizedFromPast,
    ...extraMockQuestions.filter((q) => !seenQuestions.has(q.question)),
  ];

  const filtered = combined.filter((q) => {
    if (options.subjectId && options.subjectId !== 'All') {
      const matchesId = q.subjectId === options.subjectId;
      const matchesName = q.subject.toLowerCase().includes(options.subjectId.replace('-', ' '));
      if (!matchesId && !matchesName) return false;
    }
    if (options.examTrack && options.examTrack !== 'All' && q.examTrack !== options.examTrack) {
      return false;
    }
    if (options.bcsBatch && options.bcsBatch !== 'All' && q.examLabel !== options.bcsBatch) {
      return false;
    }
    return true;
  });

  return typeof options.limit === 'number' && options.limit > 0
    ? filtered.slice(0, options.limit)
    : filtered;
}

export interface JobFilterCriteria {
  search?: string;
  educationLevel?: EducationLevel | 'All';
  category?: JobCategory | 'All';
  deadlineWindow?: 'all' | 'urgent7' | 'active';
  sortBy?: 'newest' | 'deadline';
}

export function filterJobs(
  jobs: JobCircularItem[],
  criteria: JobFilterCriteria,
  nowMs: number = Date.now()
): JobCircularItem[] {
  const query = (criteria.search ?? '').trim().toLowerCase();
  const sortMode = criteria.sortBy ?? 'newest';

  return jobs
    .filter((job) => {
      if (criteria.educationLevel && criteria.educationLevel !== 'All' && job.educationLevel !== criteria.educationLevel) {
        return false;
      }
      if (criteria.category && criteria.category !== 'All' && job.category !== criteria.category) {
        return false;
      }
      const status = calculateDeadlineDaysLeft(job.deadlineDate, nowMs);
      if (criteria.deadlineWindow === 'active' && status.isExpired) {
        return false;
      }
      if (criteria.deadlineWindow === 'urgent7' && (status.isExpired || status.daysLeft > 7)) {
        return false;
      }
      if (query) {
        const haystack = `${job.organization} ${job.postName} ${job.qualification} ${job.category} ${job.salaryScale} ${job.circularSummary}`.toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => {
      if (sortMode === 'deadline') {
        return a.deadlineDate.localeCompare(b.deadlineDate);
      }
      const pubDiff = b.publishedDate.localeCompare(a.publishedDate);
      if (pubDiff !== 0) return pubDiff;
      return a.deadlineDate.localeCompare(b.deadlineDate);
    });
}

export interface DailyUpdateFilterCriteria {
  date?: string | 'All';
  tag?: string | 'All';
  categoryType?: DailyUpdateCategory | 'All';
  bookmarkedIds?: string[];
  onlyBookmarked?: boolean;
}

export function filterDailyUpdates(
  updates: DailyUpdateItem[],
  criteria: DailyUpdateFilterCriteria
): DailyUpdateItem[] {
  const bookmarkedSet = new Set(criteria.bookmarkedIds ?? []);
  return updates.filter((item) => {
    if (criteria.date && criteria.date !== 'All' && item.date !== criteria.date) {
      return false;
    }
    if (
      criteria.categoryType &&
      criteria.categoryType !== 'All' &&
      (item.categoryType ?? 'Current Affairs') !== criteria.categoryType
    ) {
      return false;
    }
    if (criteria.tag && criteria.tag !== 'All' && !item.syllabusTags.includes(criteria.tag)) {
      return false;
    }
    if (criteria.onlyBookmarked && !bookmarkedSet.has(item.id)) {
      return false;
    }
    return true;
  });
}

export interface PdfFilterCriteria {
  subjectId?: string | 'All';
  category?: PdfResourceCategory | 'All';
  search?: string;
}

export function filterPdfResources(
  pdfs: SubjectPdfResource[],
  criteria: PdfFilterCriteria
): SubjectPdfResource[] {
  const query = (criteria.search ?? '').trim().toLowerCase();
  return pdfs.filter((pdf) => {
    if (criteria.subjectId && criteria.subjectId !== 'All' && pdf.subjectId !== criteria.subjectId) {
      return false;
    }
    if (criteria.category && criteria.category !== 'All' && pdf.category !== criteria.category) {
      return false;
    }
    if (query) {
      const haystack = `${pdf.titleBn} ${pdf.titleEn} ${pdf.subjectName} ${pdf.source} ${pdf.highlights.join(' ')}`.toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

export function mergePastQuestionArchives(
  baseQuestions: PastQuestionItem[],
  onlineQuestions: PastQuestionItem[]
): PastQuestionItem[] {
  const seen = new Set<string>();
  const merged: PastQuestionItem[] = [];
  for (const item of [...onlineQuestions, ...baseQuestions]) {
    const key = item.question.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }
  return merged;
}

export function getArchiveQuestionsForPdf(
  pdf: Pick<SubjectPdfResource, 'id' | 'subjectId' | 'examTrackTag'>,
  allPastQuestions: PastQuestionItem[]
): PastQuestionItem[] {
  if (pdf.id === 'pdf-qb-bcs-40-46') {
    const recentMatches = allPastQuestions.filter(
      (q) => q.examTrack === 'BCS' && /4[0-9]th/i.test(q.bcsBatch)
    );
    return recentMatches.length > 0
      ? recentMatches
      : allPastQuestions.filter((q) => q.examTrack === 'BCS');
  }
  if (pdf.id === 'pdf-qb-bcs-10-39') {
    const classicMatches = allPastQuestions.filter(
      (q) => q.examTrack === 'BCS' && /^[1-3]?[0-9](?:th|st|nd|rd)/i.test(q.bcsBatch) && !/4[0-9]th/i.test(q.bcsBatch)
    );
    return classicMatches.length > 0
      ? classicMatches
      : allPastQuestions.filter((q) => q.examTrack === 'BCS');
  }
  if (pdf.examTrackTag && pdf.examTrackTag !== 'All' && pdf.id.startsWith('pdf-qb-')) {
    const trackMatches = allPastQuestions.filter((q) => q.examTrack === pdf.examTrackTag);
    if (trackMatches.length > 0) return trackMatches;
  }
  return allPastQuestions.filter((q) => q.subjectId === pdf.subjectId);
}

export function formatPastQuestionsAsStudySheet(
  title: string,
  questions: PastQuestionItem[]
): string {
  const letters = ['A', 'B', 'C', 'D'];
  const header = [
    title,
    `Total Solved Questions: ${questions.length}`,
    '====================================================',
    '',
  ];
  const body = questions.flatMap((q, idx) => {
    const ansLetter = letters[q.correctIndex] ?? String(q.correctIndex + 1);
    const ansText = q.options[q.correctIndex] ?? '';
    return [
      `${idx + 1}. [${q.bcsBatch} · ${q.examTrack} · ${q.subjectName}]`,
      `Q: ${q.question}`,
      ...q.options.map((opt, oi) => `   ${letters[oi] ?? oi + 1}) ${opt}`),
      `Correct Answer: ${ansLetter}) ${ansText}`,
      `Explanation: ${q.explanation}`,
      '',
    ];
  });
  return [...header, ...body].join('\n');
}
