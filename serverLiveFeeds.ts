import type {
  DailyUpdateCategory,
  DailyUpdateItem,
  JobCircularItem,
} from './src/types/bcs';

export interface ParsedRssEntry {
  title: string;
  link: string;
  pubDateIso: string;
  sourceName: string;
  snippet: string;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseRssXmlToEntries(xml: string, limit: number = 8): ParsedRssEntry[] {
  const entries: ParsedRssEntry[] = [];
  const itemMatches = xml.matchAll(/<item>([\s\S]*?)<\/item>/g);

  for (const match of itemMatches) {
    if (entries.length >= limit) break;
    const block = match[1];
    const rawTitle = block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '';
    const rawLink = block.match(/<link>([\s\S]*?)<\/link>/)?.[1]?.trim() ?? '';
    const rawPub = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1]?.trim() ?? '';
    const rawDesc = block.match(/<description>([\s\S]*?)<\/description>/)?.[1] ?? '';
    const rawSource = block.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] ?? '';

    const fullTitle = decodeHtmlEntities(rawTitle);
    if (!fullTitle || !rawLink || !rawPub) continue;

    // Split trailing "- Publisher Name" from Google News titles if source tag missing
    let cleanTitle = fullTitle;
    let sourceName = decodeHtmlEntities(rawSource);
    const dashIdx = fullTitle.lastIndexOf(' - ');
    if (dashIdx > 12) {
      cleanTitle = fullTitle.slice(0, dashIdx).trim();
      if (!sourceName) {
        sourceName = fullTitle.slice(dashIdx + 3).trim();
      }
    }

    const parsedDate = new Date(rawPub);
    if (Number.isNaN(parsedDate.getTime())) continue;
    const pubDateIso = parsedDate.toISOString().slice(0, 10);

    entries.push({
      title: cleanTitle,
      link: rawLink,
      pubDateIso,
      sourceName: sourceName || 'Bangladesh News Desk',
      snippet: decodeHtmlEntities(rawDesc) || cleanTitle,
    });
  }

  return entries;
}

export async function fetchGoogleNewsRss(query: string, lang: 'bn' | 'en' = 'bn', limit: number = 6): Promise<ParsedRssEntry[]> {
  const locale = lang === 'bn' ? 'hl=bn&gl=BD&ceid=BD:bn' : 'hl=en-US&gl=US&ceid=US:en';
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&${locale}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; BCSMan/1.0)',
      },
    });
    if (!resp.ok) return [];
    const xml = await resp.text();
    return parseRssXmlToEntries(xml, limit);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchLiveDailyUpdatesFromWeb(
  categoryType: DailyUpdateCategory | 'All' = 'All',
  focusTopic?: string
): Promise<DailyUpdateItem[]> {
  const topic = focusTopic?.trim();
  const eduQuery = topic
    ? `${topic} বাংলাদেশ শিক্ষা বিসিএস এনটিআরসিএ`
    : 'বিসিএস শিক্ষা সংবাদ এনটিআরসিএ প্রাথমিক শিক্ষক নিয়োগ বাংলাদেশ';
  const caQuery = topic
    ? `${topic} বাংলাদেশ সংবাদ অর্থনীতি`
    : 'বাংলাদেশ অর্থনীতি উন্নয়ন আন্তর্জাতিক সংবাদ';

  const [eduEntries, caEntries] = await Promise.all([
    categoryType === 'Current Affairs' ? Promise.resolve([]) : fetchGoogleNewsRss(eduQuery, 'bn', 4),
    categoryType === 'Daily Education' ? Promise.resolve([]) : fetchGoogleNewsRss(caQuery, 'bn', 4),
  ]);

  const results: DailyUpdateItem[] = [];

  if (eduEntries.length > 0) {
    const top = eduEntries[0];
    results.push({
      id: `du-live-edu-${top.pubDateIso}-${Math.abs(top.title.length)}`,
      date: top.pubDateIso,
      categoryType: 'Daily Education',
      titleBn: top.title,
      titleEn: `Live Education Headlines · ${top.sourceName} (${top.pubDateIso})`,
      source: top.sourceName,
      sourceUrl: top.link,
      readMinutes: 3,
      summaryPoints: ['এগুলো live সংবাদ-শিরোনাম; বিস্তারিত তথ্যের জন্য মূল প্রতিবেদন খুলুন।', ...eduEntries.slice(0, 3).map((e) => `${e.title} (${e.sourceName}, ${e.pubDateIso})`)],
      syllabusTags: ['Education', 'BangladeshAffairs'],
      groundingSources: eduEntries.slice(0, 4).map((e) => ({
        title: `${e.sourceName}: ${e.title.slice(0, 55)}`,
        uri: e.link,
      })),
      practiceMcqs: [],
    });
  }

  if (caEntries.length > 0) {
    const top = caEntries[0];
    results.push({
      id: `du-live-ca-${top.pubDateIso}-${Math.abs(top.title.length)}`,
      date: top.pubDateIso,
      categoryType: 'Current Affairs',
      titleBn: top.title,
      titleEn: `Live Current Affairs Headlines · ${top.sourceName} (${top.pubDateIso})`,
      source: top.sourceName,
      sourceUrl: top.link,
      readMinutes: 3,
      summaryPoints: ['এগুলো live সংবাদ-শিরোনাম; বিস্তারিত তথ্যের জন্য মূল প্রতিবেদন খুলুন।', ...caEntries.slice(0, 3).map((e) => `${e.title} (${e.sourceName}, ${e.pubDateIso})`)],
      syllabusTags: ['BangladeshAffairs', 'Economy'],
      groundingSources: caEntries.slice(0, 4).map((e) => ({
        title: `${e.sourceName}: ${e.title.slice(0, 55)}`,
        uri: e.link,
      })),
      practiceMcqs: [],
    });
  }

  return results;
}


function normalizeBanglaDigits(value: string): string {
  const bn = '০১২৩৪৫৬৭৮৯';
  return value.replace(/[০-৯]/g, (digit) => String(bn.indexOf(digit)));
}

function parseTeletalkDate(value: string): string | null {
  const text = normalizeBanglaDigits(value).trim();
  const numeric = text.match(/(\\d{1,2})[\\/.\\-](\\d{1,2})[\\/.\\-](20\\d{2})/);
  if (numeric) {
    const day = Number(numeric[1]);
    const month = Number(numeric[2]);
    const year = Number(numeric[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day) {
      return date.toISOString().slice(0, 10);
    }
  }
  const named = text.match(/(\\d{1,2})[\\s-]+([A-Za-z]{3,9})[\\s,-]+(20\\d{2})/);
  if (named) {
    const months: Record<string, number> = {
      jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3,
      may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7, sep: 8, sept: 8,
      september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11,
    };
    const month = months[named[2].toLowerCase()];
    if (month !== undefined) {
      const day = Number(named[1]);
      const year = Number(named[3]);
      const date = new Date(Date.UTC(year, month, day));
      if (date.getUTCFullYear() === year && date.getUTCMonth() === month && date.getUTCDate() === day) {
        return date.toISOString().slice(0, 10);
      }
    }
  }
  return null;
}

function extractHtmlText(input: string): string {
  return decodeHtmlEntities(input.replace(/<\\/(?:td|th|p|div|span|li)>/gi, ' '));
}

export async function fetchLiveGovtJobsFromWeb(sectorFocus?: string): Promise<JobCircularItem[]> {
  const url = 'https://vas.teletalk.com.bd/clientLivejobs.php';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BCSMan/2.0)' },
    });
    if (!response.ok) return [];
    const html = await response.text();
    const rows = [...html.matchAll(/<tr\\b[^>]*>([\\s\\S]*?)<\\/tr>/gi)];
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
    const results: JobCircularItem[] = [];

    for (const rowMatch of rows) {
      const row = rowMatch[1];
      const cells = [...row.matchAll(/<t[dh]\\b[^>]*>([\\s\\S]*?)<\\/t[dh]>/gi)]
        .map((cell) => extractHtmlText(cell[1]).trim())
        .filter(Boolean);
      if (cells.length < 2) continue;

      const links = [...row.matchAll(/<a\\b[^>]*href\\s*=\\s*["']([^"'#]+)["'][^>]*>([\\s\\S]*?)<\\/a>/gi)]
        .map((match) => {
          try {
            const href = new URL(decodeHtmlEntities(match[1]), url);
            if (href.protocol === 'http:') href.protocol = 'https:';
            return { href, label: extractHtmlText(match[2]).trim() };
          } catch {
            return null;
          }
        })
        .filter((item): item is { href: URL; label: string } =>
          Boolean(item && ['http:', 'https:'].includes(item.href.protocol) && item.href.hostname.endsWith('.teletalk.com.bd'))
        );
      if (links.length === 0) continue;

      const rowText = cells.join(' ');
      const dateMatches = [...rowText.matchAll(/(?:\\d{1,2}[\\/.\\-]\\d{1,2}[\\/.\\-]20\\d{2}|\\d{1,2}[\\s-]+[A-Za-z]{3,9}[\\s,-]+20\\d{2}|[০-৯]{1,2}[\\/.\\-][০-৯]{1,2}[\\/.\\-]২০[০-৯]{2})/g)]
        .map((match) => parseTeletalkDate(match[0]))
        .filter((date): date is string => Boolean(date));
      const uniqueDates = [...new Set(dateMatches)].sort();
      const deadlineDate = uniqueDates.at(-1);
      const applicationStartDate = uniqueDates.length > 1 ? uniqueDates[0] : undefined;
      if (!deadlineDate || deadlineDate < today) continue;

      const organization = cells.find((cell) => !/^\\d+$/.test(cell) && !parseTeletalkDate(cell)) || links[0].label || 'সরকারি প্রতিষ্ঠান';
      const applyUrl = links[0].href.toString();
      const hostSlug = links[0].href.hostname.split('.')[0];
      const statusText = /closing|last date|শেষ/i.test(rowText) ? 'Closing Soon' : 'New Live';
      const daysLeft = Math.ceil((Date.parse(deadlineDate) - Date.parse(today)) / 86400000);
      results.push({
        id: 'job-teletalk-' + hostSlug + '-' + deadlineDate,
        organization,
        postName: 'সরকারি নিয়োগ বিজ্ঞপ্তি — ' + organization,
        vacancies: 'মূল বিজ্ঞপ্তিতে যাচাই করুন',
        salaryScale: 'মূল বিজ্ঞপ্তিতে যাচাই করুন',
        qualification: 'মূল বিজ্ঞপ্তিতে যাচাই করুন',
        ageLimit: 'মূল বিজ্ঞপ্তিতে যাচাই করুন',
        publishedDate: '',
        applicationStartDate,
        deadlineDate,
        circularStatus: daysLeft <= 7 ? 'Closing Soon' : statusText,
        category: 'Other Govt',
        educationLevel: 'Not specified',
        applyUrl,
        circularUrl: applyUrl,
        circularCode: 'TELETALK-' + hostSlug.toUpperCase(),
        relatedExamTrack: 'All',
        circularSummary: 'এই নিয়োগটি Teletalk-এর সরকারি live-job তালিকায় পাওয়া গেছে। পদ, যোগ্যতা, বেতন, ফি ও অন্যান্য শর্ত মূল বিজ্ঞপ্তিতে যাচাই করুন।',
        requirementsBullets: [
          'তালিকার উৎস: Teletalk সরকারি live-job পোর্টাল।',
          'যোগ্যতা, পদসংখ্যা, বয়স, বেতন ও ফি এখানে অনুমান করে দেখানো হচ্ছে না।',
          'আবেদনের আগে মূল বিজ্ঞপ্তির PDF এবং সংশ্লিষ্ট Teletalk পোর্টালের তারিখ মিলিয়ে নিন।',
        ],
        feeInfo: 'মূল বিজ্ঞপ্তিতে যাচাই করুন',
        groundingSources: [{ title: 'Teletalk Official Live Jobs', uri: url }, { title: 'Apply / Notice Portal', uri: applyUrl }],
      });
    }

    const seen = new Set<string>();
    return results.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    }).slice(0, 30);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}
