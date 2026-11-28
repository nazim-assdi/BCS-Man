import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildQuizQuestions,
  calculateCountdown,
  calculateDeadlineDaysLeft,
  calculateExamResult,
  evaluateInstantMcq,
  filterDailyUpdates,
  filterJobs,
  filterPastQuestions,
  filterPdfResources,
  formatPastQuestionsAsStudySheet,
  getArchiveQuestionsForPdf,
  mergePastQuestionArchives,
  toBanglaDigits,
} from './bcsEngine';
import { BCS_CORE_SUBJECTS, INITIAL_DAILY_UPDATES, INITIAL_JOB_CIRCULARS, PREVIOUS_YEARS_QB } from '../data/bcsData';
import { ALL_SUBJECT_PDFS } from '../data/bcsPdfData';
import { inferJobDetailsFromTitle, parseRssXmlToEntries } from '../../serverLiveFeeds';
import type { ExamQuestion, JobCircularItem } from '../types/bcs';

test('toBanglaDigits converts ASCII numbers into Bangla Unicode digits', () => {
  assert.equal(toBanglaDigits(47), '৪৭');
  assert.equal(toBanglaDigits('50'), '৫০');
  assert.equal(toBanglaDigits(0), '০');
});

test('calculateCountdown computes remaining days, hours, minutes, seconds accurately', () => {
  const now = new Date('2026-11-27T00:00:00Z').getTime();
  const target = '2026-11-29T03:04:05Z';
  const res = calculateCountdown(target, now);
  assert.equal(res.isPast, false);
  assert.equal(res.days, 2);
  assert.equal(res.hours, 3);
  assert.equal(res.minutes, 4);
  assert.equal(res.seconds, 5);
});

test('calculateDeadlineDaysLeft formats Bangla urgent countdown and handles expiration', () => {
  const now = new Date('2026-11-27T10:00:00').getTime();

  const fiveDays = calculateDeadlineDaysLeft('2026-12-02', now);
  assert.equal(fiveDays.daysLeft, 5);
  assert.equal(fiveDays.isUrgent, true);
  assert.equal(fiveDays.isExpired, false);
  assert.equal(fiveDays.labelBn, 'আর মাত্র ৫ দিন বাকি');

  const today = calculateDeadlineDaysLeft('2026-11-27', now);
  assert.equal(today.daysLeft, 0);
  assert.equal(today.labelBn, 'আজই আবেদনের শেষ দিন');

  const expired = calculateDeadlineDaysLeft('2026-11-25', now);
  assert.equal(expired.isExpired, true);
  assert.equal(expired.labelBn, 'আবেদনের সময় শেষ');
});

test('evaluateInstantMcq explicitly flags wrong vs correct answers with labels', () => {
  const opts = ['ক. ঢাকা', 'খ. চট্টগ্রাম', 'গ. খুলনা', 'ঘ. রাজশাহী'];
  const wrong = evaluateInstantMcq(opts, 0, 2);
  assert.equal(wrong.isCorrect, false);
  assert.equal(wrong.statusTextEn, 'Wrong');
  assert.equal(wrong.statusTextBn, 'ভুল উত্তর (Wrong)');
  assert.equal(wrong.selectedLabel, 'গ. খুলনা');
  assert.equal(wrong.correctLabel, 'ক. ঢাকা');

  const right = evaluateInstantMcq(opts, 0, 0);
  assert.equal(right.isCorrect, true);
  assert.equal(right.statusTextEn, 'Correct');
});

test('calculateExamResult deducts 0.50 (BCS) or 0.25 (Primary) marks per wrong answer', () => {
  const questions: ExamQuestion[] = [
    { id: 'q1', subject: 'Bangla', question: 'Q1', options: ['A', 'B', 'C', 'D'], correctIndex: 0, explanation: 'E1' },
    { id: 'q2', subject: 'Bangla', question: 'Q2', options: ['A', 'B', 'C', 'D'], correctIndex: 1, explanation: 'E2' },
    { id: 'q3', subject: 'English', question: 'Q3', options: ['A', 'B', 'C', 'D'], correctIndex: 2, explanation: 'E3' },
    { id: 'q4', subject: 'English', question: 'Q4', options: ['A', 'B', 'C', 'D'], correctIndex: 3, explanation: 'E4' },
  ];

  const bcsRes = calculateExamResult(questions, { q1: 0, q2: 2, q3: 2 }, { q1: 12, q2: 20, q3: 18 }, 0.5);
  assert.equal(bcsRes.netScore, 1.5);
  assert.equal(bcsRes.negativeDeduction, 0.5);

  const primaryRes = calculateExamResult(questions, { q1: 0, q2: 2, q3: 2 }, {}, 0.25);
  assert.equal(primaryRes.netScore, 1.75);
  assert.equal(primaryRes.negativeDeduction, 0.25);
});

test('expanded question archive and PDF library cover all 9 subjects deeply', () => {
  assert.ok(PREVIOUS_YEARS_QB.length >= 110, `Expected >=110 archive questions, got ${PREVIOUS_YEARS_QB.length}`);

  for (const subject of BCS_CORE_SUBJECTS) {
    const subjectQs = buildQuizQuestions(PREVIOUS_YEARS_QB, [], { subjectId: subject.id });
    assert.ok(subjectQs.length >= 12, `Expected >=12 questions for subject ${subject.id}, got ${subjectQs.length}`);
    assert.ok(subject.pdfResources.length >= 3, `Expected >=3 PDFs for subject ${subject.id}`);
  }

  const primaryQs = filterPastQuestions(PREVIOUS_YEARS_QB, { examTrack: 'Primary' });
  assert.ok(primaryQs.length >= 20, `Expected >=20 Primary questions, got ${primaryQs.length}`);

  const ntrcaQs = filterPastQuestions(PREVIOUS_YEARS_QB, { examTrack: 'NTRCA' });
  assert.ok(ntrcaQs.length >= 20, `Expected >=20 NTRCA questions, got ${ntrcaQs.length}`);

  const bcs10th = filterPastQuestions(PREVIOUS_YEARS_QB, { bcsBatch: '10th BCS' });
  assert.ok(bcs10th.length >= 4);
});

test('filterPdfResources and bundled real PDFs + 5-MCQ per PDF are complete', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  assert.equal(ALL_SUBJECT_PDFS.length, 33);
  assert.ok(PREVIOUS_YEARS_QB.length >= 165, `Expected >=165 solved past questions, got ${PREVIOUS_YEARS_QB.length}`);
  for (const pdf of ALL_SUBJECT_PDFS) {
    assert.match(pdf.localPdfUrl, /^\/pdfs\/[a-z0-9-]+\.pdf$/);
    const diskPath = path.join(process.cwd(), 'public', pdf.localPdfUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing bundled PDF file at ${diskPath}`);
    const stat = fs.statSync(diskPath);
    assert.ok(stat.size > 150 * 1024, `Expected full multi-page PDF (>150 KB) at ${diskPath}, got ${Math.round(stat.size / 1024)} KB`);
    const header = fs.readFileSync(diskPath).subarray(0, 4).toString('utf8');
    assert.equal(header, '%PDF', `${diskPath} is not a valid PDF header`);

    assert.ok(
      pdf.quizQuestions.length >= 5,
      `Expected >=5 quizQuestions for ${pdf.id}, got ${pdf.quizQuestions.length}`
    );
    for (const q of pdf.quizQuestions) {
      assert.equal(q.options.length, 4, `Question ${q.id} must have 4 options`);
      assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3, `Invalid correctIndex on ${q.id}`);
    }
  }

  const nctbMath = filterPdfResources(ALL_SUBJECT_PDFS, {
    subjectId: 'mental-ability',
    category: 'NCTB Textbook',
  });
  assert.equal(nctbMath.length, 1);

  const constitution = filterPdfResources(ALL_SUBJECT_PDFS, {
    search: 'সংবিধান',
  });
  assert.ok(constitution.length >= 1);
});

test('filterJobs sorts newest published first, filters accurately, and uses National Pay Scale 2015', () => {
  assert.ok(INITIAL_JOB_CIRCULARS.length >= 10);
  const now = new Date('2026-11-27T10:00:00').getTime();

  const sortedNewest = filterJobs(INITIAL_JOB_CIRCULARS, { sortBy: 'newest' }, now);
  for (let i = 1; i < sortedNewest.length; i++) {
    assert.ok(
      sortedNewest[i - 1].publishedDate >= sortedNewest[i].publishedDate,
      `Expected ${sortedNewest[i - 1].id} (${sortedNewest[i - 1].publishedDate}) >= ${sortedNewest[i].id} (${sortedNewest[i].publishedDate})`
    );
  }

  const sortedDeadline = filterJobs(INITIAL_JOB_CIRCULARS, { sortBy: 'deadline' }, now);
  assert.ok(sortedDeadline[0].deadlineDate <= sortedDeadline[1].deadlineDate);

  const educationJobs = filterJobs(INITIAL_JOB_CIRCULARS, { category: 'Education' }, now);
  assert.ok(educationJobs.length >= 2);

  const urgentJobs = filterJobs(INITIAL_JOB_CIRCULARS, { deadlineWindow: 'urgent7' }, now);
  assert.ok(urgentJobs.length >= 1);

  const bpscJobs = filterJobs(INITIAL_JOB_CIRCULARS, { search: 'BPSC', educationLevel: 'BCS' }, now);
  assert.ok(bpscJobs.length >= 2);

  // Pay Scale 2015 accuracy checks
  const ntrca = INITIAL_JOB_CIRCULARS.find((j) => j.id === 'job-ntrca-reform-2026');
  assert.ok(ntrca?.salaryScale.includes('২২,০০০–৫৩,০৬০'));
  assert.ok(ntrca?.salaryScale.includes('১৬,০০০–৩৮,৬৪০'));

  const taxes24 = INITIAL_JOB_CIRCULARS.find((j) => j.id === 'job-taxes-zone-24-2026');
  assert.ok(taxes24?.salaryScale.includes('১১,০০০–২৬,৫৯০'));
  assert.ok(taxes24?.salaryScale.includes('৯,৩০০–২২,৪৯০'));
});

test('filterDailyUpdates supports Daily Education category, syllabus tags, and bookmarks', () => {
  const eduUpdates = filterDailyUpdates(INITIAL_DAILY_UPDATES, {
    categoryType: 'Daily Education',
  });
  assert.ok(eduUpdates.length >= 2);

  const bookmarkedEconomy = filterDailyUpdates(INITIAL_DAILY_UPDATES, {
    tag: 'Economy',
    bookmarkedIds: ['du-2026-11-27-1'],
    onlyBookmarked: true,
  });
  assert.equal(bookmarkedEconomy.length, 1);
  assert.equal(bookmarkedEconomy[0].id, 'du-2026-11-27-1');
});

test('all seeded daily updates & job circulars include clickable official links and RSS parser decodes BD feeds', () => {
  for (const item of INITIAL_DAILY_UPDATES) {
    assert.ok(
      item.sourceUrl || (item.groundingSources && item.groundingSources.length > 0),
      `Expected clickable link on daily update ${item.id}`
    );
  }
  for (const job of INITIAL_JOB_CIRCULARS) {
    assert.ok(job.applyUrl.startsWith('https://'), `Expected https applyUrl on ${job.id}`);
    assert.ok(
      job.circularUrl || (job.groundingSources && job.groundingSources.length > 0),
      `Expected clickable circular link on ${job.id}`
    );
  }

  const sampleXml = `<rss><channel>
    <item>
      <title><![CDATA[পানি উন্নয়ন বোর্ডের অধীন বড় নিয়োগ, পদ ৮৭৯ - প্রথম আলো]]></title>
      <link>https://news.google.com/rss/articles/bwdb-879</link>
      <pubDate>Thu, 26 Nov 2026 08:30:00 GMT</pubDate>
      <source>Prothom Alo</source>
    </item>
  </channel></rss>`;

  const parsed = parseRssXmlToEntries(sampleXml, 5);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].title, 'পানি উন্নয়ন বোর্ডের অধীন বড় নিয়োগ, পদ ৮৭৯');
  assert.equal(parsed[0].link, 'https://news.google.com/rss/articles/bwdb-879');
  assert.equal(parsed[0].pubDateIso, '2026-11-26');
  assert.equal(parsed[0].sourceName, 'Prothom Alo');

  const bankMeta = inferJobDetailsFromTitle('বাংলাদেশ ব্যাংক অফিসার নিয়োগ বিজ্ঞপ্তি');
  assert.equal(bankMeta.category, 'Bank');
  assert.ok(bankMeta.salaryScale.includes('২২,০০০–৫৩,০৬০'));
  assert.equal(bankMeta.applyUrl, 'https://erecruitment.bb.org.bd');
});

test('PDF library solved archive helpers merge, match exam tracks, and export study sheet cleanly', () => {
  const bcs4046Pdf = ALL_SUBJECT_PDFS.find((p) => p.id === 'pdf-qb-bcs-40-46');
  assert.ok(bcs4046Pdf);
  const bcs4046Qs = getArchiveQuestionsForPdf(bcs4046Pdf, PREVIOUS_YEARS_QB);
  assert.ok(bcs4046Qs.length >= 15, `Expected >=15 40th-46th BCS questions, got ${bcs4046Qs.length}`);

  const primaryPdf = ALL_SUBJECT_PDFS.find((p) => p.id === 'pdf-qb-primary-all');
  assert.ok(primaryPdf);
  const primaryQs = getArchiveQuestionsForPdf(primaryPdf, PREVIOUS_YEARS_QB);
  assert.ok(primaryQs.length >= 25, `Expected >=25 Primary questions, got ${primaryQs.length}`);
  assert.ok(primaryQs.every((q) => q.examTrack === 'Primary'));

  const onlineDupAndNew = [
    PREVIOUS_YEARS_QB[0],
    {
      ...PREVIOUS_YEARS_QB[0],
      id: 'online-unique-1',
      question: 'বাংলাদেশ সংবিধানের কোন অনুচ্ছেদে শিক্ষার কথা বলা হয়েছে?',
    },
  ];
  const merged = mergePastQuestionArchives(PREVIOUS_YEARS_QB, onlineDupAndNew);
  assert.equal(merged.length, PREVIOUS_YEARS_QB.length + 1);
  assert.equal(merged[1].id, 'online-unique-1');

  const sheet = formatPastQuestionsAsStudySheet('Test Sheet', PREVIOUS_YEARS_QB.slice(0, 2));
  assert.ok(sheet.includes('Total Solved Questions: 2'));
  assert.ok(sheet.includes('Correct Answer:'));
  assert.ok(sheet.includes('Explanation:'));
});
