import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { BCS_CORE_SUBJECTS, DAILY_FLASHCARDS, PREVIOUS_YEARS_QB } from '../src/data/bcsData.ts';
import { ALL_SUBJECT_PDFS } from '../src/data/bcsPdfData.ts';
import { getArchiveQuestionsForPdf } from '../src/utils/bcsEngine.ts';

const require = createRequire(import.meta.url);
const { chromium } = require('/usr/local/share/bun-global/node_modules/playwright-core');

const OUTPUT_DIR = path.resolve(process.cwd(), 'public', 'pdfs');

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildHtmlForPdf(pdf) {
  const subject = BCS_CORE_SUBJECTS.find((s) => s.id === pdf.subjectId);
  const subjectQuestions = getArchiveQuestionsForPdf(pdf, PREVIOUS_YEARS_QB);
  const companionPdfs = ALL_SUBJECT_PDFS.filter(
    (p) => p.subjectId === pdf.subjectId && p.id !== pdf.id
  );
  const matchingFlashcards = DAILY_FLASHCARDS.filter((fc) => {
    const fcSub = fc.subject.toLowerCase();
    const pdfSub = pdf.subjectName.toLowerCase();
    return (
      pdfSub.includes(fcSub.split(' ')[0]) ||
      fcSub.includes(pdfSub.split(' ')[0]) ||
      (pdf.subjectId === 'bangla' && fcSub.includes('bangla')) ||
      (pdf.subjectId === 'english' && fcSub.includes('english')) ||
      (pdf.subjectId === 'bd-affairs' && fcSub.includes('bangladesh')) ||
      (pdf.subjectId === 'intl-affairs' && fcSub.includes('international')) ||
      (pdf.subjectId === 'mental-ability' && fcSub.includes('math')) ||
      (pdf.subjectId === 'computer-it' && fcSub.includes('computer')) ||
      (pdf.subjectId === 'science' && fcSub.includes('science')) ||
      (pdf.subjectId === 'ethics' && fcSub.includes('ethics'))
    );
  });

  const highlightsHtml = pdf.highlights
    .map((h) => `<li>${escapeHtml(h)}</li>`)
    .join('');

  const syllabusTopicsHtml = (subject?.topicsList || [])
    .map(
      (topic, i) => `
      <div class="syllabus-pill">
        <span class="syllabus-num">${i + 1}</span>
        <span>${escapeHtml(topic)}</span>
      </div>`
    )
    .join('');

  const starterPromptsHtml = (subject?.starterPrompts || [])
    .map((prompt) => `<li>${escapeHtml(prompt)}</li>`)
    .join('');

  const sectionsHtml = pdf.studySections
    .map(
      (sec) => `
      <section class="chapter">
        <h2>${escapeHtml(sec.heading)}</h2>
        <ul>
          ${sec.content.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
        </ul>
      </section>
    `
    )
    .join('');

  const keyNotesHtml = (subject?.keyNotes || [])
    .map(
      (note) => `
      <section class="chapter">
        <h2>${escapeHtml(note.title)}</h2>
        <ul>
          ${note.points.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}
        </ul>
      </section>
    `
    )
    .join('');

  const companionHtml = companionPdfs
    .map(
      (cp) => `
      <div class="companion-card">
        <h3>${escapeHtml(cp.titleBn)} <span class="badge">${escapeHtml(cp.category)}</span></h3>
        <ul>
          ${cp.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
          ${cp.studySections
            .slice(0, 2)
            .flatMap((s) => s.content.slice(0, 2))
            .map((line) => `<li>${escapeHtml(line)}</li>`)
            .join('')}
        </ul>
      </div>
    `
    )
    .join('');

  const flashcardsHtml = (matchingFlashcards.length > 0 ? matchingFlashcards : DAILY_FLASHCARDS.slice(0, 2))
    .map(
      (fc) => `
      <div class="flashcard-box">
        <div class="fc-title">${escapeHtml(fc.frontTitle)}</div>
        <p class="fc-q"><strong>প্রশ্ন:</strong> ${escapeHtml(fc.frontPrompt)}</p>
        <p class="fc-a"><strong>উত্তর:</strong> ${escapeHtml(fc.backAnswer)}</p>
        <p class="fc-tip"><strong>মনে রাখার কৌশল:</strong> ${escapeHtml(fc.memoryTip)}</p>
      </div>
    `
    )
    .join('');

  const optionLetters = ['A', 'B', 'C', 'D'];

  const solvedPastBankHtml = subjectQuestions
    .map(
      (q, idx) => `
      <div class="qb-item">
        <div class="qb-head">
          <span class="qb-num">প্রশ্ন ${idx + 1}</span>
          <span class="qb-badge">${escapeHtml(q.bcsBatch)} · ${escapeHtml(q.examTrack)} · ${escapeHtml(q.topic)}</span>
        </div>
        <p class="quiz-q">${escapeHtml(q.question)}</p>
        <div class="quiz-opts">
          ${q.options
            .map(
              (opt, oi) =>
                `<div class="opt ${oi === q.correctIndex ? 'opt-correct' : ''}"><strong>${
                  optionLetters[oi] || oi + 1
                }.</strong> ${escapeHtml(opt)}</div>`
            )
            .join('')}
        </div>
        <div class="qb-ans">
          <strong>সঠিক উত্তর:</strong> ${optionLetters[q.correctIndex] || ''} (${escapeHtml(
            q.options[q.correctIndex] || ''
          )})<br/>
          <span class="exp"><strong>ব্যাখ্যা:</strong> ${escapeHtml(q.explanation)}</span>
        </div>
      </div>
    `
    )
    .join('');

  const quizHtml = pdf.quizQuestions
    .map(
      (q, idx) => `
      <div class="quiz-item">
        <p class="quiz-q">${idx + 1}. ${escapeHtml(q.question)}</p>
        <div class="quiz-opts">
          ${q.options
            .map(
              (opt, oi) =>
                `<div class="opt"><strong>${optionLetters[oi] || oi + 1}.</strong> ${escapeHtml(opt)}</div>`
            )
            .join('')}
        </div>
      </div>
    `
    )
    .join('');

  const answersHtml = pdf.quizQuestions
    .map(
      (q, idx) => `
      <div class="ans-item">
        <p><strong>প্রশ্ন ${idx + 1} উত্তর:</strong> ${optionLetters[q.correctIndex] || ''} (${escapeHtml(
        q.options[q.correctIndex] || ''
      )})</p>
        <p class="exp">ব্যাখ্যা: ${escapeHtml(q.explanation)}</p>
      </div>
    `
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="UTF-8" />
<style>
  @font-face {
    font-family: 'NotoBengaliLocal';
    src: url('file:///usr/share/fonts/truetype/noto/NotoSansBengali-Regular.ttf') format('truetype');
    font-weight: 400;
    font-style: normal;
  }
  @font-face {
    font-family: 'NotoBengaliLocal';
    src: url('file:///usr/share/fonts/truetype/noto/NotoSansBengali-Bold.ttf') format('truetype');
    font-weight: 700;
    font-style: normal;
  }
  * { box-sizing: border-box; }
  body {
    font-family: 'NotoBengaliLocal', 'Noto Sans', Arial, sans-serif;
    color: #0f172a;
    margin: 0;
    padding: 0;
    line-height: 1.65;
    font-size: 12.5px;
  }
  .cover-page {
    border: 2px solid #047857;
    border-radius: 12px;
    padding: 24px 26px;
    background: linear-gradient(135deg, #ecfdf5 0%, #f8fafc 100%);
    margin-bottom: 18px;
  }
  .meta {
    font-size: 10.5px;
    font-weight: 700;
    color: #047857;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  h1 {
    font-size: 21px;
    line-height: 1.35;
    margin: 8px 0 6px 0;
    color: #0f172a;
  }
  .sub {
    font-size: 12px;
    color: #475569;
    margin: 0 0 12px 0;
  }
  .cover-stats {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    margin-top: 12px;
    border-top: 1px solid #a7f3d0;
    padding-top: 12px;
  }
  .stat-cell {
    background: #ffffff;
    border: 1px solid #d1fae5;
    border-radius: 8px;
    padding: 8px 10px;
  }
  .stat-label {
    font-size: 10px;
    color: #64748b;
    display: block;
  }
  .stat-val {
    font-size: 13px;
    font-weight: 700;
    color: #065f46;
  }
  .box {
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 14px 18px;
    background: #f8fafc;
    margin-bottom: 16px;
  }
  .box h3 {
    margin: 0 0 8px 0;
    font-size: 13.5px;
    color: #047857;
  }
  .syllabus-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .syllabus-pill {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 7px 10px;
    font-size: 11.5px;
  }
  .syllabus-num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    border-radius: 4px;
    background: #047857;
    color: #ffffff;
    font-size: 10px;
    font-weight: 700;
    flex-shrink: 0;
    margin-top: 1px;
  }
  .page-section {
    page-break-before: always;
  }
  .section-banner {
    border-bottom: 2px solid #047857;
    padding-bottom: 6px;
    margin-bottom: 14px;
  }
  .section-banner .kicker {
    font-size: 10px;
    font-weight: 700;
    color: #047857;
    text-transform: uppercase;
    letter-spacing: 0.4px;
  }
  .section-banner h2 {
    font-size: 17px;
    margin: 2px 0 0 0;
    color: #0f172a;
  }
  .chapter {
    margin-bottom: 16px;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 12px 16px;
    background: #ffffff;
    page-break-inside: avoid;
  }
  .chapter h2 {
    font-size: 14.5px;
    color: #065f46;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 5px;
    margin: 0 0 8px 0;
  }
  .companion-card {
    margin-bottom: 12px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 11px 14px;
    background: #f8fafc;
    page-break-inside: avoid;
  }
  .companion-card h3 {
    margin: 0 0 6px 0;
    font-size: 13px;
    color: #0f172a;
  }
  .badge {
    display: inline-block;
    font-size: 10px;
    background: #ecfdf5;
    color: #047857;
    border: 1px solid #a7f3d0;
    border-radius: 4px;
    padding: 1px 6px;
    margin-left: 6px;
  }
  .flashcard-box {
    border: 1px solid #a7f3d0;
    background: #ecfdf5;
    border-radius: 8px;
    padding: 12px 14px;
    margin-bottom: 12px;
    page-break-inside: avoid;
  }
  .fc-title {
    font-weight: 700;
    color: #065f46;
    font-size: 13px;
    margin-bottom: 4px;
  }
  .flashcard-box p { margin: 3px 0; font-size: 12px; }
  ul {
    margin: 0;
    padding-left: 18px;
  }
  li {
    margin-bottom: 5px;
  }
  .qb-item {
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 11px 14px;
    margin-bottom: 11px;
    background: #ffffff;
    page-break-inside: avoid;
  }
  .qb-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 5px;
  }
  .qb-num {
    font-size: 11px;
    font-weight: 700;
    color: #047857;
  }
  .qb-badge {
    font-size: 10px;
    color: #475569;
    background: #f1f5f9;
    border: 1px solid #e2e8f0;
    border-radius: 4px;
    padding: 1px 7px;
  }
  .qb-ans {
    margin-top: 7px;
    padding: 7px 10px;
    background: #f0fdf4;
    border: 1px solid #bbf7d0;
    border-radius: 6px;
    font-size: 11.5px;
  }
  .opt-correct {
    color: #065f46;
    font-weight: 700;
  }
  .quiz-item {
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 10px 14px;
    margin-bottom: 10px;
    page-break-inside: avoid;
  }
  .quiz-q {
    font-weight: 700;
    margin: 0 0 6px 0;
    font-size: 12.5px;
  }
  .quiz-opts {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px 12px;
    font-size: 11.5px;
  }
  .ans-section {
    margin-top: 16px;
    border-top: 1.5px dashed #94a3b8;
    padding-top: 12px;
    page-break-inside: avoid;
  }
  .ans-section h3 {
    margin: 0 0 8px 0;
    font-size: 14px;
    color: #047857;
  }
  .ans-item {
    margin-bottom: 8px;
    font-size: 11.5px;
  }
  .ans-item p { margin: 2px 0; }
  .exp { color: #334155; }
  .exam-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 11.5px;
    margin-top: 6px;
  }
  .exam-table th, .exam-table td {
    border: 1px solid #cbd5e1;
    padding: 6px 8px;
    text-align: left;
  }
  .exam-table th {
    background: #f1f5f9;
    font-weight: 700;
    color: #0f172a;
  }
</style>
</head>
<body>
  <!-- PAGE 1: COVER & SYLLABUS -->
  <div class="cover-page">
    <div class="meta">BCS MAN DIGITAL BOOK EDITION · ${escapeHtml(pdf.subjectName)} · ${escapeHtml(pdf.category)}</div>
    <h1>${escapeHtml(pdf.titleBn)}</h1>
    <p class="sub">${escapeHtml(pdf.titleEn)} · Source: ${escapeHtml(pdf.source)} · Official Source: ${escapeHtml(pdf.onlineUrl)}</p>
    <div class="cover-stats">
      <div class="stat-cell">
        <span class="stat-label">BCS প্রিলি নম্বর বণ্টন</span>
        <span class="stat-val">${subject?.marksAllocation ?? 20} Marks</span>
      </div>
      <div class="stat-cell">
        <span class="stat-label">মূল অধ্যায় ও নোট</span>
        <span class="stat-val">${pdf.studySections.length + (subject?.keyNotes.length ?? 0)} Chapters</span>
      </div>
      <div class="stat-cell">
        <span class="stat-label">বিগত প্রশ্ন ব্যাংক</span>
        <span class="stat-val">${subjectQuestions.length} Solved Qs</span>
      </div>
      <div class="stat-cell">
        <span class="stat-label">PDF অনুশীলন কুইজ</span>
        <span class="stat-val">${pdf.quizQuestions.length} Practice MCQs</span>
      </div>
    </div>
  </div>

  <div class="box">
    <h3>মূল পরীক্ষামুখী সারসংক্ষেপ (Key Exam Takeaways)</h3>
    <ul>${highlightsHtml}</ul>
  </div>

  ${
    syllabusTopicsHtml
      ? `<div class="box">
    <h3>সম্পূর্ণ বিষয়ভিত্তিক সিলেবাস রোডম্যাপ (${escapeHtml(subject?.nameBn || pdf.subjectName)})</h3>
    <div class="syllabus-grid">${syllabusTopicsHtml}</div>
  </div>`
      : ''
  }

  ${
    starterPromptsHtml
      ? `<div class="box">
    <h3>অধ্যায়ভিত্তিক গুরুত্বপূর্ণ প্রশ্ন ও ফোকাস এরিয়া (High-Yield Study Checklist)</h3>
    <ul>${starterPromptsHtml}</ul>
  </div>`
      : ''
  }

  <!-- PAGE 2+: CHAPTER STUDY NOTES & SUBJECT COMPENDIUM -->
  <div class="page-section">
    <div class="section-banner">
      <div class="kicker">Part 01 · Core Textbook &amp; Formula Study Chapters</div>
      <h2>বিস্তারিত অধ্যায়ভিত্তিক পাঠ্যনোট ও বিশ্লেষণ</h2>
    </div>
    ${sectionsHtml}
    ${keyNotesHtml}
  </div>

  <!-- COMPANION HANDBOOK & FLASHCARDS -->
  <div class="page-section">
    <div class="section-banner">
      <div class="kicker">Part 02 · Companion Subject Notes, Flashcards &amp; Exam Pattern</div>
      <h2>সহায়ক অধ্যায় সারসংক্ষেপ ও মনে রাখার টেকনিক</h2>
    </div>
    ${companionHtml}
    ${flashcardsHtml}
    <div class="box">
      <h3>বাংলাদেশ সরকারি নিয়োগ পরীক্ষার নম্বর ও নেগেটিভ মার্কিং কাঠামো</h3>
      <table class="exam-table">
        <thead>
          <tr>
            <th>পরীক্ষার ধরন</th>
            <th>মোট নম্বর ও সময়</th>
            <th>নেগেটিভ মার্কিং</th>
            <th>গুরুত্বপূর্ণ টিপস</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>BCS প্রিলিমিনারি (10th–47th)</td>
            <td>২০০ নম্বর · ১২০ মিনিট</td>
            <td>প্রতি ভুল উত্তরে -০.৫০</td>
            <td>১২০+ নিরাপদ মার্ক; প্রামাণ্য NCTB ও সংবিধান থেকে বেশি কমন আসে</td>
          </tr>
          <tr>
            <td>প্রাথমিক সহকারী শিক্ষক (Primary)</td>
            <td>৭৫/৮০ নম্বর · ৬০ মিনিট</td>
            <td>প্রতি ভুল উত্তরে -০.২৫</td>
            <td>বাংলা, ইংরেজি ও গণিতে সমান ২০ নম্বর করে থাকে</td>
          </tr>
          <tr>
            <td>NTRCA শিক্ষক নিবন্ধন (School/College)</td>
            <td>১০০ নম্বর · ৬০ মিনিট</td>
            <td>প্রতি ভুল উত্তরে -০.২৫</td>
            <td>ন্যূনতম ৪০% (৪০ নম্বর) পেলেই লিখিত পরীক্ষার জন্য উত্তীর্ণ</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>

  <!-- SOLVED PREVIOUS YEARS QUESTION BANK -->
  <div class="page-section">
    <div class="section-banner">
      <div class="kicker">Part 03 · Archive Question Bank (10th–46th BCS, Primary &amp; NTRCA)</div>
      <h2>${escapeHtml(subject?.nameBn || pdf.subjectName)} — সমাধানসহ বিগত পরীক্ষার প্রশ্ন ব্যাংক (${subjectQuestions.length}টি)</h2>
    </div>
    ${solvedPastBankHtml}
  </div>

  <!-- DEDICATED PRACTICE QUIZ & ANSWER KEY -->
  <div class="page-section">
    <div class="section-banner">
      <div class="kicker">Part 04 · Self-Assessment Model Quiz &amp; Verified Answer Key</div>
      <h2>এই PDF ভিত্তিক চূড়ান্ত অনুশীলন কুইজ (${pdf.quizQuestions.length}টি প্রশ্ন)</h2>
    </div>
    ${quizHtml}
    <div class="ans-section">
      <h3>সঠিক উত্তর ও বিস্তারিত ব্যাখ্যা (Answer Key &amp; Explanations)</h3>
      ${answersHtml}
    </div>
  </div>
</body>
</html>`;
}

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  for (const pdf of ALL_SUBJECT_PDFS) {
    const html = buildHtmlForPdf(pdf);
    await page.setContent(html, { waitUntil: 'load' });
    const outPath = path.join(OUTPUT_DIR, `${pdf.id}.pdf`);
    await page.pdf({
      path: outPath,
      format: 'A4',
      printBackground: true,
      margin: { top: '15mm', right: '13mm', bottom: '15mm', left: '13mm' },
      displayHeaderFooter: true,
      headerTemplate: '<div></div>',
      footerTemplate:
        '<div style="font-size:9px;color:#64748b;width:100%;text-align:center;">BCS Man Full Digital Study Book · Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>',
    });
    const stat = fs.statSync(outPath);
    console.log(`Generated ${pdf.id}.pdf (${Math.round(stat.size / 1024)} KB)`);
  }

  await browser.close();
  console.log(`Total generated PDFs: ${ALL_SUBJECT_PDFS.length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
