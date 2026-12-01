import { ShieldAlert, AlertTriangle, Eye, Clock, FileText, CheckCircle2 } from 'lucide-react';

export function ExamRulesView() {
  const rules = [
    {
      icon: <Eye className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
      title: 'إبقاء الوجه داخل إطار الكاميرا طوال الوقت',
      desc: 'نظام المراقبة الذكي (Proctoring AI) والمراقب البشري يراقبان حركة عينك ووجهك. ممنوع التفات رأسك مطولاً خارج الشاشة.'
    },
    {
      icon: <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400" />,
      title: 'ممنوع منعاً باتاً استخدام الهاتف أو الأجهزة الأخرى',
      desc: 'وجود هاتف محمول أو جهاز لوحي بجوارك أو استخدام سماعات أذن غير مخصصة يعتبر غشاً صريحاً ويؤدي للاستبعاد الفوري.'
    },
    {
      icon: <FileText className="w-5 h-5 text-purple-600 dark:text-purple-400" />,
      title: 'الأوراق والأقلام (حسب التعليمات)',
      desc: 'في بعض مسارات الرياضيات أو الفيزياء، يُسمح بورقة بيضاء فارغة وقلم مع إظهارها للكاميرا قبل البدء. تأكد من إرشادات مسارك.'
    },
    {
      icon: <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />,
      title: 'إدارة الوقت بحكمة لكل سؤال',
      desc: 'لكل قسم وقت محدد. لا تتوقف طويلاً عند سؤال صعب؛ انتقل للذي يليه ثم عد إليه إن بقي لديك وقت.'
    }
  ];

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-l from-rose-600 to-orange-600 text-white p-6 rounded-2xl shadow-lg space-y-2">
        <div className="inline-flex p-2.5 bg-white/20 rounded-xl">
          <AlertTriangle className="w-6 h-6 text-white" />
        </div>
        <h2 className="text-xl sm:text-2xl font-black">قواعد امتحان أولمبياد الباب المفتوح (Open Doors)</h2>
        <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
          قواعد المراقبة صارمة جداً لضمان النزاهة الأكاديمية للمنحة الروسية. تعرف عليها لتتفادى أي إنذار أو استبعاد.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {rules.map((rule, idx) => (
          <div
            key={idx}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm flex items-start gap-3.5"
          >
            <div className="p-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl shrink-0 mt-0.5">
              {rule.icon}
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {rule.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {rule.desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-2xl p-5 flex items-start gap-3">
        <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs sm:text-sm text-blue-900 dark:text-blue-200">
          <p className="font-bold">ماذا يحدث في حال انقطع الإنترنت مفاجئاً؟</p>
          <p>
            لا تتوتر! النظام يمنحك إعادة اتصال لفترة قصيرة. عد فوراً عبر نفس الرابط وسيستأنف الامتحان من حيث توقفت، مع تسجيل الحدث في تقرير المراقب.
          </p>
        </div>
      </div>
    </div>
  );
}
