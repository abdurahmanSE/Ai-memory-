import { Laptop, Wifi, BatteryCharging, Shield, Camera, Settings, CheckCircle2 } from 'lucide-react';

export function LaptopPrepGuide() {
  const steps = [
    {
      icon: <BatteryCharging className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
      title: '1. توصيل الشاحن ومصدر الطاقة',
      desc: 'لا تعتمد على بطارية اللابتوب أبداً. قم بتوصيل الشاحن بالكهرباء طوال فترة الامتحان لتجنب أي انطفاء مفاجئ.'
    },
    {
      icon: <Wifi className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
      title: '2. فحص اتصال الإنترنت (Wi-Fi / كابل)',
      desc: 'تأكد من سرعة وثبات الإنترنت. يُفضل استخدام كابل الشبكة (Ethernet) إن أمكن، أو وضع الراوتر بالقرب منك لضمان عدم انقطع الاتصال.'
    },
    {
      icon: <Camera className="w-5 h-5 text-purple-600 dark:text-purple-400" />,
      title: '3. اختبار الكاميرا والميكروفون',
      desc: 'افتح إعدادات المتصفح أو تطبيق الاختبار التجريبي وتأكد أن الكاميرا تنقل صورة واضحة وأن الميكروفون يلتقط صوتك بدقة.'
    },
    {
      icon: <Shield className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />,
      title: '4. تثبيت برنامج أو إضافة المراقبة (Proctoring)',
      desc: 'تطلب منحة Open Doors عادة تثبيت متصفح آمن خاص بالمراقبة أو إضافة متصفح (Extension). قم بتحميلها وتثبيتها واختبارها اليوم قبل الغد.'
    },
    {
      icon: <Settings className="w-5 h-5 text-amber-600 dark:text-amber-400" />,
      title: '5. إغلاق جميع التطبيقات والإشعارات',
      desc: 'أغلق برامج المحادثة (واتساب، تيليجرام)، وبرامج تورنت، ومانع الإعلانات، وتحديثات نظام التشغيل لكي لا تظهر أي نافذة منبثقة تفصلك عن الاختبار.'
    }
  ];

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-l from-indigo-600 to-blue-700 text-white p-6 rounded-2xl shadow-lg space-y-2">
        <div className="inline-flex p-2.5 bg-white/20 rounded-xl">
          <Laptop className="w-6 h-6 text-white" />
        </div>
        <h2 className="text-xl sm:text-2xl font-black">كيف تجهز اللابتوب بكفاءة لامتحان بكرة؟</h2>
        <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
          الأعطال التقنية هي العدو الأول للمتقدمين. اتبع هذه الخطوات الـ 5 لتضمن جهازاً مستقراً ونظام مراقبة يعمل بلا مشاكل.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {steps.map((step, idx) => (
          <div
            key={idx}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm flex items-start gap-3.5"
          >
            <div className="p-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl shrink-0 mt-0.5">
              {step.icon}
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {step.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {step.desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-2xl p-5 flex items-start gap-3">
        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
          <p className="font-bold">نصيحة ذهبية:</p>
          <p>
            قم بإعادة تشغيل اللابتوب (Restart) قبل بدء الاختبار بساعة واحدة تماماً لتفريغ الذاكرة المؤقتة (RAM) وضمان أداء سريع ومثالي.
          </p>
        </div>
      </div>
    </div>
  );
}
