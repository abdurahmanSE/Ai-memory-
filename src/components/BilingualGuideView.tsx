import { useState } from 'react';
import { BookOpen, Search, Download, Printer, CheckCircle2 } from 'lucide-react';
import { BILINGUAL_EXAM_SECTIONS } from '../data/bilingualExamContent';

export function BilingualGuideView() {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredSections = BILINGUAL_EXAM_SECTIONS.filter(
    (sec) =>
      sec.titleEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sec.titleAr.includes(searchTerm) ||
      sec.content.some(
        (c) =>
          c.en.toLowerCase().includes(searchTerm.toLowerCase()) ||
          c.ar.includes(searchTerm)
      ) ||
      (sec.solution && sec.solution.steps.some(st => st.ar.includes(searchTerm) || st.en.toLowerCase().includes(searchTerm.toLowerCase())))
  );

  function handleDownloadHtml() {
    let htmlContent = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<title>Open Doors Bilingual Study Guide - Step by Step</title>
<style>
  body { font-family: Arial, sans-serif; padding: 30px; line-height: 1.6; background: #f9fafb; color: #111827; }
  .header { border-bottom: 3px solid #2563eb; padding-bottom: 15px; margin-bottom: 30px; text-align: center; }
  .section { background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 20px; margin-bottom: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
  .sec-title-en { font-size: 16px; font-weight: bold; color: #1f2937; direction: ltr; text-align: left; }
  .sec-title-ar { font-size: 15px; font-weight: bold; color: #2563eb; margin-bottom: 10px; }
  .line-box { background: #f3f4f6; border-radius: 8px; padding: 10px 14px; margin-bottom: 8px; }
  .line-en { font-family: monospace; font-size: 13px; color: #374151; direction: ltr; text-align: left; margin-bottom: 4px; }
  .line-ar { font-size: 13px; font-weight: bold; color: #1d4ed8; }
  .solution-box { background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; padding: 12px 14px; margin-top: 12px; }
  .solution-title { font-weight: bold; color: #047857; margin-bottom: 8px; font-size: 14px; border-bottom: 1px dashed #6ee7b7; padding-bottom: 4px; }
  .step-box { margin-bottom: 8px; }
  .step-label { font-size: 12px; font-weight: bold; color: #065f46; background: #d1fae5; display: inline-block; padding: 2px 8px; border-radius: 4px; margin-bottom: 2px; }
  .step-ar { font-size: 13px; color: #065f46; font-weight: bold; }
  .step-en { font-size: 11px; color: #047857; direction: ltr; text-align: left; font-family: monospace; }
</style>
</head>
<body>
<div class="header">
  <h1>Demo Version of the Second-Round Tasks - Open Doors Russian Scholarship</h1>
  <h2>نسخة تجريبية لمهام الجولة الثانية - منحة الباب المفتوح الروسية (مع خطوات الحل المفصلة)</h2>
</div>
`;

    BILINGUAL_EXAM_SECTIONS.forEach((sec) => {
      htmlContent += `<div class="section">
  <div class="sec-title-en">${sec.titleEn}</div>
  <div class="sec-title-ar">${sec.titleAr}</div>\n`;
      sec.content.forEach((item) => {
        htmlContent += `  <div class="line-box">
    <div class="line-en">${item.en}</div>
    <div class="line-ar">${item.ar}</div>
  </div>\n`;
      });
      if (sec.solution) {
        htmlContent += `  <div class="solution-box">
    <div class="solution-title">طريقة الحل خطوة بخطوة / Step-by-Step Solution:</div>\n`;
        sec.solution.steps.forEach((st) => {
          htmlContent += `    <div class="step-box">
      <span class="step-label">${st.label}</span>
      <div class="step-ar">${st.ar}</div>
      <div class="step-en">${st.en}</div>
    </div>\n`;
        });
        htmlContent += `  </div>\n`;
      }
      htmlContent += `</div>\n`;
    });

    htmlContent += `</body></html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Open_Doors_Step_By_Step_Solutions.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handlePrintPdf() {
    window.print();
  }

  return (
    <div className="space-y-4 print:space-y-2">
      {/* Header Banner - Hidden on print */}
      <div className="bg-gradient-to-l from-indigo-700 via-blue-600 to-teal-600 text-white p-6 rounded-2xl shadow-lg space-y-3 print:hidden">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/20 rounded-xl">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black">الدليل الثنائي (خطوات الحل مرتبة)</h2>
              <p className="text-xs sm:text-sm text-white/90">
                (القانون، الخطوة 1، الخطوة 2، النتيجة النهائية) تحت كل سؤال مباشرة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white text-blue-900 hover:bg-blue-50 text-xs sm:text-sm font-bold rounded-xl shadow-md transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>تنزيل الملف (Download)</span>
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-800 text-white hover:bg-blue-900 text-xs sm:text-sm font-bold rounded-xl shadow-md transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة / PDF</span>
            </button>
          </div>
        </div>

        {/* Search input */}
        <div className="relative pt-1">
          <span className="absolute inset-y-0 right-0 flex items-center pr-3.5 pointer-events-none text-white/70">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ابحث في الأسئلة أو خطوات الحل (القانون، الخطوة 1...)"
            className="w-full pr-10 pl-4 py-2.5 bg-black/20 backdrop-blur-md border border-white/25 rounded-xl text-xs sm:text-sm text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white/50"
          />
        </div>
      </div>

      {/* Document Container */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10 shadow-sm space-y-8 print:p-0 print:border-none print:shadow-none print:bg-white print:text-black">
        {/* Open Doors Official Header Style */}
        <div className="border-b-2 border-blue-600 pb-4 space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-blue-600 text-blue-600 text-xs font-bold">
            <span>Demo Version of the Second-Round Tasks</span>
            <span>|</span>
            <span>نسخة تجريبية لمهام الجولة الثانية (مع شرح الحل خطوة بخطوة)</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white print:text-black" dir="ltr">
            Computer and Data Science: Second-Round Sample Tasks for the Open Doors Bachelor's Track
          </h1>
          <h2 className="text-sm sm:text-base font-bold text-blue-700 dark:text-blue-400 print:text-blue-800">
            علوم الحاسب وعلم البيانات: مهام نموذجية للجولة الثانية لمسار البكالوريوس لمنحة الباب المفتوح
          </h2>
        </div>

        {/* Sections List */}
        <div className="space-y-6">
          {filteredSections.map((sec, idx) => (
            <div
              key={idx}
              className="space-y-3 border-b border-slate-100 dark:border-slate-800 pb-6 print:border-slate-300"
            >
              {/* Section Header */}
              <div className="space-y-1 bg-blue-50 dark:bg-blue-950/40 p-3 rounded-xl border border-blue-200 dark:border-blue-900 print:bg-slate-100 print:border-slate-300">
                <p className="text-sm sm:text-base font-mono text-slate-800 dark:text-slate-200 print:text-black font-semibold" dir="ltr">
                  {sec.titleEn}
                </p>
                <p className="text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 print:text-blue-800" dir="rtl">
                  {sec.titleAr}
                </p>
              </div>

              {/* Lines (English ABOVE, Arabic BELOW) */}
              <div className="space-y-3 pr-2">
                {sec.content.map((item, itemIdx) => (
                  <div
                    key={itemIdx}
                    className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 space-y-1.5 print:bg-white print:border-slate-200"
                  >
                    <p className="text-xs sm:text-sm font-mono text-slate-800 dark:text-slate-200 print:text-black leading-relaxed" dir="ltr">
                      {item.en}
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-blue-700 dark:text-blue-300 print:text-blue-900 leading-relaxed" dir="rtl">
                      {item.ar}
                    </p>
                  </div>
                ))}
              </div>

              {/* Solution Box co-located right after answers with step-by-step layout */}
              {sec.solution && (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 space-y-3 print:bg-slate-50 print:border-emerald-300">
                  <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 text-xs font-bold border-b border-emerald-200 dark:border-emerald-800 pb-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>طريقة الحل خطوة بخطوة / Step-by-Step Solution:</span>
                  </div>
                  
                  <div className="space-y-2.5">
                    {sec.solution.steps.map((st, sIdx) => (
                      <div key={sIdx} className="bg-white dark:bg-slate-900/80 p-3 rounded-lg border border-emerald-200 dark:border-emerald-900/60 space-y-1">
                        <span className="inline-block px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
                          {st.label}
                        </span>
                        <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 leading-relaxed" dir="rtl">
                          {st.ar}
                        </p>
                        <p className="text-[11px] font-mono text-slate-600 dark:text-slate-400 leading-relaxed" dir="ltr">
                          {st.en}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
