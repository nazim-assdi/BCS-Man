import { useMemo, useState } from 'react';
import {
  BookCheck,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  HelpCircle,
  Loader2,
  Search,
} from 'lucide-react';
import { BCS_CORE_SUBJECTS, PREVIOUS_YEARS_QB } from '../data/bcsData';
import { ALL_SUBJECT_PDFS } from '../data/bcsPdfData';
import type {
  ExamTrack,
  GroundingSourceLink,
  MistakeEntry,
  PastQuestionItem,
  PdfResourceCategory,
  SubjectPdfResource,
} from '../types/bcs';
import {
  filterPastQuestions,
  filterPdfResources,
  formatPastQuestionsAsStudySheet,
  getArchiveQuestionsForPdf,
  mergePastQuestionArchives,
} from '../utils/bcsEngine';
import { PdfReaderModal, type PdfReaderTab } from './PdfReaderModal';
import { OfficialStudySources } from './OfficialStudySources';

interface PdfLibraryViewProps {
  savedPdfIds: string[];
  onToggleSavePdf: (id: string) => void;
  onlinePastQuestions?: PastQuestionItem[];
  onAddOnlinePastQuestions?: (items: PastQuestionItem[]) => void;
  onRecordMistake?: (entry: Omit<MistakeEntry, 'id' | 'loggedAt'>) => void;
  onMcqAttempted?: (isCorrect: boolean) => void;
}

const PDF_CATEGORIES: Array<PdfResourceCategory | 'All'> = [
  'All',
  'Previous Question PDF',
  'NCTB Textbook',
  'Official Syllabus',
  'Reference Book',
  'Formula & Handnote',
];

const EXAM_TRACK_OPTIONS: ExamTrack[] = ['All', 'BCS', 'Primary', 'NTRCA', 'Bank & Govt'];

const ONLINE_EXAM_PRESETS = [
  '46th & 45th BCS Preliminary All Questions',
  '10th–39th BCS Classic Question Bank',
  'Primary Assistant Teacher (2018–2024)',
  '18th & 17th NTRCA School & College',
  'Bangladesh Bank AD & Combined Govt Bank',
  'PSC Non-Cadre & Ministry Grade 9–16',
];

export function PdfLibraryView({
  savedPdfIds,
  onToggleSavePdf,
  onlinePastQuestions = [],
  onAddOnlinePastQuestions,
  onRecordMistake,
  onMcqAttempted,
}: PdfLibraryViewProps) {
  const [libraryMode, setLibraryMode] = useState<'books' | 'qa-bank'>('books');
  const [selectedSubject, setSelectedSubject] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<PdfResourceCategory | 'All'>('All');
  const [selectedExamTrack, setSelectedExamTrack] = useState<ExamTrack>('All');
  const [search, setSearch] = useState('');
  const [onlySaved, setOnlySaved] = useState(false);
  const [showAllAnswers, setShowAllAnswers] = useState(true);

  const [onlineExamPreset, setOnlineExamPreset] = useState(ONLINE_EXAM_PRESETS[0]);
  const [onlineCustomTopic, setOnlineCustomTopic] = useState('');
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [onlineFeedback, setOnlineFeedback] = useState<{
    message: string;
    isError?: boolean;
    sources?: GroundingSourceLink[];
  } | null>(null);

  const [activePdf, setActivePdf] = useState<SubjectPdfResource | null>(null);
  const [initialReaderTab, setInitialReaderTab] = useState<PdfReaderTab>('pdf');
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  const allMergedPastQuestions = useMemo(
    () => mergePastQuestionArchives(PREVIOUS_YEARS_QB, onlinePastQuestions),
    [onlinePastQuestions]
  );

  const filteredPdfs = useMemo(() => {
    const base = filterPdfResources(ALL_SUBJECT_PDFS, {
      subjectId: selectedSubject,
      category: selectedCategory,
      search,
    });
    return onlySaved ? base.filter((p) => savedPdfIds.includes(p.id)) : base;
  }, [selectedSubject, selectedCategory, search, onlySaved, savedPdfIds]);

  const filteredArchiveQs = useMemo(
    () =>
      filterPastQuestions(allMergedPastQuestions, {
        subjectId: selectedSubject,
        examTrack: selectedExamTrack,
        search,
      }),
    [allMergedPastQuestions, selectedSubject, selectedExamTrack, search]
  );

  const totalQuizCount = useMemo(
    () => ALL_SUBJECT_PDFS.reduce((acc, pdf) => acc + pdf.quizQuestions.length, 0),
    []
  );

  const openPdfInMode = (pdf: SubjectPdfResource, tab: PdfReaderTab) => {
    setInitialReaderTab(tab);
    setActivePdf(pdf);
  };

  const handleFetchOnlinePastQuestions = async () => {
    if (onlineLoading) return;
    setOnlineLoading(true);
    setOnlineFeedback(null);

    try {
      const subjectObj = BCS_CORE_SUBJECTS.find((s) => s.id === selectedSubject);
      const queryText = onlineCustomTopic.trim() || onlineExamPreset;

      const resp = await fetch('/api/gemini/online-past-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examTrack: selectedExamTrack,
          examQuery: queryText,
          subjectId: selectedSubject !== 'All' ? selectedSubject : undefined,
          subjectName: subjectObj ? subjectObj.nameEn : 'All',
          existingQuestions: allMergedPastQuestions.slice(0, 30).map((q) => q.question),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not fetch online past exam questions.');
      }

      const incoming: PastQuestionItem[] = Array.isArray(data.questions) ? data.questions : [];
      const sources: GroundingSourceLink[] = Array.isArray(data.sourceLinks) ? data.sourceLinks : [];

      if (incoming.length > 0) {
        onAddOnlinePastQuestions?.(incoming);
        setLibraryMode('qa-bank');
        setOnlineFeedback({
          message: `Added ${incoming.length} online verified previous-year questions with answers & explanations to your PDF Library archive.`,
          sources,
        });
      } else {
        setOnlineFeedback({
          message: 'No new unique questions were returned for this query. Try another exam batch or subject.',
          sources,
        });
      }
    } catch (err) {
      setOnlineFeedback({
        message: err instanceof Error ? err.message : 'Unable to reach online question search.',
        isError: true,
      });
    } finally {
      setOnlineLoading(false);
    }
  };

  const handleDownloadFullArchiveSheet = () => {
    const content = formatPastQuestionsAsStudySheet(
      `BCS Man Full Solved Question Bank (${filteredArchiveQs.length} Questions)`,
      filteredArchiveQs
    );
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bcs-man-solved-past-questions-${filteredArchiveQs.length}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const optionLetters = ['A', 'B', 'C', 'D'];

  return (
    <div className="space-y-6">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 gap-6 overflow-hidden rounded-2xl border border-slate-200 bg-white lg:grid-cols-12 lg:items-stretch dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              All 9 Subjects + 10th–46th BCS, Primary, NTRCA &amp; Bank Solved Archives
            </p>
            <h1 className="mt-1 font-bangla text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white [text-wrap:balance]">
              অরিজিনাল PDF বই ও উত্তরসহ বিগত প্রশ্ন লাইব্রেরি
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Includes <strong className="text-slate-900 dark:text-white">{ALL_SUBJECT_PDFS.length}</strong> full multi-page downloadable <span className="font-mono text-xs">.pdf</span> books alongside <strong className="text-slate-900 dark:text-white">{allMergedPastQuestions.length}+</strong> verified past exam questions with answers &amp; Bangla explanations—plus live online search to add even more exam papers.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
            <span className="tabular-nums">
              <strong className="text-slate-900 dark:text-white">{ALL_SUBJECT_PDFS.length}</strong> .PDF Books ·{' '}
              <strong className="text-slate-900 dark:text-white">{allMergedPastQuestions.length}</strong> Solved Past Qs ·{' '}
              <strong className="text-slate-900 dark:text-white">{totalQuizCount}</strong> PDF Quiz MCQs
            </span>
            <button
              type="button"
              onClick={() => setOnlySaved((s) => !s)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                onlySaved
                  ? 'border-emerald-700 bg-emerald-700 text-white dark:border-emerald-600 dark:bg-emerald-600'
                  : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              Saved Shelf ({savedPdfIds.length})
            </button>
          </div>
        </div>

        <div className="relative min-h-[210px] bg-slate-100 lg:col-span-5 dark:bg-slate-950">
          {!bannerImgFailed ? (
            <img
              src="/src/assets/images/bcs_pdf_library_1795849432009.jpg"
              alt="BCS aspirant reading Bangladesh Constitution and reference books in sunlit library"
              referrerPolicy="no-referrer"
              onError={() => setBannerImgFailed(true)}
              className="h-full w-full object-cover lg:h-full"
            />
          ) : (
            <div className="flex h-full min-h-[210px] items-center justify-center bg-slate-800 text-white">
              <BookOpen className="h-10 w-10 text-emerald-400" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 text-white">
            <p className="font-bangla text-sm font-semibold">
              ১০ম–৪৬তম বিসিএস, প্রাইমারি ও NTRCA-র সকল প্রশ্ন উত্তরসহ + পূর্ণাঙ্গ PDF বই
            </p>
          </div>
        </div>
      </section>

      {/* Online Past Question Finder Bar */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bangla text-sm font-bold text-slate-900 dark:text-white">
              অনলাইনে বিগত পরীক্ষার প্রশ্ন খুঁজুন ও উত্তরসহ লাইব্রেরিতে যোগ করুন
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Search online BD exam archives (BCS, Primary, NTRCA, Bank) and save verified questions with answers directly into the PDF Library
            </p>
          </div>
          {onlinePastQuestions.length > 0 && (
            <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              +{onlinePastQuestions.length} Online Added
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <label htmlFor="online-exam-preset" className="sr-only">
              Select Exam Batch Preset
            </label>
            <select
              id="online-exam-preset"
              value={onlineExamPreset}
              onChange={(e) => setOnlineExamPreset(e.target.value)}
              className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {ONLINE_EXAM_PRESETS.map((preset) => (
                <option key={preset} value={preset}>
                  {preset}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-4">
            <label htmlFor="online-custom-topic" className="sr-only">
              Optional specific BCS batch, subject or topic
            </label>
            <input
              id="online-custom-topic"
              type="text"
              value={onlineCustomTopic}
              onChange={(e) => setOnlineCustomTopic(e.target.value)}
              placeholder="Optional: e.g. 46th BCS Math, 35th BCS Bangla, Primary 2024..."
              className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="lg:col-span-4">
            <button
              type="button"
              disabled={onlineLoading}
              onClick={() => void handleFetchOnlinePastQuestions()}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500 whitespace-nowrap"
            >
              {onlineLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Globe className="h-4 w-4" aria-hidden="true" />
              )}
              {onlineLoading ? 'Searching Online Archives...' : 'Search Online & Add Questions + Answers'}
            </button>
          </div>
        </div>

        {onlineFeedback && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs ${
              onlineFeedback.isError
                ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
            }`}
          >
            <p className="font-medium">{onlineFeedback.message}</p>
            {onlineFeedback.sources && onlineFeedback.sources.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px]">
                <span className="font-semibold">Online Sources:</span>
                {onlineFeedback.sources.map((src, sIdx) => (
                  <a
                    key={sIdx}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 underline hover:opacity-80"
                  >
                    {src.title}
                    <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Mode Switcher + Search & Filters */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div role="tablist" aria-label="PDF library browse modes" className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-950">
            <button
              type="button"
              role="tab"
              aria-selected={libraryMode === 'books'}
              onClick={() => setLibraryMode('books')}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                libraryMode === 'books'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Original .PDF Books ({filteredPdfs.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={libraryMode === 'qa-bank'}
              onClick={() => setLibraryMode('qa-bank')}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                libraryMode === 'qa-bank'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <BookCheck className="h-3.5 w-3.5" aria-hidden="true" />
              All Solved Past Questions &amp; Answers ({filteredArchiveQs.length})
            </button>
          </div>

          {libraryMode === 'qa-bank' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAllAnswers((v) => !v)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                {showAllAnswers ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showAllAnswers ? 'Hide Answers (Self-Test)' : 'Show All Answers'}
              </button>
              <button
                type="button"
                onClick={handleDownloadFullArchiveSheet}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download {filteredArchiveQs.length} Solved Q&amp;A (.txt)
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="pdf-search-input" className="sr-only">
              Search PDF books or solved past questions
            </label>
            <input
              id="pdf-search-input"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                libraryMode === 'books'
                  ? 'Search PDF title, 10th–46th BCS, Primary, NTRCA, NCTB...'
                  : 'Search any past question, exam batch (46th BCS, Primary), keyword...'
              }
              className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="pdf-subject-select" className="sr-only">
              Filter by Subject
            </label>
            <select
              id="pdf-subject-select"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="All">All 9 Core Subjects</option>
              {BCS_CORE_SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameBn} ({s.nameEn})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            {libraryMode === 'books' ? (
              <>
                <label htmlFor="pdf-category-select" className="sr-only">
                  Filter by Resource Type
                </label>
                <select
                  id="pdf-category-select"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value as PdfResourceCategory | 'All')}
                  className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {PDF_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'All' ? 'All Resource Types' : cat}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <>
                <label htmlFor="qa-exam-track-select" className="sr-only">
                  Filter by Exam Track
                </label>
                <select
                  id="qa-exam-track-select"
                  value={selectedExamTrack}
                  onChange={(e) => setSelectedExamTrack(e.target.value as ExamTrack)}
                  className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {EXAM_TRACK_OPTIONS.map((track) => (
                    <option key={track} value={track}>
                      {track === 'All' ? 'All Exam Tracks' : track}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mode 1: PDF Books Grid */}
      {libraryMode === 'books' &&
        (filteredPdfs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className="text-base font-medium text-slate-800 dark:text-slate-200">
              No study PDFs match your current filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedSubject('All');
                setSelectedCategory('All');
                setSearch('');
                setOnlySaved(false);
              }}
              className="mt-4 min-h-[40px] rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              Reset PDF Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredPdfs.map((pdf) => {
              const isSaved = savedPdfIds.includes(pdf.id);
              const solvedCountForPdf = getArchiveQuestionsForPdf(pdf, allMergedPastQuestions).length;
              return (
                <article
                  key={pdf.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {pdf.category} · {pdf.pages} · {pdf.sizeLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleSavePdf(pdf.id)}
                        aria-label={isSaved ? `Unsave ${pdf.titleEn}` : `Save ${pdf.titleEn}`}
                        className={`rounded-md p-1.5 transition-colors ${
                          isSaved
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                        }`}
                      >
                        <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      {pdf.subjectName} · {solvedCountForPdf} Solved Q&amp;A inside
                    </p>
                    <h2 className="mt-1 font-bangla text-base font-bold leading-snug text-slate-900 dark:text-white">
                      {pdf.titleBn}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {pdf.source}
                    </p>

                    <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 font-bangla text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
                      {pdf.highlights.map((h, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-700 dark:bg-emerald-400" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openPdfInMode(pdf, 'pdf')}
                        className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 whitespace-nowrap"
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        Open Original PDF
                      </button>

                      <button
                        type="button"
                        onClick={() => openPdfInMode(pdf, 'archive')}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        <BookCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Q&amp;A ({solvedCountForPdf})
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => openPdfInMode(pdf, 'quiz')}
                        className="inline-flex min-h-[34px] items-center gap-1 font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                      >
                        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        PDF Quiz ({pdf.quizQuestions.length})
                      </button>
                      <a
                        href={pdf.localPdfUrl}
                        download={`${pdf.id}.pdf`}
                        aria-label={`Download ${pdf.titleEn} PDF`}
                        className="inline-flex min-h-[34px] items-center gap-1 font-medium text-slate-700 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        Download .PDF
                      </a>
                      <a
                        href={pdf.onlineUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open official online link for ${pdf.titleEn}`}
                        className="inline-flex min-h-[34px] items-center gap-1 font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                      >
                        Official
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ))}

      {/* Mode 2: Full Solved Previous Years' Question Bank & Answers */}
      {libraryMode === 'qa-bank' && (
        <div className="space-y-4">
          {filteredArchiveQs.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
              <p className="text-base font-medium text-slate-800 dark:text-slate-200">
                No solved past questions match your current filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedSubject('All');
                  setSelectedExamTrack('All');
                  setSearch('');
                }}
                className="mt-4 min-h-[40px] rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Show All Solved Questions
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredArchiveQs.map((q, idx) => (
                <article
                  key={q.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                        #{idx + 1} · {q.bcsBatch} · {q.examTrack}
                      </span>
                      <span>{q.subjectName}</span>
                    </div>

                    <h3 className="mt-2 font-bangla text-base font-bold leading-snug text-slate-900 dark:text-white">
                      {q.question}
                    </h3>

                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 font-bangla text-xs">
                      {q.options.map((opt, oi) => {
                        const isRight = showAllAnswers && oi === q.correctIndex;
                        return (
                          <div
                            key={oi}
                            className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                              isRight
                                ? 'border-emerald-600 bg-emerald-50 font-semibold text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-200'
                                : 'border-slate-200 bg-slate-50/70 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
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
                  </div>

                  {showAllAnswers && (
                    <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <p className="font-bangla text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                          সঠিক উত্তর ({optionLetters[q.correctIndex]}):{' '}
                        </span>
                        {q.options[q.correctIndex]} — {q.explanation}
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
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      <PdfReaderModal
        pdf={activePdf}
        initialTab={initialReaderTab}
        isSaved={activePdf ? savedPdfIds.includes(activePdf.id) : false}
        onToggleSave={onToggleSavePdf}
        onClose={() => setActivePdf(null)}
        allPastQuestions={allMergedPastQuestions}
        onAddOnlinePastQuestions={onAddOnlinePastQuestions}
        onRecordMistake={onRecordMistake}
        onMcqAttempted={onMcqAttempted}
      />
    </div>
  );
}
