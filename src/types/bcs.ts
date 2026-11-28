export type AppTab =
  | 'dashboard'
  | 'daily-update'
  | 'job-circulars'
  | 'pdf-library'
  | 'study-exam';

export type StudySubTab =
  | 'subjects'
  | 'question-bank'
  | 'mock-test'
  | 'mistake-book'
  | 'doubt-solver'
  | 'quiz-battle'
  | 'study-planner';

export type ExamTrack = 'All' | 'BCS' | 'Primary' | 'NTRCA' | 'Bank & Govt';

export interface PracticeMcq {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  subject?: string;
}

export type DailyUpdateCategory = 'Current Affairs' | 'Daily Education';

export interface GroundingSourceLink {
  title: string;
  uri: string;
}

export interface DailyUpdateItem {
  id: string;
  date: string; // YYYY-MM-DD
  categoryType?: DailyUpdateCategory;
  titleBn: string;
  titleEn: string;
  source: string;
  sourceUrl?: string;
  readMinutes: number;
  summaryPoints: string[];
  syllabusTags: string[];
  practiceMcqs: PracticeMcq[];
  groundingSources?: GroundingSourceLink[];
}

export type EducationLevel = 'BCS' | 'Graduate' | 'HSC' | 'SSC / Diploma' | 'Not specified';
export type JobCategory =
  | 'BCS & Cadre'
  | 'Bank'
  | 'Ministry'
  | 'Education'
  | 'Technical & Health'
  | 'Defence & Law'
  | 'Other Govt';

export type JobCircularStatus = 'New Live' | 'Closing Soon' | 'Ongoing Process';

export interface JobCircularItem {
  id: string;
  organization: string;
  postName: string;
  vacancies: string;
  salaryScale: string;
  qualification: string;
  ageLimit: string;
  publishedDate: string;
  applicationStartDate?: string;
  deadlineDate: string; // YYYY-MM-DD
  circularStatus?: JobCircularStatus;
  category: JobCategory;
  educationLevel: EducationLevel;
  applyUrl: string;
  circularUrl?: string;
  circularCode: string;
  circularSummary: string;
  requirementsBullets: string[];
  feeInfo: string;
  relatedExamTrack?: ExamTrack;
  groundingSources?: GroundingSourceLink[];
}

export interface FlashcardItem {
  id: string;
  subject: string;
  frontTitle: string;
  frontPrompt: string;
  backAnswer: string;
  memoryTip: string;
}

export type PdfResourceCategory =
  | 'Official Syllabus'
  | 'NCTB Textbook'
  | 'Reference Book'
  | 'Previous Question PDF'
  | 'Formula & Handnote';

export interface SubjectPdfResource {
  id: string;
  subjectId: string;
  subjectName: string;
  titleBn: string;
  titleEn: string;
  source: string;
  category: PdfResourceCategory;
  pages: string;
  sizeLabel: string;
  localPdfUrl: string;
  onlineUrl: string;
  highlights: string[];
  studySections: Array<{
    heading: string;
    content: string[];
  }>;
  quizQuestions: PracticeMcq[];
  examTrackTag?: ExamTrack;
}

export interface BcsSubject {
  id: string;
  nameBn: string;
  nameEn: string;
  marksAllocation: number;
  topicsCount: number;
  completedTopics: number;
  topicsList: string[];
  starterPrompts: string[];
  pdfResources: SubjectPdfResource[];
  keyNotes: Array<{
    title: string;
    points: string[];
  }>;
}

export interface PastQuestionItem {
  id: string;
  bcsBatch: string; // e.g., "46th BCS", "Primary 2024", "18th NTRCA"
  examTrack: Exclude<ExamTrack, 'All'>;
  subjectId: string;
  subjectName: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceLinks?: GroundingSourceLink[];
}

export interface MistakeEntry {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  selectedIndex: number;
  explanation: string;
  subject: string;
  loggedAt: string;
  source: 'Mock Test' | 'Daily Update' | 'Question Bank' | 'Quiz Battle';
}

export interface ExamQuestion {
  id: string;
  subjectId?: string;
  subject: string;
  examTrack?: Exclude<ExamTrack, 'All'>;
  examLabel?: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MockExamPreset {
  id: string;
  titleBn: string;
  titleEn: string;
  description: string;
  examTrack: ExamTrack;
  subjectId: string; // 'All' or specific subject id
  negativeMark: number;
  durationMinutes: number;
  mode?: 'exam' | 'practice';
}

export interface SubjectScoreBreakdown {
  subject: string;
  total: number;
  correct: number;
  wrong: number;
  unattempted: number;
  netMarks: number;
  accuracyPercent: number;
}

export interface ExamResultSummary {
  totalQuestions: number;
  attempted: number;
  correct: number;
  wrong: number;
  unattempted: number;
  grossMarks: number;
  negativeDeduction: number;
  netScore: number;
  accuracyPercent: number;
  totalSecondsSpent: number;
  subjectBreakdown: SubjectScoreBreakdown[];
}

export interface InstantMcqFeedback {
  isCorrect: boolean;
  selectedIndex: number;
  correctIndex: number;
  selectedLabel: string;
  correctLabel: string;
  statusTextBn: string;
  statusTextEn: string;
}
