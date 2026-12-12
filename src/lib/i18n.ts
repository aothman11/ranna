export type Lang = "ar" | "en";
export const LANG_COOKIE = "ranna_lang";

const ar = {
  brand: "رنّة", poweredBy: "تعمل بواسطة رنّة", switchTo: "EN", switchLabel: "Switch to English",
  homeTagline: "امسح رمز الطلب من شاشة الكاشير لتتبّع طلبك.",
  // customer
  notFound: "الطلب غير موجود أو انتهت صلاحيته", notFoundSub: "اطلب من الكاشير رمزًا جديدًا.", loading: "جارٍ التحميل…",
  cancelled: (n: number) => `تم إلغاء الطلب #${n}`, deliveredTitle: (n: number) => `تم تسليم الطلب #${n}`, enjoy: "بالعافية!",
  yourOrder: "رقم طلبك", enable: "فعّل التنبيه وتتبّع طلبي", enableHint: "سيرنّ هاتفك عندما يجهز طلبك.",
  introTitle: "اشرب قهوتك بهدوء", introSub: "اجلس واسترخِ. نرنّ على هاتفك فور جاهزية طلبك.",
  steps: ["استلام الطلب", "قيد التحضير", "جاهز"],
  nextBanner: "أنت التالي! ابقَ قريبًا", nextLine: "طلبك التالي في التحضير",
  ahead: (n: number) => `قبلك ${n} ${n === 1 ? "طلب" : n === 2 ? "طلبان" : "طلبات"}`,
  keepOpen: "أبقِ هذه الصفحة مفتوحة", waitLabel: "مدة الانتظار",
  readyTitle: "طلبك جاهز", readyCome: "تفضّل إلى الكاشير", waited: (t: string) => `مدة الانتظار ${t}`, ringAgain: "نناديك مرة أخرى",
  // barista
  pinTitle: "رمز الموظف", badPin: "الرمز غير صحيح", tooMany: "محاولات كثيرة. حاول لاحقًا (بعد ١٥ دقيقة تقريبًا).",
  newOrder: "＋ طلب جديد", stats: "الإحصائيات",
  tabActive: "النشطة", tabServed: "تم التسليم", tabCancelled: "ملغاة",
  colPrep: "قيد التحضير", colReady: "جاهزة", search: "ابحث برقم الطلب",
  btnReady: "جاهز ✓", btnDelivered: "تم التسليم", undo: "تراجع", ring: "🔔 نادِ مجددًا", rang: (n: number) => `رنّ ${n} ${n === 1 ? "مرة" : "مرات"}`,
  cancelAria: "إلغاء الطلب", cancelConfirm: "إلغاء الطلب؟", reopen: "إعادة فتح", min: (n: number) => `${n} د`,
  empty: "لا توجد طلبات", noMatch: "لا نتائج لهذا الرقم", qrHint: "يمسحه العميل لتتبّع طلبه", qrAlt: (n: number) => `رمز QR للطلب ${n}`, done: "تم",
  // fallback + qr page
  enterNumber: "أدخل رقم طلبك", track: "تتبّع", numberNotFound: "لم نجد هذا الرقم اليوم. تأكد من الرقم أو اسأل الكاشير.",
  scanToTrack: "امسح لتتبّع طلبك", enterAfter: "أدخل رقم الطلب بعد المسح", print: "اطبع",
  // stats
  statsTitle: "الإحصائيات", signInFirst: "سجّل الدخول برمز الموظف أولًا.", signIn: "تسجيل الدخول",
  today: "اليوم", d7: "٧ أيام", d30: "٣٠ يومًا", period: "الفترة",
  kOrders: "الطلبات", kAvg: "متوسط وقت التحضير", kMedian: "الوسيط", kLate: (n: number) => `تجاوزت ${n} د`, kAdoption: "استخدام التتبّع", kPeak: "ساعة الذروة",
  byHour: "الطلبات حسب الساعة", byDay: "حسب اليوم", colDay: "اليوم", colOrders: "الطلبات", colAvg: "متوسط التحضير", noData: "لا توجد بيانات بعد.",
  statsNote: (days: number) => `وقت التحضير = من إنشاء الطلب حتى الضغط على «جاهز». الأوقات بتوقيت الرياض. تُحفظ الأرقام فقط (بدون أسماء) لمدة ${days} يومًا.`,
  trackAnother: "تتبّع طلبًا آخر", scannedAria: "العميل يتتبّع طلبه", emptyHint: "اضغط «طلب جديد» عند وصول أول طلب.", paused: "هذا المقهى متوقف مؤقتًا. تواصل مع المالك.",
  summaryCafes: "المقاهي", summaryToday: "طلبات اليوم", summary7: "آخر ٧ أيام", warnLabel: "تنبيه التأخير (دقائق)", pauseCafe: "إيقاف المقهى", resumeCafe: "استئناف المقهى", pausedBadge: "متوقف", setupNeeded: "يلزم تشغيل ملف الترحيل 0005 في Supabase أولًا.", saved: "تم الحفظ ✓",
  posTitle: "ربط نقطة البيع", posOn: "الربط مفعّل", posOff: "غير مفعّل", posGenerate: "إنشاء مفتاح", posRotate: "مفتاح جديد", posRevoke: "إيقاف الربط",
  posShownOnce: "انسخ المفتاح الآن. لن يُعرض مرة أخرى:", posEndpoint: "عنوان الاستدعاء (POST):", posRevokeConfirm: "إيقاف الربط؟ ستتوقف نقطة البيع عن الإرسال.", copyKey: "نسخ المفتاح",
  confirm: "تأكيد",
  staffTitle: "دخول الموظفين", cafeCode: "رمز المقهى", goBtn: "دخول", customerNote: "عميل؟ امسح رمز QR من شاشة الكاشير.",
  serverError: "خطأ في الخادم. افتح /api/health لمعرفة الإعداد الناقص.",
  // owner console
  ownerTitle: "لوحة المالك", ownerPassword: "كلمة مرور المالك", ownerBad: "كلمة المرور غير صحيحة", ownerOff: "لوحة المالك غير مفعّلة (لم يُضبط OWNER_PASSWORD).",
  ownerCafes: "المقاهي", addCafe: "إضافة مقهى", cafeName: "اسم المقهى", cafeSlug: "المعرّف (أحرف إنجليزية صغيرة وأرقام وشرطات)", pin4: "رمز الموظف (٦ أرقام)", generate: "توليد",
  create: "إنشاء", slugTaken: "هذا المعرّف مستخدم", invalidFields: "تحقق من الحقول", orders7: "آخر ٧ أيام", openBoard: "فتح اللوحة", openStats: "الإحصائيات", qrPage: "رمز QR",
  resetPin: "تغيير الرمز", newPin: "الرمز الجديد", save: "حفظ", copyLink: "نسخ رابط اللوحة", copied: "تم النسخ ✓", signOut: "خروج", noCafes: "لا توجد مقاهٍ بعد", cafeCreated: "تم إنشاء المقهى. احفظ الرمز:", pinSaved: "تم تغيير الرمز ✓", login: "دخول",
};

const en: typeof ar = {
  brand: "Ranna", poweredBy: "Powered by Ranna", switchTo: "عربي", switchLabel: "التبديل إلى العربية",
  homeTagline: "Scan the QR on the cashier screen to track your order.",
  notFound: "Order not found or expired", notFoundSub: "Ask the cashier for a new code.", loading: "Loading…",
  cancelled: (n) => `Order #${n} was cancelled`, deliveredTitle: (n) => `Order #${n} delivered`, enjoy: "Enjoy!",
  yourOrder: "Your order", enable: "Turn on alerts & track my order", enableHint: "Your phone will ring when your order is ready.",
  introTitle: "Sit back, sip slowly", introSub: "Relax. We'll ring your phone the moment your order is ready.",
  steps: ["Received", "Preparing", "Ready"],
  nextBanner: "You're next! Stay close", nextLine: "Yours is next in line",
  ahead: (n) => `${n} order${n === 1 ? "" : "s"} ahead of you`,
  keepOpen: "Keep this page open", waitLabel: "Waiting time",
  readyTitle: "Your order is ready", readyCome: "Please come to the counter", waited: (t) => `You waited ${t}`, ringAgain: "We're calling you again",
  pinTitle: "Staff PIN", badPin: "Wrong PIN", tooMany: "Too many attempts. Try again later (about 15 minutes).",
  newOrder: "+ New order", stats: "Stats",
  tabActive: "Active", tabServed: "Served", tabCancelled: "Cancelled",
  colPrep: "Preparing", colReady: "Ready", search: "Search by order number",
  btnReady: "Ready ✓", btnDelivered: "Delivered", undo: "Undo", ring: "🔔 Ring again", rang: (n) => `Rang ${n} time${n === 1 ? "" : "s"}`,
  cancelAria: "Cancel order", cancelConfirm: "Cancel this order?", reopen: "Reopen", min: (n) => `${n} min`,
  empty: "No orders", noMatch: "No match for that number", qrHint: "The customer scans this to track their order", qrAlt: (n) => `QR code for order ${n}`, done: "Done",
  enterNumber: "Enter your order number", track: "Track", numberNotFound: "We couldn't find that number today. Check it or ask the cashier.",
  scanToTrack: "Scan to track your order", enterAfter: "Enter your order number after scanning", print: "Print",
  statsTitle: "Stats", signInFirst: "Sign in with the staff PIN first.", signIn: "Sign in",
  today: "Today", d7: "7 days", d30: "30 days", period: "Period",
  kOrders: "Orders", kAvg: "Avg prep time", kMedian: "Median", kLate: (n) => `Over ${n} min`, kAdoption: "Tracker usage", kPeak: "Peak hour",
  byHour: "Orders by hour", byDay: "By day", colDay: "Day", colOrders: "Orders", colAvg: "Avg prep", noData: "No data yet.",
  statsNote: (days) => `Prep time = from order creation to the "Ready" tap. Times are Riyadh time. Only numbers are kept (no names) for ${days} days.`,
  trackAnother: "Track another order", scannedAria: "Customer is tracking this order", emptyHint: "Tap “New order” when the first order comes in.", paused: "This cafe is paused. Contact the owner.",
  summaryCafes: "Cafes", summaryToday: "Orders today", summary7: "Last 7 days", warnLabel: "Late alert (minutes)", pauseCafe: "Pause cafe", resumeCafe: "Resume cafe", pausedBadge: "Paused", setupNeeded: "Run migration 0005 in Supabase first.", saved: "Saved ✓",
  posTitle: "POS integration", posOn: "Enabled", posOff: "Not enabled", posGenerate: "Generate key", posRotate: "New key", posRevoke: "Disable",
  posShownOnce: "Copy the key now. It will not be shown again:", posEndpoint: "Endpoint (POST):", posRevokeConfirm: "Disable the integration? The POS will stop sending orders.", copyKey: "Copy key",
  confirm: "OK",
  staffTitle: "Staff sign-in", cafeCode: "Cafe code", goBtn: "Go", customerNote: "Customer? Scan the QR on the cashier screen.",
  serverError: "Server error. Open /api/health to see which setting is missing.",
  ownerTitle: "Owner console", ownerPassword: "Owner password", ownerBad: "Wrong password", ownerOff: "Owner console is off (OWNER_PASSWORD is not set).",
  ownerCafes: "Cafes", addCafe: "Add a cafe", cafeName: "Cafe name", cafeSlug: "Slug (lowercase letters, digits, dashes)", pin4: "Staff PIN (6 digits)", generate: "Generate",
  create: "Create", slugTaken: "That slug is already taken", invalidFields: "Check the fields", orders7: "Last 7 days", openBoard: "Open board", openStats: "Stats", qrPage: "QR page",
  resetPin: "Change PIN", newPin: "New PIN", save: "Save", copyLink: "Copy board link", copied: "Copied ✓", signOut: "Sign out", noCafes: "No cafes yet", cafeCreated: "Cafe created. Save the PIN:", pinSaved: "PIN changed ✓", login: "Sign in",
};

export const dict = { ar, en };
export type Dict = typeof ar;
export const dirOf = (l: Lang) => (l === "ar" ? "rtl" : "ltr");
