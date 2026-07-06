// src/utils/locales.ts

export type LanguageCode = "en" | "ar";

export interface LocaleTranslation {
  dir: "ltr" | "rtl";
  common: {
    back: string;
    home: string;
    retry: string;
    cancel: string;
    upgrade: string;
    signin: string;
    support: string;
    dismiss: string;
    restore: string;
    discard: string;
    details: string;
    copy: string;
    download: string;
    share: string;
    rate: string;
    copied: string;
    downloaded: string;
    diagnosticTitle: string;
    tipTitle: string;
  };
  stages: Record<string, string>;
  errors: Record<
    string,
    {
      title: string;
      description: string;
      suggestions: string[];
      primaryAction: string;
      secondaryAction?: string;
    }
  >;
  empty: Record<
    string,
    {
      title: string;
      description: string;
      actionLabel: string;
      tip: string;
    }
  >;
  offline: {
    badge: string;
    title: string;
    description: string;
    lastOnline: string;
    supportedHeader: string;
    unsupportedHeader: string;
  };
  success: {
    title: string;
    animationLabel: string;
    savingLabel: string;
    timeLabel: string;
    creditsLabel: string;
    recommendedHeader: string;
    convertAnother: string;
  };
  gamification: {
    tips: string[];
    offlineFacts: string[];
    achievements: string[];
  };
}

export const LOCALES: Record<LanguageCode, LocaleTranslation> = {
  en: {
    dir: "ltr",
    common: {
      back: "Go Back",
      home: "Go Home",
      retry: "Try Again",
      cancel: "Cancel",
      upgrade: "Upgrade to Pro",
      signin: "Sign In",
      support: "Contact Support",
      dismiss: "Dismiss",
      restore: "Restore Session",
      discard: "Discard",
      details: "Technical Details",
      copy: "Copy Link",
      download: "Download Output",
      share: "Share Results",
      rate: "Rate Tool",
      copied: "Copied to clipboard!",
      downloaded: "Downloaded successfully!",
      diagnosticTitle: "Workspace Diagnostics",
      tipTitle: "Productivity Tip",
    },
    stages: {
      uploading: "Uploading document...",
      validating: "Validating file signature...",
      reading: "Reading file metadata...",
      preparing: "Preparing conversion pipeline...",
      processing: "Processing data structures...",
      optimizing: "Optimizing buffer layouts...",
      generating: "Generating final output files...",
      finalizing: "Wrapping output and signing...",
      complete: "Process completed successfully!",
    },
    errors: {
      "validation-error": {
        title: "Input Verification Failed",
        description: "The inputs provided do not match the format required by this tool. Please inspect the format and try again.",
        suggestions: ["Check for missing parameters", "Verify correct field values", "Read instructions on the right panel"],
        primaryAction: "retry",
        secondaryAction: "back",
      },
      "user-error": {
        title: "Invalid Operation",
        description: "The selected action could not be completed with the current options selected. Choose a different conversion mode.",
        suggestions: ["Adjust your processing settings", "Check if tool options conflict", "Use default tool recommendations"],
        primaryAction: "retry",
        secondaryAction: "home",
      },
      "network-error": {
        title: "Workspace Disconnected",
        description: "We lost connection to the server. Your files are safe and kept locally in browser storage.",
        suggestions: ["Check your Wi-Fi or router connection", "Ensure browser is not in offline mode", "Wait a few seconds for auto-reconnect"],
        primaryAction: "retry",
        secondaryAction: "home",
      },
      timeout: {
        title: "Request Timed Out",
        description: "The conversion took longer than expected. This occurs with slow network streams or very large media files.",
        suggestions: ["Try reducing the file dimensions/quality", "Check your upload connection speed", "Try again in a few moments"],
        primaryAction: "retry",
        secondaryAction: "support",
      },
      "api-error": {
        title: "Workspace API Down",
        description: "We couldn't reach our core backend service API. We are working on a fix right now.",
        suggestions: ["Check system status dashboard", "Retry the operation in a minute", "Report this error to our support team"],
        primaryAction: "retry",
        secondaryAction: "support",
      },
      "ai-failure": {
        title: "AI Engine Busy",
        description: "Our AI GPU pipelines are currently overloaded. No worries — your prompt text is fully cached and preserved.",
        suggestions: ["Switch to a lighter AI Model on options", "Wait a few seconds for queue space", "Retry the AI generation now"],
        primaryAction: "retry",
        secondaryAction: "back",
      },
      "browser-unsupported": {
        title: "Unsupported Browser Core",
        description: "UTool uses on-device WebAssembly and file systems that require modern browser capabilities.",
        suggestions: ["Update your Google Chrome, Safari, or Firefox", "Ensure WebAssembly is not blocked in settings", "Use a desktop computer layout"],
        primaryAction: "home",
        secondaryAction: "support",
      },
      "permission-error": {
        title: "Access Restricted",
        description: "You do not have the required permissions or authentication token to run this utility.",
        suggestions: ["Ensure you are logged into your account", "Check if you have admin access rights", "Upgrade to Pro to unlock advanced tools"],
        primaryAction: "upgrade",
        secondaryAction: "signin",
      },
      "memory-limit": {
        title: "On-Device Memory Exceeded",
        description: "The browser ran out of active memory sandbox space while processing your high-resolution media file.",
        suggestions: ["Close other open browser tabs to free RAM", "Split your file into smaller components", "Reduce resolution before uploading"],
        primaryAction: "retry",
        secondaryAction: "home",
      },
      "storage-full": {
        title: "Browser Storage Quota Full",
        description: "We could not save your workspace session state because your local browser storage quota is completely full.",
        suggestions: ["Clear cache or history for this website", "Free space on your device hard drive", "Use incognito window to bypass limits"],
        primaryAction: "retry",
        secondaryAction: "home",
      },
      "file-too-large": {
        title: "File Exceeds Max Bounds",
        description: "This document is too large for browser memory buffers. Premium files require a UTool Pro plan.",
        suggestions: ["Reduce your document file size below 50MB", "Compress or split files before uploading", "Upgrade to Pro for 2GB file allowance"],
        primaryAction: "upgrade",
        secondaryAction: "back",
      },
      "corrupted-file": {
        title: "File Structure Unreadable",
        description: "The uploaded file appears to be corrupted, incomplete, password-locked, or encrypted.",
        suggestions: ["Verify that the file opens correctly on your device", "Remove password encryption before loading", "Check if download was interrupted"],
        primaryAction: "back",
        secondaryAction: "support",
      },
      "quota-reached": {
        title: "Daily Credit Quota Reached",
        description: "You have executed your maximum count of free client-side tool conversions for today.",
        suggestions: ["Wait 24 hours for daily quota to clear", "Sign in to activate account credits", "Upgrade to UTool Pro for unlimited speed"],
        primaryAction: "upgrade",
        secondaryAction: "signin",
      },
      "upgrade-required": {
        title: "Pro subscription required",
        description: "This specific advanced converter is reserved for UTool Pro members.",
        suggestions: ["Unlock all 100+ premium tools instantly", "Process files up to 2GB locally", "Priority AI model response processing"],
        primaryAction: "upgrade",
        secondaryAction: "home",
      },
      "server-error": {
        title: "Server Hiccup (HTTP 500)",
        description: "Our server node ran into an unexpected runtime fault. Our telemetry has logged the diagnostics.",
        suggestions: ["Reload the workspace and try again", "Check our global infrastructure health", "File a bug with the downloaded diagnostics logs"],
        primaryAction: "retry",
        secondaryAction: "support",
      },
      "unknown-error": {
        title: "Unexpected System Fault",
        description: "A runtime exception occurred in the React execution render loop.",
        suggestions: ["Use 'Reset Workspace' to purge temporary cache", "Ensure browser extensions don't conflict", "Try reloading the page"],
        primaryAction: "retry",
        secondaryAction: "home",
      },
    },
    empty: {
      "no-history": {
        title: "No conversion history yet",
        description: "Any files you convert locally will show up here. All history is kept 100% on-device for your privacy.",
        actionLabel: "Try Sample File",
        tip: "All operations occur on your CPU. No file ever touches our cloud.",
      },
      "no-favorites": {
        title: "Your favorites dock is empty",
        description: "Bookmark the tools you use most frequently for instant access straight from the main navigation dashboard.",
        actionLabel: "Explore All Tools",
        tip: "Click the small star icon at the top of any tool page to pin it here.",
      },
      "no-search": {
        title: "No matching utilities found",
        description: "We searched our entire database of 100+ utilities but couldn't find a match. Try general categories.",
        actionLabel: "Clear Search",
        tip: "Try searching general phrases like 'pdf', 'image', 'converter', or 'base64'.",
      },
      "no-uploads": {
        title: "Drop your files here",
        description: "Drag and drop your document here to begin, or click to browse local files on your computer disk.",
        actionLabel: "Browse Local Files",
        tip: "Accepted formats include PDF, PNG, JPG, WebP, SVG, JSON, and CSV.",
      },
    },
    offline: {
      badge: "Offline Mode Active",
      title: "You are currently offline",
      description: "No internet connection detected. However, because UTool runs client-side inside WebAssembly, many tools are fully functional right now!",
      lastOnline: "Last connection verified: ",
      supportedHeader: "Functional Offline Tools",
      unsupportedHeader: "Requires Cloud API Access",
    },
    success: {
      title: "Conversion Complete!",
      animationLabel: "Success Animation Triggers",
      savingLabel: "Saved Disk Space",
      timeLabel: "Execution Speed",
      creditsLabel: "Credits Consumed",
      recommendedHeader: "Suggested Next Actions",
      convertAnother: "Process Another File",
    },
    gamification: {
      tips: [
        "Press 'Cmd + K' (or Ctrl + K) to search all utilities from anywhere.",
        "You can chain tools! Drag a finished image output straight into the WebP converter.",
        "All calculations are done client-side inside WebAssembly. Your files never leave your computer.",
        "Save bandwidth and memory by compressing your PDF files before running OCR.",
        "Toggle dark mode by pressing 'Shift + D' for a luxurious night styling.",
      ],
      offlineFacts: [
        "In 1971, the first email was sent by Ray Tomlinson to himself.",
        "The first computer bug was an actual moth found trapped in a relay by Grace Hopper in 1947.",
        "Wi-Fi stands for... absolutely nothing! It's just a catchy trademark name.",
        "WebAssembly runs at near-native code speeds inside modern browser sandboxes.",
      ],
      achievements: [
        "🏆 Speed Demon: Processed a document in under 0.5 seconds!",
        "🌱 Eco Friendly: Saved over 80% disk space using PDF Compression!",
        "🔒 Privacy Guardian: Ran 10 consecutive tools with 0 server uploads!",
        "💡 Multi-Tasker: Successfully chained three file conversions in one session!",
      ],
    },
  },
  ar: {
    dir: "rtl",
    common: {
      back: "الرجوع للخلف",
      home: "الصفحة الرئيسية",
      retry: "إعادة المحاولة",
      cancel: "إلغاء",
      upgrade: "الترقية إلى برو",
      signin: "تسجيل الدخول",
      support: "الاتصال بالدعم",
      dismiss: "تجاهل",
      restore: "استعادة الجلسة",
      discard: "تجاهل التغييرات",
      details: "التفاصيل التقنية",
      copy: "نسخ الرابط",
      download: "تحميل المخرجات",
      share: "مشاركة النتائج",
      rate: "تقييم الأداة",
      copied: "تم النسخ إلى الحافظة!",
      downloaded: "تم التحميل بنجاح!",
      diagnosticTitle: "تشخيصات بيئة العمل",
      tipTitle: "نصيحة إنتاجية",
    },
    stages: {
      uploading: "جاري رفع المستند...",
      validating: "جاري التحقق من صحة الملف...",
      reading: "جاري قراءة البيانات الوصفية...",
      preparing: "جاري تحضير خط المعالجة...",
      processing: "جاري معالجة هياكل البيانات...",
      optimizing: "جاري تحسين تخطيط الذاكرة المؤقتة...",
      generating: "جاري إنشاء ملف المخرجات النهائي...",
      finalizing: "جاري إنهاء وتوقيع الملف...",
      complete: "اكتملت العملية بنجاح!",
    },
    errors: {
      "validation-error": {
        title: "فشل التحقق من المدخلات",
        description: "المدخلات المقدمة لا تطابق التنسيق المطلوب لهذه الأداة. يرجى التحقق من التنسيق وإعادة المحاولة.",
        suggestions: ["التحقق من المعلمات المفقودة", "تأكيد صحة قيم الحقول", "قراءة التعليمات في اللوحة الجانبية"],
        primaryAction: "retry",
        secondaryAction: "back",
      },
      "user-error": {
        title: "عملية غير صالحة",
        description: "تعذر إكمال الإجراء المحدد مع الخيارات الحالية. يرجى اختيار وضع معالجة آخر.",
        suggestions: ["ضبط إعدادات المعالجة", "التحقق من تعارض خيارات الأداة", "استخدام التوصيات الافتراضية"],
        primaryAction: "retry",
        secondaryAction: "home",
      },
      "network-error": {
        title: "انقطع الاتصال ببيئة العمل",
        description: "لقد فقدنا الاتصال بالخادم. ملفاتك آمنة ومحفوظة محلياً في ذاكرة المتصفح.",
        suggestions: ["التحقق من اتصال الواي فاي أو الراوتر", "التأكد من أن المتصفح ليس في وضع عدم الاتصال", "الانتظار بضع ثوانٍ لإعادة الاتصال التلقائي"],
        primaryAction: "retry",
        secondaryAction: "home",
      },
      timeout: {
        title: "انتهت مهلة الطلب",
        description: "استغرقت عملية التحويل وقتاً أطول من المتوقع. يحدث هذا مع الاتصال البطيء أو الملفات الكبيرة جداً.",
        suggestions: ["محاولة تقليل أبعاد أو جودة الملف", "التحقق من سرعة اتصال الرفع لديك", "إعادة المحاولة بعد قليل"],
        primaryAction: "retry",
        secondaryAction: "support",
      },
      "api-error": {
        title: "فشل نظام واجهة برمجة التطبيقات API",
        description: "تعذر الوصول إلى الخدمات الخلفية الأساسية لدينا. نحن نعمل على حل المشكلة الآن.",
        suggestions: ["التحقق من لوحة حالة النظام", "إعادة محاولة العملية بعد دقيقة", "إبلاغ فريق الدعم لدينا بهذا الخطأ"],
        primaryAction: "retry",
        secondaryAction: "support",
      },
      "ai-failure": {
        title: "محرك الذكاء الاصطناعي مشغول",
        description: "خطوط معالجة الذكاء الاصطناعي لدينا محملة بشكل زائد حالياً. لا تقلق، نص طلبك محفوظ بالكامل مؤقتاً.",
        suggestions: ["تغيير نموذج الذكاء الاصطناعي إلى نموذج أخف", "الانتظار بضع ثوانٍ لتوفر مساحة في الطابور", "إعادة محاولة جيل الذكاء الاصطناعي الآن"],
        primaryAction: "retry",
        secondaryAction: "back",
      },
      "browser-unsupported": {
        title: "متصفح غير مدعوم بالكامل",
        description: "تستخدم منصة UTool تقنيات WebAssembly وأنظمة ملفات محلية تتطلب متصفحاً حديثاً.",
        suggestions: ["تحديث متصفح جوجل كروم، سفاري، أو فايرفوكس", "تأكيد تفعيل WebAssembly في الإعدادات", "استخدام جهاز كمبيوتر مكتبي"],
        primaryAction: "home",
        secondaryAction: "support",
      },
      "permission-error": {
        title: "الدخول مقيد",
        description: "ليس لديك الأذونات الكافية أو رمز المصادقة اللازم لتشغيل هذه الأداة.",
        suggestions: ["تأكيد تسجيل الدخول إلى حسابك", "التحقق من توفر حقوق الوصول الإداري لديك", "الترقية إلى باقة برو لفتح الأدوات المتقدمة"],
        primaryAction: "upgrade",
        secondaryAction: "signin",
      },
      "memory-limit": {
        title: "تجاوز حد ذاكرة الجهاز",
        description: "نفدت ذاكرة المتصفح النشطة أثناء معالجة ملف الوسائط عالي الدقة الخاص بك.",
        suggestions: ["إغلاق علامات تبويب المتصفح الأخرى لتحرير الذاكرة", "تقسيم ملفك إلى أجزاء أصغر", "تقليل الدقة قبل الرفع"],
        primaryAction: "retry",
        secondaryAction: "home",
      },
      "storage-full": {
        title: "ذاكرة المتصفح ممتلئة بالكامل",
        description: "تعذر حفظ حالة الجلسة الحالية لأن مساحة التخزين المحلية للمتصفح ممتلئة تماماً.",
        suggestions: ["مسح ذاكرة التخزين المؤقت أو السجل لهذا الموقع", "تحرير مساحة على القرص الصلب لجهازك", "استخدام نافذة التصفح الخفي لتجاوز الحدود"],
        primaryAction: "retry",
        secondaryAction: "home",
      },
      "file-too-large": {
        title: "الملف يتجاوز الحد الأقصى",
        description: "هذا المستند كبير جداً على ذاكرة المتصفح. معالجة الملفات الكبيرة تتطلب باقة UTool Pro.",
        suggestions: ["تقليل حجم الملف ليكون أقل من ٥٠ ميجابايت", "ضغط أو تقسيم الملفات قبل الرفع", "الترقية إلى برو لمعالجة ملفات تصل إلى ٢ جيجابايت"],
        primaryAction: "upgrade",
        secondaryAction: "back",
      },
      "corrupted-file": {
        title: "بنية الملف غير مقروءة",
        description: "يبدو أن الملف المرفوع تالف، غير مكتمل، محمي بكلمة مرور، أو مشفر.",
        suggestions: ["التأكد من أن الملف يفتح بشكل صحيح على جهازك", "إزالة حماية كلمة المرور قبل رفع الملف", "التحقق من عدم انقطاع التحميل"],
        primaryAction: "back",
        secondaryAction: "support",
      },
      "quota-reached": {
        title: "تم الوصول إلى الحد اليومي",
        description: "لقد استنفدت الحد الأقصى لعمليات التحويل المجانية المسموح بها لجهازك اليوم.",
        suggestions: ["الانتظار ٢٤ ساعة لإعادة تعيين الحصة اليومية", "تسجيل الدخول لتفعيل رصيد حسابك", "الترقية إلى برو لتشغيل غير محدود وبلا قيود"],
        primaryAction: "upgrade",
        secondaryAction: "signin",
      },
      "upgrade-required": {
        title: "مطلوب الاشتراك في باقة برو",
        description: "هذا المحول المتقدم مخصص فقط للأعضاء المشتركين في UTool Pro.",
        suggestions: ["فتح أكثر من ١٠٠ أداة مميزة فوراً", "معالجة ملفات تصل إلى ٢ جيجابايت محلياً", "أولوية معالجة الاستجابة لطلبات الذكاء الاصطناعي"],
        primaryAction: "upgrade",
        secondaryAction: "home",
      },
      "server-error": {
        title: "خطأ داخلي في الخادم (HTTP 500)",
        description: "واجه خادم النظام خطأً برمجياً غير متوقع. تم تسجيل تشخيصات المشكلة تلقائياً.",
        suggestions: ["إعادة تحميل بيئة العمل وإعادة المحاولة", "التحقق من حالة البنية التحتية العالمية لدينا", "تقديم بلاغ بالخطأ مع ملف التشخيص الذي تم تحميله"],
        primaryAction: "retry",
        secondaryAction: "support",
      },
      "unknown-error": {
        title: "خطأ غير متوقع في النظام",
        description: "حدث استثناء غير معروف أثناء معالجة حلقة العرض البرمجية.",
        suggestions: ["استخدام 'إعادة تعيين بيئة العمل' لتطهير الكاش المؤقت", "تأكيد عدم تداخل إضافات المتصفح مع الموقع", "محاولة إعادة تحميل الصفحة"],
        primaryAction: "retry",
        secondaryAction: "home",
      },
    },
    empty: {
      "no-history": {
        title: "لا يوجد سجل عمليات بعد",
        description: "أي ملفات تقوم بمعالجتها محلياً ستظهر هنا. يتم الاحتفاظ بجميع السجلات محلياً ١٠٠٪ على جهازك لخصوصيتك.",
        actionLabel: "جرب ملفاً نموذجياً",
        tip: "تتم جميع العمليات على المعالج الخاص بك. لا تلمس ملفاتك السحابية أبداً.",
      },
      "no-favorites": {
        title: "قائمة المفضلة لديك فارغة",
        description: "أضف الأدوات التي تستخدمها كثيراً إلى المفضلة للوصول إليها فوراً من اللوحة الرئيسية.",
        actionLabel: "استكشف كل الأدوات",
        tip: "انقر على رمز النجمة الصغيرة أعلى صفحة أي أداة لتثبيتها هنا.",
      },
      "no-search": {
        title: "لم يتم العثور على نتائج مطابقة",
        description: "لقد بحثنا في كامل مكتبة الأدوات لدينا المكونة من ١٠٠+ أداة ولكن لم نجد تطابقاً. جرب الفئات العامة.",
        actionLabel: "مسح البحث",
        tip: "حاول البحث عن كلمات عامة مثل 'pdf'، 'صور'، 'تحويل'، أو 'نصوص'.",
      },
      "no-uploads": {
        title: "اسحب وأفلت الملفات هنا",
        description: "اسحب ملف المستند وأفلته هنا للبدء، أو انقر لاستعراض الملفات المحلية على جهازك.",
        actionLabel: "تصفح الملفات المحلية",
        tip: "التنسيقات المقبولة تشمل PDF و PNG و JPG و WebP و SVG و JSON و CSV.",
      },
    },
    offline: {
      badge: "وضع عدم الاتصال نشط",
      title: "أنت تعمل حالياً بدون اتصال بالإنترنت",
      description: "لم يتم الكشف عن اتصال بالشبكة. ومع ذلك، نظراً لأن UTool تعمل محلياً داخل المتصفح، فإن العديد من الأدوات جاهزة وتعمل بالكامل الآن!",
      lastOnline: "آخر اتصال تم التحقق منه: ",
      supportedHeader: "الأدوات التي تعمل بدون إنترنت",
      unsupportedHeader: "أدوات تتطلب اتصالاً بالخادم",
    },
    success: {
      title: "اكتمل التحويل بنجاح!",
      animationLabel: "تنشيط حركة النجاح",
      savingLabel: "المساحة الموفرة على القرص",
      timeLabel: "سرعة التنفيذ والمعالجة",
      creditsLabel: "النقاط المستهلكة للعملية",
      recommendedHeader: "الإجراءات التالية المقترحة",
      convertAnother: "معالجة ملف آخر",
    },
    gamification: {
      tips: [
        "اضغط على 'Cmd + K' (أو Ctrl + K) للبحث عن أي أداة من أي مكان في الموقع.",
        "يمكنك ربط الأدوات ببعضها! اسحب ملف المخرجات الناتج وضعه مباشرة في محول WebP.",
        "جميع العمليات تتم محلياً باستخدام WebAssembly. لا تخرج ملفاتك من جهازك مطلقاً.",
        "وفر مساحة نقل البيانات والذاكرة بضغط ملفات PDF قبل تشغيل التعرف الضوئي على الحروف (OCR).",
        "قم بتبديل الوضع الليلي بالضغط على 'Shift + D' للحصول على مظهر ليلي فخم.",
      ],
      offlineFacts: [
        "في عام ١٩٧١، تم إرسال أول بريد إلكتروني بواسطة راي توملينسون لنفسه.",
        "أول خطأ برمجي (Bug) كان عبارة عن عثة حقيقية وجدت محاصرة داخل مرحل كهربائي بواسطة غريس هوبر في عام ١٩٤٧.",
        "كلمة Wi-Fi لا ترمز لأي شيء على الإطلاق! إنها مجرد علامة تجارية مسجلة جذابة.",
        "تعمل تقنية WebAssembly بسرعات قريبة من سرعة الآلة الأصلية داخل بيئة المتصفح الآمنة.",
      ],
      achievements: [
        "🏆 وحش السرعة: تمت معالجة المستند في أقل من ٠.٥ ثانية!",
        "🌱 صديق البيئة: وفرت أكثر من ٨٠٪ من مساحة المستند باستخدام ضغط PDF!",
        "🔒 حارس الخصوصية: قمت بتشغيل ١٠ أدوات متتالية دون رفع أي ملف إلى خادم خارجي!",
        "💡 متعدد المهام: نجحت في ربط ثلاث عمليات تحويل ملفات في جلسة واحدة!",
      ],
    },
  },
};
