import { apiFetch } from './apiClient';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PracticeMcq, SubjectPdfResource } from '../types/bcs';
import { apiFetch } from './apiClient';
import { readOfflineBookPack, saveOfflineBookPack, type OfflineBookQuestionPack } from './offlineBookPackStore';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export type BookPackMode = 'quiz' | 'mock';

function validateQuestions(input: unknown, pdfId: string, mode: BookPackMode): PracticeMcq[] {
  if (!Array.isArray(input)) return [];
  const result: PracticeMcq[] = [];
  for (const [index, raw] of input.entries()) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const question = typeof item.question === 'string' ? item.question.trim() : '';
    const options = Array.isArray(item.options) ? item.options.map((value) => String(value).trim()) : [];
    const correctIndex = Number(item.correctIndex);
    const explanation = typeof item.explanation === 'string' ? item.explanation.trim() : '';
    if (!question || options.length !== 4 || options.some((value) => !value) ||
      new Set(options.map((value) => value.toLocaleLowerCase())).size !== 4 ||
      !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3 || !explanation) continue;
    result.push({
      id: typeof item.id === 'string' && item.id ? item.id : pdfId + '-' + mode + '-' + Date.now() + '-' + index,
      subject: typeof item.subject === 'string' ? item.subject : pdfId,
      question,
      options,
      correctIndex,
      explanation,
    });
  }
  return result;
}

async function extractPdfText(url: string): Promise<string> {
  const task = pdfjsLib.getDocument({ url });
  const doc = await task.promise;
  try {
    const chunks: string[] = [];
    let length = 0;
    for (let pageNumber = 1; pageNumber <= doc.numPages && length < 50000; pageNumber += 1) {
      const page = await doc.getPage(pageNumber);
      const text = await page.getTextContent();
      const content = text.items.map((item) => ('str' in item ? item.str : '')).filter(Boolean).join(' ');
      if (content.trim()) {
        chunks.push('[Page ' + pageNumber + '] ' + content);
        length += content.length;
      }
      page.cleanup();
    }
    return chunks.join('\n').slice(0, 50000);
  } finally {
    await task.destroy();
  }
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException('Generation paused.', 'AbortError');
}

export async function buildOfflineBookPack(
  pdf: SubjectPdfResource,
  mode: BookPackMode,
  onProgress?: (count: number) => void,
  signal?: AbortSignal
): Promise<number> {
  let pack = await readOfflineBookPack(pdf.id) || {
    pdfId: pdf.id,
    quizQuestions: [...(pdf.quizQuestions || [])],
    mockQuestions: [],
    updatedAt: '',
  };
  if (!pack.quizQuestions.length && pdf.quizQuestions?.length) {
    pack = { ...pack, quizQuestions: [...pdf.quizQuestions] };
    await saveOfflineBookPack(pack);
  }
  let questions = [...(mode === 'quiz' ? pack.quizQuestions : pack.mockQuestions)];
  if (questions.length >= 500) {
    onProgress?.(questions.length);
    return questions.length;
  }
  throwIfAborted(signal);
  const sourceText = await extractPdfText(pdf.localPdfUrl);
  if (sourceText.trim().length < 350) {
    throw new Error('এই PDF-তে usable text layer নেই: ' + pdf.titleEn + '. Scan/OCR প্রয়োজন।');
  }
  const known = new Set(questions.map((item) => item.question.trim().toLocaleLowerCase()));
  let emptyBatches = 0;

  while (questions.length < 500) {
    throwIfAborted(signal);
    const count = Math.min(20, 500 - questions.length);
    const start = (Math.floor(questions.length / 20) * 11000) % sourceText.length;
    const raw = sourceText.slice(start, start + 14000);
    const context = sourceText.length <= 14000
      ? sourceText
      : raw + (raw.length < 14000 ? sourceText.slice(0, 14000 - raw.length) : '');
    const response = await apiFetch('/api/gemini/generate-book-pack', {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode,
        count,
        pdfTitle: pdf.titleBn + ' — ' + pdf.titleEn,
        subjectName: pdf.subjectName,
        sourceText: context,
        existingQuestions: [
          ...(mode === 'quiz' ? pack.mockQuestions : pack.quizQuestions).slice(-100).map((item) => item.question),
          ...questions.slice(-100).map((item) => item.question),
        ],
      }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || ('Question generation failed for ' + pdf.titleEn));
    const fresh = validateQuestions(data.questions, pdf.id, mode).filter((item) => {
      const key = item.question.trim().toLocaleLowerCase();
      if (known.has(key)) return false;
      known.add(key);
      return true;
    }).slice(0, count);

    if (!fresh.length) {
      emptyBatches += 1;
      if (emptyBatches >= 2) {
        throw new Error('Source থেকে আর নতুন non-duplicate প্রশ্ন তৈরি হয়নি: ' + pdf.titleEn + ' (' + questions.length + '/500)');
      }
      continue;
    }
    emptyBatches = 0;
    questions = [...questions, ...fresh].slice(0, 500);
    pack = {
      ...pack,
      pdfId: pdf.id,
      [mode === 'quiz' ? 'quizQuestions' : 'mockQuestions']: questions,
      updatedAt: new Date().toISOString(),
    };
    await saveOfflineBookPack(pack);
    onProgress?.(questions.length);
  }
  return questions.length;
}
