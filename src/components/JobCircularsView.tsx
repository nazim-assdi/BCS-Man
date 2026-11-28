import { apiFetch } from '../utils/apiClient';
import { useMemo, useState } from 'react';
import {
  ChevronDown,
  Clock,
  ExternalLink,
  FileText,
  Info,
  Loader2,
  Play,
  Printer,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  EducationLevel,
  ExamTrack,
  JobCategory,
  JobCircularItem,
} from '../types/bcs';
import { calculateDeadlineDaysLeft, filterJobs } from '../utils/bcsEngine';

interface JobCircularsViewProps {
  jobs: JobCircularItem[];
  onAddJobs: (newJobs: JobCircularItem[]) => void;
  onPracticeRelatedExam?: (track: ExamTrack) => void;
}

const EDUCATION_LEVELS: Array<EducationLevel | 'All'> = [
  'All',
  'BCS',
  'Graduate',
  'HSC',
  'SSC / Diploma',
  'Not specified',
];
const CATEGORIES: Array<JobCategory | 'All'> = [
  'All',
  'BCS & Cadre',
  'Bank',
  'Ministry',
  'Education',
  'Technical & Health',
  'Defence & Law',
  'Other Govt',
];

export function JobCircularsView({
  jobs,
  onAddJobs,
  onPracticeRelatedExam,
}: JobCircularsViewProps) {
  const [search, setSearch] = useState('');
  const [educationLevel, setEducationLevel] = useState<EducationLevel | 'All'>('All');
  const [category, setCategory] = useState<JobCategory | 'All'>('All');
  const [deadlineWindow, setDeadlineWindow] = useState<'all' | 'urgent7' | 'active'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'deadline'>('newest');
  const [showPayScaleRef, setShowPayScaleRef] = useState(false);
  const [activePdfJob, setActivePdfJob] = useState<JobCircularItem | null>(null);

  // Official feed refresh / pasted notice review
  const [aiSector, setAiSector] = useState('All Govt Ministries, Bank, Primary & NTRCA');
  const [showNoticeParser, setShowNoticeParser] = useState(false);
  const [rawNoticeText, setRawNoticeText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const filteredJobs = useMemo(
    () =>
      filterJobs(jobs, {
        search,
        educationLevel,
        category,
        deadlineWindow,
        sortBy,
      }),
    [jobs, search, educationLevel, category, deadlineWindow, sortBy]
  );

  const handleFetchAiJobs = async (useRawText: boolean) => {
    if (aiLoading) return;
    if (useRawText && !rawNoticeText.trim()) {
      setAiError('Please paste a government job notice text to parse.');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await apiFetch('/api/gemini/daily-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sectorFocus: aiSector,
          rawCircularText: useRawText ? rawNoticeText.trim() : undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to fetch AI government jobs.');
      }
      if (Array.isArray(data.circulars) && data.circulars.length > 0) {
        onAddJobs(data.circulars);
        if (useRawText) {
          setRawNoticeText('');
          setShowNoticeParser(false);
        }
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach AI Job Circular service.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            Official Teletalk Live Government Recruitment Feed
          </p>
          <h1 className="mt-1 font-bangla text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            সকল সরকারি চাকরির খবর (Official Govt Job Circulars)
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
            Only dated notices found in Teletalk's official live-job list are shown. Salary, age, vacancies and eligibility are left unfilled unless the original circular confirms them.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowPayScaleRef((s) => !s)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Info className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
            National Pay Scale 2015
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showPayScaleRef ? 'rotate-180' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setShowNoticeParser((s) => !s)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <FileText className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
            {showNoticeParser ? 'Hide AI Notice Parser' : 'Paste Circular Text for AI'}
          </button>
        </div>
      </div>

      {showPayScaleRef && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="font-bangla text-sm font-bold text-slate-900 dark:text-white">
              জাতীয় বেতন স্কেল ২০১৫ (Official Bangladesh Govt Pay Scale Grades 9–20)
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Standard Govt Age Limit: ১৮–৩২ বছর (NTRCA: ৩৫ বছর)
            </span>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4 font-bangla">
            <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">
              <strong className="text-slate-900 dark:text-white">গ্রেড-৯ (BCS / Asst. Eng / Bank SO):</strong>{' '}
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">২২,০০০–৫৩,০৬০ টাকা</span>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">
              <strong className="text-slate-900 dark:text-white">গ্রেড-১০ (Sub-Asst. Eng / B.Ed School):</strong>{' '}
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">১৬,০০০–৩৮,৬৪০ টাকা</span>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">
              <strong className="text-slate-900 dark:text-white">গ্রেড-১১ (প্রাথমিক শিক্ষক প্রচলিত/শুরুর স্কেল):</strong>{' '}
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">১২,৫০০–৩০,২৩০ টাকা</span>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">
              <strong className="text-slate-900 dark:text-white">গ্রেড-১৩ (Primary Asst. / Food SI / Comp. Op):</strong>{' '}
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">১১,০০০–২৬,৫৯০ টাকা</span>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">
              <strong className="text-slate-900 dark:text-white">গ্রেড-১৪ (Upper Div. Asst / Steno):</strong>{' '}
              <span className="text-slate-700 dark:text-slate-300 font-semibold">১০,২০০–২৪,৬৮০ টাকা</span>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">
              <strong className="text-slate-900 dark:text-white">গ্রেড-১৬ (Office Asst. / Lab Tech / Rail):</strong>{' '}
              <span className="text-slate-700 dark:text-slate-300 font-semibold">৯,৩০০–২২,৪৯০ টাকা</span>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">
              <strong className="text-slate-900 dark:text-white">গ্রেড-১৭/১৮ (Constable / Guard):</strong>{' '}
              <span className="text-slate-700 dark:text-slate-300 font-semibold">৯,০০০–২১,৮০০ / ৮,৮০০–২১,৩১০</span>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">
              <strong className="text-slate-900 dark:text-white">গ্রেড-২০ (অফিস সহায়ক / MLSS):</strong>{' '}
              <span className="text-slate-700 dark:text-slate-300 font-semibold">৮,২৫০–২০,০১০ টাকা</span>
            </div>
          </div>
        </section>
      )}

      {/* Official Teletalk Feed & Optional Notice Parser */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label htmlFor="ai-job-sector" className="sr-only">
            Select Government Job Sector for AI Feed
          </label>
          <select
            id="ai-job-sector"
            value={aiSector}
            onChange={(e) => setAiSector(e.target.value)}
            className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="All Govt Ministries, Bank, Primary & NTRCA">
              All Govt Sectors (BCS, Bank, Ministry, Education)
            </option>
            <option value="Primary Teacher & NTRCA Education">Education (DPE Primary &amp; NTRCA)</option>
            <option value="Bangladesh Bank & Combined Govt Banks">Bank &amp; Financial Institutions</option>
            <option value="Health (DGHS), Railway & LGED Engineering">Technical, Health &amp; Railway</option>
            <option value="Bangladesh Police, NBR & Defence Ministry">Defence, Law &amp; NBR</option>
          </select>

          <button
            type="button"
            disabled={aiLoading}
            onClick={() => void handleFetchAiJobs(false)}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap shrink-0 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Refresh Official Live Jobs
          </button>
        </div>

        {showNoticeParser && (
          <div className="space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
            <label htmlFor="raw-circular-textarea" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Paste raw Bangla/English government job notice text to convert into a structured Job Card:
            </label>
            <textarea
              id="raw-circular-textarea"
              rows={3}
              value={rawNoticeText}
              onChange={(e) => setRawNoticeText(e.target.value)}
              placeholder="উদাহরণ: মৎস্য অধিদপ্তরে ৩২০টি শূন্য পদে নিয়োগ বিজ্ঞপ্তি... আবেদনের শেষ তারিখ ২৫ ডিসেম্বর ২০২৬..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-bangla text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="button"
              disabled={aiLoading || !rawNoticeText.trim()}
              onClick={() => void handleFetchAiJobs(true)}
              className="min-h-[40px] rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-700 dark:hover:bg-slate-600"
            >
              Extract Structured Job Card
            </button>
          </div>
        )}

        {aiError && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
            {aiError}
          </p>
        )}
      </div>

      {/* Search & Filters */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="job-search-input" className="sr-only">
              Search organization or post name
            </label>
            <input
              id="job-search-input"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search organization, post, or keyword (e.g. BCS, Bank, NTRCA, Railway)..."
              className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="job-category-select" className="sr-only">
              Filter by Category
            </label>
            <select
              id="job-category-select"
              value={category}
              onChange={(e) => setCategory(e.target.value as JobCategory | 'All')}
              className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="job-deadline-select" className="sr-only">
              Filter by Deadline
            </label>
            <select
              id="job-deadline-select"
              value={deadlineWindow}
              onChange={(e) => setDeadlineWindow(e.target.value as 'all' | 'urgent7' | 'active')}
              className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">All Deadlines</option>
              <option value="urgent7">Closing Within 7 Days</option>
              <option value="active">Active Circulars Only</option>
            </select>
          </div>
        </div>

        {/* Education Level Segmented Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950">
            {EDUCATION_LEVELS.map((lvl) => {
              const active = educationLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setEducationLevel(lvl)}
                  className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {lvl === 'All' ? 'All Qualifications' : lvl}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="job-sort-select" className="sr-only">
              Sort job circulars
            </label>
            <select
              id="job-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'deadline')}
              className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="newest">Sort: Newest Published First</option>
              <option value="deadline">Sort: Closing Deadline Soonest</option>
            </select>
            <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
              Showing {filteredJobs.length} of {jobs.length} circulars
            </span>
          </div>
        </div>
      </div>

      {/* Job Cards */}
      {filteredJobs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-base font-medium text-slate-800 dark:text-slate-200">
            No government job circulars match your criteria.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setEducationLevel('All');
              setCategory('All');
              setDeadlineWindow('all');
            }}
            className="mt-4 min-h-[40px] rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filteredJobs.map((job) => {
            const deadline = calculateDeadlineDaysLeft(job.deadlineDate);
            return (
              <article
                key={job.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      {job.category} · {job.educationLevel} · <span className="font-mono">{job.circularCode}</span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-bangla font-semibold ${
                        deadline.isExpired
                          ? 'text-slate-400 dark:text-slate-500'
                          : deadline.isUrgent
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {deadline.labelBn}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>
                      {job.applicationStartDate ? <>Application starts: <span className="font-mono font-medium text-slate-700 dark:text-slate-300">{job.applicationStartDate}</span></> : job.publishedDate ? <>Published: <span className="font-mono font-medium text-slate-700 dark:text-slate-300">{job.publishedDate}</span></> : 'Date published by source not specified'}
                    </span>
                    <span
                      className={`font-semibold ${
                        job.circularStatus === 'Closing Soon'
                          ? 'text-red-700 dark:text-red-400'
                          : job.circularStatus === 'New Live'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {job.circularStatus ?? (deadline.isUrgent ? 'Closing Soon' : 'New Live')}
                    </span>
                  </div>

                  <p className="mt-2.5 font-bangla text-sm font-medium text-slate-600 dark:text-slate-300">
                    {job.organization}
                  </p>
                  <h2 className="mt-1 font-bangla text-lg font-bold text-slate-900 dark:text-white">
                    {job.postName}
                  </h2>

                  <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2 dark:border-slate-800">
                    <div>
                      <dt className="text-xs text-slate-500 dark:text-slate-400">Total Vacancies</dt>
                      <dd className="mt-0.5 font-bangla font-semibold text-slate-900 dark:text-slate-100">
                        {job.vacancies}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500 dark:text-slate-400">Salary Scale (Pay Scale 2015)</dt>
                      <dd className="mt-0.5 font-bangla font-semibold text-slate-900 dark:text-slate-100">
                        {job.salaryScale}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500 dark:text-slate-400">Education Qualification</dt>
                      <dd className="mt-0.5 font-bangla text-slate-700 dark:text-slate-200">
                        {job.qualification}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500 dark:text-slate-400">Age Limit &amp; Deadline</dt>
                      <dd className="mt-0.5 font-bangla text-slate-700 dark:text-slate-200">
                        {job.ageLimit} · <span className="font-mono text-xs">{job.deadlineDate}</span>
                      </dd>
                    </div>
                  </dl>

                  {(job.circularUrl || (job.groundingSources && job.groundingSources.length > 0)) && (
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      {job.circularUrl && (
                        <a
                          href={job.circularUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                          Official Notice / Circular Link
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                      {job.groundingSources &&
                        job.groundingSources.map((src, sIdx) => (
                          <a
                            key={sIdx}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-slate-600 hover:text-emerald-700 hover:underline dark:text-slate-300 dark:hover:text-emerald-400"
                          >
                            {src.title}
                            <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                          </a>
                        ))}
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <a
                    href={job.applyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 whitespace-nowrap"
                  >
                    Apply Now
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={() => setActivePdfJob(job)}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    <FileText className="h-4 w-4" aria-hidden="true" />
                    View Circular PDF
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* In-App Official Circular Gazette / PDF Preview Modal */}
      {activePdfJob && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdf-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  Official Gazette Summary · {activePdfJob.circularCode}
                </p>
                <h2 id="pdf-modal-title" className="mt-1 font-bangla text-xl font-bold text-slate-900 dark:text-white">
                  {activePdfJob.organization}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActivePdfJob(null)}
                aria-label="Close circular viewer"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4 font-bangla text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                <p className="font-semibold text-slate-900 dark:text-white">{activePdfJob.postName}</p>
                <p className="mt-2">{activePdfJob.circularSummary}</p>
              </div>

              <div>
                <h3 className="font-sans text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Key Conditions &amp; Fee
                </h3>
                <ul className="mt-2 space-y-1.5">
                  {activePdfJob.requirementsBullets.map((req, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-700 dark:bg-emerald-400" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  Application Fee: <span className="font-semibold text-slate-800 dark:text-slate-200">{activePdfJob.feeInfo}</span> · Last Date: <span className="font-mono">{activePdfJob.deadlineDate}</span>
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  Print Circular PDF
                </button>
                {onPracticeRelatedExam && activePdfJob.relatedExamTrack && (
                  <button
                    type="button"
                    onClick={() => {
                      const track = activePdfJob.relatedExamTrack ?? 'All';
                      setActivePdfJob(null);
                      onPracticeRelatedExam(track);
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-600/40 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    Practice {activePdfJob.relatedExamTrack} Mock
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activePdfJob.circularUrl && (
                  <a
                    href={activePdfJob.circularUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Official Circular Link
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
                <a
                  href={activePdfJob.applyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  Open Official Portal
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
