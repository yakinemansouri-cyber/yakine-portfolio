/* focusline. — a private study log with a chart and streaks. */

(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const USERS_KEY = 'focusline_accounts';
  const SESSION_KEY = 'focusline_auth';
  const LANG_KEY = 'focusline_lang';

  const LEVELS = [
    { key: 'scattered', color: '#6c7a89' },
    { key: 'light', color: '#7aa6c2' },
    { key: 'steady', color: '#8ab6d6' },
    { key: 'focused', color: '#9b8cff' },
    { key: 'deep', color: '#5eead4' }
  ];
  const SUBJECTS = ['SQL', 'Excel', 'Power BI', 'HTML/CSS', 'JavaScript', 'French', 'Other'];
  const SUBJECT_COLOURS = {
    'SQL': '#9b8cff', 'Excel': '#5eead4', 'Power BI': '#ffc857',
    'HTML/CSS': '#7aa6c2', 'JavaScript': '#f4a261', 'French': '#e87aa0', 'Other': '#8b93a7'
  };
  const RING_CIRCUMFERENCE = 2 * Math.PI * 52;
  const HEAT_DAYS = 30;

  const DAYS_I18N = {
    en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    fr: ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'],
    ar: ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت']
  };
  const MONTHS_I18N = {
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    fr: ['Janv', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'],
    ar: ['ينا', 'فبر', 'مار', 'أبر', 'ماي', 'يون', 'يول', 'أغس', 'سبت', 'أكت', 'نوف', 'ديس']
  };

  const I18N = {
    'meta.title': { en: 'focusline. — log the work, see the line', fr: 'focusline. — notez le travail, voyez la courbe', ar: 'فوكاس لاين — سجّل عملك، شاهد الخط' },
    'meta.description': { en: 'focusline. — a private study log with a chart and streaks. By Yakine, 2éme LBI.', fr: 'focusline. — un journal d’étude privé avec graphique et séries. Par Yakine, 2éme LBI.', ar: 'فوكاس لاين — سجل دراسة خاص مع رسم بياني وسلاسل. بقلم ياكين، 2éme LBI.' },

    'hero.tag': { en: 'A private study log', fr: 'Un journal d’étude privé', ar: 'سجل دراسة خاص' },
    'hero.line1': { en: 'Log the work.', fr: 'Notez le travail.', ar: 'سجّل عملك.' },
    'hero.line2': { en: 'See the line.', fr: 'Voyez la courbe.', ar: 'شاهد الخط.' },
    'hero.lede': { en: 'A quiet place to record study sessions, keep a streak and watch the hours add up. Nothing is shared.', fr: 'Un endroit calme pour noter vos séances, garder votre série et voir les heures s’additionner. Rien n’est partagé.', ar: 'مكان هادئ لتسجيل جلسات الدراسة، والحفاظ على السلسلة، ومشاهدة الساعات تتزايد. لا شيء يُشارك.' },

    'auth.email': { en: 'Email', fr: 'E-mail', ar: 'البريد الإلكتروني' },
    'auth.emailPh': { en: 'you@example.com', fr: 'vous@exemple.com', ar: 'vous@exemple.com' },
    'auth.password': { en: 'Password', fr: 'Mot de passe', ar: 'كلمة المرور' },
    'auth.show': { en: 'Show', fr: 'Afficher', ar: 'إظهار' },
    'auth.hide': { en: 'Hide', fr: 'Masquer', ar: 'إخفاء' },
    'auth.passwordPh': { en: 'At least 6 characters', fr: 'Au moins 6 caractères', ar: '6 أحرف على الأقل' },
    'auth.enter': { en: 'Enter', fr: 'Entrer', ar: 'دخول' },
    'auth.create': { en: 'Create log', fr: 'Créer un journal', ar: 'إنشاء سجل' },
    'auth.noteLogin': { en: 'Already have a log? Enter your email and password.', fr: 'Vous avez déjà un journal ? Saisissez votre e-mail et mot de passe.', ar: 'لديك سجل بالفعل؟ أدخل بريدك وكلمة المرور.' },
    'auth.noteRegister': { en: 'Choose an email and a password to start.', fr: 'Choisissez un e-mail et un mot de passe pour commencer.', ar: 'اختر بريداً وكلمة مرور للبدء.' },
    'auth.cardLogin': { en: 'FOCUSLINE / MEMBER ACCESS', fr: 'FOCUSLINE / ACCÈS MEMBRE', ar: 'فوكاس لاين / دخول العضو' },
    'auth.cardRegister': { en: 'FOCUSLINE / NEW MEMBER', fr: 'FOCUSLINE / NOUVEAU MEMBRE', ar: 'فوكاس لاين / عضو جديد' },
    'auth.toggleLogin': { en: 'New here? Create a log', fr: 'Nouveau ici ? Créer un journal', ar: 'جديد هنا؟ أنشئ سجلاً' },
    'auth.toggleRegister': { en: 'Already have a log? Enter', fr: 'Déjà un journal ? Entrer', ar: 'لديك سجل؟ ادخل' },
    'auth.loggedOut': { en: 'Logged out. Enter your email and password.', fr: 'Déconnecté. Saisissez votre e-mail et votre mot de passe.', ar: 'تم تسجيل الخروج. أدخل بريدك وكلمة المرور.' },
    'auth.errInvalid': { en: 'Enter a valid email and a password of at least 6 characters.', fr: 'Saisissez un e-mail valide et un mot de passe d’au moins 6 caractères.', ar: 'أدخل بريداً صحيحاً وكلمة مرور من 6 أحرف على الأقل.' },
    'auth.errTaken': { en: 'That email already has a log. Enter instead.', fr: 'Cet e-mail possède déjà un journal. Connectez-vous plutôt.', ar: 'هذا البريد لديه سجل بالفعل. سجّل الدخول بدلاً من ذلك.' },
    'auth.errWrong': { en: 'Wrong email or password.', fr: 'E-mail ou mot de passe incorrect.', ar: 'بريد أو كلمة مرور خاطئة.' },

    'hello': { en: 'Hello', fr: 'Bonjour', ar: 'مرحباً' },
    'hello.friend': { en: 'there', fr: 'là', ar: 'هناك' },
    'app.tag': { en: 'Your study log', fr: 'Votre journal d’étude', ar: 'سجل دراستك' },
    'app.title': { en: 'What did you study today?', fr: 'Qu’avez-vous étudié aujourd’hui ?', ar: 'ماذا درست اليوم؟' },
    'app.export': { en: 'Export CSV', fr: 'Exporter CSV', ar: 'تصدير CSV' },
    'app.logout': { en: 'Log out', fr: 'Déconnexion', ar: 'خروج' },

    'today.title': { en: 'Today’s session', fr: 'Séance du jour', ar: 'جلسة اليوم' },
    'today.minutesPh': { en: 'Minutes studied', fr: 'Minutes étudiées', ar: 'دقائق الدراسة' },
    'today.save': { en: 'Save session', fr: 'Enregistrer', ar: 'حفظ الجلسة' },
    'today.focus': { en: 'Focus', fr: 'Concentration', ar: 'التركيز' },
    'today.subjects': { en: 'Subjects', fr: 'Matières', ar: 'المواد' },
    'today.notePh': { en: 'One line about the session…', fr: 'Une ligne sur la séance…', ar: 'سطر واحد عن الجلسة…' },
    'today.noteEditPh': { en: 'Edit your line for today…', fr: 'Modifiez votre ligne du jour…', ar: 'عدّل سطر اليوم…' },
    'today.saved': { en: 'Saved at {time} — edit and save again', fr: 'Enregistré à {time} — modifiez et réenregistrez', ar: 'تم الحفظ في {time} — عدّل واحفظ مجدداً' },
    'today.todayWord': { en: 'today', fr: 'aujourd’hui', ar: 'اليوم' },
    'today.notLogged': { en: 'Not logged yet', fr: 'Pas encore enregistré', ar: 'لم يُسجّل بعد' },

    'timer.title': { en: 'Focus timer', fr: 'Minuteur de concentration', ar: 'مؤقت التركيز' },
    'timer.focus': { en: 'FOCUS', fr: 'CONCENTRATION', ar: 'تركيز' },
    'timer.break': { en: 'BREAK', fr: 'PAUSE', ar: 'استراحة' },
    'timer.start': { en: 'Start', fr: 'Démarrer', ar: 'ابدأ' },
    'timer.pause': { en: 'Pause', fr: 'Pause', ar: 'إيقاف مؤقت' },
    'timer.reset': { en: 'Reset', fr: 'Réinitialiser', ar: 'إعادة ضبط' },
    'timer.note': { en: 'Finish a block and it fills the form for you.', fr: 'Terminez un bloc et il remplit le formulaire pour vous.', ar: 'أكمل فترة وستُملأ الاستمارة تلقائياً.' },
    'timer.runningFocus': { en: 'Focusing. Stay with it.', fr: 'Concentration en cours. Restez focus.', ar: 'التركيز جارٍ. واصل.' },
    'timer.runningBreak': { en: 'Break time. Step away from the screen.', fr: 'Pause. Éloignez-vous de l’écran.', ar: 'وقت الاستراحة. ابتعد عن الشاشة.' },
    'timer.paused': { en: 'Paused.', fr: 'En pause.', ar: 'متوقف مؤقتاً.' },
    'timer.doneFocus': { en: '25m added to the form. Save the session, or start a break.', fr: '25 min ajoutées au formulaire. Enregistrez la séance ou lancez une pause.', ar: 'أُضيفت 25 دقيقة للاستمارة. احفظ الجلسة أو ابدأ استراحة.' },
    'timer.doneBreak': { en: 'Break over. Ready for another focus block?', fr: 'Pause terminée. Prêt pour un autre bloc ?', ar: 'انتهت الاستراحة. جاهز لفترة أخرى؟' },
    'timer.autoNote': { en: 'Focus block complete', fr: 'Bloc de concentration terminé', ar: 'اكتملت فترة التركيز' },

    'goal.label': { en: 'WEEKLY GOAL', fr: 'OBJECTIF HEBDOMADAIRE', ar: 'الهدف الأسبوعي' },
    'goal.of': { en: 'of goal', fr: 'de l’objectif', ar: 'من الهدف' },
    'goal.edit': { en: 'Goal', fr: 'Objectif', ar: 'الهدف' },
    'goal.hour': { en: 'h', fr: 'h', ar: 'ساعة' },

    'num.streak': { en: 'day streak', fr: 'jours de série', ar: 'يوم متتالي' },
    'num.week': { en: 'this week', fr: 'cette semaine', ar: 'هذا الأسبوع' },
    'num.sessions': { en: 'sessions', fr: 'séances', ar: 'جلسات' },

    'week.title': { en: 'Last seven days', fr: 'Sept derniers jours', ar: 'آخر سبعة أيام' },
    'week.none': { en: 'No sessions yet', fr: 'Aucune séance pour l’instant', ar: 'لا توجد جلسات بعد' },
    'week.mostly': { en: 'Mostly {subject}', fr: 'Principalement {subject}', ar: 'غالباً {subject}' },
    'week.hours': { en: '{hours}h this week', fr: '{hours}h cette semaine', ar: '{hours} ساعة هذا الأسبوع' },

    'chart.title': { en: 'Study line', fr: 'Courbe d’étude', ar: 'خط الدراسة' },
    'chart.legend': { en: 'minutes per day', fr: 'minutes par jour', ar: 'دقائق في اليوم' },
    'chart.aria': { en: 'Minutes studied over the last seven days', fr: 'Minutes étudiées sur les sept derniers jours', ar: 'الدقائق المدروسة خلال الأيام السبعة الماضية' },

    'donut.title': { en: 'Where the time went', fr: 'Où est passé le temps', ar: 'أين ذهب الوقت' },
    'donut.legend': { en: 'last 7 days', fr: '7 derniers jours', ar: 'آخر 7 أيام' },
    'donut.total': { en: 'total', fr: 'total', ar: 'الإجمالي' },
    'donut.empty': { en: 'Add subjects to a session to see the split.', fr: 'Ajoutez des matières à une séance pour voir la répartition.', ar: 'أضف مواد لجلسة لعرض التوزيع.' },

    'heat.title': { en: 'Last 30 days', fr: '30 derniers jours', ar: 'آخر 30 يوماً' },
    'heat.less': { en: 'less', fr: 'moins', ar: 'أقل' },
    'heat.more': { en: 'more', fr: 'plus', ar: 'أكثر' },
    'heat.active': { en: 'active', fr: 'actifs', ar: 'نشط' },
    'heat.aria': { en: 'Study activity over the last 30 days', fr: 'Activité d’étude sur les 30 derniers jours', ar: 'نشاط الدراسة خلال آخر 30 يوماً' },

    'badge.title': { en: 'Badges', fr: 'Badges', ar: 'الشارات' },
    'badge.count': { en: 'unlocked', fr: 'débloqués', ar: 'مفتوحة' },
    'badge.unlocked': { en: 'Unlocked', fr: 'Débloqué', ar: 'مفتوحة' },
    'badge.streak.name': { en: '7-day streak', fr: 'Série de 7 jours', ar: 'سلسلة 7 أيام' },
    'badge.streak.desc': { en: 'Study seven days in a row', fr: 'Étudiez sept jours d’affilée', ar: 'ادرس سبعة أيام متتالية' },
    'badge.week.name': { en: '10h week', fr: 'Semaine de 10 h', ar: 'أسبوع 10 ساعات' },
    'badge.week.desc': { en: 'Log ten hours in one week', fr: 'Enregistrez dix heures en une semaine', ar: 'سجّل عشر ساعات في أسبوع' },
    'badge.subjects.name': { en: '5 subjects', fr: '5 matières', ar: '5 مواد' },
    'badge.subjects.desc': { en: 'Try five different subjects', fr: 'Essayez cinq matières différentes', ar: 'جرّب خمس مواد مختلفة' },

    'task.title': { en: 'Study plan', fr: 'Plan d’étude', ar: 'خطة الدراسة' },
    'task.add': { en: 'Add task', fr: 'Ajouter', ar: 'إضافة مهمة' },
    'task.titlePh': { en: 'What do you need to cover?', fr: 'Que faut-il réviser ?', ar: 'ماذا تحتاج لتغطيته؟' },
    'task.subjectAria': { en: 'Subject for task', fr: 'Matière de la tâche', ar: 'مادة المهمة' },
    'task.any': { en: 'Any subject', fr: 'Toutes les matières', ar: 'أي مادة' },
    'task.empty': { en: 'No tasks yet. Add one topic to work through.', fr: 'Aucune tâche. Ajoutez un point à réviser.', ar: 'لا توجد مهام بعد. أضف موضوعاً للمراجعة.' },
    'task.count': { en: '{done} of {total} done', fr: '{done} sur {total} terminées', ar: '{done} من {total} منجزة' },
    'task.toggleAria': { en: 'Mark task done', fr: 'Marquer la tâche terminée', ar: 'تحديد المهمة كمنجزة' },
    'task.deleteAria': { en: 'Delete task', fr: 'Supprimer la tâche', ar: 'حذف المهمة' },

    'deadline.title': { en: 'Upcoming deadlines', fr: 'Échéances à venir', ar: 'المواعيد القادمة' },
    'deadline.add': { en: 'Add date', fr: 'Ajouter une date', ar: 'إضافة تاريخ' },
    'deadline.titlePh': { en: 'Exam or assignment', fr: 'Examen ou devoir', ar: 'امتحان أو واجب' },
    'deadline.dateAria': { en: 'Deadline date', fr: 'Date de l’échéance', ar: 'تاريخ الموعد' },
    'deadline.empty': { en: 'No deadlines yet. Add an exam or assignment date.', fr: 'Aucune échéance. Ajoutez la date d’un examen ou devoir.', ar: 'لا توجد مواعيد بعد. أضف تاريخ امتحان أو واجب.' },
    'deadline.count': { en: '{count} upcoming', fr: '{count} à venir', ar: '{count} قادمة' },
    'deadline.today': { en: 'Today', fr: 'Aujourd’hui', ar: 'اليوم' },
    'deadline.tomorrow': { en: 'Tomorrow', fr: 'Demain', ar: 'غداً' },
    'deadline.days': { en: '{days} days', fr: '{days} jours', ar: '{days} يوماً' },
    'deadline.overdue': { en: 'Overdue by {days}d', fr: 'En retard de {days} j', ar: 'متأخر {days} يوماً' },
    'deadline.deleteAria': { en: 'Delete deadline', fr: 'Supprimer l’échéance', ar: 'حذف الموعد' },

    'hist.title': { en: 'Recent sessions', fr: 'Séances récentes', ar: 'الجلسات الأخيرة' },
    'hist.filter': { en: 'Subject', fr: 'Matière', ar: 'المادة' },
    'hist.all': { en: 'All', fr: 'Toutes', ar: 'الكل' },
    'hist.empty': { en: 'Nothing logged yet. Your first session will appear here.', fr: 'Rien encore enregistré. Votre première séance apparaîtra ici.', ar: 'لم يُسجّل شيء بعد. ستظهر أول جلسة هنا.' },
    'hist.none': { en: 'No sessions with {subject}.', fr: 'Aucune séance en {subject}.', ar: 'لا توجد جلسات في {subject}.' },
    'hist.noNote': { en: 'No note', fr: 'Pas de note', ar: 'بدون ملاحظة' },

    'foot.auth': { en: 'Saved in this browser only. This is a local demo login, not a secure account.', fr: 'Enregistré uniquement dans ce navigateur. Connexion locale de démonstration, pas un compte sécurisé.', ar: 'محفوظ في هذا المتصفح فقط. تسجيل دخول محلي للتجربة، وليس حساباً آمناً.' },
    'foot.app': { en: 'Everything stays in this browser. Clear your browser data and the log is gone.', fr: 'Tout reste dans ce navigateur. Supprimez les données du navigateur et le journal disparaît.', ar: 'كل شيء محفوظ في هذا المتصفح. امسح بيانات المتصفح وسيختفي السجل.' },

    'csv.date': { en: 'Date', fr: 'Date', ar: 'التاريخ' },
    'csv.saved': { en: 'Saved', fr: 'Enregistré', ar: 'وقت الحفظ' },
    'csv.minutes': { en: 'Minutes', fr: 'Minutes', ar: 'الدقائق' },
    'csv.focus': { en: 'Focus', fr: 'Concentration', ar: 'التركيز' },
    'csv.subjects': { en: 'Subjects', fr: 'Matières', ar: 'المواد' },
    'csv.note': { en: 'Note', fr: 'Note', ar: 'ملاحظة' },

    'level.scattered': { en: 'Scattered', fr: 'Dispersé', ar: 'مشتت' },
    'level.light': { en: 'Light', fr: 'Léger', ar: 'خفيف' },
    'level.steady': { en: 'Steady', fr: 'Régulier', ar: 'ثابت' },
    'level.focused': { en: 'Focused', fr: 'Concentré', ar: 'مركّز' },
    'level.deep': { en: 'Deep', fr: 'Profond', ar: 'عميق' },

    'subject.SQL': { en: 'SQL', fr: 'SQL', ar: 'SQL' },
    'subject.Excel': { en: 'Excel', fr: 'Excel', ar: 'Excel' },
    'subject.Power BI': { en: 'Power BI', fr: 'Power BI', ar: 'Power BI' },
    'subject.HTML/CSS': { en: 'HTML/CSS', fr: 'HTML/CSS', ar: 'HTML/CSS' },
    'subject.JavaScript': { en: 'JavaScript', fr: 'JavaScript', ar: 'JavaScript' },
    'subject.French': { en: 'French', fr: 'Français', ar: 'الفرنسية' },
    'subject.Other': { en: 'Other', fr: 'Autre', ar: 'أخرى' }
  };

  const auth = $('auth');
  const app = $('app');
  const authCard = document.querySelector('.auth-card');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let users = load(USERS_KEY, {});
  let session = load(SESSION_KEY, null);
  let lang = load(LANG_KEY, 'en');
  let current = null;
  let mode = 'login';
  let chosenLevel = 'steady';
  let chosenSubjects = [];
  let timerMode = 'focus';
  let timerSeconds = 25 * 60;
  let timerRunning = false;
  let timerId = null;
  let DAYS = DAYS_I18N[lang] || DAYS_I18N.en;
  let MONTHS = MONTHS_I18N[lang] || MONTHS_I18N.en;

  if (['en', 'fr', 'ar'].indexOf(lang) === -1) lang = 'en';

  /* ---------- Helpers ---------- */
  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      try {
        return JSON.parse(raw);
      } catch (error) {
        return key === SESSION_KEY ? raw : fallback;
      }
    } catch (error) {
      return fallback;
    }
  }

  function saveUsers() {
    try { localStorage.setItem(USERS_KEY, JSON.stringify(users)); } catch (error) { /* blocked */ }
  }

  function saveSession() {
    try {
      if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else localStorage.removeItem(SESSION_KEY);
    } catch (error) { /* blocked */ }
  }

  function saveLang() {
    try { localStorage.setItem(LANG_KEY, JSON.stringify(lang)); } catch (error) { /* blocked */ }
  }

  function t(key, vars) {
    const entry = I18N[key];
    let value = entry ? (entry[lang] || entry.en || key) : key;
    if (vars) Object.keys(vars).forEach(name => {
      value = value.split('{' + name + '}').join(String(vars[name]));
    });
    return value;
  }

  function subjectLabel(key) {
    const entry = I18N['subject.' + key];
    return entry ? (entry[lang] || entry.en || key) : key;
  }

  function levelLabel(key) {
    const entry = I18N['level.' + key];
    return entry ? (entry[lang] || entry.en || key) : key;
  }

  function pad(number) {
    return String(number).padStart(2, '0');
  }

  function dateKey(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function parseKey(key) {
    const parts = key.split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function addDays(date, amount) {
    const copy = new Date(date);
    copy.setDate(copy.getDate() + amount);
    return copy;
  }

  function lastDays(count) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const result = [];
    for (let i = count - 1; i >= 0; i--) result.push(addDays(today, -i));
    return result;
  }

  function levelByKey(key) {
    return LEVELS.find(level => level.key === key);
  }

  function entryFor(date) {
    if (!current || !current.entries) return null;
    return current.entries[dateKey(date)] || null;
  }

  function normaliseUser(user) {
    let changed = false;
    if (!user.entries || typeof user.entries !== 'object' || Array.isArray(user.entries)) {
      user.entries = {};
      changed = true;
    }
    if (typeof user.goalHours !== 'number') {
      user.goalHours = 10;
      changed = true;
    }
    if (!Array.isArray(user.tasks)) {
      user.tasks = [];
      changed = true;
    }
    if (!Array.isArray(user.deadlines)) {
      user.deadlines = [];
      changed = true;
    }
    return changed;
  }

  function mostCommon(values) {
    if (!values.length) return null;
    const counts = {};
    values.forEach(value => { counts[value] = (counts[value] || 0) + 1; });
    return Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  }

  function colourFor(subject) {
    return SUBJECT_COLOURS[subject] || SUBJECT_COLOURS.Other;
  }

  function formatTime(seconds) {
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function heatLevel(minutes) {
    if (!minutes) return 0;
    if (minutes < 30) return 1;
    if (minutes < 60) return 2;
    if (minutes < 120) return 3;
    return 4;
  }

  function updateClock() {
    const now = new Date();
    $('clockDate').textContent = DAYS[now.getDay()] + ' ' + pad(now.getDate()) + ' ' + MONTHS[now.getMonth()] + ' ' + now.getFullYear();
    $('clock').textContent = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
  }

  function savedTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (isNaN(date.getTime())) return '';
    return pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    return String(Date.now()) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function daysUntil(key) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
    const parts = key.split('-').map(Number);
    const now = new Date();
    const targetUTC = Date.UTC(parts[0], parts[1] - 1, parts[2]);
    const todayUTC = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((targetUTC - todayUTC) / 86400000);
  }

  function deadlineLabel(days) {
    if (days === null) return '';
    if (days === 0) return t('deadline.today');
    if (days === 1) return t('deadline.tomorrow');
    if (days < 0) return t('deadline.overdue', { days: Math.abs(days) });
    return t('deadline.days', { days: days });
  }

  /* ---------- Language ---------- */
  function applyTranslations() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    DAYS = DAYS_I18N[lang] || DAYS_I18N.en;
    MONTHS = MONTHS_I18N[lang] || MONTHS_I18N.en;

    document.title = t('meta.title');
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = t('meta.description');

    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
    document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });

    $('langSwitch').querySelectorAll('button').forEach(button =>
      button.classList.toggle('active', button.dataset.lang === lang)
    );
    updateClock();
  }

  function setLang(next) {
    if (next === lang) return;
    lang = next;
    saveLang();
    applyTranslations();
    buildPickers();
    buildHistoryFilter();
    buildTaskSubjectOptions();
    selectLevel(chosenLevel);
    updateSubjectButtons();
    setMode(mode);
    if (current) {
      render();
      if (timerRunning) {
        $('timerNote').textContent = timerMode === 'focus' ? t('timer.runningFocus') : t('timer.runningBreak');
      }
    }
  }

  $('langSwitch').addEventListener('click', event => {
    const button = event.target.closest('button[data-lang]');
    if (button) setLang(button.dataset.lang);
  });

  /* ---------- Pickers ---------- */
  function buildPickers() {
    const levelBox = $('levels');
    levelBox.replaceChildren();
    LEVELS.forEach(level => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'level';
      button.dataset.level = level.key;
      button.style.setProperty('--level-colour', level.color);
      button.style.setProperty('--level-soft', level.color + '22');

      const dot = document.createElement('i');
      const label = document.createElement('span');
      label.textContent = levelLabel(level.key);
      button.append(dot, label);
      button.addEventListener('click', () => selectLevel(level.key));
      levelBox.appendChild(button);
    });

    const tagBox = $('tags');
    tagBox.replaceChildren();
    SUBJECTS.forEach(name => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tag';
      button.dataset.tag = name;
      button.textContent = subjectLabel(name);
      button.addEventListener('click', () => toggleSubject(name));
      tagBox.appendChild(button);
    });
  }

  function selectLevel(key) {
    chosenLevel = key;
    document.querySelectorAll('.levels .level').forEach(button =>
      button.classList.toggle('selected', button.dataset.level === key)
    );
  }

  function updateSubjectButtons() {
    $('tags').querySelectorAll('button').forEach(button =>
      button.classList.toggle('selected', chosenSubjects.indexOf(button.dataset.tag) !== -1)
    );
  }

  function toggleSubject(name) {
    const index = chosenSubjects.indexOf(name);
    if (index === -1) chosenSubjects.push(name);
    else chosenSubjects.splice(index, 1);
    updateSubjectButtons();
  }

  function buildHistoryFilter() {
    const select = $('historyFilter');
    const previous = select.value;
    select.replaceChildren();
    const all = document.createElement('option');
    all.value = '';
    all.textContent = t('hist.all');
    select.appendChild(all);
    SUBJECTS.forEach(name => {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = subjectLabel(name);
      select.appendChild(option);
    });
    select.value = previous;
  }

  function buildTaskSubjectOptions() {
    const select = $('taskSubject');
    const previous = select.value;
    select.replaceChildren();
    const any = document.createElement('option');
    any.value = '';
    any.textContent = t('task.any');
    select.appendChild(any);
    SUBJECTS.forEach(name => {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = subjectLabel(name);
      select.appendChild(option);
    });
    select.value = previous;
  }

  /* ---------- Login ---------- */
  function setMode(next) {
    mode = next;
    $('authSubmitLabel').textContent = t(mode === 'login' ? 'auth.enter' : 'auth.create');
    $('toggleMode').textContent = t(mode === 'login' ? 'auth.toggleLogin' : 'auth.toggleRegister');
    const note = $('authNote');
    note.textContent = t(mode === 'login' ? 'auth.noteLogin' : 'auth.noteRegister');
    note.classList.remove('error');
    $('cardKind').textContent = t(mode === 'login' ? 'auth.cardLogin' : 'auth.cardRegister');
    $('password').type = 'password';
    $('showPassword').textContent = t('auth.show');
    authCard.classList.remove('accepted');
  }

  $('toggleMode').addEventListener('click', () => setMode(mode === 'login' ? 'register' : 'login'));

  if (!reduced) {
    authCard.addEventListener('pointermove', event => {
      const rect = authCard.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      authCard.style.setProperty('--ry', (x * 12).toFixed(2) + 'deg');
      authCard.style.setProperty('--rx', (-y * 9).toFixed(2) + 'deg');
    });
    authCard.addEventListener('pointerleave', () => {
      authCard.style.setProperty('--rx', '0deg');
      authCard.style.setProperty('--ry', '0deg');
    });
  }

  $('showPassword').addEventListener('click', () => {
    const input = $('password');
    const reveal = input.type === 'password';
    input.type = reveal ? 'text' : 'password';
    $('showPassword').textContent = t(reveal ? 'auth.hide' : 'auth.show');
  });

  $('authForm').addEventListener('submit', event => {
    event.preventDefault();
    const email = $('email').value.trim().toLowerCase();
    const password = $('password').value;
    const note = $('authNote');
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!validEmail || password.length < 6) {
      note.textContent = t('auth.errInvalid');
      note.classList.add('error');
      return;
    }

    if (mode === 'register') {
      if (users[email]) {
        note.textContent = t('auth.errTaken');
        note.classList.add('error');
        return;
      }
      users[email] = { email: email, password: password, goalHours: 10, entries: {}, tasks: [], deadlines: [] };
    } else {
      if (!users[email] || users[email].password !== password) {
        note.textContent = t('auth.errWrong');
        note.classList.add('error');
        return;
      }
    }

    saveUsers();
    session = email;
    saveSession();
    $('password').value = '';

    if (reduced) {
      showApp();
      return;
    }
    authCard.classList.add('accepted');
    setTimeout(showApp, 430);
  });

  $('logout').addEventListener('click', () => {
    stopTimer();
    session = null;
    current = null;
    saveSession();
    app.hidden = true;
    auth.hidden = false;
    $('password').value = '';
    $('minutes').value = '';
    $('note').value = '';
    $('historyFilter').value = '';
    $('taskTitle').value = '';
    $('deadlineTitle').value = '';
    $('deadlineDate').value = '';
    chosenSubjects = [];
    updateSubjectButtons();
    setMode('login');
    $('authNote').textContent = t('auth.loggedOut');
    $('email').focus();
  });

  function showApp() {
    current = users[session];
    if (!current) {
      session = null;
      saveSession();
      auth.hidden = false;
      app.hidden = true;
      return;
    }
    auth.hidden = true;
    app.hidden = false;
    if (normaliseUser(current)) saveUsers();
    $('hello').textContent = t('hello') + ', ' + (current.email.split('@')[0] || t('hello.friend'));
    render();
  }

  /* ---------- Summary ---------- */
  function currentStreak() {
    let day = new Date();
    day.setHours(0, 0, 0, 0);
    if (!entryFor(day)) day = addDays(day, -1);

    let count = 0;
    while (entryFor(day)) {
      count++;
      day = addDays(day, -1);
    }
    return count;
  }

  function renderNumbers(weekEntries) {
    const minutes = weekEntries.reduce((sum, entry) => sum + (Number(entry.minutes) || 0), 0);
    const goalHours = current.goalHours;
    const progress = Math.min(1, minutes / (goalHours * 60));
    const ring = $('goalRing');

    ring.style.strokeDasharray = String(RING_CIRCUMFERENCE);
    ring.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - progress));
    ring.style.stroke = progress >= 1 ? '#5eead4' : 'var(--accent)';
    $('goalPercent').textContent = Math.round(progress * 100) + '%';
    $('goalText').textContent = (minutes / 60).toFixed(1).replace(/\.0$/, '') + ' / ' + goalHours + 'h';
    $('weekGoal').value = String(goalHours);

    $('streak').textContent = String(currentStreak());
    $('hours').textContent = (minutes / 60).toFixed(1).replace(/\.0$/, '') + 'h';
    $('sessions').textContent = String(Object.keys(current.entries || {}).length);
  }

  function renderWeek(weekEntries) {
    const box = $('week');
    box.replaceChildren();
    const values = lastDays(7).map(date => {
      const entry = entryFor(date);
      return { date: date, minutes: entry ? Number(entry.minutes) || 0 : 0, entry: entry };
    });
    const max = Math.max(60, Math.max.apply(null, values.map(item => item.minutes)));

    values.forEach(item => {
      const day = document.createElement('div');
      day.className = 'bar-day' + (item.entry ? '' : ' empty');
      day.style.setProperty('--height', item.minutes ? Math.max(4, (item.minutes / max) * 100) + '%' : '0%');

      const track = document.createElement('div');
      track.className = 'bar-track';
      const fill = document.createElement('div');
      fill.className = 'bar-fill';
      track.appendChild(fill);

      const label = document.createElement('span');
      label.className = 'day';
      label.textContent = DAYS[item.date.getDay()];

      day.append(track, label);
      box.appendChild(day);
    });

    if (!weekEntries.length) {
      $('patternNote').textContent = t('week.none');
      return;
    }

    const subjects = weekEntries.reduce((all, entry) => all.concat(Array.isArray(entry.subjects) ? entry.subjects : []), []);
    const subject = mostCommon(subjects);
    const hours = (weekEntries.reduce((sum, entry) => sum + (Number(entry.minutes) || 0), 0) / 60).toFixed(1).replace(/\.0$/, '');
    $('patternNote').textContent =
      (subject ? t('week.mostly', { subject: subjectLabel(subject) }) + ' · ' : '') +
      t('week.hours', { hours: hours });
  }

  function renderBreakdown(weekEntries) {
    const donut = $('donut');
    const list = $('subjectList');
    list.replaceChildren();

    const totals = {};
    weekEntries.forEach(entry => {
      const minutes = Number(entry.minutes) || 0;
      (entry.subjects || []).forEach(subject => {
        totals[subject] = (totals[subject] || 0) + minutes;
      });
    });

    const total = Object.keys(totals).reduce((sum, key) => sum + totals[key], 0);
    if (!total) {
      donut.style.background = 'rgba(244,242,237,.08)';
      $('donutTotal').textContent = '0h';
      const empty = document.createElement('p');
      empty.className = 'subject-empty';
      empty.textContent = t('donut.empty');
      list.appendChild(empty);
      return;
    }

    const sorted = Object.keys(totals).sort((a, b) => totals[b] - totals[a]);
    let cursor = 0;
    const slices = sorted.map(subject => {
      const start = cursor;
      cursor += (totals[subject] / total) * 100;
      return colourFor(subject) + ' ' + start.toFixed(2) + '% ' + cursor.toFixed(2) + '%';
    });
    donut.style.background = 'conic-gradient(' + slices.join(',') + ')';
    $('donutTotal').textContent = (total / 60).toFixed(1).replace(/\.0$/, '') + 'h';

    sorted.forEach(subject => {
      const row = document.createElement('div');
      row.className = 'subject-row';
      row.style.setProperty('--subject-colour', colourFor(subject));

      const dot = document.createElement('i');
      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = subjectLabel(subject);
      const value = document.createElement('span');
      value.className = 'val';
      value.textContent = Math.round((totals[subject] / total) * 100) + '% · ' +
        (totals[subject] / 60).toFixed(1).replace(/\.0$/, '') + 'h';

      row.append(dot, name, value);
      list.appendChild(row);
    });
  }

  function renderHeatmap() {
    const box = $('heatmap');
    box.replaceChildren();
    const days = lastDays(HEAT_DAYS);
    let active = 0;
    let total = 0;

    days.forEach(date => {
      const entry = entryFor(date);
      const minutes = entry ? Number(entry.minutes) || 0 : 0;
      if (minutes > 0) { active++; total += minutes; }

      const cell = document.createElement('span');
      cell.className = 'heat-cell l' + heatLevel(minutes);
      cell.title = DAYS[date.getDay()] + ' ' + (date.getMonth() + 1) + '/' + date.getDate() +
        ' — ' + minutes + 'm';
      box.appendChild(cell);
    });

    $('heatmapNote').textContent = active + ' ' + t('heat.active') + ' · ' +
      (total / 60).toFixed(1).replace(/\.0$/, '') + 'h';
  }

  function renderBadges(weekEntries) {
    const box = $('badges');
    box.replaceChildren();

    const streak = currentStreak();
    const weekMinutes = weekEntries.reduce((sum, entry) => sum + (Number(entry.minutes) || 0), 0);
    const tried = {};
    Object.keys(current.entries || {}).forEach(key => {
      (current.entries[key].subjects || []).forEach(subject => { tried[subject] = true; });
    });

    const list = [
      { icon: '🔥', name: t('badge.streak.name'), desc: t('badge.streak.desc'), earned: streak >= 7 },
      { icon: '⏱️', name: t('badge.week.name'), desc: t('badge.week.desc'), earned: weekMinutes >= 600 },
      { icon: '🎯', name: t('badge.subjects.name'), desc: t('badge.subjects.desc'), earned: Object.keys(tried).length >= 5 }
    ];

    list.forEach(item => {
      const badge = document.createElement('div');
      badge.className = 'badge ' + (item.earned ? 'earned' : 'locked');

      const icon = document.createElement('div');
      icon.className = 'badge-icon';
      icon.textContent = item.icon;

      const copy = document.createElement('div');
      copy.className = 'badge-copy';
      const name = document.createElement('strong');
      name.textContent = item.name;
      const desc = document.createElement('span');
      desc.textContent = item.earned ? t('badge.unlocked') : item.desc;
      copy.append(name, desc);

      badge.append(icon, copy);
      box.appendChild(badge);
    });

    const earned = list.filter(item => item.earned).length;
    $('badgeCount').textContent = earned + ' / ' + list.length + ' ' + t('badge.count');
  }

  function drawChart(values) {
    const canvas = $('chart');
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const width = rect.width;
    const height = rect.height;
    const pad = { left: 42, right: 14, top: 16, bottom: 28 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    const max = Math.max(60, Math.max.apply(null, values.map(item => item.minutes)) * 1.1);
    const y = minutes => pad.top + plotH - (minutes / max) * plotH;
    const slot = plotW / 6;

    const styles = getComputedStyle(document.documentElement);
    const muted = styles.getPropertyValue('--muted').trim() || '#9aa3bb';
    const accent = styles.getPropertyValue('--accent').trim() || '#9b8cff';
    const line = styles.getPropertyValue('--line').trim() || 'rgba(244,242,237,.14)';
    const mono = styles.getPropertyValue('--mono').trim() || 'monospace';

    ctx.font = '10px ' + mono;
    ctx.fillStyle = muted;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    [0, max / 2, max].forEach(value => {
      const lineY = y(value);
      ctx.beginPath();
      ctx.moveTo(pad.left, lineY);
      ctx.lineTo(width - pad.right, lineY);
      ctx.strokeStyle = line;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillText(Math.round(value) + 'm', pad.left - 8, lineY);
    });

    const points = values.map((item, index) => {
      if (!item.entry || !item.minutes) return null;
      const level = levelByKey(item.entry.level) || LEVELS[2];
      return { x: pad.left + slot * index, y: y(item.minutes), colour: level.color };
    });

    ctx.beginPath();
    let drawing = false;
    points.forEach(point => {
      if (!point) { drawing = false; return; }
      if (!drawing) { ctx.moveTo(point.x, point.y); drawing = true; }
      else ctx.lineTo(point.x, point.y);
    });
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    points.forEach(point => {
      ctx.beginPath();
      ctx.arc(point.x, point.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = point.colour;
      ctx.fill();
      ctx.strokeStyle = '#0f1220';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    ctx.fillStyle = muted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    values.forEach((item, index) => {
      ctx.fillText(DAYS[item.date.getDay()], pad.left + slot * index, height - pad.bottom + 8);
    });
  }

  function renderHistory() {
    const box = $('history');
    box.replaceChildren();
    const filter = $('historyFilter').value;
    const keys = Object.keys(current.entries || {}).sort().reverse().filter(key => {
      if (!filter) return true;
      return (current.entries[key].subjects || []).indexOf(filter) !== -1;
    }).slice(0, 7);

    if (!keys.length) {
      const empty = document.createElement('p');
      empty.className = 'history-empty';
      empty.textContent = filter ? t('hist.none', { subject: subjectLabel(filter) }) : t('hist.empty');
      box.appendChild(empty);
      return;
    }

    keys.forEach(key => {
      const entry = current.entries[key];
      const date = parseKey(key);

      const row = document.createElement('div');
      row.className = 'line-item';

      const dateEl = document.createElement('span');
      dateEl.className = 'date';
      dateEl.textContent = DAYS[date.getDay()] + ' ' + date.getDate();
      const time = savedTime(entry.savedAt);
      if (time) {
        const timeEl = document.createElement('small');
        timeEl.textContent = time;
        dateEl.appendChild(timeEl);
      }

      const amount = document.createElement('span');
      amount.className = 'amount';
      amount.textContent = (Number(entry.minutes) || 0) + 'm';

      const text = document.createElement('span');
      text.className = 'text';
      text.textContent = entry.note || t('hist.noNote');
      text.title = entry.note || '';

      const meta = document.createElement('span');
      meta.className = 'meta';
      meta.textContent = (entry.subjects || []).map(subjectLabel).join(', ') || '—';

      row.append(dateEl, amount, text, meta);
      box.appendChild(row);
    });
  }

  function renderTasks() {
    if (!current) return;
    const box = $('taskList');
    box.replaceChildren();
    const tasks = Array.isArray(current.tasks) ? current.tasks : [];
    const done = tasks.filter(task => task && task.done).length;
    $('taskCount').textContent = t('task.count', { done: done, total: tasks.length });

    if (!tasks.length) {
      const empty = document.createElement('p');
      empty.className = 'task-empty';
      empty.textContent = t('task.empty');
      box.appendChild(empty);
      return;
    }

    tasks.forEach(task => {
      if (!task) return;
      const row = document.createElement('div');
      row.className = 'task-item' + (task.done ? ' done' : '');

      const check = document.createElement('input');
      check.type = 'checkbox';
      check.className = 'task-check';
      check.dataset.id = task.id;
      check.checked = Boolean(task.done);
      check.setAttribute('aria-label', t('task.toggleAria') + ': ' + task.title);

      const title = document.createElement('span');
      title.className = 'task-title';
      title.textContent = task.title || '';
      title.title = task.title || '';

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'icon-button';
      remove.dataset.removeTask = task.id;
      remove.setAttribute('aria-label', t('task.deleteAria') + ': ' + (task.title || ''));
      remove.textContent = '×';

      row.append(check, title);
      if (task.subject) {
        const subject = document.createElement('span');
        subject.className = 'task-subject';
        subject.textContent = subjectLabel(task.subject);
        row.appendChild(subject);
      }
      row.appendChild(remove);
      box.appendChild(row);
    });
  }

  function renderDeadlines() {
    if (!current) return;
    const box = $('deadlineList');
    box.replaceChildren();
    $('deadlineDate').min = dateKey(new Date());

    const deadlines = (Array.isArray(current.deadlines) ? current.deadlines : [])
      .filter(item => item && /^\d{4}-\d{2}-\d{2}$/.test(item.date))
      .sort((a, b) => a.date.localeCompare(b.date));
    const upcoming = deadlines.filter(item => daysUntil(item.date) >= 0).length;
    $('deadlineCount').textContent = t('deadline.count', { count: upcoming });

    if (!deadlines.length) {
      const empty = document.createElement('p');
      empty.className = 'deadline-empty';
      empty.textContent = t('deadline.empty');
      box.appendChild(empty);
      return;
    }

    deadlines.forEach(item => {
      const row = document.createElement('div');
      row.className = 'deadline-item';

      const date = parseKey(item.date);
      const dateEl = document.createElement('span');
      dateEl.className = 'deadline-date';
      dateEl.textContent = date.getDate() + ' ' + MONTHS[date.getMonth()];

      const title = document.createElement('span');
      title.className = 'deadline-title';
      title.textContent = item.title || '';
      title.title = item.title || '';

      const badge = document.createElement('span');
      const days = daysUntil(item.date);
      badge.className = 'deadline-days' + (days < 0 ? ' late' : days <= 3 ? ' soon' : '');
      badge.textContent = deadlineLabel(days);

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'icon-button';
      remove.dataset.removeDeadline = item.id;
      remove.setAttribute('aria-label', t('deadline.deleteAria') + ': ' + (item.title || ''));
      remove.textContent = '×';

      row.append(dateEl, title, badge, remove);
      box.appendChild(row);
    });
  }

  function render() {
    if (!current) return;
    const weekEntries = lastDays(7).map(entryFor).filter(Boolean);
    const values = lastDays(7).map(date => {
      const entry = entryFor(date);
      return { date: date, entry: entry, minutes: entry ? Number(entry.minutes) || 0 : 0 };
    });
    const todayEntry = entryFor(new Date());

    if (todayEntry) {
      $('minutes').value = String(todayEntry.minutes || 0);
      chosenLevel = todayEntry.level || 'steady';
      chosenSubjects = Array.isArray(todayEntry.subjects) ? todayEntry.subjects.slice() : [];
      $('note').value = todayEntry.note || '';
    }

    selectLevel(chosenLevel);
    updateSubjectButtons();
    $('todayLabel').textContent = todayEntry
      ? t('today.saved', { time: savedTime(todayEntry.savedAt) || t('today.todayWord') })
      : t('today.notLogged');
    $('note').placeholder = t(todayEntry ? 'today.noteEditPh' : 'today.notePh');

    renderTasks();
    renderDeadlines();
    renderNumbers(weekEntries);
    renderWeek(weekEntries);
    drawChart(values);
    renderBreakdown(weekEntries);
    renderHeatmap();
    renderBadges(weekEntries);
    renderHistory();
  }

  /* ---------- Save ---------- */
  $('saveEntry').addEventListener('click', () => {
    if (!current) return;
    const minutes = Math.max(0, Math.min(1440, Math.floor(Number($('minutes').value) || 0)));
    current.entries = current.entries || {};
    current.entries[dateKey(new Date())] = {
      minutes: minutes,
      level: chosenLevel,
      subjects: chosenSubjects.slice(),
      note: $('note').value.trim(),
      savedAt: new Date().toISOString()
    };
    saveUsers();
    render();
  });

  $('minutes').addEventListener('keydown', event => {
    if (event.key === 'Enter') $('saveEntry').click();
  });

  $('historyFilter').addEventListener('change', renderHistory);

  /* ---------- Study plan ---------- */
  $('taskForm').addEventListener('submit', event => {
    event.preventDefault();
    if (!current) return;
    const title = $('taskTitle').value.trim();
    if (!title) return;
    current.tasks = Array.isArray(current.tasks) ? current.tasks : [];
    current.tasks.unshift({
      id: makeId(),
      title: title,
      subject: $('taskSubject').value,
      done: false,
      createdAt: new Date().toISOString()
    });
    $('taskTitle').value = '';
    saveUsers();
    renderTasks();
    $('taskTitle').focus();
  });

  $('taskList').addEventListener('change', event => {
    const box = event.target.closest('.task-check');
    if (!box || !current) return;
    const task = (current.tasks || []).find(item => item && item.id === box.dataset.id);
    if (!task) return;
    task.done = box.checked;
    saveUsers();
    renderTasks();
  });

  $('taskList').addEventListener('click', event => {
    const button = event.target.closest('button[data-remove-task]');
    if (!button || !current) return;
    current.tasks = (current.tasks || []).filter(task => task && task.id !== button.dataset.removeTask);
    saveUsers();
    renderTasks();
  });

  /* ---------- Deadlines ---------- */
  $('deadlineForm').addEventListener('submit', event => {
    event.preventDefault();
    if (!current) return;
    const title = $('deadlineTitle').value.trim();
    const date = $('deadlineDate').value;
    if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    current.deadlines = Array.isArray(current.deadlines) ? current.deadlines : [];
    current.deadlines.push({
      id: makeId(),
      title: title,
      date: date,
      createdAt: new Date().toISOString()
    });
    $('deadlineTitle').value = '';
    $('deadlineDate').value = '';
    saveUsers();
    renderDeadlines();
    $('deadlineTitle').focus();
  });

  $('deadlineList').addEventListener('click', event => {
    const button = event.target.closest('button[data-remove-deadline]');
    if (!button || !current) return;
    current.deadlines = (current.deadlines || []).filter(item => item && item.id !== button.dataset.removeDeadline);
    saveUsers();
    renderDeadlines();
  });

  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      if (!current) return;
      const values = lastDays(7).map(date => {
        const entry = entryFor(date);
        return { date: date, entry: entry, minutes: entry ? Number(entry.minutes) || 0 : 0 };
      });
      drawChart(values);
    }).observe($('chart'));
  }

  /* ---------- Pomodoro ---------- */
  function updateTimerDisplay() {
    $('timerDisplay').textContent = formatTime(timerSeconds);
    $('timerStatus').textContent = t(timerMode === 'focus' ? 'timer.focus' : 'timer.break') + ' / ' + Math.ceil(timerSeconds / 60);
    $('timerStart').textContent = t(timerRunning ? 'timer.pause' : 'timer.start');
  }

  function stopTimer() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
    timerRunning = false;
    timerMode = 'focus';
    timerSeconds = 25 * 60;
    updateTimerDisplay();
  }

  function timerComplete() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
    timerRunning = false;

    if (timerMode === 'focus') {
      const minutes = Math.max(0, Number($('minutes').value) || 0);
      $('minutes').value = String(clamp(minutes + 25, 0, 1440));
      if (!$('note').value.trim()) $('note').value = t('timer.autoNote');
      $('timerNote').textContent = t('timer.doneFocus');
      timerMode = 'break';
      timerSeconds = 5 * 60;
    } else {
      $('timerNote').textContent = t('timer.doneBreak');
      timerMode = 'focus';
      timerSeconds = 25 * 60;
    }
    updateTimerDisplay();
  }

  function tick() {
    timerSeconds = Math.max(0, timerSeconds - 1);
    updateTimerDisplay();
    if (timerSeconds === 0) timerComplete();
  }

  $('timerStart').addEventListener('click', () => {
    if (timerRunning) {
      clearInterval(timerId);
      timerId = null;
      timerRunning = false;
      $('timerNote').textContent = t('timer.paused');
    } else {
      timerRunning = true;
      timerId = setInterval(tick, 1000);
      $('timerNote').textContent = t(timerMode === 'focus' ? 'timer.runningFocus' : 'timer.runningBreak');
    }
    updateTimerDisplay();
  });

  $('timerReset').addEventListener('click', () => {
    stopTimer();
    $('timerNote').textContent = t('timer.note');
  });

  /* ---------- Weekly goal ---------- */
  $('weekGoal').addEventListener('change', () => {
    if (!current) return;
    const value = clamp(Math.floor(Number($('weekGoal').value) || 10), 1, 80);
    current.goalHours = value;
    saveUsers();
    render();
  });

  /* ---------- Export CSV ---------- */
  function exportCsv() {
    const keys = Object.keys(current.entries || {}).sort().reverse();
    const rows = [[t('csv.date'), t('csv.saved'), t('csv.minutes'), t('csv.focus'), t('csv.subjects'), t('csv.note')]];

    keys.forEach(key => {
      const entry = current.entries[key];
      const level = levelByKey(entry.level);
      rows.push([
        key,
        entry.savedAt ? new Date(entry.savedAt).toLocaleString() : '',
        String(Number(entry.minutes) || 0),
        level ? levelLabel(level.key) : '',
        (entry.subjects || []).map(subjectLabel).join('; '),
        entry.note || ''
      ]);
    });

    const csv = rows.map(row => row.map(value =>
      '"' + String(value).replace(/"/g, '""') + '"'
    ).join(',')).join('\r\n');

    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'focusline-' + dateKey(new Date()) + '.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  $('exportCsv').addEventListener('click', () => {
    if (current) exportCsv();
  });

  /* ---------- Start ---------- */
  applyTranslations();
  buildPickers();
  buildHistoryFilter();
  buildTaskSubjectOptions();
  updateTimerDisplay();
  setMode('login');
  setInterval(updateClock, 1000);
  if (session && users[session]) showApp();
})();
