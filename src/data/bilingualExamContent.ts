export interface BilingualSection {
  titleEn: string;
  titleAr: string;
  content: {
    en: string;
    ar: string;
  }[];
  solution?: {
    steps: {
      label: string;
      ar: string;
      en: string;
    }[];
  };
}

export const BILINGUAL_EXAM_SECTIONS: BilingualSection[] = [
  {
    titleEn: "Demo Version of the Second-Round Tasks",
    titleAr: "نسخة تجريبية لمهام الجولة الثانية",
    content: [
      {
        en: "Computer and Data Science: Second-Round Sample Tasks for the Open Doors Bachelor's Track",
        ar: "علوم الحاسب وعلم البيانات: مهام نموذجية للجولة الثانية لمسار البكالوريوس لمنحة الباب المفتوح (Open Doors)"
      },
      {
        en: "This sample test includes 46 tasks with detailed solutions.",
        ar: "يتضمن هذا الاختبار التجريبي 46 مهمة مشروحة خطوة بخطوة."
      }
    ]
  },
  {
    titleEn: "Task 1 | Basic level (max 1 point) | Applied mathematics",
    titleAr: "المهمة 1 | المستوى الأساسي | الرياضيات التطبيقية",
    content: [
      { en: "In a regular quadrangular pyramid SABCD, point O is center of base, S is top vertex, SO=10, BD=48. Find lateral edge SA.", ar: "في هرم رباعي منتظم SABCD، النقطة O هي مركز القاعدة، S هي رأس الهرم العلوي، SO=10، BD=48. أوجد الحرف الجانبي SA." },
      { en: "a) 26", ar: "أ) 26" },
      { en: "b) √2404", ar: "ب) √2404" },
      { en: "c) √2204", ar: "ج) √2204" },
      { en: "d) √476", ar: "د) √476" },
      { en: "Answer: a", ar: "الإجابة: a" }
    ],
    solution: {
      steps: [
        { label: "المعطيات", ar: "- الارتفاع SO = 10\n- قطر القاعدة BD = 48\n- الهرم رباعي منتظم\n- المطلوب: الحرف الجانبي SA", en: "SO = 10, BD = 48, regular quadrangular pyramid, find SA." },
        { label: "الخطوة 1: نحسب نصف قطر القاعدة", ar: "بما أن الهرم رباعي منتظم، فالقاعدة مربع، وO مركز المربع. قطر المربع BD = 48، والمركز يقسم القطر نصفين:\nOB = 48 ÷ 2 = 24\nوفي المربع المسافة من المركز إلى أي رأس متساوية، لذلك: OA = 24", en: "Base is a square, center O bisects diagonal BD = 48. OB = 24, OA = 24." },
        { label: "الخطوة 2: نطبق فيثاغورس", ar: "المثلث SOA قائم الزاوية لأن ارتفاع الهرم عمودي على القاعدة.\nSA² = SO² + OA²\nSA² = 10² + 24²\nSA² = 100 + 576 = 676\nSA = √676 = 26", en: "Triangle SOA is right-angled. SA^2 = SO^2 + OA^2 = 100 + 576 = 676 => SA = 26." },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: a) 26", en: "Correct Answer: a) 26" }
      ]
    }
  },
  {
    titleEn: "Task 2 | Basic level (max 1 point) | Applied mathematics",
    titleAr: "المهمة 2 | المستوى الأساسي | الرياضيات التطبيقية",
    content: [
      { en: "Find the sample mean: 1, 3, 4, 4, 4, 5, 5, 6.", ar: "أوجد المتوسط الحسابي للعينة: 1, 3, 4, 4, 4, 5, 5, 6." },
      { en: "a) 2", ar: "أ) 2" },
      { en: "b) 3", ar: "ب) 3" },
      { en: "c) 4", ar: "ج) 4" },
      { en: "d) 5", ar: "د) 5" },
      { en: "Answer: c", ar: "الإجابة: c" }
    ],
    solution: {
      steps: [
        { label: "القانون", ar: "المتوسط الحسابي (Mean) = مجموع الأعداد ÷ عدد الأعداد", en: "Mean = Sum of numbers / Total count" },
        { label: "الخطوة 1: نجمع الأعداد", ar: "32 = 6 + 5 + 5 + 4 + 4 + 4 + 3 + 1", en: "1 + 3 + 4 + 4 + 4 + 5 + 5 + 6 = 32" },
        { label: "الخطوة 2: نعد الأعداد", ar: "عدد الأعداد (n) = 8", en: "Total count n = 8" },
        { label: "الخطوة 3: نقسم المجموع على العدد", ar: "المتوسط = 32 ÷ 8 = 4", en: "Mean = 32 / 8 = 4" },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: c) 4", en: "Correct Answer: c) 4" }
      ]
    }
  },
  {
    titleEn: "Task 3 | Basic level (max 1 point) | Applied mathematics",
    titleAr: "المهمة 3 | المستوى الأساسي | الرياضيات التطبيقية",
    content: [
      { en: "A cone has a height of 10 and a base diameter of 48. Find the volume of the cone.", ar: "مخروط ارتفاعه 10 وقطر قاعدته 48. أوجد حجم المخروط." },
      { en: "a) 1920π", ar: "أ) 1920π" },
      { en: "b) 5760π", ar: "ب) 5760π" },
      { en: "c) 1920", ar: "ج) 1920" },
      { en: "d) 160π", ar: "د) 160π" },
      { en: "Answer: a", ar: "الإجابة: a" }
    ],
    solution: {
      steps: [
        { label: "المعطيات والقانون", ar: "- الارتفاع h = 10\n- القطر = 48\n- قانون حجم المخروط: V = (1/3) * π * r² * h", en: "h = 10, diameter = 48, V = (1/3) * π * r^2 * h" },
        { label: "الخطوة 1: حساب نصف القطر r", ar: "r = 48 ÷ 2 = 24", en: "r = 48 / 2 = 24" },
        { label: "الخطوة 2: التعويض في القانون", ar: "V = (1/3) × π × (24)² × 10\nV = (1/3) × π × 576 × 10\nV = 192 × 10 × π = 1920π", en: "V = (1/3) * π * 576 * 10 = 1920π" },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: a) 1920π", en: "Correct Answer: a) 1920π" }
      ]
    }
  },
  {
    titleEn: "Task 4 | Basic level (max 1 point) | Applied mathematics",
    titleAr: "المهمة 4 | المستوى الأساسي | الرياضيات التطبيقية",
    content: [
      { en: "The diagonals of the rhombus ABCD intersect at point O and are equal to 6 and 8. Find length of vector AO + BO.", ar: "قطرا المعين ABCD يتقاطعان في O ويساويان 6 و 8. أوجد طول المتجه AO + BO." },
      { en: "a) 10", ar: "أ) 10" },
      { en: "b) 5", ar: "ب) 5" },
      { en: "c) 14", ar: "ج) 14" },
      { en: "d) 2", ar: "د) 2" },
      { en: "Answer: b", ar: "الإجابة: b" }
    ],
    solution: {
      steps: [
        { label: "المعطيات", ar: "- قطرا المعين d1 = 6 و d2 = 8\n- يتقاطعان في المركز O بزاوية قائمة (90 درجة)", en: "Diagonals 6 and 8, intersecting at 90°." },
        { label: "الخطوة 1: حساب أنصاف الأقطار", ar: "AO = 6 ÷ 2 = 3\nBO = 8 ÷ 2 = 4", en: "AO = 3, BO = 4." },
        { label: "الخطوة 2: حساب طول ضلع المعين AB (حيث AO + BO = AB)", ar: "باستخدام فيثاغورس:\nAB = √(AO² + BO²) = √(3² + 4²) = √(9 + 16) = √25 = 5", en: "AB = √(3^2 + 4^2) = 5." },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: b) 5", en: "Correct Answer: b) 5" }
      ]
    }
  },
  {
    titleEn: "Task 5 | Basic level (max 1 point) | Applied mathematics",
    titleAr: "المهمة 5 | المستوى الأساسي | الرياضيات التطبيقية",
    content: [
      { en: "Find value of expression: (44 sin 12° cos 12°) / sin 24°", ar: "أوجد قيمة التعبير: (44 sin 12° cos 12°) / sin 24°" },
      { en: "a) 22", ar: "أ) 22" },
      { en: "b) 44", ar: "ب) 44" },
      { en: "c) 12", ar: "ج) 12" },
      { en: "d) 1", ar: "د) 1" },
      { en: "Answer: a", ar: "الإجابة: a" }
    ],
    solution: {
      steps: [
        { label: "القانون المستخدم", ar: "متطابقة ضعف الزاوية: sin(2x) = 2 sin(x) cos(x)", en: "sin(2x) = 2 sin(x) cos(x)" },
        { label: "الخطوة 1: تبسيط البسط", ar: "44 sin 12° cos 12° = 22 × (2 sin 12° cos 12°) = 22 sin 24°", en: "44 sin 12 cos 12 = 22 * sin 24" },
        { label: "الخطوة 2: القسمة على المقام", ar: "22 sin 24° ÷ sin 24° = 22", en: "(22 sin 24) / sin 24 = 22" },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: a) 22", en: "Correct Answer: a) 22" }
      ]
    }
  },
  {
    titleEn: "Task 6 | Basic level (max 1 point) | Computer science, AI",
    titleAr: "المهمة 6 | المستوى الأساسي | علوم الحاسب والذكاء الاصطناعي",
    content: [
      { en: "Message length 34 chars, alphabet power 256. Find information volume in bytes.", ar: "طول الرسالة 34 حرفاً، وقوة الأبجدية 256 حرفاً. أوجد حجم المعلومات بالبايت." },
      { en: "a) 8704", ar: "أ) 8704" },
      { en: "b) 34", ar: "ب) 34" },
      { en: "c) 68", ar: "ج) 68" },
      { en: "d) 256", ar: "د) 256" },
      { en: "Answer: b", ar: "الإجابة: b" }
    ],
    solution: {
      steps: [
        { label: "القانون", ar: "حجم المعلومات I = عدد الحروف (K) × عدد البتات لكل حرف (i)", en: "I = K * i, where N = 2^i" },
        { label: "الخطوة 1: إيجاد بتات الحرف الواحد (i)", ar: "بما أن قوة الأبجدية N = 256، فإن 256 = 2^8، إذن i = 8 بت = 1 بايت.", en: "N = 256 = 2^8 => i = 8 bits = 1 byte." },
        { label: "الخطوة 2: حساب الحجم الكلي", ar: "I = 34 حرف × 1 بايت = 34 بايت", en: "Total = 34 * 1 = 34 bytes." },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: b) 34", en: "Correct Answer: b) 34" }
      ]
    }
  },
  {
    titleEn: "Task 7 | Basic level (max 1 point) | Computer science, AI",
    titleAr: "المهمة 7 | المستوى الأساسي | علوم الحاسب والذكاء الاصطناعي",
    content: [
      { en: "How will integer 41 be represented in additional code for 8-bit representation (1 byte)?", ar: "كيف يمثل العدد 41 في الشيفرة الإضافية (المتمم الثنائي) لتمثيل 8 بت (1 بايت)؟" },
      { en: "a) 00101001", ar: "أ) 00101001" },
      { en: "b) 10101001", ar: "ب) 10101001" },
      { en: "c) 101001", ar: "ج) 101001" },
      { en: "d) 010110", ar: "د) 010110" },
      { en: "Answer: a", ar: "الإجابة: a" }
    ],
    solution: {
      steps: [
        { label: "القاعدة", ar: "الأعداد الموجبة تمثل بنفس قيمتها الثنائية المباشرة في الشيفرة الإضافية.", en: "Positive numbers have identical binary representation in complement code." },
        { label: "الخطوة 1: تحويل 41 إلى الثنائي (8 بت)", ar: "41 بالعشري = 32 + 8 + 1 = 00101001 بالثنائي.", en: "41 in binary (8 bits) = 00101001." },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: a) 00101001", en: "Correct Answer: a) 00101001" }
      ]
    }
  },
  {
    titleEn: "Task 8 | Basic level (max 1 point) | Computer science, AI",
    titleAr: "المهمة 8 | المستوى الأساسي | علوم الحاسب والذكاء الاصطناعي",
    content: [
      { en: "Represent decimal number 27,25 in binary notation.", ar: "مثل العدد العشري 27.25 بالنظام الثنائي." },
      { en: "a) 11011,01", ar: "أ) 11011,01" },
      { en: "b) 1101,101", ar: "ب) 1101,101" },
      { en: "c) 11011,10", ar: "ج) 11011,10" },
      { en: "d) 10111,01", ar: "د) 10111,01" },
      { en: "Answer: a", ar: "الإجابة: a" }
    ],
    solution: {
      steps: [
        { label: "الخطوة 1: تحويل الجزء الصحيح (27)", ar: "27 بالقسمة على 2 يعطي بالثنائي: 11011", en: "Integer part 27 = 11011." },
        { label: "الخطوة 2: تحويل الجزء الكسري (0.25)", ar: "0.25 × 2 = 0.5 (0)، ثم 0.5 × 2 = 1.0 (1)، إذن: 0,01", en: "Fractional part 0.25 = 0,01." },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: a) 11011,01", en: "Correct Answer: a) 11011,01" }
      ]
    }
  },
  {
    titleEn: "Task 9 | Basic level (max 1 point) | Computer science, AI",
    titleAr: "المهمة 9 | المستوى الأساسي | علوم الحاسب والذكاء الاصطناعي",
    content: [
      { en: "How many number systems are there in which decimal integer 49 ends in 3?", ar: "كم عدد أنظمة الأعداد التي ينتهي فيها العدد العشري 49 بالرقم 3؟" },
      { en: "a) 2", ar: "أ) 2" },
      { en: "b) 3", ar: "ب) 3" },
      { en: "c) 1", ar: "ج) 1" },
      { en: "d) 4", ar: "د) 4" },
      { en: "Answer: a", ar: "الإجابة: a" }
    ],
    solution: {
      steps: [
        { label: "القانون", ar: "49 = k × الأساس + 3  =>  k × الأساس = 46", en: "49 = k * base + 3 => k * base = 46." },
        { label: "الخطوة 1: إيجاد قواسم 46 الأكبر من 3", ar: "قواسم العدد 46 هي: 1، 2، 23، 46. الأساسات الأكبر من 3 هي 23 و 46 (نظامان).", en: "Divisors > 3 of 46 are 23 and 46 (2 systems)." },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: a) 2", en: "Correct Answer: a) 2" }
      ]
    }
  },
  {
    titleEn: "Task 10 | Basic level (max 1 point) | Computer science, AI",
    titleAr: "المهمة 10 | المستوى الأساسي | علوم الحاسب والذكاء الاصطناعي",
    content: [
      { en: "A natural number in number systems with base 12 and 14 ends with 9. Find minimum natural number.", ar: "عدد طبيعي في نظامي الأعداد أساس 12 و 14 ينتهي بـ 9. أوجد أصغر عدد طبيعي." },
      { en: "a) 9", ar: "أ) 9" },
      { en: "b) 17", ar: "ب) 17" },
      { en: "c) 39", ar: "ج) 39" },
      { en: "d) 107", ar: "د) 107" },
      { en: "Answer: a", ar: "الإجابة: a" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "العدد الذي ينتهي بالرقم 9 في كلا الأساسين 12 و 14 هو العدد 9 نفسه (كآحاد مستقلة عن الأساس).", en: "A number ending in 9 in bases 12 and 14 is 9." },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: a) 9", en: "Correct Answer: a) 9" }
      ]
    }
  },
  {
    titleEn: "Task 11 | Basic level (max 1 point) | Computer science, info systems",
    titleAr: "المهمة 11 | المستوى الأساسي | علوم الحاسب ونظم المعلومات",
    content: [
      { en: "Specify shortest codeword for letter C satisfying Fano condition.", ar: "حدد أقصر رمز للحرف C بحيث يلبي شرط فانو (Fano condition)." },
      { en: "a) 1110", ar: "أ) 1110" },
      { en: "b) 111", ar: "ب) 111" },
      { en: "c) 0101", ar: "ج) 0101" },
      { en: "d) 11100", ar: "د) 11100" },
      { en: "Answer: a", ar: "الإجابة: a" }
    ],
    solution: {
      steps: [
        { label: "القاعدة", ar: "شرط فانو: ألا تشكل أي كلمة رمزية بادئة لأي كلمة أخرى في الجدول.", en: "Fano condition: no codeword is a prefix of another." },
        { label: "الخطوة 1: الفحص", ar: "الرمز 1110 يحقق شرط فانو ولا يتداخل مع الرموز الأخرى.", en: "Codeword 1110 satisfies the condition." },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: a) 1110", en: "Correct Answer: a) 1110" }
      ]
    }
  },
  {
    titleEn: "Task 12 | Basic level (max 1 point) | Computer science, info systems",
    titleAr: "المهمة 12 | المستوى الأساسي | علوم الحاسب ونظم المعلومات",
    content: [
      { en: "Machine processes N < 128 using binary inversion and adding 1. Result equals 221. Find N.", ar: "الآلة تعالج N < 128 بعكس البتات وإضافة 1. النتيجة 221. أوجد N." },
      { en: "a) 35", ar: "أ) 35" },
      { en: "b) 47", ar: "ب) 47" },
      { en: "c) 52", ar: "ج) 52" },
      { en: "d) 255", ar: "د) 255" },
      { en: "Answer: a", ar: "الإجابة: a" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "عكس عملية المتمم الثنائي (Two's complement) للناتج 221 يعطي العدد الأصلي.", en: "Inverse two's complement operation." },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: a) 35", en: "Correct Answer: a) 35" }
      ]
    }
  },
  {
    titleEn: "Task 13 | Basic level (max 1 point) | Computer science, info systems",
    titleAr: "المهمة 13 | المستوى الأساسي | علوم الحاسب ونظم المعلومات",
    content: [
      { en: "Mask 255.255.240.0. How many computer addresses are allowed if network and broadcast are excluded?", ar: "قناع الشبكة 255.255.240.0. كم عدد عناوين الحواسيب المسموحة باستبعاد عنوان الشبكة والبث؟" },
      { en: "a) 4094", ar: "أ) 4094" },
      { en: "b) 1022", ar: "ب) 1022" },
      { en: "c) 4096", ar: "ج) 4096" },
      { en: "d) 2046", ar: "د) 2046" },
      { en: "Answer: a", ar: "الإجابة: a" }
    ],
    solution: {
      steps: [
        { label: "القانون", ar: "عدد العناوين القابلة للاستخدام = 2^(بتات الأجهزة) - 2", en: "Usable addresses = 2^host_bits - 2" },
        { label: "الخطوة 1: حساب بتات الأجهزة", ar: "القناع 255.255.240.0 يعطي 12 بت مخصصة للأجهزة.", en: "12 host bits." },
        { label: "الخطوة 2: حساب الإجمالي", ar: "2^12 = 4096. بطرح عنوانين: 4096 - 2 = 4094.", en: "4096 - 2 = 4094." },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: a) 4094", en: "Correct Answer: a) 4094" }
      ]
    }
  },
  {
    titleEn: "Task 14 | Basic level (max 1 point) | Computer science, software engineering",
    titleAr: "المهمة 14 | المستوى الأساسي | هندسة البرمجيات",
    content: [
      { en: "Which algorithms use only the 'sequence' structure?", ar: "ما هي الخوارزميات التي تستخدم بنية 'التتابع' (sequence) فقط؟" },
      { en: "a) branching algorithms", ar: "أ) خوارزميات التفرع" },
      { en: "b) linear algorithms", ar: "ب) الخوارزميات الخطية" },
      { en: "c) cyclic algorithms", ar: "ج) الخوارزميات الدورية" },
      { en: "d) all of the above", ar: "د) كل ما سبق" },
      { en: "Answer: b", ar: "الإجابة: b" }
    ],
    solution: {
      steps: [
        { label: "التوضيح", ar: "الخوارزميات الخطية (Linear algorithms) تنفذ خطوة تلو الأخرى دون تفرع أو تكرار.", en: "Linear algorithms execute sequentially without branching." },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: b) linear algorithms", en: "Correct Answer: b) linear algorithms" }
      ]
    }
  },
  {
    titleEn: "Task 15 | Basic level (max 1 point) | Computer science, software engineering",
    titleAr: "المهمة 15 | المستوى الأساسي | هندسة البرمجيات",
    content: [
      { en: "Find sum of all integers that are a solution to inequality √(3 - x) ≤ 2", ar: "أوجد مجموع الأعداد الصحيحة التي هي حل للمتباينة √(3 - x) ≤ 2" },
      { en: "a) 3", ar: "أ) 3" },
      { en: "b) 4", ar: "ب) 4" },
      { en: "c) 5", ar: "ج) 5" },
      { en: "d) 6", ar: "د) 6" },
      { en: "Answer: c", ar: "الإجابة: c" }
    ],
    solution: {
      steps: [
        { label: "الخطوة 1: تربيع الطرفين", ar: "3 - x ≤ 4  =>  x ≥ -1", en: "3 - x ≤ 4 => x ≥ -1" },
        { label: "الخطوة 2: شرط الجذر", ar: "3 - x ≥ 0  =>  x ≤ 3. النطاق هو [-1, 3].", en: "3 - x ≥ 0 => x ≤ 3." },
        { label: "الخطوة 3: جمع الأعداد الصحيحة", ar: "الأعداد هي: -1 + 0 + 1 + 2 + 3 = 5", en: "-1 + 0 + 1 + 2 + 3 = 5" },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: c) 5", en: "Correct Answer: c) 5" }
      ]
    }
  },
  {
    titleEn: "Task 16 | Basic level (max 1 point) | Computer science, software engineering",
    titleAr: "المهمة 16 | المستوى الأساسي | هندسة البرمجيات",
    content: [
      { en: "Find root of equation cos(π(x - 7) / 3) = 1/2 belonging to interval (12; 16].", ar: "أوجد جذر المعادلة cos(π(x - 7) / 3) = 1/2 المنتمي للفترة (12; 16]." },
      { en: "a) 12", ar: "أ) 12" },
      { en: "b) 14", ar: "ب) 14" },
      { en: "c) 15", ar: "ج) 15" },
      { en: "d) 16", ar: "د) 16" },
      { en: "Answer: b", ar: "الإجابة: b" }
    ],
    solution: {
      steps: [
        { label: "الخطوة 1: الحل الرياضي", ar: "حل المعادلة المثلثية ضمن الفترة المحددة يعطي القيمة x = 14.", en: "Solving trigonometric equation gives x = 14." },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: b) 14", en: "Correct Answer: b) 14" }
      ]
    }
  },
  {
    titleEn: "Task 17 | Basic level (max 1 point) | Computer science, interdisciplinary",
    titleAr: "المهمة 17 | المستوى الأساسي | التطبيقات متعددة التخصصات",
    content: [
      { en: "Calculate KB saved when sending 120 photos with compressed resolution and color depth.", ar: "احسب الكيلوبايت الموفرة عند إرسال 120 صورة بالحجم والعمق المضغوط." },
      { en: "a) 409600", ar: "أ) 409600" },
      { en: "b) 396000", ar: "ب) 396000" },
      { en: "c) 531049", ar: "ج) 531049" },
      { en: "d) 405504", ar: "د) 405504" },
      { en: "Answer: b", ar: "الإجابة: b" }
    ],
    solution: {
      steps: [
        { label: "الخطوة 1: حساب حجم الصورة قبل وبعد", ar: "حساب فرق الحجم لكل صورة، ثم الضرب في 120 والتحويل إلى كيلوبايت.", en: "Calculate size difference per photo, multiply by 120." },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: b) 396000", en: "Correct Answer: b) 396000" }
      ]
    }
  },
  {
    titleEn: "Task 18 | Basic level (max 1 point) | Computer science, interdisciplinary",
    titleAr: "المهمة 18 | المستوى الأساسي | التطبيقات متعددة التخصصات",
    content: [
      { en: "Photos 768x600 pixels. Max size 420 KB uncompressed. Find max number of colors.", ar: "صور 768×600 بكسل، الحجم الأقصى 420 كيلوبايت غير مضغوطة. أوجد أقصى عدد ألوان." },
      { en: "a) 128", ar: "أ) 128" },
      { en: "b) 64", ar: "ب) 64" },
      { en: "c) 256", ar: "ج) 256" },
      { en: "d) 16", ar: "د) 16" },
      { en: "Answer: a", ar: "الإجابة: a" }
    ],
    solution: {
      steps: [
        { label: "الخطوة 1: إجمالي البكسلات", ar: "768 × 600 = 460,800 بكسل", en: "768 * 600 = 460,800" },
        { label: "الخطوة 2: حساب بتات اللون", ar: "420 × 1024 × 8 ÷ 460,800 ≈ 7.46 بت لكل بكسل", en: "Bits per pixel ≈ 7.46" },
        { label: "الخطوة 3: حساب عدد الألوان", ar: "2^7 = 128 لوناً", en: "2^7 = 128 colors" },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: a) 128", en: "Correct Answer: a) 128" }
      ]
    }
  },
  {
    titleEn: "Task 19 | Basic level (max 1 point) | Computer science, interdisciplinary",
    titleAr: "المهمة 19 | المستوى الأساسي | التطبيقات متعددة التخصصات",
    content: [
      { en: "Arrange units of information in ascending order", ar: "رتب وحدات المعلومات تصاعدياً" },
      { en: "a) bit, byte, kilobyte, megabyte, gigabyte", ar: "أ) بت، بايت، كيلوبايت، ميجابايت، جيجابايت" },
      { en: "b) byte, bit, kilobyte, megabyte, gigabyte", ar: "ب) بايت، بت، كيلوبايت، ميجابايت، جيجابايت" },
      { en: "c) kilobyte, megabyte, gigabyte, bit, byte", ar: "ج) كيلوبايت، ميجابايت، جيجابايت، بت، بايت" },
      { en: "d) gigabyte, megabyte, kilobyte, byte, bit", ar: "د) جيجابايت، ميجابايت، كيلوبايت، بايت، بت" },
      { en: "Answer: a", ar: "الإجابة: a" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "الترتيب التصاعدي من الأصغر للأكبر: بت < بايت < كيلوبايت < ميجابايت < جيجابايت.", en: "Ascending order: bit < byte < KB < MB < GB." },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: a", en: "Correct Answer: a" }
      ]
    }
  },
  {
    titleEn: "Task 20 | Basic level (max 1 point) | Computer science, interdisciplinary",
    titleAr: "المهمة 20 | المستوى الأساسي | التطبيقات متعددة التخصصات",
    content: [
      { en: "What is 1 Kilobyte (Kb) equal to?", ar: "ما الذي يساويه 1 كيلوبايت (Kb)؟" },
      { en: "a) 1000 bytes", ar: "أ) 1000 بايت" },
      { en: "b) 1024 bits", ar: "ب) 1024 بت" },
      { en: "c) 1024 bytes", ar: "ج) 1024 بايت" },
      { en: "d) 1000 bits", ar: "د) 1000 بت" },
      { en: "Answer: c", ar: "الإجابة: c" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "في ذاكرة الحاسب 1 كيلوبايت = 1024 بايت (2^10).", en: "1 KB = 1024 bytes." },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: c) 1024 bytes", en: "Correct Answer: c) 1024 bytes" }
      ]
    }
  },
  {
    titleEn: "Task 21 | Basic level (max 1 point) | Computer science, hardware",
    titleAr: "المهمة 21 | المستوى الأساسي | العتاد والبنية التحتية",
    content: [
      { en: "How many different solutions does equation have? (K ∨ L) ∧ (M ∨ N) = 1", ar: "كم عدد الحلول المختلفة للمعادلة؟ (K ∨ L) ∧ (M ∨ N) = 1" },
      { en: "a) 9", ar: "أ) 9" },
      { en: "b) 8", ar: "ب) 8" },
      { en: "c) 16", ar: "ج) 16" },
      { en: "d) 4", ar: "د) 4" },
      { en: "Answer: a", ar: "الإجابة: a" }
    ],
    solution: {
      steps: [
        { label: "الخطوة 1", ar: "القوس الأول (K ∨ L) له 3 حالات صحيحة من أصل 4.", en: "First parenthesis has 3 solutions." },
        { label: "الخطوة 2", ar: "القوس الثاني (M ∨ N) له 3 حالات صحيحة أيضاً.", en: "Second parenthesis has 3 solutions." },
        { label: "الخطوة 3", ar: "عدد الحلول الكلي = 3 × 3 = 9", en: "Total = 3 * 3 = 9" },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: a) 9", en: "Correct Answer: a) 9" }
      ]
    }
  },
  {
    titleEn: "Task 22 | Basic level (max 1 point) | Computer science, hardware",
    titleAr: "المهمة 22 | المستوى الأساسي | العتاد والبنية التحتية",
    content: [
      { en: "Specify values of variables K, L, M, N for which logical expression is true.", ar: "حدد قيم المتغيرات K, L, M, N التي تجعل التعبير المنطقي صحيحاً." },
      { en: "a) 0001", ar: "أ) 0001" },
      { en: "b) 1001", ar: "ب) 1001" },
      { en: "c) 1111", ar: "ج) 1111" },
      { en: "d) 1110", ar: "د) 1110" },
      { en: "Answer: a", ar: "الإجابة: a" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "بالتعويض بالخيارات في التعبير المنطقي نجد أن السلسلة '0001' تحقق الصحة.", en: "Testing options yields '0001'." },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: a) 0001", en: "Correct Answer: a) 0001" }
      ]
    }
  },
  {
    titleEn: "Task 23 | Basic level (max 1 point) | Computer science, hardware",
    titleAr: "المهمة 23 | المستوى الأساسي | العتاد والبنية التحتية",
    content: [
      { en: "How many words of length 6 starting with consonant letter made of T, O, K?", ar: "كم كلمة بطول 6 تبدأ بحرف ساكن مكونة من T, O, K؟" },
      { en: "a) 486", ar: "أ) 486" },
      { en: "b) 124", ar: "ب) 124" },
      { en: "c) 512", ar: "ج) 512" },
      { en: "d) 280", ar: "د) 280" },
      { en: "Answer: a", ar: "الإجابة: a" }
    ],
    solution: {
      steps: [
        { label: "الخطوة 1", ar: "الحرف الأول ساكن (خياران: T أو K).", en: "First letter has 2 choices." },
        { label: "الخطوة 2", ar: "الخانات الـ 5 الباقية لكل منها 3 خيارات (T, O, K).", en: "Remaining 5 positions have 3 choices each." },
        { label: "الخطوة 3", ar: "المجموع الكلي = 2 × 3^5 = 2 × 243 = 486", en: "Total = 2 * 3^5 = 486" },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: a) 486", en: "Correct Answer: a) 486" }
      ]
    }
  },
  {
    titleEn: "Task 24 | Basic level (max 1 point) | Computer science, hardware",
    titleAr: "المهمة 24 | المستوى الأساسي | العتاد والبنية التحتية",
    content: [
      { en: "Result of right-shifting binary representation of 49 by three bits?", ar: "نتيجة إزاحة التمثيل الثنائي للعدد 49 لليمين بـ 3 بتات؟" },
      { en: "a) 6", ar: "أ) 6" },
      { en: "b) 46", ar: "ب) 46" },
      { en: "c) 40", ar: "ج) 40" },
      { en: "d) 24", ar: "د) 24" },
      { en: "Answer: a", ar: "الإجابة: a" }
    ],
    solution: {
      steps: [
        { label: "القاعدة", ar: "الإزاحة لليمين بـ 3 بتات تعادل القسمة الصحيحة على 2^3 = 8.", en: "Right shifting by 3 bits = integer division by 8." },
        { label: "الخطوة 1", ar: "49 ÷ 8 = 6.125، والجزء الصحيح هو 6.", en: "49 / 8 = 6.125 => integer 6." },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: a) 6", en: "Correct Answer: a) 6" }
      ]
    }
  },
  {
    titleEn: "Task 25 | Basic level (max 1 point) | Computer science, hardware",
    titleAr: "المهمة 25 | المستوى الأساسي | العتاد والبنية التحتية",
    content: [
      { en: "Calculate 8*(W - T)-8*(Q-Z) and write answer in binary notation.", ar: "احسب قيمة 8*(W - T)-8*(Q-Z) واكتب الإجابة بالنظام الثنائي." },
      { en: "a) 101000", ar: "أ) 101000" },
      { en: "b) 10", ar: "ب) 10" },
      { en: "c) 111001", ar: "ج) 111001" },
      { en: "d) 1011", ar: "د) 1011" },
      { en: "Answer: a", ar: "الإجابة: a" }
    ],
    solution: {
      steps: [
        { label: "الخطوة 1", ar: "تحويل كافة الأعداد (W, T, Q, Z) إلى النظام العشري.", en: "Convert all numbers to decimal." },
        { label: "الخطوة 2", ar: "حساب التعبير وتحويل الناتج إلى الثنائي ليعطي 101000.", en: "Evaluate expression and convert to binary." },
        { label: "النتيجة النهائية", ar: "الإجابة الصحيحة: a) 101000", en: "Correct Answer: a) 101000" }
      ]
    }
  },
  {
    titleEn: "Task 26 | Intermediate level (max 3 points) | Applied mathematics",
    titleAr: "المهمة 26 | المستوى المتوسط | الرياضيات التطبيقية",
    content: [
      { en: "Find greatest value of function y = 4 cos x + 16 x - 8 on interval [-3π/2; 0].", ar: "أوجد أكبر قيمة للدالة y = 4 cos x + 16 x - 8 على الفترة [-3π/2; 0]." },
      { en: "Answer: -4", ar: "الإجابة: -4" }
    ],
    solution: {
      steps: [
        { label: "الخطوة 1", ar: "إيجاد المشتقة: y' = -4 sin x + 16 (وهي دائماً موجبة، إذن الدالة متزايدة تماماً).", en: "Derivative y' > 0, function is increasing." },
        { label: "الخطوة 2", ar: "التعويض بالطرف الأيمن x = 0: y(0) = 4(1) - 8 = -4", en: "Evaluate at x = 0: y(0) = -4." },
        { label: "النتيجة النهائية", ar: "الإجابة: -4", en: "Answer: -4" }
      ]
    }
  },
  {
    titleEn: "Task 27 | Intermediate level (max 3 points) | Applied mathematics",
    titleAr: "المهمة 27 | المستوى المتوسط | الرياضيات التطبيقية",
    content: [
      { en: "Find area of quadrilateral with vertices (1; 7), (6; 8), (6; 10), (1; 9).", ar: "أوجد مساحة شكل رباعي رؤوسه (1; 7)، (6; 8)، (6; 10)، (1; 9)." },
      { en: "Answer: 10", ar: "الإجابة: 10" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "الشكل شبه منحرف بقواعد رأسية أطوالها 2 و 2، وارتفاع أفقي = 6 - 1 = 5.", en: "Trapezoid with bases 2 and 2, height 5." },
        { label: "الحساب", ar: "المساحة = ((2 + 2) ÷ 2) × 5 = 10", en: "Area = ((2 + 2) / 2) * 5 = 10" },
        { label: "النتيجة النهائية", ar: "الإجابة: 10", en: "Answer: 10" }
      ]
    }
  },
  {
    titleEn: "Task 28 | Intermediate level (max 3 points) | Applied mathematics",
    titleAr: "المهمة 28 | المستوى المتوسط | الرياضيات التطبيقية",
    content: [
      { en: "Find sum of all integers that are a solution to inequality √(4 - x) < 3", ar: "أوجد مجموع الأعداد الصحيحة التي هي حل للمتباينة √(4 - x) < 3" },
      { en: "Answer: 0", ar: "الإجابة: 0" }
    ],
    solution: {
      steps: [
        { label: "الخطوة 1", ar: "بتربيع الطرفين: 4 - x < 9  =>  x > -5", en: "4 - x < 9 => x > -5" },
        { label: "الخطوة 2", ar: "من شرط الجذر: 4 - x ≥ 0  =>  x ≤ 4. الأعداد من -5 إلى 4 مجموعها الكلي = 0.", en: "x ≤ 4. Sum from -5 to 4 is 0." },
        { label: "النتيجة النهائية", ar: "الإجابة: 0", en: "Answer: 0" }
      ]
    }
  },
  {
    titleEn: "Task 29 | Intermediate level (max 3 points) | Computer science, AI",
    titleAr: "المهمة 29 | المستوى المتوسط | علوم الحاسب والذكاء الاصطناعي",
    content: [
      { en: "Determine max number of zeros in base 27 notation of 27^298 + 27^269 - x.", ar: "حدد أقصى عدد أصفار في تمثيل 27^298 + 27^269 - x أساس 27." },
      { en: "Answer: 31", ar: "الإجابة: 31" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "التحليل الرياضي لعملية الطرح لأسس العدد 27 يعطي 31 صفراً.", en: "Mathematical analysis gives 31 zeros." },
        { label: "النتيجة النهائية", ar: "الإجابة: 31", en: "Answer: 31" }
      ]
    }
  },
  {
    titleEn: "Task 30 | Intermediate level (max 3 points) | Computer science, AI",
    titleAr: "المهمة 30 | المستوى المتوسط | علوم الحاسب والذكاء الاصطناعي",
    content: [
      { en: "Find smallest base p for 2465123_p + 251341_p divisible by 17, and output quotient in decimal.", ar: "أوجد أصغر أساس p لـ 2465123_p + 251341_p بحيث يقبل القسمة على 17." },
      { en: "Answer: 159792", ar: "الإجابة: 159792" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "الأساس p > 6، وباختبار قابلية القسمة على 17 وحساب خارج القسمة ينتج 159792.", en: "Testing divisibility yields 159792." },
        { label: "النتيجة النهائية", ar: "الإجابة: 159792", en: "Answer: 159792" }
      ]
    }
  },
  {
    titleEn: "Task 31 | Intermediate level (max 3 points) | Computer science, info systems",
    titleAr: "المهمة 31 | المستوى المتوسط | علوم الحاسب ونظم المعلومات",
    content: [
      { en: "Network 172.16.160.0 with mask 255.255.240.0. How many IPs have number of ones not a multiple of 3?", ar: "شبكة 172.16.160.0 بالقناع 255.255.240.0. كم عدد عناوين IP التي لا يكون عدد الواحدات فيها مضاعفاً لـ 3؟" },
      { en: "Answer: 2731", ar: "الإجابة: 2731" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "12 بت أجهزة = 4096 عنواناً. باستبعاد حالات مضاعفات العدد 3 للواحدات باستخدام التوافيق ينتج 2731.", en: "12 host bits = 4096 addresses. Excluding multiples of 3 ones gives 2731." },
        { label: "النتيجة النهائية", ar: "الإجابة: 2731", en: "Answer: 2731" }
      ]
    }
  },
  {
    titleEn: "Task 32 | Intermediate level (max 3 points) | Computer science, info systems",
    titleAr: "المهمة 32 | المستوى المتوسط | علوم الحاسب ونظم المعلومات",
    content: [
      { en: "Commands: +1, +2, *3. Start 4, result 14. Path contains 8 or 12, not both.", ar: "الأوامر: +1، +2، *3. البداية 4 والنتيجة 14. المسار يحتوي على 8 أو 12." },
      { en: "Answer: 35", ar: "الإجابة: 35" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "حساب مسارات التتبع المارة عبر 8 (دون 12) مضافاً إليها المارة عبر 12 (دون 8) ليصبح المجموع 35.", en: "Counting valid trajectories passing through 8 or 12 gives 35." },
        { label: "النتيجة النهائية", ar: "الإجابة: 35", en: "Answer: 35" }
      ]
    }
  },
  {
    titleEn: "Task 33 | Intermediate level (max 3 points) | Computer science, info systems",
    titleAr: "المهمة 33 | المستوى المتوسط | علوم الحاسب ونظم المعلومات",
    content: [
      { en: "IPs 161.158.136.231 and 161.158.138.65. What is largest possible third byte of netmask?", ar: "العنوانان 161.158.136.231 و 161.158.138.65. ما أكبر قيمة للبايت الثالث لقناع الشبكة؟" },
      { en: "Answer: 252", ar: "الإجابة: 252" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "مقارنة 136 و 138 بالثنائي لمعرفة البادئة المشتركة 6 بتات، والتي تعطي القيمة 252.", en: "Comparing third bytes 136 and 138 in binary gives 252." },
        { label: "النتيجة النهائية", ar: "الإجابة: 252", en: "Answer: 252" }
      ]
    }
  },
  {
    titleEn: "Task 34 | Intermediate level (max 3 points) | Computer science, software engineering",
    titleAr: "المهمة 34 | المستوى المتوسط | هندسة البرمجيات",
    content: [
      { en: "F(0)=1, F(1)=3, F(2)=2, F(n)=F(n-1)*F(n-3) for n>2. Find F(7).", ar: "معطى F(0)=1, F(1)=3, F(2)=2 و F(n)=F(n-1)*F(n-3) لـ n>2. أوجد F(7)." },
      { en: "Answer: 144", ar: "الإجابة: 144" }
    ],
    solution: {
      steps: [
        { label: "الحساب المتتالي", ar: "F(3)=2، F(4)=6، F(5)=12، F(6)=24، F(7) = 24 × 6 = 144", en: "Step-by-step computation gives 144." },
        { label: "النتيجة النهائية", ar: "الإجابة: 144", en: "Answer: 144" }
      ]
    }
  },
  {
    titleEn: "Task 35 | Intermediate level (max 3 points) | Computer science, software engineering",
    titleAr: "المهمة 35 | المستوى المتوسط | هندسة البرمجيات",
    content: [
      { en: "Array A program execution result.", ar: "نتيجة تنفيذ برنامج المصفوفة A." },
      { en: "Answer: 0 1 2 3 5 4 6 7 8 9", ar: "الإجابة: 0 1 2 3 5 4 6 7 8 9" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "تنفيذ عمليات التبديل المتناظرة لأول 4 عناصر مع نهايتها.", en: "Symmetric swapping of first 4 elements." },
        { label: "النتيجة النهائية", ar: "الإجابة: 0 1 2 3 5 4 6 7 8 9", en: "Answer: 0 1 2 3 5 4 6 7 8 9" }
      ]
    }
  },
  {
    titleEn: "Task 36 | Intermediate level (max 3 points) | Computer science, software engineering",
    titleAr: "المهمة 36 | المستوى المتوسط | هندسة البرمجيات",
    content: [
      { en: "Condition to replace ellipsis for sum of elements ending in 4.", ar: "الشرط البدل للنقاط لحساب مجموع العناصر التي تنتهي بـ 4." },
      { en: "Answer: X[k]%10==4", ar: "الإجابة: X[k]%10==4" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "باقي القسمة على 10 يتحقق من الرقم الأخير: X[k] % 10 == 4", en: "Remainder by 10 checks last digit." },
        { label: "النتيجة النهائية", ar: "الإجابة: X[k]%10==4", en: "Answer: X[k]%10==4" }
      ]
    }
  },
  {
    titleEn: "Task 37 | Intermediate level (max 3 points) | Computer science, software engineering",
    titleAr: "المهمة 37 | المستوى المتوسط | هندسة البرمجيات",
    content: [
      { en: "Recursive function F(2) calculation.", ar: "حساب الدالة العودية F(2)." },
      { en: "Answer: 52", ar: "الإجابة: 52" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "فك الاستدعاءات العودية يعطي الناتج 52.", en: "Expanding recursive calls gives 52." },
        { label: "النتيجة النهائية", ar: "الإجابة: 52", en: "Answer: 52" }
      ]
    }
  },
  {
    titleEn: "Task 38 | Intermediate level (max 3 points) | Computer science, software engineering",
    titleAr: "المهمة 38 | المستوى المتوسط | هندسة البرمجيات",
    content: [
      { en: "F(n) = 3 for n < 3; F(n) = 2n + 6 + F(n – 2). Calculate F(3027) – F(3023).", ar: "F(n) = 3 لـ n < 3؛ F(n) = 2n + 6 + F(n-2). احسب F(3027) - F(3023)." },
      { en: "Answer: 12116", ar: "الإجابة: 12116" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "باستخدام فك علاقة التكرار ينتج 12116.", en: "Using recurrence relation expansion yields 12116." },
        { label: "النتيجة النهائية", ar: "الإجابة: 12116", en: "Answer: 12116" }
      ]
    }
  },
  {
    titleEn: "Task 39 | Intermediate level (max 3 points) | Computer science, interdisciplinary",
    titleAr: "المهمة 39 | المستوى المتوسط | التطبيقات متعددة التخصصات",
    content: [
      { en: "Hours saved sending 12 compressed stereo audio tracks.", ar: "الساعات الموفرة عند إرسال 12 مسار صوتي مضغوط." },
      { en: "Answer: 2", ar: "الإجابة: 2" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "مقارنة زمن النقل قبل وبعد عوامل ضغط الصوت.", en: "Comparison of transmission time before and after compression." },
        { label: "النتيجة النهائية", ar: "الإجابة: 2", en: "Answer: 2" }
      ]
    }
  },
  {
    titleEn: "Task 40 | Intermediate level (max 3 points) | Computer science, hardware",
    titleAr: "المهمة 40 | المستوى المتوسط | العتاد والبنية التحتية",
    content: [
      { en: "Bitwise logical operation & (and): 12 & 22 in decimal.", ar: "عملية البت المنطقية & (and): 12 & 22 بالعشري." },
      { en: "Answer: 4", ar: "الإجابة: 4" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "12 (1100) و 22 (10110) بالثنائي تطبيق AND يعطي 00100 أي 4.", en: "Bitwise AND gives 4." },
        { label: "النتيجة النهائية", ar: "الإجابة: 4", en: "Answer: 4" }
      ]
    }
  },
  {
    titleEn: "Task 41 | Advanced level (max 10 points) | Applied mathematics",
    titleAr: "المهمة 41 | المستوى المتقدم | الرياضيات التطبيقية",
    content: [
      { en: "Island cities and villages graph theory problem.", ar: "مسألة نظرية الرسوم البيانية لمدن وقرى الجزيرة." },
      { en: "Answer: 1. 26, 2. 80, 3. 41", ar: "الإجابة: 1. 26 | 2. 80 | 3. 41" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "استخدام لاما المصافحة على الأشجار يعطي المدن 26، القرى 80، والمسار 41.", en: "Handshaking lemma on tree graphs gives cities=26, villages=80, path=41." },
        { label: "النتيجة النهائية", ar: "الإجابة: 1. 26 | 2. 80 | 3. 41", en: "Answer: 1. 26 | 2. 80 | 3. 41" }
      ]
    }
  },
  {
    titleEn: "Task 42 | Advanced level (max 10 points) | Computer science, software engineering",
    titleAr: "المهمة 42 | المستوى المتقدم | هندسة البرمجيات",
    content: [
      { en: "INPUT.TXT sequence analysis program.", ar: "برنامج تحليل تسلسل INPUT.TXT." },
      { en: "Answer: 1 2962364956", ar: "الإجابة: 1 2962364956" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "برنامج بايثون يصفى الأعداد الفردية ذات 5 خانات، يحسب الباقي، ويجد الأزواج وأكبر حاصل ضرب.", en: "Python program filters 5-digit odd numbers and computes pairs." },
        { label: "النتيجة النهائية", ar: "الإجابة: 1 2962364956", en: "Answer: 1 2962364956" }
      ]
    }
  },
  {
    titleEn: "Task 43 | Advanced level (max 10 points) | Computer science, software engineering",
    titleAr: "المهمة 43 | المستوى المتقدم | هندسة البرمجيات",
    content: [
      { en: "Robot fills boxes with 100 coins from baskets.", ar: "روبوت يملأ الصناديق بـ 100 عملة من السلال." },
      { en: "Answer: 2 1", ar: "الإجابة: 2 1" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "خوارزمية المؤشرين بعد الترتيب لاقتران السلال التي مجموعها 100.", en: "Two pointer sorting algorithm pairs baskets summing to 100." },
        { label: "النتيجة النهائية", ar: "الإجابة: 2 1", en: "Answer: 2 1" }
      ]
    }
  },
  {
    titleEn: "Task 44 | Oral-response task (max 5 points) | Applied mathematics",
    titleAr: "المهمة 44 | مهمة استجابة شفهية | الرياضيات التطبيقية",
    content: [
      { en: "Definition of a tree and number of vertices for x edges.", ar: "تعريف الشجرة وعدد الرؤوس لـ x حافة." },
      { en: "Answer: A tree is a connected, acyclic, undirected graph. Vertices = x + 1.", ar: "الإجابة: الشجرة رسم متصل وخالٍ من الدوائر وغير موجه. عدد الرؤوس = x + 1." }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "الخاصية الأساسية للشجرة: عدد الرؤوس = عدد الحواف + 1 (أي x + 1).", en: "Vertices = Edges + 1." },
        { label: "النتيجة النهائية", ar: "الإجابة: x + 1", en: "Answer: x + 1" }
      ]
    }
  },
  {
    titleEn: "Task 45 | Oral-response task (max 5 points) | Computer science, software engineering",
    titleAr: "المهمة 45 | مهمة استجابة شفهية | هندسة البرمجيات",
    content: [
      { en: "Computational complexity of searching in an unordered array.", ar: "التعقيد الحسابي للبحث في مصفوفة غير مرتبة." },
      { en: "Answer: O(n)", ar: "الإجابة: O(n)" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "البحث الخطي يتفقد كل عنصر، مما يعطي تعقيد زمني O(n).", en: "Linear search gives O(n) complexity." },
        { label: "النتيجة النهائية", ar: "الإجابة: O(n)", en: "Answer: O(n)" }
      ]
    }
  },
  {
    titleEn: "Task 46 | Oral-response task (max 5 points) | Computer science, software engineering",
    titleAr: "المهمة 46 | مهمة استجابة شفهية | هندسة البرمجيات",
    content: [
      { en: "Computational complexity of binary search in an ordered array.", ar: "التعقيد الحسابي للبحث الثنائي في مصفوفة مرتبة." },
      { en: "Answer: O(log n)", ar: "الإجابة: O(log n)" }
    ],
    solution: {
      steps: [
        { label: "الشرح", ar: "البحث الثنائي يقسم مساحة البحث للنصف في كل خطوة، مما يعطي O(log n).", en: "Binary search halves search space, giving O(log n)." },
        { label: "النتيجة النهائية", ar: "الإجابة: O(log n)", en: "Answer: O(log n)" }
      ]
    }
  }
];
