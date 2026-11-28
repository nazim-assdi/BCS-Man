import { BookOpen, ExternalLink, FileDown, ShieldCheck } from 'lucide-react';

const OFFICIAL_RESOURCES = [
  {
    id: 'bpsc-preliminary',
    title: 'বিসিএস প্রিলিমিনারি পরীক্ষার সিলেবাস',
    subtitle: 'BPSC · Official PDF',
    url: 'https://bpsc.gov.bd/sites/default/files/files/bpsc.portal.gov.bd/psc_exam/b6ddf086_4358_4af8_af2f_4065f2c9799c/SYLLABUS%20FOR%20BCS%20PRILIMINARY%20TEST.pdf',
    kind: 'PDF',
  },
  {
    id: 'bpsc-written',
    title: 'বিসিএস লিখিত পরীক্ষার সিলেবাস',
    subtitle: 'BPSC · Official PDF',
    url: 'https://bpsc.gov.bd/sites/default/files/files/bpsc.portal.gov.bd/psc_exam/3c11cd64_6370_4e04_be9a_60f82b085597/SYLLABUS%20FOR%20BCS%20%28WRITTEN%29%20EXAMINATION.pdf',
    kind: 'PDF',
  },
  {
    id: 'bpsc-51st-special-written',
    title: '৫১তম বিসিএস (বিশেষ) ২০২৬ লিখিত পরীক্ষার সিলেবাস',
    subtitle: 'BPSC · Published 30 September 2026',
    url: 'https://bpsc.gov.bd/pages/psc-exams/%E0%A7%AB%E0%A7%A7%E0%A6%A4%E0%A6%AE-%E0%A6%AC%E0%A6%BF%E0%A6%B8%E0%A6%BF%E0%A6%8F%E0%A6%B8-%E0%A6%AC%E0%A6%BF%E0%A6%B6%E0%A7%87%E0%A6%B7-%E0%A6%AA%E0%A6%B0%E0%A7%80%E0%A6%95%E0%A7%8D%E0%A6%B7%E0%A6%BE-%E0%A7%A8%E0%A7%A6%E0%A7%A8%E0%A7%AC-%E0%A6%8F%E0%A6%B0-%E0%A6%B2%E0%A6%BF%E0%A6%96%E0%A6%BF%E0%A6%A4-%E0%A6%AA%E0%A6%B0%E0%A7%80%E0%A6%95%E0%A7%8D%E0%A6%B7%E0%A6%BE%E0%A6%B0-%E0%A6%B8%E0%A6%BF%E0%A6%B2%E0%A7%87%E0%A6%AC%E0%A6%BE%E0%A6%B8-6k8tfs-6abcb76e05656bf137068882',
    kind: 'Official syllabus',
  },
  {
    id: 'ntrca-school-syllabus',
    title: 'NTRCA স্কুল পর্যায়ের লিখিত সিলেবাস',
    subtitle: 'NTRCA · Official syllabus page',
    url: 'https://ntrca.gov.bd/pages/static-pages/6922dfb5933eb65569e2399c',
    kind: 'Official syllabus',
  },
  {
    id: 'ntrca-college-syllabus',
    title: 'NTRCA কলেজ পর্যায়ের লিখিত সিলেবাস',
    subtitle: 'NTRCA · Official syllabus page',
    url: 'https://ntrca.gov.bd/pages/static-pages/6922dbd0933eb65569e0cb75',
    kind: 'Official syllabus',
  },
  {
    id: 'nctb-primary-grade-1-2026',
    title: 'প্রাথমিক প্রথম শ্রেণির ২০২৬ পাঠ্যপুস্তক',
    subtitle: 'NCTB · Bangla, English and Mathematics',
    url: 'https://nctb.gov.bd/pages/static-pages/695b9adec4774958d7b708cd',
    kind: 'Book catalogue',
  },
  {
    id: 'nctb-primary-grade-2-2026',
    title: 'প্রাথমিক দ্বিতীয় শ্রেণির ২০২৬ পাঠ্যপুস্তক',
    subtitle: 'NCTB · Bangla, English and Mathematics',
    url: 'https://nctb.gov.bd/pages/static-pages/695b9935c4774958d7b70508',
    kind: 'Book catalogue',
  },
  {
    id: 'nctb-ibtedayi-grade-1-2026',
    title: 'ইবতেদায়ি প্রথম শ্রেণির ২০২৬ পাঠ্যপুস্তক',
    subtitle: 'NCTB · Quran, Tajweed, Aqaid, Fiqh and core subjects',
    url: 'https://nctb.gov.bd/pages/static-pages/695b9b29c4774958d7b70995',
    kind: 'Book catalogue',
  },
  {
    id: 'nctb-2026-list',
    title: '২০২৬ শিক্ষাবর্ষের পাঠ্যপুস্তক তালিকা',
    subtitle: 'NCTB · Secondary, Dakhil, Technical & Higher Secondary',
    url: 'https://nctb.gov.bd/pages/static-pages/695b98afc4774958d7b7044c',
    kind: 'Official catalogue',
  },
  {
    id: 'nctb-class-9-10',
    title: 'নবম–দশম শ্রেণির ২০২৬ পাঠ্যপুস্তক',
    subtitle: 'NCTB · Official book downloads',
    url: 'https://nctb.gov.bd/pages/static-pages/695b99afc4774958d7b70612',
    kind: 'Book catalogue',
  },
  {
    id: 'nctb-hsc',
    title: 'একাদশ–দ্বাদশ শ্রেণির ২০২৫–২৬ পাঠ্যপুস্তক',
    subtitle: 'NCTB · Official book downloads',
    url: 'https://nctb.gov.bd/pages/static-pages/6922e145933eb65569e2b37b',
    kind: 'Book catalogue',
  },
  {
    id: 'bd-constitution',
    title: 'বাংলাদেশের সংবিধান',
    subtitle: 'বাংলাদেশ আইন মন্ত্রণালয় · Official law text',
    url: 'https://bdlaws.minlaw.gov.bd/act-367/section-24718.html?lang=bn',
    kind: 'Official law text',
  },
];

export function OfficialStudySources() {
  return (
    <section className="glass-panel premium-enter space-y-4 rounded-2xl p-5 dark:border-slate-800">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4" /> সরকারি ও মূল উৎস
          </p>
          <h2 className="mt-1 font-bangla text-lg font-bold text-slate-900 dark:text-white">Official PDF & Book Sources</h2>
          <p className="mt-1 max-w-2xl font-bangla text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            BPSC সিলেবাস, NCTB পাঠ্যবই ও সংবিধানের মূল সরকারি লিংক। বাইরের উৎসের কপিরাইট বা download permission যাচাই ছাড়া ফাইল app bundle-এ কপি করা হয় না।
          </p>
        </div>
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[10px] font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300">
          Official domains
        </span>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {OFFICIAL_RESOURCES.map((resource) => (
          <a
            key={resource.id}
            href={resource.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex min-h-[92px] items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white/80 p-3 transition-all hover:-translate-y-0.5 hover:border-emerald-500/60 hover:shadow-md dark:border-slate-800 dark:bg-slate-950/60"
          >
            <span className="flex min-w-0 gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                {resource.kind === 'PDF' ? <FileDown className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}
              </span>
              <span className="min-w-0">
                <span className="block font-bangla text-sm font-semibold leading-snug text-slate-900 dark:text-white">{resource.title}</span>
                <span className="mt-1 block text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">{resource.subtitle}</span>
                <span className="mt-1.5 inline-flex rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-300">{resource.kind}</span>
              </span>
            </span>
            <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400 transition-colors group-hover:text-emerald-600" />
          </a>
        ))}
      </div>
    </section>
  );
}
