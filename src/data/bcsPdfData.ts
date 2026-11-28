import type { SubjectPdfResource } from '../types/bcs';
import { PDF_QUIZZES_BY_ID } from './bcsPdfQuizzes';

const RAW_SUBJECT_PDFS: Array<Omit<SubjectPdfResource, 'localPdfUrl' | 'quizQuestions'>> = [
  // 1. BANGLA
  {
    id: 'pdf-bn-1',
    subjectId: 'bangla',
    subjectName: 'Bangla Language & Literature',
    titleBn: 'নবম-দশম শ্রেণি: বাংলা ভাষার ব্যাকরণ ও নির্মিতি (NCTB PDF)',
    titleEn: 'NCTB Class 9–10 Bangla Grammar Official Textbook',
    source: 'NCTB Bangladesh',
    category: 'NCTB Textbook',
    pages: '২৪৮ পৃষ্ঠা',
    sizeLabel: '6.8 MB',
    onlineUrl: 'https://nctb.portal.gov.bd/site/page/4193637b-c203-48e3-9902-9e1e11a61421',
    highlights: [
      'ধ্বনি, বর্ণ, সন্ধি, সমাস, কারক ও বিভক্তির প্রামাণ্য উদাহরণ',
      'বিসিএস, প্রাইমারি ও NTRCA-তে সরাসরি কমন আসে',
    ],
    studySections: [
      {
        heading: '১. ধ্বনি ও বর্ণ (সবচেয়ে গুরুত্বপূর্ণ)',
        content: [
          'বাংলা বর্ণমালায় মোট ৫০টি বর্ণ: স্বরবর্ণ ১১টি (হ্রস্বস্বর ৪টি: অ, ই, উ, ঋ; দীর্ঘস্বর ৭টি), ব্যঞ্জনবর্ণ ৩৯টি।',
          'স্পর্শ ধ্বনি ২৫টি (ক থেকে ম পর্যন্ত ৫টি বর্গ)। অর্ধমাত্রার বর্ণ ৮টি, মাত্রাহীন বর্ণ ১০টি এবং পূর্ণমাত্রার বর্ণ ৩২টি।',
          'যৌগিক স্বরজ্ঞাপক বর্ণ ২টি: ঐ (অ+ই) ও ঔ (অ+উ)। বাংলা ভাষায় যৌগিক স্বরধ্বনি মোট ২৫টি।',
        ],
      },
      {
        heading: '২. সন্ধি, সমাস ও কারক শর্টকাট',
        content: [
          'ব্যঞ্জনসন্ধি: জগন্নাথ = জগৎ + নাথ; চলচ্চিত্র = চলৎ + চিত্র; তদ্রূপ = তৎ + রূপ।',
          'বিসর্গ সন্ধি: নমস্কার = নমঃ + কার; মনোহর = মনঃ + হর; শিরশ্ছেদ = শিরঃ + ছেদ।',
          'সমাস: পূর্বপদে অব্যয় থাকলে অব্যয়ীভাব (উপকূল, যথাবিধি); পরপদ প্রধান হলে তৎপুরুষ/কর্মধারয়/দ্বিগু; অন্যপদ প্রধান হলে বহুব্রীহি (দশানন, পীতাম্বর)।',
        ],
      },
    ],
  },
  {
    id: 'pdf-bn-2',
    subjectId: 'bangla',
    subjectName: 'Bangla Language & Literature',
    titleBn: 'বাংলা একাডেমি প্রমিত বাংলা বানানের নিয়ম ও শুদ্ধি গাইড (PDF)',
    titleEn: 'Bangla Academy Standard Spelling & Syntax Rules PDF',
    source: 'Bangla Academy',
    category: 'Reference Book',
    pages: '৬৪ পৃষ্ঠা',
    sizeLabel: '2.1 MB',
    onlineUrl: 'https://banglaacademy.portal.gov.bd',
    highlights: [
      'তৎসম ও অতৎসম শব্দে ই-কার / ঈ-কার ব্যবহারের প্রমিত নিয়ম',
      'ণ-ত্ব ও ষ-ত্ব বিধানের সম্পূর্ণ তালিকা ও ব্যতিক্রমসমূহ',
    ],
    studySections: [
      {
        heading: '১. প্রমিত বাংলা বানানের মূল নিয়ম',
        content: [
          'সকল অতৎসম (তদ্ভব, দেশি, বিদেশি, মিশ্র) শব্দে কেবল ‘ই’ ও ‘উ’ এবং এদের কারচিহ্ন (ি, ু) ব্যবহৃত হবে (যেমন: গাড়ি, বাড়ি, শাড়ি, চুরি, পুজো, মুলো)।',
          'রেফ (র্)-এর পর ব্যঞ্জনবর্ণের দ্বিত্ব হবে না: কর্ম, ধর্ম, সূর্য, কার্য, গর্জন।',
          'অঞ্জলি, গীতাঞ্জলি, শ্রদ্ধাঞ্জলি — ‘অঞ্জলি’ যোগে গঠিত সকল শব্দে হ্রস্ব-ই কার (লি) হয়।',
        ],
      },
      {
        heading: '২. ণ-ত্ব ও ষ-ত্ব বিধানের ব্যতিক্রম',
        content: [
          'তৎসম শব্দে ঋ, র, ষ-এর পর ‘ণ’ হয় (ঋণ, তৃণ, বর্ণ, কৃপণ)। তবে চ-বর্গ, ট-বর্গ ও শ, স-এর সাথে যুক্ত হলে দন্ত্য ‘ন’ হয়।',
          'স্বভাবতই ‘ণ’ হয়: চাণক্য, মাণিক্য, গণ, বাণিজ্য, লবণ, মণ, বেণু, বীণা, কঙ্কণ, কণিকা, বিপণি।',
        ],
      },
    ],
  },
  {
    id: 'pdf-bn-3',
    subjectId: 'bangla',
    subjectName: 'Bangla Language & Literature',
    titleBn: 'বাংলা সাহিত্যের ইতিহাস: প্রাচীন, মধ্য ও আধুনিক যুগ (PDF হ্যান্ডনোট)',
    titleEn: 'History of Bangla Literature Complete Handnote PDF',
    source: 'BCS Man Editorial Library',
    category: 'Formula & Handnote',
    pages: '১১০ পৃষ্ঠা',
    sizeLabel: '3.4 MB',
    onlineUrl: 'https://bpsc.gov.bd',
    highlights: [
      'চর্যাপদ, শ্রীকৃষ্ণকীর্তন, মঙ্গলকাব্য, ফোর্ট উইলিয়াম কলেজ ও আধুনিক সাহিত্যিকদের তালিকা',
      'রবীন্দ্রনাথ, নজরুল, বঙ্কিম, শরৎচন্দ্র, জীবনানন্দ ও মুক্তিযুদ্ধভিত্তিক উপন্যাস',
    ],
    studySections: [
      {
        heading: '১. প্রাচীন ও মধ্যযুগ (৬৫০–১৮০০)',
        content: [
          'চর্যাপদ (৬৫০–১২০০): ২৩/২৪ জন পদকর্তা, আদি কবি লুইপা, সর্বাধিক ১৩টি পদ কাহ্নপা রচিত।',
          'শ্রীকৃষ্ণকীর্তন: বড়ু চণ্ডীদাস রচিত ১৩ খণ্ডের কাব্য; তাম্বুল খণ্ড থেকে রাধাবিরহ পর্যন্ত।',
          'মঙ্গলকাব্যের ধারা: মনসামঙ্গল (কানা হরিদত্ত, বিজয় গুপ্ত), চণ্ডীমঙ্গল (মুকুন্দরাম চক্রবর্তী), অন্নদামঙ্গল (ভারতচন্দ্র রায়গুণাকর)।',
        ],
      },
      {
        heading: '২. আধুনিক যুগের গুরুত্বপূর্ণ প্রথম গ্রন্থ',
        content: [
          'প্রথম বাংলা উপন্যাস: আলালের ঘরের দুলাল (প্যারীচাঁদ মিত্র, ১৮৫৮); প্রথম সার্থক উপন্যাস: দুর্গেশনন্দিনী (বঙ্কিমচন্দ্র, ১৮৬৫)।',
          'প্রথম সার্থক ট্র্যাজেডি নাটক: কৃষ্ণকুমারী (মাইকেল মধুসূদন দত্ত, ১৮৬১); প্রথম মহাকাব্য: মেঘনাদবধ কাব্য (১৮৬১)।',
        ],
      },
    ],
  },

  // 2. ENGLISH
  {
    id: 'pdf-en-1',
    subjectId: 'english',
    subjectName: 'English Language & Literature',
    titleBn: 'BPSC অফিসিয়াল ইংরেজি সিলেবাস ও গ্রামার মাস্টারবুক (PDF)',
    titleEn: 'BPSC English Grammar, Idioms & Preposition Compendium PDF',
    source: 'BPSC · Oxford Reference Guide',
    category: 'Official Syllabus',
    pages: '১৩৬ পৃষ্ঠা',
    sizeLabel: '4.1 MB',
    onlineUrl: 'https://bpsc.gov.bd/site/page/5742c44d-6968-42cc-8e77-810e6d2c3a4c',
    highlights: [
      '350+ High-yield Appropriate Prepositions & Phrasal Verbs',
      'Conditionals, Subjunctive Mood, Dangling Modifier & Voice/Narration rules',
    ],
    studySections: [
      {
        heading: '1. High-Frequency BCS Prepositions & Confusing Pairs',
        content: [
          'Abide BY (a rule) | Comply WITH (a request) | Conform TO (norms) | Adhere TO (principles).',
          'Die OF (disease) | Die FROM (over-eating/injury) | Die FOR (country) | Die BY (accident/violence).',
          'Consist OF (parts) vs Consist IN (reside in, e.g., Happiness consists in contentment).',
        ],
      },
      {
        heading: '2. Subjunctive, Conditionals & Gerund vs Participle',
        content: [
          'Subjunctive triggers (insist, suggest, demand, recommend, mandatory, imperative) + that + subject + base verb (V1). Example: The doctor suggested that he take rest.',
          '3rd Conditional: If + Past Perfect (had + V3), Subject + would have + V3.',
          'Gerund acts as a noun (Verb+ing answering "What?"); Participle acts as an adjective modifying a noun.',
        ],
      },
    ],
  },
  {
    id: 'pdf-en-2',
    subjectId: 'english',
    subjectName: 'English Language & Literature',
    titleBn: 'English Literature Periods & Famous Quotations (PDF)',
    titleEn: 'English Literature Timeline: Old English to Post-Modern PDF',
    source: 'BCS Man Editorial Library',
    category: 'Formula & Handnote',
    pages: '৯২ পৃষ্ঠা',
    sizeLabel: '2.9 MB',
    onlineUrl: 'https://dictionary.cambridge.org',
    highlights: [
      'Shakespeare 37 Plays classification (Tragedy, Comedy, Historical) & famous quotes',
      'Romantic, Victorian & Modern Age authors repeatedly asked in BCS & NTRCA',
    ],
    studySections: [
      {
        heading: '1. Literary Periods at a Glance',
        content: [
          'Renaissance (1500–1660): Elizabethan (1558–1603) — Shakespeare, Marlowe, Spenser, Bacon; Jacobean — John Donne, Ben Jonson.',
          'Romantic Period (1798–1832): Starts with Lyrical Ballads (1798) by Wordsworth & Coleridge; Shelley, Keats, Byron, Jane Austen.',
          'Victorian Period (1832–1901): Tennyson, Robert Browning, Charles Dickens, Thomas Hardy, George Eliot.',
        ],
      },
      {
        heading: '2. Must-Know Literary Terms & Quotations',
        content: [
          '"To be, or not to be, that is the question" — Hamlet (Shakespeare).',
          '"If Winter comes, can Spring be far behind?" — Ode to the West Wind (P.B. Shelley).',
          '"Beauty is truth, truth beauty" — Ode on a Grecian Urn (John Keats).',
        ],
      },
    ],
  },
  {
    id: 'pdf-en-3',
    subjectId: 'english',
    subjectName: 'English Language & Literature',
    titleBn: 'বিগত বিসিএস, প্রাইমারি ও NTRCA ইংরেজি প্রশ্নব্যাংক (PDF)',
    titleEn: '10th–46th BCS, Primary & NTRCA English Solved Archive PDF',
    source: 'Previous Exam Archive',
    category: 'Previous Question PDF',
    pages: '১৬০ পৃষ্ঠা',
    sizeLabel: '5.3 MB',
    onlineUrl: 'https://dpe.gov.bd',
    highlights: [
      'Synonyms, Antonyms, One-Word Substitutions & Spelling Corrections',
      'Translation & Right Form of Verbs asked in Primary and NTRCA',
    ],
    studySections: [
      {
        heading: 'Commonly Misspelled Words in Govt Exams',
        content: [
          'Accommodation, Bureaucracy, Cigarette, Diarrhoea, Embarrass, Fluorescent, Lieutenant, Millennium, Questionnaire, Sovereignty, Tsunami.',
        ],
      },
    ],
  },

  // 3. BANGLADESH AFFAIRS
  {
    id: 'pdf-bd-1',
    subjectId: 'bd-affairs',
    subjectName: 'Bangladesh Affairs',
    titleBn: 'গণপ্রজাতন্ত্রী বাংলাদেশের সংবিধান (পূর্ণাঙ্গ বাংলা ও ইংরেজি PDF)',
    titleEn: 'The Constitution of the People’s Republic of Bangladesh (Official PDF)',
    source: 'Ministry of Law · bdlaws.minlaw.gov.bd',
    category: 'Reference Book',
    pages: '১৯৬ পৃষ্ঠা',
    sizeLabel: '4.6 MB',
    onlineUrl: 'http://bdlaws.minlaw.gov.bd/act-367.html',
    highlights: [
      '১১টি ভাগ, ১৫৩টি অনুচ্ছেদ এবং ৭টি তফসিলের পূর্ণাঙ্গ বিবরণ',
      'অনুচ্ছেদ ১–১৩৭ এবং ১৭টি সাংবিধানিক সংশোধনীর সারসংক্ষেপ',
    ],
    studySections: [
      {
        heading: '১. সংবিধানের ১১টি ভাগ ও মূল অনুচ্ছেদসমূহ',
        content: [
          'ভাগ-১ (প্রজাতন্ত্র): অনুচ্ছেদ ১–৭ (রাষ্ট্রভাষা বাংলা অনু. ৩, সংবিধানের প্রাধান্য অনু. ৭)।',
          'ভাগ-২ (রাষ্ট্র পরিচালনার মূলনীতি): অনুচ্ছেদ ৮–২৫ (জাতীয়তাবাদ, সমাজতন্ত্র, গণতন্ত্র ও ধর্মনিরপেক্ষতা; বিচার বিভাগ পৃথকীকরণ অনু. ২২; আন্তর্জাতিক শান্তি অনু. ২৫)।',
          'ভাগ-৩ (মৌলিক অধিকার): অনুচ্ছেদ ২৬–৪৭ক (আইনের দৃষ্টিতে সমতা অনু. ২৭; বাকস্বাধীনতা অনু. ৩৯; রিট আবেদন অনু. ৪৪ ও ১০২)।',
        ],
      },
      {
        heading: '২. সাংবিধানিক পদ ও তফসিল',
        content: [
          'অ্যাটর্নি জেনারেল: অনু. ৬৪ | সংসদ সদস্যপদ শূন্য (ফ্লোর ক্রসিং): অনু. ৭০ | ন্যায়পাল: অনু. ৭৭ | সরকারি কর্ম কমিশন (BPSC): অনু. ১৩৭ | নির্বাচন কমিশন: অনু. ১১৮।',
        ],
      },
    ],
  },
  {
    id: 'pdf-bd-2',
    subjectId: 'bd-affairs',
    subjectName: 'Bangladesh Affairs',
    titleBn: 'বাংলাদেশ অর্থনৈতিক সমীক্ষা (Bangladesh Economic Review PDF)',
    titleEn: 'Ministry of Finance Economic Review Summary PDF',
    source: 'Ministry of Finance (MoF)',
    category: 'Reference Book',
    pages: '৩১২ পৃষ্ঠা',
    sizeLabel: '8.9 MB',
    onlineUrl: 'https://mof.gov.bd',
    highlights: [
      'মাথাপিছু আয়, জিডিপি প্রবৃদ্ধি, কৃষি-শিল্প-সেবা খাতের অবদান',
      'মেগা প্রকল্প, রেমিট্যান্স, রপ্তানি ও বাজেট পরিসংখ্যান',
    ],
    studySections: [
      {
        heading: 'বিসিএস প্রিলি ও লিখিত অর্থনীতির মূল তথ্য',
        content: [
          'বাংলাদেশ ব্যাংকের প্রতিষ্ঠা: ১৬ ডিসেম্বর ১৯৭১ (কার্যক্রম ১ জানুয়ারি ১৯৭২)।',
          'জাতীয় অর্থনীতিতে সেবা খাতের অবদান সর্বাধিক (~৫১%+), এরপর শিল্প খাত (~৩৭%+) এবং কৃষি খাত (~১১%+)।',
          'তৈরি পোশাক (RMG) খাত মোট রপ্তানি আয়ের প্রায় ৮০%+ জোগান দেয়।',
        ],
      },
    ],
  },
  {
    id: 'pdf-bd-3',
    subjectId: 'bd-affairs',
    subjectName: 'Bangladesh Affairs',
    titleBn: 'বাংলাদেশের ইতিহাস ও বিশ্বসভ্যতা (নবম-দশম শ্রেণি NCTB PDF)',
    titleEn: 'NCTB History of Bangladesh & Liberation War Textbook PDF',
    source: 'NCTB Bangladesh',
    category: 'NCTB Textbook',
    pages: '২১৬ পৃষ্ঠা',
    sizeLabel: '7.2 MB',
    onlineUrl: 'https://nctb.portal.gov.bd',
    highlights: [
      'বাংলার প্রাচীন জনপদ, পাল-সেন-সুলতানি-মুঘল শাসন ও ১৯৪৭–১৯৭১ মুক্তিযুদ্ধ',
      '১১টি সেক্টর, ৭ জন বীরশ্রেষ্ঠ, মুজিবনগর সরকার ও স্বীকৃতিদানকারী দেশসমূহ',
    ],
    studySections: [
      {
        heading: 'মুক্তিযুদ্ধের কালানুক্রম (১৯৪৭–১৯৭১)',
        content: [
          '১৯৫২ (২১ ফেব্রুয়ারি): ভাষা আন্দোলন; ১৯৫৪: যুক্তফ্রন্ট নির্বাচন (২১ দফা); ১৯৬৬: ৬ দফা দাবি; ১৯৬৮: আগরতলা মামলা; ১৯৬৯: গণ-অভ্যুত্থান; ১৯৭০ (৭ ডিসেম্বর): সাধারণ নির্বাচন।',
          '১৯৭১: ২৫ মার্চ অপারেশন সার্চলাইট -> ২৬ মার্চ স্বাধীনতার ঘোষণা -> ১০ এপ্রিল মুজিবনগর সরকার গঠন, ১৭ এপ্রিল শপথ -> ১৬ ডিসেম্বর বিজয়।',
        ],
      },
    ],
  },

  // 4. INTERNATIONAL AFFAIRS
  {
    id: 'pdf-intl-1',
    subjectId: 'intl-affairs',
    subjectName: 'International Affairs',
    titleBn: 'জাতিসংঘ সনদ, আন্তর্জাতিক সংস্থা ও সদর দপ্তর ডাইজেস্ট (PDF)',
    titleEn: 'UN Charter, Specialized Agencies & Global Organizations PDF',
    source: 'UN · Ministry of Foreign Affairs',
    category: 'Reference Book',
    pages: '১৪২ পৃষ্ঠা',
    sizeLabel: '3.8 MB',
    onlineUrl: 'https://www.un.org/en/about-us/un-charter',
    highlights: [
      'জাতিসংঘের ৬টি মূল অঙ্গসংস্থা ও ১৫+ বিশেষায়িত সংস্থার সদর দপ্তর ও প্রধান',
      'ব্রেটন উডস প্রতিষ্ঠান (IMF, World Bank), WTO, BRICS, SAARC, BIMSTEC, ASEAN, NATO',
    ],
    studySections: [
      {
        heading: '১. জাতিসংঘের মূল অঙ্গ ও বিশেষায়িত সংস্থা',
        content: [
          'সদর দপ্তর নিউইয়র্ক (আন্তর্জাতিক বিচার আদালত ICJ ব্যতীত — দ্য হেগ, নেদারল্যান্ডস)।',
          'সুইজারল্যান্ডের জেনেভা ভিত্তিক সংস্থা: WHO, ILO, WTO, WIPO, WMO, ITU, UNHCR, UNCTAD।',
          'প্যারিস: UNESCO | রোম: FAO, WFP, IFAD | ভিয়েনা: IAEA, OPEC, UNIDO | লন্ডন: IMO, Commonwealth।',
        ],
      },
    ],
  },
  {
    id: 'pdf-intl-2',
    subjectId: 'intl-affairs',
    subjectName: 'International Affairs',
    titleBn: 'আন্তর্জাতিক চুক্তি, প্রণালি, সীমারেখা ও ভৌগোলিক উপনাম (PDF)',
    titleEn: 'World Treaties, Straits, Border Lines & Geopolitics Handnote PDF',
    source: 'BCS Man Editorial Library',
    category: 'Formula & Handnote',
    pages: '৭৮ পৃষ্ঠা',
    sizeLabel: '2.4 MB',
    onlineUrl: 'https://bpsc.gov.bd',
    highlights: [
      'ম্যাকমোহন লাইন, ডুরাল্ড লাইন, র‍্যাডক্লিফ লাইন, ৩৮ ও ৪৯ ডিগ্রি সমান্তরাল রেখা',
      'হরমুজ, মালাক্কা, জিব্রাল্টার, বসফরাস ও বেরিং প্রণালির অবস্থান',
    ],
    studySections: [
      {
        heading: 'গুরুত্বপূর্ণ প্রণালি ও সীমারেখা',
        content: [
          'জিব্রাল্টার প্রণালি: ইউরোপ (স্পেন) ও আফ্রিকা (মরক্কো)-কে পৃথক এবং আটলান্টিক ও ভূমধ্যসাগরকে যুক্ত করেছে।',
          'মালাক্কা প্রণালি: মালয়েশিয়া ও সুমাত্রার মাঝে; বঙ্গোপসাগর ও দক্ষিণ চীন সাগরকে যুক্ত করেছে।',
          'র‍্যাডক্লিফ লাইন: ভারত-পাকিস্তান ও বাংলাদেশ-ভারত | ম্যাকমোহন লাইন: ভারত-চীন | ডুরাল্ড লাইন: পাকিস্তান-আফগানিস্তান।',
        ],
      },
    ],
  },
  {
    id: 'pdf-intl-3',
    subjectId: 'intl-affairs',
    subjectName: 'International Affairs',
    titleBn: 'জাতিসংঘ SDG ২০৩০ ও বৈশ্বিক জলবায়ু কূটনীতি (COP Guide PDF)',
    titleEn: 'UN Sustainable Development Goals 2030 & COP Summits PDF',
    source: 'UN SDGs Portal',
    category: 'Official Syllabus',
    pages: '৮৮ পৃষ্ঠা',
    sizeLabel: '3.1 MB',
    onlineUrl: 'https://sdgs.un.org/goals',
    highlights: [
      'SDG-এর ১৭টি লক্ষ্য ও ১৬৯টি টার্গেট (২০১৬–২০৩০)',
      'প্যারিস জলবায়ু চুক্তি (COP21), COP27 Loss & Damage এবং COP29/30',
    ],
    studySections: [
      {
        heading: 'SDG ১৭টি মূল লক্ষ্য ও জলবায়ু চুক্তি',
        content: [
          'SDG-1: দারিদ্র্য বিলোপ | SDG-2: ক্ষুধামুক্তি | SDG-3: সুস্বাস্থ্য | SDG-4: মানসম্মত শিক্ষা | SDG-5: জেন্ডার সমতা | SDG-13: জলবায়ু কার্যক্রম।',
          'প্যারিস চুক্তি (২০১৫): বৈশ্বিক তাপমাত্রা বৃদ্ধি ১.৫°–২° সেলসিয়াসের নিচে সীমাবদ্ধ রাখার অঙ্গীকার।',
        ],
      },
    ],
  },

  // 5. GEOGRAPHY & ENVIRONMENT
  {
    id: 'pdf-geo-1',
    subjectId: 'geography',
    subjectName: 'Geography & Environment',
    titleBn: 'ভূগোল ও পরিবেশ: নবম-দশম শ্রেণি (NCTB পূর্ণাঙ্গ PDF)',
    titleEn: 'NCTB Class 9–10 Geography & Environment Official Textbook PDF',
    source: 'NCTB Bangladesh',
    category: 'NCTB Textbook',
    pages: '১৮০ পৃষ্ঠা',
    sizeLabel: '6.1 MB',
    onlineUrl: 'https://nctb.portal.gov.bd',
    highlights: [
      'বাংলাদেশের ভূ-প্রকৃতি, নদ-নদী, জলবায়ু, প্রাকৃতিক সম্পদ ও দুর্যোগ ব্যবস্থাপনা',
      'বায়ুমণ্ডলের স্তর, জোয়ার-ভাটা, ভূমিকম্প ও টেকটোনিক প্লেট',
    ],
    studySections: [
      {
        heading: 'বাংলাদেশের নদ-নদী ও ভৌগোলিক তথ্য',
        content: [
          'বাংলাদেশের সীমান্তবর্তী জেলা ৩২টি (ভারত ৩০টি, মিয়ানমার ৩টি; রাঙ্গামাটি উভয় দেশের সাথে)।',
          'আন্তঃসীমান্ত নদী ৫৭টি (ভারতের সাথে ৫৪টি, মিয়ানমারের সাথে ৩টি: নাফ, সাঙ্গু, মাতামুহুরী)।',
          'কর্ণফুলী নদীর উৎস ভারতের লুসাই পাহাড় এবং এর ওপর কাপ্তাই জলবিদ্যুৎ কেন্দ্র অবস্থিত।',
        ],
      },
    ],
  },
  {
    id: 'pdf-geo-2',
    subjectId: 'geography',
    subjectName: 'Geography & Environment',
    titleBn: 'বাংলাদেশের দুর্যোগ ব্যবস্থাপনা আইন ও পরিবেশ কনভেনশন (PDF)',
    titleEn: 'Disaster Management Act & Ramsar / Environment Conventions PDF',
    source: 'Ministry of Disaster Management',
    category: 'Official Syllabus',
    pages: '৯৪ পৃষ্ঠা',
    sizeLabel: '2.7 MB',
    onlineUrl: 'https://modmr.gov.bd',
    highlights: [
      'রামসার কনভেনশন (১৯৭১), মন্ট্রিল প্রোটোকল (১৯৮৭), কিয়োটো প্রোটোকল (১৯৯৭)',
      'দুর্যোগ ব্যবস্থাপনা চক্র (প্রস্তুতি, সাড়াদান, পুনরুদ্ধার, প্রশমন)',
    ],
    studySections: [
      {
        heading: 'পরিবেশ সংক্রান্ত আন্তর্জাতিক চুক্তিসমূহ',
        content: [
          'রামসার কনভেনশন (১৯৭১, ইরান): জলাভূমি সংরক্ষণ (বাংলাদেশের রামসার সাইট: সুন্দরবন ও টাঙ্গুয়ার হাওর)।',
          'মন্ট্রিল প্রোটোকল (১৯৮৭): ওজোন স্তর ক্ষয়কারী পদার্থ (CFC) নিয়ন্ত্রণ।',
          'কিয়োটো প্রোটোকল (১৯৯৭): গ্রিনহাউস গ্যাস নিঃসরণ হ্রাস।',
        ],
      },
    ],
  },
  {
    id: 'pdf-geo-3',
    subjectId: 'geography',
    subjectName: 'Geography & Environment',
    titleBn: 'বাংলাদেশ ও বিশ্ব মানচিত্র, পাহাড়, হাওর ও দ্বীপসমূহ (PDF)',
    titleEn: 'Bangladesh Physical Geography, Haors, Hills & Islands Atlas PDF',
    source: 'Survey of Bangladesh · Editorial',
    category: 'Formula & Handnote',
    pages: '৬২ পৃষ্ঠা',
    sizeLabel: '3.0 MB',
    onlineUrl: 'https://www.sob.gov.bd',
    highlights: [
      'প্লাইস্টোসিন কালের সোপান (বরেন্দ্র, মধুপুর ও লালমাই পাহাড়)',
      'হাওর-বাঁওড়, চরাঞ্চল ও বঙ্গোপসাগরের দ্বীপসমূহ',
    ],
    studySections: [
      {
        heading: 'বাংলাদেশের ভৌগোলিক উপাত্ত',
        content: [
          'আয়তন: ১,৪৭,৫৭০ বর্গকিলোমিটার (সর্বশেষ ছিটমহল বিনিময়ের পর ১,৪৭,৬১০ বর্গকিমি)।',
          'সর্বোচ্চ বিন্দু: তাজিংডং / বিজয় অথবা সাকা হাফং (বান্দরবান)।',
        ],
      },
    ],
  },

  // 6. GENERAL SCIENCE
  {
    id: 'pdf-sci-1',
    subjectId: 'science',
    subjectName: 'General Science',
    titleBn: 'নবম-দশম শ্রেণি: সাধারণ বিজ্ঞান (NCTB বোর্ড বই PDF)',
    titleEn: 'NCTB Class 9–10 General Science Official Textbook PDF',
    source: 'NCTB Bangladesh',
    category: 'NCTB Textbook',
    pages: '২৬৪ পৃষ্ঠা',
    sizeLabel: '7.9 MB',
    onlineUrl: 'https://nctb.portal.gov.bd',
    highlights: [
      'খাদ্য ও পুষ্টি, ভিটামিন, মানবদেহ, আলো, শব্দ, চুম্বক, এসিড-ক্ষার-লবণ',
      'বিসিএস ও প্রাইমারিতে শতকরা ৮০% প্রশ্ন বোর্ড বই থেকে সরাসরি আসে',
    ],
    studySections: [
      {
        heading: '১. ভিটামিন, খনিজ ও মানবদেহের অত্যাবশ্যক তথ্য',
        content: [
          'পানিতে দ্রবণীয় ভিটামিন: B ও C | চর্বিতে দ্রবণীয় ভিটামিন: A, D, E, K।',
          'ভিটামিন A (রেটিনল -> রাতকানা), C (অ্যাসকরবিক এসিড -> স্কার্ভি), D (ক্যালসিফেরল -> রিকেটস), K (রক্ত জমাট বাঁধতে সাহায্য করে)।',
          'রক্তের গ্রুপ ' + '"O"' + ' সার্বজনীন দাতা এবং ' + '"AB"' + ' সার্বজনীন গ্রহীতা। মানবদেহে মোট ২০৬টি হাড় এবং ২৩ জোড়া (৪৬টি) ক্রোমোজোম রয়েছে।',
        ],
      },
    ],
  },
  {
    id: 'pdf-sci-2',
    subjectId: 'science',
    subjectName: 'General Science',
    titleBn: 'অষ্টম শ্রেণি বিজ্ঞান ও পদার্থ-রসায়ন মূল সূত্রাবলি (NCTB PDF)',
    titleEn: 'NCTB Class 8 Science & Physics-Chemistry Key Notes PDF',
    source: 'NCTB Bangladesh',
    category: 'NCTB Textbook',
    pages: '১৭৪ পৃষ্ঠা',
    sizeLabel: '5.4 MB',
    onlineUrl: 'https://nctb.portal.gov.bd',
    highlights: [
      'পরমাণুর গঠন, রাসায়নিক বিক্রিয়া, অভিকর্ষ, তড়িৎ বর্তনী ও উদ্ভিদবিজ্ঞান',
      'পরিমাপের একক ও বৈজ্ঞানিক যন্ত্রপাতির তালিকা',
    ],
    studySections: [
      {
        heading: 'গুরুত্বপূর্ণ বৈজ্ঞানিক যন্ত্র ও একক',
        content: [
          'ব্যারোমিটার: বায়ুর চাপ | সিসমোগ্রাফ: ভূমিকম্প | অ্যামিটার: তড়িৎ প্রবাহ | ওডোমিটার: দূরত্ব | ল্যাকটোমিটার: দুধের বিশুদ্ধতা।',
          'বলের একক: নিউটন | কাজের একক: জুল | ক্ষমতার একক: ওয়াট | তড়িৎ আধান: কুলম্ব | রোধ: ওহম | কম্পাঙ্ক: হার্টজ।',
        ],
      },
    ],
  },
  {
    id: 'pdf-sci-3',
    subjectId: 'science',
    subjectName: 'General Science',
    titleBn: 'আধুনিক জীববিজ্ঞান, অণুজীব ও রোগতত্ত্ব নোটস (PDF)',
    titleEn: 'Human Biology, Microbes & Disease Revision PDF',
    source: 'BCS Man Science Desk',
    category: 'Formula & Handnote',
    pages: '৭০ পৃষ্ঠা',
    sizeLabel: '2.2 MB',
    onlineUrl: 'https://bpsc.gov.bd',
    highlights: [
      'ভাইরাস, ব্যাকটেরিয়া, ছত্রাক ও প্রোটোজোয়া জনিত রোগের পার্থক্য',
      'হরমোন, এনজাইম ও রক্ত সংবহনতন্ত্র',
    ],
    studySections: [
      {
        heading: 'ভাইরাস বনাম ব্যাকটেরিয়া জনিত রোগ',
        content: [
          'ভাইরাসজনিত: ডেঙ্গু, ইনফ্লুয়েঞ্জা, হাম, পোলিও, জলাতঙ্ক, হেপাটাইটিস, এইডস, চিকুনগুনিয়া।',
          'ব্যাকটেরিয়াজনিত: যক্ষ্মা (TB), টাইফয়েড, কলেরা, নিউমোনিয়া, ধনুষ্টংকার, ডিপথেরিয়া।',
          'প্রোটোজোয়াজনিত: ম্যালেরিয়া (অ্যানোফিলিস মশা বাহিত), আমাশয়।',
        ],
      },
    ],
  },

  // 7. COMPUTER & IT
  {
    id: 'pdf-it-1',
    subjectId: 'computer-it',
    subjectName: 'Computer & Information Technology',
    titleBn: 'একাদশ-দ্বাদশ শ্রেণি: তথ্য ও যোগাযোগ প্রযুক্তি (NCTB HSC ICT PDF)',
    titleEn: 'NCTB HSC ICT Complete Textbook (Chapters 1–6) PDF',
    source: 'NCTB Bangladesh',
    category: 'NCTB Textbook',
    pages: '৩৪০ পৃষ্ঠা',
    sizeLabel: '9.4 MB',
    onlineUrl: 'https://nctb.portal.gov.bd',
    highlights: [
      'সংখ্যা পদ্ধতি (Binary, Octal, Hex), বুলিয়ান অ্যালজেব্রা ও লজিক গেট (Chapter 3)',
      'HTML, ডেটা কমিউনিকেশন, নেটওয়ার্ক টপোলজি ও DBMS (SQL)',
    ],
    studySections: [
      {
        heading: '১. সংখ্যা পদ্ধতি ও লজিক গেট শর্টকাট',
        content: [
          '২-এর পরিপূরক (2s Complement) = ১-এর পরিপূরক + ১। বাইনারি সংখ্যা পদ্ধতি আবিষ্কার করেন গটফ্রিড লিবনিজ।',
          'সার্বজনীন গেট (Universal Gate) ২টি: NAND এবং NOR গেট।',
          'ASCII-7 বিট = ১২৮টি অক্ষর; Unicode = ১৬ বিট (৬৫,৫৩৬টি অক্ষর, বাংলাসহ বিশ্বের প্রায় সব ভাষা সমর্থিত)।',
        ],
      },
      {
        heading: '২. নেটওয়ার্কিং ও OSI ৭ লেয়ার',
        content: [
          'OSI ৭টি লেয়ার (নিচ থেকে উপরে): Physical -> Data Link -> Network -> Transport -> Session -> Presentation -> Application।',
          'মনে রাখার সূত্র: "Please Do Not Throw Sausage Pizza Away"।',
        ],
      },
    ],
  },
  {
    id: 'pdf-it-2',
    subjectId: 'computer-it',
    subjectName: 'Computer & Information Technology',
    titleBn: 'কম্পিউটার আর্কিটেকচার, সাইবার সিকিউরিটি ও ই-কমার্স গাইড (PDF)',
    titleEn: 'BCS Computer Hardware, OS, Cloud & Cyber Security PDF',
    source: 'ICT Division · Editorial',
    category: 'Reference Book',
    pages: '১০৪ পৃষ্ঠা',
    sizeLabel: '3.2 MB',
    onlineUrl: 'https://ictd.gov.bd',
    highlights: [
      'RAM, ROM, Cache, Virtual Memory ও প্রসেসরের গঠন',
      'ম্যালওয়্যার, ফিশিং, ফায়ারওয়াল, DNS, HTTP/HTTPS ও পোর্ট নম্বর',
    ],
    studySections: [
      {
        heading: 'মেমোরি ও প্রোটোকল পোর্ট দ্রুত রিভিশন',
        content: [
          'মেমোরির গতির ক্রম: Register > Cache (SRAM) > Main Memory (DRAM) > SSD > HDD।',
          'পোর্ট নম্বর: HTTP (80), HTTPS (443), FTP (20/21), SSH (22), SMTP (25), DNS (53)।',
        ],
      },
    ],
  },
  {
    id: 'pdf-it-3',
    subjectId: 'computer-it',
    subjectName: 'Computer & Information Technology',
    titleBn: 'বিসিএস ও ব্যাংক আইটি: ৫০০+ শর্টকাট ও ফুল-ফর্ম (PDF)',
    titleEn: '500+ ICT Abbreviations, Shortcuts & Past Questions PDF',
    source: 'BCS Man Tech Desk',
    category: 'Previous Question PDF',
    pages: '৭৪ পৃষ্ঠা',
    sizeLabel: '2.1 MB',
    onlineUrl: 'https://bpsc.gov.bd',
    highlights: [
      'PDF, URL, HTTP, SQL, BIOS, RAID, VPN, AI, IoT-এর পূর্ণরূপ',
      'Combined Bank ও BCS প্রিলির বিগত ১০ বছরের সকল আইটি প্রশ্ন',
    ],
    studySections: [
      {
        heading: 'গুরুত্বপূর্ণ পূর্ণরূপ (Abbreviations)',
        content: [
          'BIOS = Basic Input Output System | URL = Uniform Resource Locator | SQL = Structured Query Language | VPN = Virtual Private Network | RFID = Radio Frequency Identification।',
        ],
      },
    ],
  },

  // 8. MATH & MENTAL ABILITY
  {
    id: 'pdf-math-1',
    subjectId: 'mental-ability',
    subjectName: 'Math & Mental Ability',
    titleBn: 'নবম-দশম শ্রেণি: সাধারণ গণিত ও উচ্চতর গণিত সূত্রাবলি (NCTB PDF)',
    titleEn: 'NCTB Class 9–10 Mathematics Complete Formula & Solution PDF',
    source: 'NCTB Bangladesh',
    category: 'NCTB Textbook',
    pages: '৩২৮ পৃষ্ঠা',
    sizeLabel: '8.5 MB',
    onlineUrl: 'https://nctb.portal.gov.bd',
    highlights: [
      'বাস্তব সংখ্যা, সেট ও ফাংশন, সূচক-লগারিদম, ধারা, ত্রিকোণমিতি ও পরিমিতি',
      'বিসিএস, প্রাইমারি ও NTRCA-র সকল গাণিতিক সমস্যার মূল ভিত্তি',
    ],
    studySections: [
      {
        heading: '১. বীজগণিত ও ধারার প্রয়োজনীয় সূত্র',
        content: [
          'x + 1/x = a হলে, x² + 1/x² = a² - 2 এবং x³ + 1/x³ = a³ - 3a।',
          'প্রথম n সংখ্যক স্বাভাবিক সংখ্যার সমষ্টি = n(n+1)/2; বর্গের সমষ্টি = n(n+1)(2n+1)/6।',
          'সমান্তর ধারার n-তম পদ = a + (n-1)d; গুণোত্তর ধারার n-তম পদ = a·r^(n-1)।',
        ],
      },
      {
        heading: '২. শতকরা, সুদকষা ও জ্যামিতি শর্টকাট',
        content: [
          'সরল মুনাফা I = Pnr | চক্রবৃদ্ধি সবৃদ্ধিমূল C = P(1+r)^n।',
          'n বাহুবিশিষ্ট সুষম বহুভুজের অন্তঃকোণগুলোর সমষ্টি = (n-2)×180°; কর্ণের সংখ্যা = n(n-3)/2।',
        ],
      },
    ],
  },
  {
    id: 'pdf-math-2',
    subjectId: 'mental-ability',
    subjectName: 'Math & Mental Ability',
    titleBn: 'মানসিক দক্ষতা (Mental Ability) শর্টকাট ফর্মুলা ও ট্রিকস (PDF)',
    titleEn: 'BCS Mental Ability: Clock, Calendar, Mirror & Syllogism PDF',
    source: 'BCS Man Quant Desk',
    category: 'Formula & Handnote',
    pages: '৯৬ পৃষ্ঠা',
    sizeLabel: '3.5 MB',
    onlineUrl: 'https://bpsc.gov.bd',
    highlights: [
      'ঘড়ির কোণ নির্ণয়, দর্পণ ও পানির প্রতিবিম্ব, দিন-তারিখ নির্ণয়, রক্তের সম্পর্ক',
      'ভেনচিত্র, বানর ও তৈলাক্ত বাঁশের অঙ্ক এবং দিক নির্ণয়ের ১০ সেকেন্ড শর্টকাট',
    ],
    studySections: [
      {
        heading: 'মানসিক দক্ষতার ৪টি সুপার শর্টকাট',
        content: [
          'ঘড়ির কাঁটার মধ্যবর্তী কোণ = |30H - 5.5M| (মান ১৮০°-এর বেশি হলে ৩৬০° থেকে বিয়োগ)।',
          'একই সরলরেখায় কোন ব্যক্তির অবস্থান: মোট সংখ্যা = (ডান থেকে অবস্থান + বাম থেকে অবস্থান) - ১।',
          'বানর-বাঁশ অঙ্ক: মোট সময় = 2 × [(মোট উচ্চতা - ১ম মিনিটে ওঠা) / প্রকৃত অগ্রগতি] + ১ মিনিট।',
        ],
      },
    ],
  },
  {
    id: 'pdf-math-3',
    subjectId: 'mental-ability',
    subjectName: 'Math & Mental Ability',
    titleBn: 'অষ্টম শ্রেণির গণিত: পাটিগণিত ও প্রাইমারি-নিবন্ধন স্পেশাল (PDF)',
    titleEn: 'NCTB Class 8 Arithmetic for Primary & NTRCA Exams PDF',
    source: 'NCTB · DPE Archive',
    category: 'Previous Question PDF',
    pages: '১৯০ পৃষ্ঠা',
    sizeLabel: '4.9 MB',
    onlineUrl: 'https://dpe.gov.bd',
    highlights: [
      'ঐকিক নিয়ম, লাভ-ক্ষতি, অনুপাত-সমানুপাত, নল ও চৌবাচ্চা, নৌকা ও স্রোত',
      'প্রাথমিক শিক্ষক নিয়োগ ও NTRCA-র বিগত ১০ বছরের গণিত সমাধান',
    ],
    studySections: [
      {
        heading: 'নৌকা-স্রোত ও কাজের অঙ্কের সূত্র',
        content: [
          'স্রোতের অনুকূলে বেগ = নৌকার বেগ + স্রোতের বেগ; প্রতিকূলে বেগ = নৌকার বেগ - স্রোতের বেগ।',
          'দুটি নল যথাক্রমে A ও B সময়ে চৌবাচ্চা পূর্ণ করলে একত্রে পূর্ণ করতে সময় = (A×B)/(A+B)।',
        ],
      },
    ],
  },

  // 9. ETHICS, VALUES & GOOD GOVERNANCE
  {
    id: 'pdf-eth-1',
    subjectId: 'ethics',
    subjectName: 'Ethics, Values & Good Governance',
    titleBn: 'পৌরনীতি ও সুশাসন (একাদশ-দ্বাদশ শ্রেণি NCTB/রেফারেন্স PDF)',
    titleEn: 'Civics & Good Governance Complete Reference PDF',
    source: 'NCTB · World Bank WGI',
    category: 'Reference Book',
    pages: '১৫৪ পৃষ্ঠা',
    sizeLabel: '4.0 MB',
    onlineUrl: 'https://info.worldbank.org/governance/wgi/',
    highlights: [
      'বিশ্বব্যাংকের ৬টি সুশাসন সূচক (WGI), UNDP-র ৮টি বৈশিষ্ট্য ও ই-গভর্নেন্স',
      'মূল্যবোধের শ্রেণিবিভাগ, নৈতিক দর্শন ও বাংলাদেশে সুশাসনের চ্যালেঞ্জ',
    ],
    studySections: [
      {
        heading: '১. সুশাসন (Good Governance) সূচকসমূহ',
        content: [
          'বিশ্বব্যাংক (১৯৮৯ সালে প্রথম শব্দটি ব্যবহার করে) প্রদত্ত ৬টি WGI সূচক: Voice & Accountability, Political Stability, Government Effectiveness, Regulatory Quality, Rule of Law, Control of Corruption।',
          'UNDP প্রদত্ত সুশাসনের বৈশিষ্ট্য: অংশগ্রহণ, আইনের শাসন, স্বচ্ছতা, সাড়াদান, সমতা, জবাবদিহিতা, কৌশলগত লক্ষ্য।',
        ],
      },
    ],
  },
  {
    id: 'pdf-eth-2',
    subjectId: 'ethics',
    subjectName: 'Ethics, Values & Good Governance',
    titleBn: 'নৈতিক দর্শন, রাষ্ট্রচিন্তা ও বিসিএস প্রিলি ১০ নম্বর গাইড (PDF)',
    titleEn: 'Moral Philosophy & 35th–46th BCS Ethics Question Digest PDF',
    source: 'BCS Man Governance Desk',
    category: 'Formula & Handnote',
    pages: '৬৮ পৃষ্ঠা',
    sizeLabel: '2.0 MB',
    onlineUrl: 'https://bpsc.gov.bd',
    highlights: [
      'সক্রেটিস, প্লেটো, এরিস্টটল, জেরেমি বেন্থাম (Utilitarianism) ও কান্ট (Deontology)',
      'সদাচার, কর্তব্যবোধ, স্বচ্ছতা, জবাবদিহিতা ও জাতীয় শুদ্ধাচার কৌশল (NIS)',
    ],
    studySections: [
      {
        heading: 'নৈতিক দর্শনের প্রধান মতবাদ ও দার্শনিক',
        content: [
          'সক্রেটিস: “Virtue is Knowledge” (জ্ঞানই পুণ্য) | প্লেটো: “Justice is giving everyone their due” (The Republic)।',
          'জেরেমি বেন্থাম ও জন স্টুয়ার্ট মিল: উপযোগবাদ (Utilitarianism) — সর্বাধিক মানুষের সর্বাধিক সুখ।',
          'ইমানুয়েল কান্ট: কর্তব্যবাদ (Deontology) ও শর্তহীন আদেশ (Categorical Imperative)।',
        ],
      },
    ],
  },
  {
    id: 'pdf-eth-3',
    subjectId: 'ethics',
    subjectName: 'Ethics, Values & Good Governance',
    titleBn: 'জাতীয় শুদ্ধাচার কৌশল (NIS) ও তথ্য অধিকার আইন ২০০৯ (PDF)',
    titleEn: 'National Integrity Strategy & Right to Information Act PDF',
    source: 'Cabinet Division Bangladesh',
    category: 'Official Syllabus',
    pages: '৭২ পৃষ্ঠা',
    sizeLabel: '2.3 MB',
    onlineUrl: 'https://cabinet.gov.bd',
    highlights: [
      'তথ্য অধিকার আইন ২০০৯ (Right to Information Act)',
      'জাতীয় শুদ্ধাচার কৌশল (২০১২) ও সিটিজেন চার্টারের মূল উপাদান',
    ],
    studySections: [
      {
        heading: 'সুশাসনে প্রাতিষ্ঠানিক কাঠামো',
        content: [
          'তথ্য অধিকার আইন বাংলাদেশে প্রণীত হয় ২০০৯ সালে। আবেদন করার সাধারণ ২০ কার্যদিবসের মধ্যে তথ্য প্রদান করতে হয়।',
          'সিটিজেন চার্টার (Citizen Charter) সর্বপ্রথম ১৯৯১ সালে যুক্তরাজ্যে জন মেজর চালু করেন।',
        ],
      },
    ],
  },

  // 10. COMPLETE SOLVED PREVIOUS YEARS' QUESTION BANK PDF ARCHIVES (10th–46th BCS, Primary, NTRCA, Bank)
  {
    id: 'pdf-qb-bcs-40-46',
    subjectId: 'bd-affairs',
    subjectName: 'Bangladesh Affairs',
    examTrackTag: 'BCS',
    titleBn: '৪০তম – ৪৬তম বিসিএস প্রিলিমিনারি: সকল প্রশ্ন ও ব্যাখ্যাসহ সমাধান (Archive PDF)',
    titleEn: '40th–46th BCS Preliminary Complete Solved Question Bank PDF',
    source: 'BPSC Official Archive · BCS Man',
    category: 'Previous Question PDF',
    pages: '১৪২ পৃষ্ঠা',
    sizeLabel: '4.6 MB',
    onlineUrl: 'https://www.bpsc.gov.bd',
    highlights: [
      '৪০তম থেকে ৪৬তম বিসিএস প্রিলিমিনারির সাম্প্রতিক ও সর্বাধিক কমনযোগ্য প্রশ্নপত্র উত্তরসহ',
      'সংবিধান, মুক্তিযুদ্ধ, বাংলা, ইংরেজি, বিজ্ঞান ও গণিতের পূর্ণাঙ্গ ব্যাখ্যা',
    ],
    studySections: [
      {
        heading: '৪০তম–৪৬তম বিসিএস প্রশ্নের সাম্প্রতিক ধারা বিশ্লেষণ',
        content: [
          'সাম্প্রতিক বিসিএসগুলোতে মুখস্থনির্ভর প্রশ্নের বদলে সংবিধানের অনুচ্ছেদ বিশ্লেষণ, সাহিত্যকর্মের চরিত্র, আন্তর্জাতিক চুক্তি ও প্রয়োগমূলক ব্যাকরণ থেকে বেশি প্রশ্ন আসছে।',
          'এই PDF বইয়ের Part 03-এ বিসিএস প্রিলিমিনারির বিগত প্রশ্নগুলোর সম্পূর্ণ ব্যাখ্যাসহ সমাধান যুক্ত করা হয়েছে।',
        ],
      },
    ],
  },
  {
    id: 'pdf-qb-bcs-10-39',
    subjectId: 'bangla',
    subjectName: 'Bangla Language & Literature',
    examTrackTag: 'BCS',
    titleBn: '১০ম – ৩৯তম বিসিএস প্রিলিমিনারি: ক্লাসিক প্রশ্ন ব্যাংক ও সমাধান (Archive PDF)',
    titleEn: '10th–39th BCS Classic Question Bank & Verified Answers PDF',
    source: 'BPSC 10th–39th Archive',
    category: 'Previous Question PDF',
    pages: '২৬০ পৃষ্ঠা',
    sizeLabel: '7.4 MB',
    onlineUrl: 'https://www.bpsc.gov.bd',
    highlights: [
      '১০ম থেকে ৩৯তম বিসিএস-এর বারবার রিপিট হওয়া ক্লাসিক প্রশ্নসমূহ ব্যাখ্যাসহ',
      'বিসিএস ছাড়াও প্রাইমারি, নিবন্ধন ও মন্ত্রণালয় পরীক্ষায় ৩০–৪০% প্রশ্ন এখান থেকে রিপিট হয়',
    ],
    studySections: [
      {
        heading: '১০ম–৩৯তম বিসিএস ক্লাসিক রিপিট প্যাটার্ন',
        content: [
          'বাংলা সাহিত্যের যুগবিভাগ, প্রমিত বানান, বাগধারা, ইংরেজি Idioms, ভৌগোলিক উপনাম ও বাংলাদেশের প্রথম/বৃহত্তম বিষয়ক প্রশ্নগুলো ১০ম–৩৯তম বিসিএস থেকে নিয়মিত রিপিট হয়।',
        ],
      },
    ],
  },
  {
    id: 'pdf-qb-primary-all',
    subjectId: 'mental-ability',
    subjectName: 'Math & Mental Ability',
    examTrackTag: 'Primary',
    titleBn: 'প্রাথমিক সহকারী শিক্ষক নিয়োগ (২০১২–২০২৪): সকল ধাপের প্রশ্ন ও সমাধান (PDF)',
    titleEn: 'DPE Primary Assistant Teacher (2012–2024) All Phases Solved PDF',
    source: 'DPE Bangladesh Archive',
    category: 'Previous Question PDF',
    pages: '১৮৪ পৃষ্ঠা',
    sizeLabel: '5.5 MB',
    onlineUrl: 'https://www.dpe.gov.bd',
    highlights: [
      'প্রথম, দ্বিতীয় ও তৃতীয় ধাপের প্রাইমারি শিক্ষক নিয়োগের সম্পূর্ণ প্রশ্ন ও শর্টকাট সমাধান',
      'পাটিগণিত, বাংলা, ইংরেজি ও সাধারণ জ্ঞানের ২০+২০+২০+২০ নম্বর প্যাটার্ন বিশ্লেষণ',
    ],
    studySections: [
      {
        heading: 'প্রাথমিক সহকারী শিক্ষক পরীক্ষার কমন স্ট্র্যাটেজি',
        content: [
          'প্রাইমারি পরীক্ষায় অষ্টম ও নবম-দশম শ্রেণির NCTB গণিত ও বাংলা ব্যাকরণ থেকে সরাসরি ৬৫% প্রশ্ন আসে। প্রতিটি ভুল উত্তরে ০.২৫ নম্বর কাটা যায়।',
        ],
      },
    ],
  },
  {
    id: 'pdf-qb-ntrca-all',
    subjectId: 'english',
    subjectName: 'English Language & Literature',
    examTrackTag: 'NTRCA',
    titleBn: '১০ম – ১৮তম NTRCA শিক্ষক নিবন্ধন: স্কুল ও কলেজ সম্পূর্ণ প্রশ্ন ব্যাংক (PDF)',
    titleEn: '10th–18th NTRCA School & College Solved Question Bank PDF',
    source: 'NTRCA Official Archive',
    category: 'Previous Question PDF',
    pages: '১৬৮ পৃষ্ঠা',
    sizeLabel: '5.1 MB',
    onlineUrl: 'https://ntrca.gov.bd',
    highlights: [
      'স্কুল পর্যায়, স্কুল-২ এবং কলেজ পর্যায়ের ১০ম–১৮তম নিবন্ধন প্রিলিমিনারি সমাধান',
      'English Grammar, বাংলা ব্যাকরণ, সাধারণ গণিত ও সাধারণ জ্ঞানের ২৫×৪ নম্বর বণ্টন',
    ],
    studySections: [
      {
        heading: 'NTRCA নিবন্ধন প্রিলি প্রস্তুতির মূল সূত্র',
        content: [
          'NTRCA প্রিলিমিনারি পরীক্ষায় ১০০ নম্বরের মধ্যে ৪০ পেলেই লিখিত পরীক্ষার জন্য যোগ্য বিবেচিত হয়। প্রতি ভুল উত্তরে ০.২৫ নম্বর কাটা যায়।',
        ],
      },
    ],
  },
  {
    id: 'pdf-qb-bank-govt',
    subjectId: 'computer-it',
    subjectName: 'Computer & Information Technology',
    examTrackTag: 'Bank & Govt',
    titleBn: 'বাংলাদেশ ব্যাংক (AD/Officer) ও সমন্বিত সরকারি ব্যাংক: বিগত প্রশ্ন সমাধান (PDF)',
    titleEn: 'Bangladesh Bank AD & Combined Govt Bank Solved Question Bank PDF',
    source: 'Bankers Selection Committee (BB)',
    category: 'Previous Question PDF',
    pages: '১৯৬ পৃষ্ঠা',
    sizeLabel: '5.8 MB',
    onlineUrl: 'https://erecruitment.bb.org.bd',
    highlights: [
      'BB AD, সোনালী-জনতা-অগ্রণী ও সমন্বিত সরকারি ব্যাংকের English, Math ও IT সমাধান',
      'ব্যাংকিং পরিভাষা, অর্থনীতি, কম্পিউটার নেটওয়ার্কিং ও সাইবার সিকিউরিটি প্রশ্ন ব্যাংক',
    ],
    studySections: [
      {
        heading: 'সরকারি ব্যাংক পরীক্ষার বিশেষ প্রস্তুতি',
        content: [
          'বাংলাদেশ ব্যাংক ও BIBM পরিচালিত পরীক্ষায় ইংরেজি Vocabulary, Analytical Math এবং Computer IT অংশের ওজন সবচেয়ে বেশি থাকে।',
        ],
      },
    ],
  },
  {
    id: 'pdf-qb-science-ethics-psc',
    subjectId: 'science',
    subjectName: 'General Science',
    examTrackTag: 'BCS',
    titleBn: 'PSC নন-ক্যাডার, মন্ত্রণালয় ও ৯ম–১৬তম গ্রেড: বিজ্ঞান-ভূগোল-সুশাসন প্রশ্ন ব্যাংক (PDF)',
    titleEn: 'PSC Non-Cadre & Ministry Grade 9–16 Solved Question Bank PDF',
    source: 'BPSC Non-Cadre Archive',
    category: 'Previous Question PDF',
    pages: '১৫২ পৃষ্ঠা',
    sizeLabel: '4.4 MB',
    onlineUrl: 'https://alljobs.teletalk.com.bd',
    highlights: [
      'মন্ত্রণালয়, অধিদপ্তর ও PSC নন-ক্যাডার (১০ম–১৬তম গ্রেড) পরীক্ষার বিগত প্রশ্ন সমাধান',
      'সাধারণ বিজ্ঞান, পরিবেশ ও দুর্যোগ ব্যবস্থাপনা, কম্পিউটার ও সুশাসনের উত্তরসহ প্রশ্ন',
    ],
    studySections: [
      {
        heading: 'নন-ক্যাডার ও মন্ত্রণালয় পরীক্ষার প্রশ্ন কাঠামো',
        content: [
          'সাব-অ্যাসিস্ট্যান্ট ইঞ্জিনিয়ার, অডিটর, খাদ্য পরিদর্শক ও অফিস সহকারী পরীক্ষায় বিসিএস বিগত প্রশ্ন থেকে বিজ্ঞান, সংবিধান ও বাংলা ব্যাকরণের প্রশ্ন সরাসরি আসে।',
        ],
      },
    ],
  },
];

export const ALL_SUBJECT_PDFS: SubjectPdfResource[] = RAW_SUBJECT_PDFS.map((pdf) => ({
  ...pdf,
  localPdfUrl: `/pdfs/${pdf.id}.pdf`,
  quizQuestions: PDF_QUIZZES_BY_ID[pdf.id] ?? [],
}));
