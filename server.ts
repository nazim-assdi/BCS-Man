import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import {
  fetchGoogleNewsRss,
  fetchLiveDailyUpdatesFromWeb,
  fetchLiveGovtJobsFromWeb,
} from './serverLiveFeeds';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const isDesktop = process.env.BCS_DESKTOP === 'true';
const GEMINI_COOKIE = 'bcsman_gemini_key';
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

function readCookie(req: express.Request, name: string): string | null {
  const header = req.headers.cookie || '';
  const entry = header.split(';').map((part) => part.trim()).find((part) => part.startsWith(name + '='));
  if (!entry) return null;
  try {
    return decodeURIComponent(entry.slice(name.length + 1));
  } catch {
    return null;
  }
}

function requestGeminiApiKey(req: express.Request): string | null {
  const cookieKey = readCookie(req, GEMINI_COOKIE);
  if (cookieKey && cookieKey.trim()) return cookieKey.trim();
  const environmentKey = process.env.GEMINI_API_KEY;
  return environmentKey && environmentKey !== 'MY_GEMINI_API_KEY' ? environmentKey : null;
}

function getGeminiClient(req: express.Request): GoogleGenAI {
  const apiKey = requestGeminiApiKey(req);
  if (!apiKey) {
    throw new Error('No Gemini API key connected. Open Settings > Gemini API and connect your key.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isNativeAppOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    return parsed.hostname === 'localhost' &&
      ['capacitor:', 'https:', 'http:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

function setGeminiCookie(res: express.Response, apiKey: string, req: express.Request): void {
  const nativeApp = isNativeAppOrigin(req.get('origin') || '');
  const attributes = [
    GEMINI_COOKIE + '=' + encodeURIComponent(apiKey),
    'Path=/api',
    'HttpOnly',
    'SameSite=' + (nativeApp ? 'None' : 'Strict'),
    'Max-Age=' + COOKIE_MAX_AGE_SECONDS,
  ];
  if (isProduction && !isDesktop) attributes.push('Secure');
  res.setHeader('Set-Cookie', attributes.join('; '));
}

function clearGeminiCookie(res: express.Response, req: express.Request): void {
  const nativeApp = isNativeAppOrigin(req.get('origin') || '');
  const attributes = [
    GEMINI_COOKIE + '=',
    'Path=/api',
    'HttpOnly',
    'SameSite=' + (nativeApp ? 'None' : 'Strict'),
    'Max-Age=0',
  ];
  if (isProduction && !isDesktop) attributes.push('Secure');
  res.setHeader('Set-Cookie', attributes.join('; '));
}

function isSameOriginRequest(req: express.Request): boolean {
  const origin = req.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === req.get('host') || isNativeAppOrigin(origin);
  } catch {
    return false;
  }
}

function extractErrorMessage(err: unknown): { status: number; message: string } {
  if (err instanceof Error) {
    const msg = err.message || 'Unknown Gemini API error';
    if (msg.includes('GEMINI_API_KEY is not configured') || msg.includes('No Gemini API key connected')) {
      return { status: 503, message: msg };
    }
    if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
      return { status: 429, message: 'Gemini API rate limit reached. Please retry shortly.' };
    }
    if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
      return { status: 400, message: 'Invalid or unauthorized Gemini API key in Settings > Secrets.' };
    }
    return { status: 500, message: msg };
  }
  return { status: 500, message: 'Unexpected server error.' };
}


function asciiDigits(value: string): string {
  const bangla = '০১২৩৪৫৬৭৮৯';
  return value.replace(/[০-৯]/g, (digit) => String(bangla.indexOf(digit)));
}

function parseNoticeDate(value: string): string | null {
  const text = asciiDigits(value).trim();
  const iso = text.match(/(20\d{2})-(\d{1,2})-(\d{1,2})/);
  const dmy = text.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](20\d{2})/);
  let year = 0;
  let month = 0;
  let day = 0;
  if (iso) {
    year = Number(iso[1]); month = Number(iso[2]); day = Number(iso[3]);
  } else if (dmy) {
    day = Number(dmy[1]); month = Number(dmy[2]); year = Number(dmy[3]);
  } else {
    const named = text.match(/(\d{1,2})[\s-]+([A-Za-z]{3,9})[\s,-]+(20\d{2})/);
    if (!named) return null;
    const months: Record<string, number> = {
      jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
      may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9,
      september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
    };
    day = Number(named[1]); month = months[named[2].toLowerCase()] || 0; year = Number(named[3]);
  }
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? date.toISOString().slice(0, 10)
    : null;
}

function noticeEvidenceKey(value: string): string {
  return asciiDigits(value).normalize('NFKC').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
}

function isOfficialJobUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === 'https:' &&
      (host.endsWith('.gov.bd') || host === 'gov.bd' ||
       host.endsWith('.teletalk.com.bd') || host === 'teletalk.com.bd' ||
       host.endsWith('.bb.org.bd') || host === 'bb.org.bd');
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));
  app.use('/api', (req, res, next) => {
    const origin = req.get('origin');
    if (origin) {
      let allowed = false;
      try {
        allowed = new URL(origin).host === req.get('host') || isNativeAppOrigin(origin);
      } catch {
        allowed = false;
      }
      if (allowed) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
        res.setHeader('Vary', 'Origin');
      }
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.get('/api/health', (req, res) => {
    res.json({ ok: true, hasGeminiKey: Boolean(requestGeminiApiKey(req)) });
  });

  app.get('/api/settings/gemini-key', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const cookieKey = readCookie(req, GEMINI_COOKIE);
    const environmentKey = process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY';
    res.json({
      connected: Boolean(cookieKey || environmentKey),
      managedBy: cookieKey ? 'device' : environmentKey ? 'server' : null,
    });
  });

  app.post('/api/settings/gemini-key', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!isSameOriginRequest(req)) {
      res.status(403).json({ error: 'Cross-origin key changes are not allowed.' });
      return;
    }
    const apiKey = typeof req.body?.apiKey === 'string' ? req.body.apiKey.trim() : '';
    if (!apiKey || apiKey.length < 20 || apiKey.length > 300 || /\s/.test(apiKey)) {
      res.status(400).json({ error: 'একটি valid Gemini API key দিন।' });
      return;
    }
    try {
      const testClient = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      await testClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: 'Reply with exactly: OK',
      });
      setGeminiCookie(res, apiKey, req);
      res.json({ connected: true, saved: true, message: 'Gemini API connected. Your key is hidden and saved in a secure browser cookie.' });
    } catch (err) {
      const { status } = extractErrorMessage(err);
      const message = status === 400
        ? 'API key invalid অথবা Gemini model access নেই। Google AI Studio থেকে সঠিক key দিন।'
        : status === 429
          ? 'Gemini API rate limit হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।'
          : 'Gemini API connection test failed. Check the key and model access.';
      res.status(status === 503 ? 400 : status).json({ error: message });
    }
  });

  app.delete('/api/settings/gemini-key', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!isSameOriginRequest(req)) {
      res.status(403).json({ error: 'Cross-origin key changes are not allowed.' });
      return;
    }
    clearGeminiCookie(res, req);
    res.json({ connected: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY') });
  });

  // Live Bangladesh Education & Current Affairs RSS Feed (works with or without GEMINI_API_KEY)
  app.get('/api/live/daily-updates', async (req, res) => {
    try {
      const category = typeof req.query.category === 'string' ? req.query.category : 'All';
      const topic = typeof req.query.topic === 'string' ? req.query.topic : undefined;
      const items = await fetchLiveDailyUpdatesFromWeb(
        category === 'Daily Education' || category === 'Current Affairs' ? category : 'All',
        topic
      );
      res.json({ updates: items, fetchedAt: new Date().toISOString() });
    } catch {
      res.status(200).json({ updates: [], fetchedAt: new Date().toISOString() });
    }
  });

  // Live Bangladesh Government Job Circulars Feed (works with or without GEMINI_API_KEY)
  app.get('/api/live/jobs', async (req, res) => {
    try {
      const sector = typeof req.query.sector === 'string' ? req.query.sector : undefined;
      const circulars = await fetchLiveGovtJobsFromWeb(sector);
      res.json({ circulars, fetchedAt: new Date().toISOString() });
    } catch {
      res.status(200).json({ circulars: [], fetchedAt: new Date().toISOString() });
    }
  });

  // 1. Subject-Specific AI Voice & Chat Tutor (Per-Subject Context)
  app.post('/api/gemini/subject-tutor', async (req, res) => {
    try {
      const { subjectNameBn, subjectNameEn, subjectNotesSummary, question, history, replyLanguage } =
        req.body as {
          subjectNameBn?: string;
          subjectNameEn?: string;
          subjectNotesSummary?: string;
          question?: string;
          history?: Array<{ role: 'user' | 'model'; text: string }>;
          replyLanguage?: 'bn' | 'en';
        };

      if (!question || !question.trim()) {
        res.status(400).json({ error: 'Please ask a question or speak into the microphone.' });
        return;
      }

      const ai = getGeminiClient(req);
      const contextLines = Array.isArray(history)
        ? history
            .slice(-8)
            .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.text}`)
            .join('\n')
        : '';

      const prompt = [
        `Active Subject: ${subjectNameBn || ''} (${subjectNameEn || 'BCS Subject'})`,
        subjectNotesSummary ? `Key Syllabus Notes:\n${subjectNotesSummary}` : '',
        contextLines ? `Previous Subject Discussion:\n${contextLines}` : '',
        `Student Question: ${question.trim()}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const langInstruction =
        replyLanguage === 'en'
          ? 'Reply primarily in clear, natural English suitable for voice read-aloud and chat.'
          : 'Reply naturally in conversational Bangla Unicode (mixed with standard English exam terms where appropriate) so it is easy to read and sounds natural when spoken aloud.';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: `You are BCS Man's dedicated AI Tutor for "${subjectNameEn || 'BCS'} (${subjectNameBn || ''})". Stay focused on this specific subject across 10th–46th BCS, Primary Assistant Teacher, and NTRCA exams. ${langInstruction} Keep answers concise (3–5 sentences or crisp bullet points), give 1 memory shortcut or previous exam tip, and avoid markdown symbols like ** or ## so text reads cleanly when spoken aloud.`,
        },
      });

      res.json({ answer: response.text ?? 'Unable to generate a response.' });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 2. General AI Doubt Solver (Bangla + English BCS Tutor)
  app.post('/api/gemini/doubt-solver', async (req, res) => {
    try {
      const { question, subject, history } = req.body as {
        question?: string;
        subject?: string;
        history?: Array<{ role: 'user' | 'model'; text: string }>;
      };

      if (!question || !question.trim()) {
        res.status(400).json({ error: 'Please enter a question to solve.' });
        return;
      }

      const ai = getGeminiClient(req);
      const contextLines = Array.isArray(history)
        ? history
            .slice(-6)
            .map((m) => `${m.role === 'user' ? 'Aspirant' : 'Mentor'}: ${m.text}`)
            .join('\n')
        : '';

      const prompt = [
        subject ? `Subject Focus: ${subject}` : '',
        contextLines ? `Recent Conversation:\n${contextLines}` : '',
        `Current Question: ${question.trim()}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are BCS Man Mentor, an expert BCS, Primary Teacher & NTRCA tutor. Answer clearly in fluent Bangla (Unicode) mixed with standard English technical terms when helpful. Provide: (1) Direct Answer, (2) Short Exam Shortcut / Mnemonic, and (3) A 1-line exam takeaway.',
        },
      });

      res.json({ answer: response.text ?? 'Unable to generate an answer.' });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. Smart Error Log: Generate Targeted Revision Quiz from Mistakes
  app.post('/api/gemini/mistake-quiz', async (req, res) => {
    try {
      const { mistakes } = req.body as {
        mistakes?: Array<{ subject: string; question: string; explanation: string }>;
      };

      if (!Array.isArray(mistakes) || mistakes.length === 0) {
        res.status(400).json({ error: 'At least one logged mistake is required to generate a revision quiz.' });
        return;
      }

      const ai = getGeminiClient(req);
      const summary = mistakes
        .slice(0, 5)
        .map((m, idx) => `${idx + 1}. [${m.subject}] ${m.question} (Concept: ${m.explanation})`)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate 4 targeted BCS/Primary/NTRCA revision MCQs (new variations testing the exact same underlying concepts) based on these aspirant mistakes:\n${summary}`,
        config: {
          systemInstruction:
            'Generate 4 high-yield BCS Preliminary MCQs in Bangla Unicode testing the weak concepts listed. Each must have 4 options, 0-based correctIndex, subject, and clear Bangla explanation.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    subject: { type: Type.STRING },
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ['subject', 'question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"questions":[]}').trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 4. AI + Live RSS Daily Update & Daily Education Briefing Generator
  app.post('/api/gemini/daily-update', async (req, res) => {
    try {
      const { focusTopic, categoryType, rawNewsText } = req.body as {
        focusTopic?: string;
        categoryType?: 'Current Affairs' | 'Daily Education';
        rawNewsText?: string;
      };

      const mode = categoryType === 'Daily Education' ? 'Daily Education' : 'Current Affairs';
      const todayIso = new Date().toISOString().slice(0, 10);
      const hasKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');

      // If GEMINI_API_KEY is not configured, return live RSS-structured briefing immediately
      if (!hasKey && !rawNewsText?.trim()) {
        const liveItems = await fetchLiveDailyUpdatesFromWeb(mode, focusTopic);
        if (liveItems.length > 0) {
          res.json(liveItems[0]);
          return;
        }
      }

      // Always fetch live BD news RSS first so real links & current events are guaranteed alongside Gemini
      const rssQuery = focusTopic?.trim()
        ? `${focusTopic.trim()} বাংলাদেশ`
        : mode === 'Daily Education'
          ? 'বাংলাদেশ শিক্ষা বিসিএস এনটিআরসিএ প্রাথমিক শিক্ষক'
          : 'বাংলাদেশ অর্থনীতি আন্তর্জাতিক সংবাদ';
      const rssEntries = rawNewsText?.trim() ? [] : await fetchGoogleNewsRss(rssQuery, 'bn', 5);
      const rssSources = rssEntries.slice(0, 4).map((e) => ({
        title: `${e.sourceName}: ${e.title.slice(0, 58)}`,
        uri: e.link,
      }));

      const ai = getGeminiClient(req);
      let groundedContext = rawNewsText?.trim() || '';
      let groundingSources: Array<{ title: string; uri: string }> = [...rssSources];

      if (!groundedContext) {
        const rssDigest = rssEntries.map((e) => `- ${e.title} (${e.sourceName}, ${e.pubDateIso})`).join('\n');
        const searchPrompt =
          mode === 'Daily Education'
            ? `Search recent verified Bangladesh education news, BPSC, DPE Primary, NTRCA, UGC, or NCTB updates as of ${todayIso}${focusTopic?.trim() ? ` focusing on: ${focusTopic.trim()}` : ''}.\nRecent headlines:\n${rssDigest}`
            : `Search recent verified Bangladesh national affairs, economy, or major international current affairs relevant to BCS/Govt job exams as of ${todayIso}${focusTopic?.trim() ? ` focusing on: ${focusTopic.trim()}` : ''}.\nRecent headlines:\n${rssDigest}`;

        try {
          const searchResp = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: searchPrompt,
            config: { tools: [{ googleSearch: {} }] },
          });
          groundedContext = searchResp.text ?? rssDigest;
          const chunks = searchResp.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
          const geminiLinks = chunks
            .map((c) => c.web)
            .filter((w): w is { uri: string; title?: string } => Boolean(w?.uri))
            .slice(0, 4)
            .map((w) => ({ title: w.title || 'Verified Source', uri: w.uri }));
          if (geminiLinks.length > 0) {
            groundingSources = [...geminiLinks, ...rssSources].slice(0, 5);
          }
        } catch {
          groundedContext = rssDigest;
        }
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Convert ONLY these verified facts (date: ${todayIso}, category: ${mode}) into a structured BCS Man study briefing. Do NOT invent unverified numbers or outdated events:\n\n${groundedContext}`,
        config: {
          systemInstruction:
            'You are BCS Man Editorial AI. Return a crisp, strictly factual BCS/Govt job study briefing in Bangla Unicode (with English subtitle), 3–4 bullet summaryPoints, 2–3 syllabusTags (choose from Education, BangladeshAffairs, International, Economy, Constitution, ScienceTech, Environment), and 2 exam-grade MCQs with 4 options each and Bangla explanations.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              titleBn: { type: Type.STRING },
              titleEn: { type: Type.STRING },
              source: { type: Type.STRING },
              readMinutes: { type: Type.INTEGER },
              summaryPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              syllabusTags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              practiceMcqs: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    subject: { type: Type.STRING },
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ['subject', 'question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['titleBn', 'titleEn', 'source', 'readMinutes', 'summaryPoints', 'syllabusTags', 'practiceMcqs'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        ...parsed,
        id: `du-ai-${Date.now()}`,
        date: todayIso,
        categoryType: mode,
        sourceUrl: groundingSources[0]?.uri,
        groundingSources,
      });
    } catch (err) {
      // Graceful fallback to live BD RSS if Gemini fails/rate-limits
      try {
        const { focusTopic, categoryType } = req.body as { focusTopic?: string; categoryType?: 'Current Affairs' | 'Daily Education' };
        const liveItems = await fetchLiveDailyUpdatesFromWeb(categoryType === 'Daily Education' ? 'Daily Education' : 'Current Affairs', focusTopic);
        if (liveItems.length > 0) {
          res.json(liveItems[0]);
          return;
        }
      } catch {
        // fall through to error
      }
      const { status, message } = extractErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 5. Official government jobs only; pasted circulars are parsed conservatively.
  app.post('/api/gemini/daily-jobs', async (req, res) => {
    try {
      const { sectorFocus, rawCircularText } = req.body as {
        sectorFocus?: string;
        rawCircularText?: string;
      };

      if (!rawCircularText?.trim()) {
        const circulars = await fetchLiveGovtJobsFromWeb(sectorFocus);
        res.json({
          circulars,
          fetchedAt: new Date().toISOString(),
          source: 'https://vas.teletalk.com.bd/clientLivejobs.php',
          note: 'Only active notices with a verifiable closing date and an official Teletalk link are included.',
        });
        return;
      }

      const rawText = rawCircularText.trim().slice(0, 30000);
      const officialUrls = [...new Set((rawText.match(/https?:\/\/[^\s<>"')\]]+/g) || [])
        .map((value) => value.replace(/[.,;]+$/, ''))
        .filter(isOfficialJobUrl))];
      const datePattern = '(?:20\\d{2}[-/.]\\d{1,2}[-/.]\\d{1,2}|\\d{1,2}[-/.]\\d{1,2}[-/.]20\\d{2}|\\d{1,2}[\\s-]+[A-Za-z]{3,9}[\\s,-]+20\\d{2}|[০-৯]{1,2}[-/.][০-৯]{1,2}[-/.]২০[০-৯]{2})';
      const deadlineLabels = '(?:আবেদনের\\s*শেষ(?:\\s*(?:তারিখ|সময়|দিন))?|শেষ\\s*(?:তারিখ|সময়)|last\\s*date|closing\\s*date|application\\s*deadline|deadline)';
      const deadlinePattern = new RegExp(
        deadlineLabels + '[^\\n]{0,100}?(' + datePattern + ')|(' + datePattern + ')[^\\n]{0,100}?' + deadlineLabels,
        'gi'
      );
      const deadlineDates = [...rawText.matchAll(deadlinePattern)]
        .flatMap((match) => [match[1], match[2]])
        .filter((value): value is string => Boolean(value))
        .map(parseNoticeDate)
        .filter((value): value is string => Boolean(value));
      const allowedDeadlines = [...new Set(deadlineDates)];
      if (officialUrls.length === 0 || allowedDeadlines.length === 0) {
        res.status(422).json({
          error: 'ভুল তথ্য ঠেকাতে অন্তত একটি official .gov.bd / Teletalk URL এবং "আবেদনের শেষ তারিখ / Deadline" লেবেলের পাশে থাকা তারিখ প্রয়োজন।',
        });
        return;
      }

      const ai = getGeminiClient(req);
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          'Extract one Bangladesh government job circular from the pasted notice below.',
          'Never infer or fill missing details. Use the exact phrase "মূল বিজ্ঞপ্তিতে উল্লেখ নেই" for any field not explicitly present.',
          'deadlineDate MUST be one of these exact dates explicitly labelled as an application deadline: ' + allowedDeadlines.join(', '),
          'Do not invent an application URL; official URL candidates are: ' + officialUrls.join(', '),
          'Return Bangla text. Dates must be YYYY-MM-DD.',
          'PASTED NOTICE:',
          rawText,
        ].join('\n\n'),
        config: {
          systemInstruction: 'You are an extractive notice parser, not a job-ad writer. Only copy details explicitly stated in the source. Do not use general rules, defaults, memory or internet assumptions. Accuracy overrides completeness.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              circulars: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    organization: { type: Type.STRING },
                    postName: { type: Type.STRING },
                    vacancies: { type: Type.STRING },
                    salaryScale: { type: Type.STRING },
                    qualification: { type: Type.STRING },
                    ageLimit: { type: Type.STRING },
                    deadlineDate: { type: Type.STRING },
                    circularCode: { type: Type.STRING },
                    circularSummary: { type: Type.STRING },
                    requirementsBullets: { type: Type.ARRAY, items: { type: Type.STRING } },
                    feeInfo: { type: Type.STRING },
                  },
                  required: ['organization', 'postName', 'vacancies', 'salaryScale', 'qualification', 'ageLimit', 'deadlineDate', 'circularCode', 'circularSummary', 'requirementsBullets', 'feeInfo'],
                },
              },
            },
            required: ['circulars'],
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{"circulars":[]}').trim()) as {
        circulars?: Array<Record<string, unknown>>;
      };
      const evidence = noticeEvidenceKey(rawText);
      const notSpecified = 'মূল বিজ্ঞপ্তিতে উল্লেখ নেই';
      const useEvidence = (value: unknown): string => {
        if (typeof value !== 'string' || !value.trim()) return notSpecified;
        return evidence.includes(noticeEvidenceKey(value)) ? value.trim() : notSpecified;
      };
      const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
      const circulars = (Array.isArray(parsed.circulars) ? parsed.circulars : [])
        .map((item, index) => {
          const parsedDeadline = typeof item.deadlineDate === 'string' ? parseNoticeDate(item.deadlineDate) : null;
          if (!parsedDeadline || !allowedDeadlines.includes(parsedDeadline) || parsedDeadline < today) return null;
          const daysLeft = Math.ceil((Date.parse(parsedDeadline) - Date.parse(today)) / 86400000);
          const organization = useEvidence(item.organization);
          const postName = useEvidence(item.postName);
          const code = useEvidence(item.circularCode);
          const requirements = Array.isArray(item.requirementsBullets)
            ? item.requirementsBullets.filter((value): value is string =>
                typeof value === 'string' && evidence.includes(noticeEvidenceKey(value)))
            : [];
          return {
            id: 'job-notice-' + parsedDeadline.replace(/-/g, '') + '-' + index,
            organization,
            postName,
            vacancies: useEvidence(item.vacancies),
            salaryScale: useEvidence(item.salaryScale),
            qualification: useEvidence(item.qualification),
            ageLimit: useEvidence(item.ageLimit),
            publishedDate: '',
            deadlineDate: parsedDeadline,
            circularStatus: daysLeft <= 7 ? 'Closing Soon' : 'New Live',
            category: 'Other Govt',
            educationLevel: 'Not specified',
            applyUrl: officialUrls[0],
            circularUrl: officialUrls[0],
            circularCode: code === notSpecified ? 'OFFICIAL-NOTICE' : code,
            circularSummary: 'পেস্ট করা সরকারি বিজ্ঞপ্তি থেকে তথ্য নেওয়া হয়েছে। যেসব তথ্য মূল লেখায় হুবহু মেলেনি, সেগুলো দেখানো হয়নি।',
            requirementsBullets: [
              'তথ্যসূত্র: ব্যবহারকারীর দেওয়া notice text এবং তার মধ্যে থাকা official government URL।',
              ...requirements,
              'আবেদনের আগে মূল PDF/ওয়েব বিজ্ঞপ্তির সঙ্গে সব তথ্য মিলিয়ে নিন।',
            ],
            feeInfo: useEvidence(item.feeInfo),
            relatedExamTrack: 'All',
            groundingSources: officialUrls.map((uri) => ({ title: 'Official notice source', uri })),
          };
        })
        .filter((item): item is NonNullable<typeof item> => Boolean(item));
      if (circulars.length === 0) {
        res.status(422).json({ error: 'পেস্ট করা নোটিশে মেলা official deadline পাওয়া যায়নি। কোনো তারিখ অনুমান করে circular যোগ করা হয়নি।' });
        return;
      }
      res.json({ circulars, fetchedAt: new Date().toISOString(), source: 'pasted-official-notice' });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // Generate source-grounded MCQs in incremental batches from the text extracted from each bundled PDF.
  app.post('/api/gemini/generate-book-pack', async (req, res) => {
    try {
      const { mode, count, pdfTitle, subjectName, sourceText, existingQuestions } = req.body as {
        mode?: 'quiz' | 'mock';
        count?: number;
        pdfTitle?: string;
        subjectName?: string;
        sourceText?: string;
        existingQuestions?: string[];
      };
      if (mode !== 'quiz' && mode !== 'mock') {
        res.status(400).json({ error: 'A valid question pack mode is required.' });
        return;
      }
      if (typeof sourceText !== 'string' || sourceText.trim().length < 350) {
        res.status(400).json({ error: 'The extracted PDF text is too short to create reliable questions.' });
        return;
      }
      const targetCount = Math.min(20, Math.max(1, Number(count) || 20));
      const source = sourceText.trim().slice(0, 16000);
      const exclusions = Array.isArray(existingQuestions)
        ? existingQuestions.filter((item): item is string => typeof item === 'string').slice(-100)
        : [];
      const modeInstruction = mode === 'mock'
        ? 'Create a balanced mock-exam set with mixed difficulty and broad coverage of the supplied pages.'
        : 'Create focused learning-quiz questions testing definitions, facts, comparisons, and examples from the supplied pages.';
      const prompt = [
        'Book: ' + (pdfTitle || 'Study book'),
        'Subject: ' + (subjectName || 'General'),
        'Task: Generate up to ' + targetCount + ' distinct Bangla/English MCQs.',
        modeInstruction,
        'SOURCE TEXT (the only permitted factual source):',
        source,
        exclusions.length ? 'Do not repeat these existing question stems:\n- ' + exclusions.join('\n- ') : '',
        'Rules: use only facts explicitly supported by the supplied source text; do not add outside facts or invent dates, statistics, quotations, or page references. Each question must have exactly four distinct plausible options, one unambiguously correct answer, a 0-based correctIndex, and a short explanation tied to the source. Avoid paraphrased duplicates. Return fewer questions rather than guessing if the source does not support enough distinct items.',
      ].filter(Boolean).join('\n\n');

      const ai = getGeminiClient(req);
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: 'You are a careful Bangladesh competitive-exam question setter. Accuracy and source fidelity are more important than reaching the requested count. Never hallucinate. Return JSON only.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    subject: { type: Type.STRING },
                    question: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ['subject', 'question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{"questions":[]}').trim()) as {
        questions?: Array<Record<string, unknown>>;
      };
      const questions = (Array.isArray(parsed.questions) ? parsed.questions : [])
        .filter((item) => {
          const question = typeof item.question === 'string' ? item.question.trim() : '';
          const options = Array.isArray(item.options) ? item.options.map((value) => String(value).trim()) : [];
          const correctIndex = Number(item.correctIndex);
          return Boolean(question) && options.length === 4 && options.every(Boolean) &&
            new Set(options.map((option) => option.toLocaleLowerCase())).size === 4 &&
            Number.isInteger(correctIndex) && correctIndex >= 0 && correctIndex < 4 &&
            typeof item.explanation === 'string' && item.explanation.trim().length > 0;
        })
        .slice(0, targetCount)
        .map((item, index) => ({
          id: 'book-' + mode + '-' + Date.now() + '-' + index,
          subject: typeof item.subject === 'string' ? item.subject : (subjectName || 'General'),
          question: String(item.question).trim(),
          options: (item.options as string[]).map((value) => String(value).trim()),
          correctIndex: Number(item.correctIndex),
          explanation: String(item.explanation).trim(),
        }));
      res.json({ questions, requested: targetCount, returned: questions.length, sourceBased: true });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 6. AI Unlimited Mock & Subject/PDF Quiz Generator (10th-46th BCS, Primary, NTRCA, Bank, PDF Chapters)
  app.post('/api/gemini/generate-quiz', async (req, res) => {
    try {
      const { subjectId, subjectName, examTrack, count, pdfTitle, pdfContext } = req.body as {
        subjectId?: string;
        subjectName?: string;
        examTrack?: string;
        count?: number;
        pdfTitle?: string;
        pdfContext?: string;
      };

      const targetCount = Math.min(20, Math.max(5, Number(count) || 10));
      const ai = getGeminiClient(req);

      const prompt = pdfTitle
        ? `Generate ${targetCount} high-yield competitive exam MCQs specifically based on the study PDF book "${pdfTitle}" (${subjectName || 'BCS Subject'}).\nStudy Context:\n${pdfContext || ''}\nReturn accurate MCQs in Bangla Unicode (or English for English subject) with 4 options, 0-based correctIndex, and concise Bangla explanation.`
        : `Generate ${targetCount} high-yield competitive exam MCQs for Bangladesh "${examTrack || 'BCS, Primary & NTRCA'}" covering "${subjectName || 'All 9 Core BCS Subjects'}". Return realistic exam-level questions in Bangla Unicode (and English for English subject) with 4 options, 0-based correctIndex, and concise explanation.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are BCS Man Exam Setter. Create accurate, authentic BCS Preliminary, Primary Teacher & NTRCA MCQs. Each question must have 4 options, 0-based correctIndex, subject, examLabel (e.g., "AI PDF Quiz", "AI BCS Mock", "AI Primary Set"), and clear explanation.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    subject: { type: Type.STRING },
                    examLabel: { type: Type.STRING },
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ['subject', 'examLabel', 'question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"questions":[]}').trim());
      const mapped = (parsed.questions || []).map((q: Record<string, unknown>, idx: number) => ({
        ...q,
        id: `ai-q-${Date.now()}-${idx}`,
        subjectId: subjectId && subjectId !== 'All' ? subjectId : undefined,
        examTrack: examTrack && examTrack !== 'All' ? examTrack : 'BCS',
      }));
      res.json({ questions: mapped });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 7. Search Online & Fetch Previous Years' Exam Questions with Answers + Grounding Links
  app.post('/api/gemini/online-past-questions', async (req, res) => {
    try {
      const { examTrack, examQuery, subjectId, subjectName, existingQuestions } = req.body as {
        examTrack?: string;
        examQuery?: string;
        subjectId?: string;
        subjectName?: string;
        existingQuestions?: string[];
      };

      const targetQuery =
        (examQuery || '').trim() ||
        (examTrack && examTrack !== 'All'
          ? `${examTrack} previous year preliminary questions`
          : '46th BCS 45th BCS Primary Teacher NTRCA previous year MCQ');

      const ai = getGeminiClient(req);
      let groundedNotes = '';
      let sourceLinks: Array<{ title: string; uri: string }> = [];

      try {
        const searchResp = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Search authentic previous years' Bangladesh competitive exam MCQ questions WITH verified correct answers and short Bangla explanations matching: "${targetQuery}"${
            subjectName && subjectName !== 'All' ? ` (Subject focus: ${subjectName})` : ''
          }. Include authentic questions from 10th–46th BCS Preliminary, DPE Primary Assistant Teacher, NTRCA, Bangladesh Bank or PSC Non-Cadre archives.`,
          config: {
            tools: [{ googleSearch: {} }],
          },
        });
        groundedNotes = searchResp.text ?? '';
        const chunks = searchResp.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        sourceLinks = chunks
          .map((c) => c.web)
          .filter((w): w is { uri: string; title?: string } => Boolean(w?.uri))
          .slice(0, 5)
          .map((w) => ({ title: w.title || 'Online Question Archive', uri: w.uri }));
      } catch {
        // Proceed with model recall if Google Search grounding tool times out
      }

      if (sourceLinks.length === 0) {
        const rssFallback = await fetchGoogleNewsRss(`${targetQuery} বাংলাদেশ প্রশ্ন সমাধান`, 'bn', 3);
        sourceLinks = rssFallback.map((e) => ({
          title: `${e.sourceName}: ${e.title.slice(0, 50)}`,
          uri: e.link,
        }));
      }

      const avoidList = Array.isArray(existingQuestions)
        ? existingQuestions.slice(0, 25).join('\n- ')
        : '';

      const prompt = [
        `Compile 8 authentic previous-year Bangladesh recruitment exam MCQ questions with verified answers and detailed Bangla explanations for: "${targetQuery}".`,
        subjectName && subjectName !== 'All' ? `Subject focus: ${subjectName}.` : 'Cover core BCS subjects (Bangla, English, Bangladesh Affairs, International Affairs, Science, Math, Computer IT, Geography, Ethics).',
        groundedNotes ? `Verified Online Findings:\n${groundedNotes}` : '',
        avoidList ? `Do NOT repeat any of these already-saved questions:\n- ${avoidList}` : '',
        'Rules: (1) examTrack must be one of "BCS", "Primary", "NTRCA", "Bank & Govt". (2) subjectId must be one of "bangla", "english", "bd-affairs", "intl-affairs", "geography", "science", "computer-it", "mental-ability", "ethics". (3) bcsBatch must accurately state the real exam/year (e.g., "46th BCS", "44th BCS", "37th BCS", "Primary 2023", "18th NTRCA", "BB AD 2023"). (4) Exactly 4 options and 0-based correctIndex (0..3).',
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are BCS Man Past Exam Archivist. Only output real, historically accurate BCS, Primary, NTRCA, and Bangladesh Bank past questions with verified answers and crisp Bangla Unicode explanations.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    bcsBatch: { type: Type.STRING },
                    examTrack: { type: Type.STRING },
                    subjectId: { type: Type.STRING },
                    subjectName: { type: Type.STRING },
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: [
                    'bcsBatch',
                    'examTrack',
                    'subjectId',
                    'subjectName',
                    'question',
                    'options',
                    'correctIndex',
                    'explanation',
                  ],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"questions":[]}').trim());
      const validTracks = new Set(['BCS', 'Primary', 'NTRCA', 'Bank & Govt']);
      const validSubjectIds = new Set([
        'bangla',
        'english',
        'bd-affairs',
        'intl-affairs',
        'geography',
        'science',
        'computer-it',
        'mental-ability',
        'ethics',
      ]);

      const mapped = (parsed.questions || [])
        .filter((q: Record<string, unknown>) => Array.isArray(q.options) && q.options.length === 4)
        .map((q: Record<string, unknown>, idx: number) => ({
          id: `qb-online-${Date.now()}-${idx}`,
          bcsBatch: String(q.bcsBatch || 'BCS Archive'),
          examTrack: validTracks.has(String(q.examTrack)) ? String(q.examTrack) : 'BCS',
          subjectId:
            subjectId && validSubjectIds.has(subjectId)
              ? subjectId
              : validSubjectIds.has(String(q.subjectId))
                ? String(q.subjectId)
                : 'bd-affairs',
          subjectName: String(q.subjectName || subjectName || 'General'),
          question: String(q.question || ''),
          options: (q.options as unknown[]).map((o) => String(o)).slice(0, 4),
          correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex) || 0)),
          explanation: String(q.explanation || ''),
          sourceLinks,
        }));

      res.json({ questions: mapped, sourceLinks });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = process.env.BCS_DIST_DIR || path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const listenHost = isDesktop ? '127.0.0.1' : '0.0.0.0';
  app.listen(PORT, listenHost, () => {
    console.log(`BCS Man server running at http://${listenHost}:${PORT}`);
  });
}

startServer();
