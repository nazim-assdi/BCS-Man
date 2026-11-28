import type {
  DailyUpdateCategory,
  DailyUpdateItem,
  EducationLevel,
  JobCategory,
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
    if (!fullTitle || !rawLink) continue;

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

    const parsedDate = rawPub ? new Date(rawPub) : new Date();
    const pubDateIso = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString().slice(0, 10)
      : parsedDate.toISOString().slice(0, 10);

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

export function inferJobDetailsFromTitle(title: string): {
  category: JobCategory;
  educationLevel: EducationLevel;
  salaryScale: string;
  applyUrl: string;
  qualification: string;
  ageLimit: string;
} {
  const lower = title.toLowerCase();
  if (lower.includes('ব্যাংক') || lower.includes('bank')) {
    return {
      category: 'Bank',
      educationLevel: 'Graduate',
      salaryScale: '২২,০০০–৫৩,০৬০ (গ্রেড-৯) / ১৬,০০০–৩৮,৬৪০ (গ্রেড-১০)',
      applyUrl: 'https://erecruitment.bb.org.bd',
      qualification: 'স্নাতকোত্তর বা ৪ বছর মেয়াদি স্নাতক (সম্মান)',
      ageLimit: 'সর্বোচ্চ ৩২ বছর',
    };
  }
  if (lower.includes('শিক্ষক') || lower.includes('ntrca') || lower.includes('প্রাথমিক') || lower.includes('বিশ্ববিদ্যালয়')) {
    return {
      category: 'Education',
      educationLevel: 'Graduate',
      salaryScale: '২২,০০০–৫৩,০৬০ (প্রভাষক গ্রেড-৯) | ১৬,০০০–৩৮,৬৪০ (গ্রেড-১০) | ১১,০০০–২৬,৫৯০ (গ্রেড-১৩)',
      applyUrl: lower.includes('ntrca') ? 'https://ntrca.gov.bd' : 'https://dpe.gov.bd',
      qualification: 'সংশ্লিষ্ট বিষয়ে স্নাতক/স্নাতকোত্তর',
      ageLimit: lower.includes('ntrca') ? 'সর্বোচ্চ ৩৫ বছর' : '১৮ থেকে ৩২ বছর',
    };
  }
  if (lower.includes('বিসিএস') || lower.includes('bpsc') || lower.includes('পিএসসি')) {
    return {
      category: 'BCS & Cadre',
      educationLevel: 'BCS',
      salaryScale: '২২,০০০–৫৩,০৬০ টাকা (গ্রেড-৯, জাতীয় বেতন স্কেল ২০১৫)',
      applyUrl: 'https://bpsc.teletalk.com.bd',
      qualification: 'স্নাতক বা স্নাতকোত্তর ডিগ্রি',
      ageLimit: '২১ থেকে ৩২ বছর',
    };
  }
  if (lower.includes('পুলিশ') || lower.includes('সেনা') || lower.includes('নৌ') || lower.includes('বিমান') || lower.includes('আনসার') || lower.includes('বিজিবি')) {
    return {
      category: 'Defence & Law',
      educationLevel: lower.includes('এসএসসি') ? 'SSC / Diploma' : 'HSC',
      salaryScale: '১৬,০০০–৩৮,৬৪০ (গ্রেড-১০) / ৯,০০০–২১,৮০০ (গ্রেড-১৭)',
      applyUrl: 'https://alljobs.teletalk.com.bd',
      qualification: 'বিজ্ঞপ্তি অনুযায়ী এসএসসি/এইচএসসি/স্নাতক',
      ageLimit: '১৮ থেকে ৩০/৩২ বছর',
    };
  }
  if (lower.includes('পানি উন্নয়ন') || lower.includes('স্বাস্থ্য') || lower.includes('প্রকৌশল') || lower.includes('রেলওয়ে') || lower.includes('বিদ্যুৎ')) {
    return {
      category: 'Technical & Health',
      educationLevel: lower.includes('এসএসসি') ? 'SSC / Diploma' : lower.includes('এইচএসসি') ? 'HSC' : 'Graduate',
      salaryScale: '২২,০০০–৫৩,০৬০ (গ্রেড-৯) / ১৬,০০০–৩৮,৬৪০ (গ্রেড-১০) / ৯,৩০০–২২,৪৯০ (গ্রেড-১৬)',
      applyUrl: 'https://alljobs.teletalk.com.bd',
      qualification: 'বিজ্ঞপ্তি অনুযায়ী সংশ্লিষ্ট ডিগ্রি / ডিপ্লোমা / এইচএসসি',
      ageLimit: '১৮ থেকে ৩২ বছর',
    };
  }
  if (lower.includes('এসএসসি') || lower.includes('৮ম শ্রেণি')) {
    return {
      category: 'Ministry',
      educationLevel: 'SSC / Diploma',
      salaryScale: '৯,৩০০–২২,৪৯০ (গ্রেড-১৬) / ৮,২৫০–২০,০১০ (গ্রেড-২০)',
      applyUrl: 'https://alljobs.teletalk.com.bd',
      qualification: 'অষ্টম শ্রেণি / এসএসসি / সমমান পাস',
      ageLimit: '১৮ থেকে ৩২ বছর',
    };
  }
  return {
    category: 'Ministry',
    educationLevel: 'HSC',
    salaryScale: '১১,০০০–২৬,৫৯০ (গ্রেড-১৩) / ৯,৩০০–২২,৪৯০ (গ্রেড-১৬) / ৮,২৫০–২০,০১০ (গ্রেড-২০)',
    applyUrl: 'https://alljobs.teletalk.com.bd',
    qualification: 'স্নাতক / এইচএসসি / এসএসসি (পদভেদে)',
    ageLimit: '১৮ থেকে ৩২ বছর',
  };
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
      titleEn: `Live BD Education Briefing · ${top.sourceName} (${top.pubDateIso})`,
      source: top.sourceName,
      sourceUrl: top.link,
      readMinutes: 3,
      summaryPoints: eduEntries.slice(0, 4).map((e) => `${e.title} (${e.sourceName}, ${e.pubDateIso})`),
      syllabusTags: ['Education', 'BangladeshAffairs'],
      groundingSources: eduEntries.slice(0, 4).map((e) => ({
        title: `${e.sourceName}: ${e.title.slice(0, 55)}`,
        uri: e.link,
      })),
      practiceMcqs: [
        {
          id: `du-live-edu-mcq-${Date.now()}`,
          subject: 'Bangladesh Affairs',
          question: 'বাংলাদেশে বেসরকারি স্কুল-কলেজের শিক্ষক নিবন্ধন পরীক্ষা কোন সংস্থা পরিচালনা করে?',
          options: ['BPSC', 'NTRCA', 'DPE', 'NCTB'],
          correctIndex: 1,
          explanation: 'NTRCA (Non-Government Teachers’ Registration and Certification Authority) বেসরকারি শিক্ষক নিবন্ধন পরীক্ষা পরিচালনা করে।',
        },
      ],
    });
  }

  if (caEntries.length > 0) {
    const top = caEntries[0];
    results.push({
      id: `du-live-ca-${top.pubDateIso}-${Math.abs(top.title.length)}`,
      date: top.pubDateIso,
      categoryType: 'Current Affairs',
      titleBn: top.title,
      titleEn: `Live Bangladesh Current Affairs · ${top.sourceName} (${top.pubDateIso})`,
      source: top.sourceName,
      sourceUrl: top.link,
      readMinutes: 3,
      summaryPoints: caEntries.slice(0, 4).map((e) => `${e.title} (${e.sourceName}, ${e.pubDateIso})`),
      syllabusTags: ['BangladeshAffairs', 'Economy'],
      groundingSources: caEntries.slice(0, 4).map((e) => ({
        title: `${e.sourceName}: ${e.title.slice(0, 55)}`,
        uri: e.link,
      })),
      practiceMcqs: [
        {
          id: `du-live-ca-mcq-${Date.now()}`,
          subject: 'Bangladesh Affairs',
          question: 'বাংলাদেশের সংবিধানের কোন অনুচ্ছেদে সরকারি কর্ম কমিশন (BPSC) গঠনের কথা বলা হয়েছে?',
          options: ['অনুচ্ছেদ ১১৮', 'অনুচ্ছেদ ১২৭', 'অনুচ্ছেদ ১৩৭', 'অনুচ্ছেদ ১৪১'],
          correctIndex: 2,
          explanation: 'সংবিধানের ১৩৭ অনুচ্ছেদে বাংলাদেশ সরকারি কর্ম কমিশন (BPSC) প্রতিষ্ঠার বিধান রয়েছে।',
        },
      ],
    });
  }

  return results;
}

export async function fetchLiveGovtJobsFromWeb(sectorFocus?: string): Promise<JobCircularItem[]> {
  const normalizedFocus = (sectorFocus || '').trim();
  const isAllSectors = !normalizedFocus || normalizedFocus === 'All' || normalizedFocus.startsWith('All Govt');
  const query = isAllSectors
    ? 'সরকারি চাকরি নিয়োগ বিজ্ঞপ্তি বাংলাদেশ OR বিসিএস OR মন্ত্রণালয় OR পানি উন্নয়ন বোর্ড OR এনটিআরসিএ'
    : `${normalizedFocus} সরকারি চাকরি নিয়োগ বিজ্ঞপ্তি বাংলাদেশ`;

  const entries = await fetchGoogleNewsRss(query, 'bn', 10);
  const now = Date.now();
  const defaultDeadline = new Date(now + 18 * 86400000).toISOString().slice(0, 10);

  const privateExcludeKeywords = [
    'আল-আরাফাহ',
    'ব্র্যাক ব্যাংক',
    'সিটি ব্যাংক',
    'প্রাইম ব্যাংক',
    'মিউচুয়াল ট্রাস্ট',
    'ইস্টার্ন ব্যাংক',
    'ঢাকা ব্যাংক',
    'বিকাশ',
    'নগদ লিমিটেড',
    'দারাজ',
    'ওয়ালটন',
    'প্রাণ-আরএফএল',
    'আকিজ',
    'বসুন্ধরা গ্রুপ',
    'স্কয়ার ফার্মা',
  ];

  return entries
    .filter((e) => {
      const t = e.title;
      const isPrivateAd = privateExcludeKeywords.some((kw) => t.includes(kw));
      if (isPrivateAd) return false;
      return (
        t.includes('নিয়োগ') ||
        t.includes('চাকরি') ||
        t.includes('বিসিএস') ||
        t.includes('পদ') ||
        t.includes('বিজ্ঞপ্তি')
      );
    })
    .slice(0, 4)
    .map((entry, idx) => {
      const inferred = inferJobDetailsFromTitle(entry.title);
      const vacancyMatch = entry.title.match(/([\d০-৯]+)\s*(?:টি|জন|শূন্য|পদ)/);
      const vacancies = vacancyMatch ? `${vacancyMatch[0]} (সূত্র: ${entry.sourceName})` : `বিজ্ঞপ্তি অনুযায়ী (${entry.sourceName})`;
      return {
        id: `job-live-${entry.pubDateIso}-${idx}-${Math.abs(entry.title.length)}`,
        organization: `${entry.sourceName} · লাইভ সরকারি নিয়োগ আপডেট`,
        postName: entry.title,
        vacancies,
        salaryScale: inferred.salaryScale,
        qualification: inferred.qualification,
        ageLimit: inferred.ageLimit,
        publishedDate: entry.pubDateIso,
        deadlineDate: defaultDeadline,
        circularStatus: 'New Live',
        category: inferred.category,
        educationLevel: inferred.educationLevel,
        applyUrl: inferred.applyUrl,
        circularUrl: entry.link,
        circularCode: `LIVE-${entry.pubDateIso.replace(/-/g, '')}-${idx + 1}`,
        relatedExamTrack: inferred.category === 'Bank' ? 'Bank & Govt' : inferred.category === 'Education' ? 'NTRCA' : 'BCS',
        circularSummary: `${entry.title} — প্রকাশিত: ${entry.pubDateIso} (${entry.sourceName})। পূর্ণাঙ্গ বিজ্ঞপ্তি, পদসংখ্যা ও আবেদন লিংক নিচের Verified Circular Link-এ দেওয়া আছে।`,
        requirementsBullets: [
          `মূল সংবাদ/বিজ্ঞপ্তি সূত্র: ${entry.sourceName} (${entry.pubDateIso})।`,
          `জাতীয় বেতন স্কেল ২০১৫ অনুযায়ী প্রযোজ্য গ্রেড: ${inferred.salaryScale}।`,
          `সরাসরি অফিসিয়াল পোর্টাল অথবা সংবাদ লিংক থেকে পূর্ণাঙ্গ PDF/বিজ্ঞপ্তি যাচাই করে আবেদন করুন।`,
        ],
        feeInfo: 'বিজ্ঞপ্তি অনুযায়ী (Teletalk SMS / ব্যাংক ড্রাফট)',
        groundingSources: [{ title: `Read Full Notice (${entry.sourceName})`, uri: entry.link }],
      };
    });
}
