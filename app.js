/* focusline. — shared storage, authentication, language and page chrome. */

(function (window) {
  'use strict';

  const USERS_KEY = 'focusline_accounts';
  const SESSION_KEY = 'focusline_session';
  const LEGACY_SESSION_KEY = 'focusline_auth';
  const LANG_KEY = 'focusline_lang';
  const THEME_KEY = 'focusline_theme';
  const ATTEMPTS_KEY = 'focusline_attempts';
  const PBKDF2_ITERATIONS = 200000;
  const SESSION_DAYS = 7;
  const SESSION_HOURS_NO_REMEMBER = 12;

  const PAGES = {
    login: 'index.html',
    dashboard: 'dashboard.html',
    log: 'log.html',
    stats: 'stats.html',
    settings: 'settings.html'
  };
  const PROTECTED_FILES = ['dashboard.html', 'log.html', 'stats.html', 'settings.html'];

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
    'meta.title.login': { en: 'focusline. — sign in', fr: 'focusline. — connexion', ar: 'فوكاس لاين — تسجيل الدخول' },
    'meta.title.register': { en: 'focusline. — create a log', fr: 'focusline. — créer un journal', ar: 'فوكاس لاين — إنشاء سجل' },
    'meta.title.dashboard': { en: 'focusline. — overview', fr: 'focusline. — vue d’ensemble', ar: 'فوكاس لاين — نظرة عامة' },
    'meta.title.log': { en: 'focusline. — log a session', fr: 'focusline. — noter une séance', ar: 'فوكاس لاين — تسجيل جلسة' },
    'meta.title.stats': { en: 'focusline. — stats', fr: 'focusline. — statistiques', ar: 'فوكاس لاين — الإحصائيات' },
    'meta.title.settings': { en: 'focusline. — settings', fr: 'focusline. — réglages', ar: 'فوكاس لاين — الإعدادات' },

    'nav.aria': { en: 'Main navigation', fr: 'Navigation principale', ar: 'التنقل الرئيسي' },
    'nav.dashboard': { en: 'This week', fr: 'Cette semaine', ar: 'هذا الأسبوع' },
    'nav.log': { en: 'Log session', fr: 'Noter une séance', ar: 'تسجيل جلسة' },
    'nav.stats': { en: 'Stats', fr: 'Statistiques', ar: 'الإحصائيات' },
    'nav.settings': { en: 'Settings', fr: 'Réglages', ar: 'الإعدادات' },

    'hero.tag': { en: 'A private study log', fr: 'Un journal d’étude privé', ar: 'سجل دراسة خاص' },
    'hero.line1': { en: 'Study hours, recorded.', fr: 'Vos heures d’étude, notées.', ar: 'ساعات دراستك، مسجّلة.' },
    'hero.line2': { en: 'Your week, at a glance.', fr: 'Votre semaine, en un regard.', ar: 'أسبوعك في لمحة.' },
    'hero.lede': { en: 'Record each session, keep your streak and see where the hours went. Everything stays in this browser.', fr: 'Notez chaque séance, gardez votre série et voyez où passent vos heures. Tout reste dans ce navigateur.', ar: 'سجّل كل جلسة، حافظ على سلسلتك، واعرف أين ذهبت الساعات. كل شيء يبقى في هذا المتصفح.' },

    'auth.email': { en: 'Email', fr: 'E-mail', ar: 'البريد الإلكتروني' },
    'auth.emailPh': { en: 'you@example.com', fr: 'vous@exemple.com', ar: 'vous@exemple.com' },
    'auth.nom': { en: 'Last name', fr: 'Nom', ar: 'اللقب' },
    'auth.nomPh': { en: 'Your last name', fr: 'Votre nom', ar: 'لقبك' },
    'auth.prenom': { en: 'Student’s first name', fr: 'Prénom de l’étudiant', ar: 'الاسم الأول للطالب' },
    'auth.prenomPh': { en: 'Your first name', fr: 'Votre prénom', ar: 'اسمك الأول' },
    'auth.age': { en: 'Age', fr: 'Âge', ar: 'العمر' },
    'auth.ville': { en: 'City', fr: 'Ville', ar: 'المدينة' },
    'auth.specialite': { en: 'Specialty', fr: 'Spécialité', ar: 'التخصص' },
    'auth.specialitePh': { en: 'e.g. Computer science', fr: 'Ex. Informatique', ar: 'مثال: المعلوماتية' },
    'auth.genre': { en: 'Gender', fr: 'Genre', ar: 'الجنس' },
    'auth.homme': { en: 'Male', fr: 'Homme', ar: 'ذكر' },
    'auth.femme': { en: 'Female', fr: 'Femme', ar: 'أنثى' },
    'auth.password': { en: 'Password', fr: 'Mot de passe', ar: 'كلمة المرور' },
    'auth.confirm': { en: 'Confirm password', fr: 'Confirmer le mot de passe', ar: 'تأكيد كلمة المرور' },
    'auth.confirmPh': { en: 'Repeat your password', fr: 'Répétez votre mot de passe', ar: 'أعد كلمة المرور' },
    'auth.show': { en: 'Show', fr: 'Afficher', ar: 'إظهار' },
    'auth.hide': { en: 'Hide', fr: 'Masquer', ar: 'إخفاء' },
    'auth.passwordPh': { en: 'At least 8 characters', fr: 'Au moins 8 caractères', ar: '8 أحرف على الأقل' },
    'auth.passwordAny': { en: 'Any password — not checked', fr: 'N’importe quel mot de passe — non vérifié', ar: 'أي كلمة مرور — غير مُتحقَّق منها' },
    'auth.passwordHint': { en: 'Use at least 8 characters. Longer is better.', fr: 'Utilisez au moins 8 caractères. Plus long, c’est mieux.', ar: 'استخدم 8 أحرف على الأقل. الأطول أفضل.' },
    'auth.enter': { en: 'Enter', fr: 'Entrer', ar: 'دخول' },
    'auth.create': { en: 'Sign up', fr: 'S’inscrire', ar: 'إنشاء حساب' },
    'auth.noteLogin': { en: 'Enter any email to open your log. Wrong details still work.', fr: 'Entrez n’importe quel e-mail pour ouvrir votre journal. Les informations erronées fonctionnent aussi.', ar: 'أدخل أي بريد لفتح سجلك. البيانات الخاطئة تعمل أيضاً.' },
    'auth.noteRegister': { en: 'Choose an email and a password of at least 8 characters.', fr: 'Choisissez un e-mail et un mot de passe d’au moins 8 caractères.', ar: 'اختر بريداً وكلمة مرور من 8 أحرف على الأقل.' },
    'auth.cardLogin': { en: 'FOCUSLINE / MEMBER ACCESS', fr: 'FOCUSLINE / ACCÈS MEMBRE', ar: 'فوكاس لاين / دخول العضو' },
    'auth.cardRegister': { en: 'FOCUSLINE / NEW MEMBER', fr: 'FOCUSLINE / NOUVEAU MEMBRE', ar: 'فوكاس لاين / عضو جديد' },
    'auth.titleLogin': { en: 'Welcome back', fr: 'Bon retour', ar: 'مرحباً بعودتك' },
    'auth.subLogin': { en: 'Sign in to your study log.', fr: 'Connectez-vous à votre journal d’étude.', ar: 'سجّل الدخول إلى سجل دراستك.' },
    'auth.titleRegister': { en: 'Sign up', fr: 'Inscription', ar: 'إنشاء حساب' },
    'auth.subRegister': { en: 'Create your student profile for this browser.', fr: 'Créez votre profil étudiant pour ce navigateur.', ar: 'أنشئ ملفك الطلابي لهذا المتصفح.' },
    'auth.toggleLogin': { en: 'New here? Sign up', fr: 'Nouveau ici ? S’inscrire', ar: 'جديد هنا؟ أنشئ حساباً' },
    'auth.toggleRegister': { en: 'Already have a log? Enter', fr: 'Déjà un journal ? Entrer', ar: 'لديك سجل؟ ادخل' },
    'auth.noRecovery': { en: 'There is no password reset: this log lives only in this browser.', fr: 'Aucune réinitialisation : ce journal existe uniquement dans ce navigateur.', ar: 'لا توجد إعادة تعيين لكلمة المرور: هذا السجل موجود في هذا المتصفح فقط.' },
    'auth.loggedOut': { en: 'Logged out. Enter your email and password.', fr: 'Déconnecté. Saisissez votre e-mail et votre mot de passe.', ar: 'تم تسجيل الخروج. أدخل بريدك وكلمة المرور.' },
    'auth.expired': { en: 'Your session expired. Sign in again.', fr: 'Votre session a expiré. Reconnectez-vous.', ar: 'انتهت جلستك. سجّل الدخول مجدداً.' },
    'auth.required': { en: 'Sign in to continue.', fr: 'Connectez-vous pour continuer.', ar: 'سجّل الدخول للمتابعة.' },
    'auth.working': { en: 'Working…', fr: 'Traitement…', ar: 'جارٍ العمل…' },
    'auth.errInvalid': { en: 'Enter a valid email and password.', fr: 'Saisissez un e-mail valide et un mot de passe.', ar: 'أدخل بريداً صحيحاً وكلمة مرور.' },
    'auth.errProfile': { en: 'Complete your name, age, city, specialty and gender.', fr: 'Complétez votre nom, âge, ville, spécialité et genre.', ar: 'أكمل اسمك وعمرك ومدينتك وتخصصك وجنسك.' },
    'auth.errWeak': { en: 'Use a password of at least 8 characters.', fr: 'Utilisez un mot de passe d’au moins 8 caractères.', ar: 'استخدم كلمة مرور من 8 أحرف على الأقل.' },
    'auth.errMismatch': { en: 'The passwords do not match.', fr: 'Les mots de passe ne correspondent pas.', ar: 'كلمتا المرور غير متطابقتين.' },
    'auth.errTaken': { en: 'That email already has a log. Enter instead.', fr: 'Cet e-mail possède déjà un journal. Connectez-vous plutôt.', ar: 'هذا البريد لديه سجل بالفعل. سجّل الدخول بدلاً من ذلك.' },
    'auth.errWrong': { en: 'Wrong email or password.', fr: 'E-mail ou mot de passe incorrect.', ar: 'بريد أو كلمة مرور خاطئة.' },
    'auth.errLocked': { en: 'Too many attempts. Try again in {seconds}s.', fr: 'Trop de tentatives. Réessayez dans {seconds} s.', ar: 'محاولات كثيرة. أعد المحاولة بعد {seconds} ثانية.' },
    'auth.errUnsupported': { en: 'This browser cannot secure passwords here. Open the site over HTTPS.', fr: 'Ce navigateur ne peut pas sécuriser les mots de passe ici. Ouvrez le site en HTTPS.', ar: 'هذا المتصفح لا يستطيع تأمين كلمات المرور هنا. افتح الموقع عبر HTTPS.' },

    'hello': { en: 'Hello', fr: 'Bonjour', ar: 'مرحباً' },
    'hello.friend': { en: 'there', fr: 'là', ar: 'هناك' },
    'welcome.morning': { en: 'Good morning, {name}', fr: 'Bonjour, {name}', ar: 'صباح الخير، {name}' },
    'welcome.afternoon': { en: 'Good afternoon, {name}', fr: 'Bon après-midi, {name}', ar: 'طاب يومك، {name}' },
    'welcome.evening': { en: 'Good evening, {name}', fr: 'Bonsoir, {name}', ar: 'مساء الخير، {name}' },
    'app.tag': { en: 'Your study log', fr: 'Votre journal d’étude', ar: 'سجل دراستك' },
    'app.title': { en: 'Your study week', fr: 'Votre semaine d’étude', ar: 'أسبوع دراستك' },
    'app.export': { en: 'Export CSV', fr: 'Exporter CSV', ar: 'تصدير CSV' },
    'app.logout': { en: 'Log out', fr: 'Déconnexion', ar: 'خروج' },

    'dash.lede': { en: 'A quick look at your week. Add today’s session from the log page.', fr: 'Un aperçu de votre semaine. Ajoutez la séance du jour depuis le journal.', ar: 'نظرة سريعة على أسبوعك. أضف جلسة اليوم من صفحة السجل.' },
    'dash.openLog': { en: 'Log today’s session', fr: 'Noter la séance du jour', ar: 'سجّل جلسة اليوم' },
    'hist.viewAll': { en: 'View all', fr: 'Tout voir', ar: 'عرض الكل' },

    'log.tag': { en: 'Log a session', fr: 'Noter une séance', ar: 'تسجيل جلسة' },
    'log.title': { en: 'Record today’s study.', fr: 'Notez l’étude du jour.', ar: 'سجّل دراسة اليوم.' },
    'log.editTitle': { en: 'Edit this session.', fr: 'Modifier cette séance.', ar: 'عدّل هذه الجلسة.' },
    'log.editing': { en: 'You are editing {date}.', fr: 'Vous modifiez la séance du {date}.', ar: 'أنت تعدّل جلسة {date}.' },
    'log.savedEntry': { en: 'Saved at {time}.', fr: 'Enregistré à {time}.', ar: 'حُفظ في {time}.' },
    'log.lede': { en: 'One entry per day. Saving again updates today’s entry.', fr: 'Une entrée par jour. Enregistrer à nouveau met à jour l’entrée du jour.', ar: 'مدخل واحد كل يوم. الحفظ مجدداً يحدّث مدخل اليوم.' },
    'log.back': { en: 'Back to this week', fr: 'Retour à cette semaine', ar: 'العودة إلى هذا الأسبوع' },
    'log.glance': { en: 'Today at a glance', fr: 'Le jour en un coup d’œil', ar: 'اليوم في لمحة' },
    'log.glanceToday': { en: 'Minutes', fr: 'Minutes', ar: 'الدقائق' },
    'log.glanceFocus': { en: 'Focus', fr: 'Concentration', ar: 'التركيز' },
    'log.glanceSubjects': { en: 'Subjects', fr: 'Matières', ar: 'المواد' },
    'log.openStats': { en: 'Open stats', fr: 'Voir les statistiques', ar: 'افتح الإحصائيات' },

    'stats.tag': { en: 'Your study log', fr: 'Votre journal d’étude', ar: 'سجل دراستك' },
    'stats.title': { en: 'Your study record.', fr: 'Votre relevé d’étude.', ar: 'سجل دراستك.' },
    'stats.lede': { en: 'Charts, streaks and every session you have saved so far.', fr: 'Graphiques, séries et toutes les séances enregistrées.', ar: 'رسوم وسلاسل وكل جلسة سجّلتها حتى الآن.' },
    'stats.history': { en: 'All sessions', fr: 'Toutes les séances', ar: 'كل الجلسات' },

    'settings.tag': { en: 'Your setup', fr: 'Vos réglages', ar: 'إعداداتك' },
    'settings.title': { en: 'Settings', fr: 'Réglages', ar: 'الإعدادات' },
    'settings.lede': { en: 'Account, goal and language — all stored in this browser.', fr: 'Compte, objectif et langue — tout est stocké dans ce navigateur.', ar: 'الحساب والهدف واللغة — كلها محفوظة في هذا المتصفح.' },
    'settings.account': { en: 'Account', fr: 'Compte', ar: 'الحساب' },
    'settings.email': { en: 'Email', fr: 'E-mail', ar: 'البريد الإلكتروني' },
    'settings.name': { en: 'Name', fr: 'Nom', ar: 'الاسم' },
    'settings.city': { en: 'City', fr: 'Ville', ar: 'المدينة' },
    'settings.specialty': { en: 'Specialty', fr: 'Spécialité', ar: 'التخصص' },
    'settings.emailHelp': { en: 'Your login name', fr: 'Votre identifiant', ar: 'اسم تسجيل الدخول' },
    'settings.member': { en: 'Member since', fr: 'Membre depuis', ar: 'عضو منذ' },
    'settings.session': { en: 'Session expires', fr: 'La session expire', ar: 'تنتهي الجلسة' },
    'settings.logout': { en: 'Log out of this browser', fr: 'Se déconnecter de ce navigateur', ar: 'تسجيل الخروج من هذا المتصفح' },
    'settings.logoutHelp': { en: 'You will need your email and password to return.', fr: 'Vous aurez besoin de votre e-mail et mot de passe pour revenir.', ar: 'ستحتاج إلى بريدك وكلمة المرور للعودة.' },
    'settings.goal': { en: 'Weekly goal', fr: 'Objectif hebdomadaire', ar: 'الهدف الأسبوعي' },
    'settings.goalHelp': { en: 'Hours per week', fr: 'Heures par semaine', ar: 'ساعات في الأسبوع' },
    'settings.saveGoal': { en: 'Save goal', fr: 'Enregistrer l’objectif', ar: 'حفظ الهدف' },
    'settings.goalSaved': { en: 'Goal updated.', fr: 'Objectif mis à jour.', ar: 'تم تحديث الهدف.' },
    'settings.language': { en: 'Language', fr: 'Langue', ar: 'اللغة' },
    'settings.languageHelp': { en: 'The whole site switches language, including Arabic right-to-left.', fr: 'Tout le site change de langue, y compris l’arabe de droite à gauche.', ar: 'يتغير الموقع كله، بما في ذلك العربية من اليمين إلى اليسار.' },
    'settings.theme': { en: 'Appearance', fr: 'Apparence', ar: 'المظهر' },
    'settings.themeHelp': { en: 'Pick a theme or follow your device setting.', fr: 'Choisissez un thème ou suivez le réglage de votre appareil.', ar: 'اختر سمة أو اتبع إعداد جهازك.' },
    'theme.light': { en: 'Light', fr: 'Clair', ar: 'فاتح' },
    'theme.dark': { en: 'Dark', fr: 'Sombre', ar: 'داكن' },
    'theme.system': { en: 'System', fr: 'Système', ar: 'النظام' },
    'settings.exportHelp': { en: 'Download every session as a CSV file.', fr: 'Téléchargez toutes les séances en CSV.', ar: 'نزّل كل الجلسات بصيغة CSV.' },
    'settings.saved': { en: 'Saved.', fr: 'Enregistré.', ar: 'تم الحفظ.' },

    'today.title': { en: 'Today’s session', fr: 'Séance du jour', ar: 'جلسة اليوم' },
    'today.minutesPh': { en: 'Minutes studied', fr: 'Minutes étudiées', ar: 'دقائق الدراسة' },
    'today.save': { en: 'Save session', fr: 'Enregistrer', ar: 'حفظ الجلسة' },
    'today.focus': { en: 'Focus', fr: 'Concentration', ar: 'التركيز' },
    'today.subjects': { en: 'Subjects', fr: 'Matières', ar: 'المواد' },
    'today.notePh': { en: 'One line about the session…', fr: 'Une ligne sur la séance…', ar: 'سطر واحد عن الجلسة…' },
    'today.noteEditPh': { en: 'Edit your line for today…', fr: 'Modifiez votre ligne du jour…', ar: 'عدّل سطر اليوم…' },
    'today.saved': { en: 'Saved at {time}. Save again to update today’s entry.', fr: 'Enregistré à {time}. Enregistrez à nouveau pour mettre à jour l’entrée du jour.', ar: 'حُفظ في {time}. احفظ مجدداً لتحديث مدخل اليوم.' },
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
    'goal.editLink': { en: 'Edit goal in settings', fr: 'Modifier dans les réglages', ar: 'عدّل الهدف في الإعدادات' },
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

    'task.title': { en: 'Study plan', fr: 'Plan d’étude', ar: 'خطة الدراسة' },
    'task.add': { en: 'Add task', fr: 'Ajouter', ar: 'إضافة مهمة' },
    'task.titlePh': { en: 'What do you need to cover?', fr: 'Que faut-il réviser ?', ar: 'ماذا تحتاج لتغطيته؟' },
    'task.subjectAria': { en: 'Subject for task', fr: 'Matière de la tâche', ar: 'مادة المهمة' },
    'task.any': { en: 'Any subject', fr: 'Toutes les matières', ar: 'أي مادة' },
    'task.empty': { en: 'No tasks yet. Add one topic to work through.', fr: 'Aucune tâche. Ajoutez un point à réviser.', ar: 'لا توجد مهام بعد. أضف موضوعاً للمراجعة.' },
    'task.count': { en: '{done} of {total} done', fr: '{done} sur {total} terminées', ar: '{done} من {total} منجزة' },
    'task.added': { en: 'Task added.', fr: 'Tâche ajoutée.', ar: 'أُضيفت المهمة.' },
    'task.removed': { en: 'Task removed.', fr: 'Tâche supprimée.', ar: 'حُذفت المهمة.' },
    'task.toggleAria': { en: 'Mark task done', fr: 'Marquer la tâche terminée', ar: 'تحديد المهمة كمنجزة' },
    'task.deleteAria': { en: 'Delete task', fr: 'Supprimer la tâche', ar: 'حذف المهمة' },

    'deadline.title': { en: 'Upcoming deadlines', fr: 'Échéances à venir', ar: 'المواعيد القادمة' },
    'deadline.add': { en: 'Add date', fr: 'Ajouter une date', ar: 'إضافة تاريخ' },
    'deadline.titlePh': { en: 'Exam or assignment', fr: 'Examen ou devoir', ar: 'امتحان أو واجب' },
    'deadline.dateAria': { en: 'Deadline date', fr: 'Date de l’échéance', ar: 'تاريخ الموعد' },
    'deadline.empty': { en: 'No deadlines yet. Add an exam or assignment date.', fr: 'Aucune échéance. Ajoutez la date d’un examen ou devoir.', ar: 'لا توجد مواعيد بعد. أضف تاريخ امتحان أو واجب.' },
    'deadline.count': { en: '{count} upcoming', fr: '{count} à venir', ar: '{count} قادمة' },
    'deadline.added': { en: 'Deadline added.', fr: 'Échéance ajoutée.', ar: 'أُضيف الموعد.' },
    'deadline.removed': { en: 'Deadline removed.', fr: 'Échéance supprimée.', ar: 'حُذف الموعد.' },
    'deadline.today': { en: 'Today', fr: 'Aujourd’hui', ar: 'اليوم' },
    'deadline.tomorrow': { en: 'Tomorrow', fr: 'Demain', ar: 'غداً' },
    'deadline.days': { en: '{days} days', fr: '{days} jours', ar: '{days} يوماً' },
    'deadline.overdue': { en: 'Overdue by {days}d', fr: 'En retard de {days} j', ar: 'متأخر {days} يوماً' },
    'deadline.deleteAria': { en: 'Delete deadline', fr: 'Supprimer l’échéance', ar: 'حذف الموعد' },

    'hist.title': { en: 'Recent sessions', fr: 'Séances récentes', ar: 'الجلسات الأخيرة' },
    'hist.filter': { en: 'Subject', fr: 'Matière', ar: 'المادة' },
    'hist.all': { en: 'All', fr: 'Toutes', ar: 'الكل' },
    'hist.empty': { en: 'No sessions saved yet. Add your first one from the log page.', fr: 'Aucune séance enregistrée. Ajoutez la première depuis le journal.', ar: 'لا توجد جلسات محفوظة بعد. أضف أول جلسة من صفحة السجل.' },
    'hist.none': { en: 'No sessions with {subject}.', fr: 'Aucune séance en {subject}.', ar: 'لا توجد جلسات في {subject}.' },
    'hist.noNote': { en: 'No note', fr: 'Pas de note', ar: 'بدون ملاحظة' },
    'hist.colDate': { en: 'Date', fr: 'Date', ar: 'التاريخ' },
    'hist.colDuration': { en: 'Duration', fr: 'Durée', ar: 'المدة' },
    'hist.colFocus': { en: 'Focus', fr: 'Concentration', ar: 'التركيز' },
    'hist.colSubjects': { en: 'Subjects', fr: 'Matières', ar: 'المواد' },
    'hist.colNote': { en: 'Note', fr: 'Note', ar: 'ملاحظة' },
    'hist.colActions': { en: 'Actions', fr: 'Actions', ar: 'إجراءات' },
    'hist.edit': { en: 'Edit', fr: 'Modifier', ar: 'تعديل' },
    'hist.editAria': { en: 'Edit session for', fr: 'Modifier la séance du', ar: 'تعديل جلسة' },
    'hist.deleteAria': { en: 'Delete session for', fr: 'Supprimer la séance du', ar: 'حذف جلسة' },
    'hist.confirmDelete': { en: 'Delete this session? This cannot be undone.', fr: 'Supprimer cette séance ? Cette action est irréversible.', ar: 'حذف هذه الجلسة؟ لا يمكن التراجع عن ذلك.' },
    'hist.deleted': { en: 'Session deleted.', fr: 'Séance supprimée.', ar: 'تم حذف الجلسة.' },
    'hist.updated': { en: 'Session updated.', fr: 'Séance mise à jour.', ar: 'تم تحديث الجلسة.' },
    'hist.backStats': { en: 'Back to all sessions', fr: 'Retour à toutes les séances', ar: 'العودة إلى كل الجلسات' },
    'hist.tableAria': { en: 'All study sessions', fr: 'Toutes les séances d’étude', ar: 'كل جلسات الدراسة' },

    'foot.auth': { en: 'Saved in this browser only. Passwords are salted and hashed, but this is still a local log — not a server account.', fr: 'Enregistré uniquement dans ce navigateur. Les mots de passe sont salés et hachés, mais cela reste un journal local — pas un compte serveur.', ar: 'محفوظ في هذا المتصفح فقط. كلمات المرور مملّحة ومشفّرة، لكن هذا يبقى سجلاً محلياً — وليس حساباً على خادم.' },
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

  const state = {
    accounts: {},
    account: null,
    session: null,
    lang: 'en',
    theme: 'system',
    page: 'dashboard',
    guard: false,
    wired: false
  };

  /* ---------- Basic storage ---------- */
  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      try {
        return JSON.parse(raw);
      } catch (error) {
        return fallback;
      }
    } catch (error) {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (error) { /* storage blocked */ }
  }

  function getAccounts() {
    const value = load(USERS_KEY, {});
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  }

  function saveAccounts() {
    saveJson(USERS_KEY, state.accounts);
  }

  function getAccount(email) {
    if (!email) return null;
    return state.accounts[String(email).trim().toLowerCase()] || null;
  }

  function persistAccount(account) {
    if (!account || !account.email) return;
    state.accounts[account.email] = account;
    state.account = account;
    saveAccounts();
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

  /* ---------- Password hashing ---------- */
  function bytesToBase64(bytes) {
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }

  function base64ToBytes(value) {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  function randomBase64(length) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return bytesToBase64(bytes);
  }

  function constantTimeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    let difference = 0;
    for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return difference === 0;
  }

  async function hashPassword(password, salt, iterations) {
    if (!window.crypto || !window.crypto.subtle) throw new Error('crypto-unavailable');
    const encoder = new TextEncoder();
    const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({
      name: 'PBKDF2',
      salt: base64ToBytes(salt),
      iterations: iterations || PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    }, material, 256);
    return bytesToBase64(new Uint8Array(bits));
  }

  async function createCredential(password) {
    const salt = randomBase64(16);
    const iterations = PBKDF2_ITERATIONS;
    const hash = await hashPassword(password, salt, iterations);
    return { hash, salt, iterations, algo: 'PBKDF2-SHA256' };
  }

  async function verifyPassword(account, password) {
    if (!account) return false;
    if (account.passwordHash && account.salt) {
      const hash = await hashPassword(password, account.salt, account.iterations || PBKDF2_ITERATIONS);
      return constantTimeEqual(hash, account.passwordHash);
    }
    if (typeof account.password === 'string') {
      if (!constantTimeEqual(account.password, password)) return false;
      const credential = await createCredential(password);
      delete account.password;
      account.passwordHash = credential.hash;
      account.salt = credential.salt;
      account.iterations = credential.iterations;
      account.algo = credential.algo;
      account.passwordUpdatedAt = new Date().toISOString();
      persistAccount(account);
      return true;
    }
    return false;
  }

  async function setPassword(account, password) {
    const credential = await createCredential(password);
    delete account.password;
    account.passwordHash = credential.hash;
    account.salt = credential.salt;
    account.iterations = credential.iterations;
    account.algo = credential.algo;
    account.passwordUpdatedAt = new Date().toISOString();
    persistAccount(account);
  }

  async function createAccount(email, password, profile) {
    const credential = await createCredential(password);
    const now = new Date().toISOString();
    const person = profile && typeof profile === 'object' ? profile : {};
    const account = {
      email: email,
      firstName: String(person.prenom || '').trim(),
      lastName: String(person.nom || '').trim(),
      age: Number.isFinite(Number(person.age)) ? Number(person.age) : null,
      city: String(person.ville || '').trim(),
      specialty: String(person.specialite || '').trim(),
      genre: person.genre === 'femme' ? 'femme' : person.genre === 'homme' ? 'homme' : '',
      passwordHash: credential.hash,
      salt: credential.salt,
      iterations: credential.iterations,
      algo: credential.algo,
      createdAt: now,
      passwordUpdatedAt: now,
      goalHours: 10,
      entries: {},
      tasks: [],
      deadlines: []
    };
    persistAccount(account);
    return account;
  }

  /* ---------- Sessions ---------- */
  function removeStoredSession(area) {
    try {
      if (area === 'session') sessionStorage.removeItem(SESSION_KEY);
      else localStorage.removeItem(SESSION_KEY);
    } catch (error) { /* blocked */ }
  }

  function storedSessions() {
    const found = [];
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) found.push({ raw: raw, area: 'local' });
    } catch (error) { /* blocked */ }
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (raw) found.push({ raw: raw, area: 'session' });
    } catch (error) { /* blocked */ }
    return found;
  }

  function parseSession(raw) {
    try {
      const value = JSON.parse(raw);
      if (!value || typeof value !== 'object') return null;
      return value;
    } catch (error) {
      return null;
    }
  }

  function clearSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(LEGACY_SESSION_KEY);
    } catch (error) { /* blocked */ }
    try { sessionStorage.removeItem(SESSION_KEY); } catch (error) { /* blocked */ }
    state.session = null;
  }

  function startSession(email, remember) {
    const now = Date.now();
    const duration = remember
      ? SESSION_DAYS * 24 * 60 * 60 * 1000
      : SESSION_HOURS_NO_REMEMBER * 60 * 60 * 1000;
    const session = {
      email: email,
      token: randomBase64(32),
      issuedAt: now,
      expiresAt: now + duration,
      remember: Boolean(remember)
    };
    clearSession();
    try {
      if (remember) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch (error) { /* storage blocked */ }
    state.session = session;
    return session;
  }

  function legacySessionEmail() {
    let raw = null;
    try { raw = localStorage.getItem(LEGACY_SESSION_KEY); } catch (error) { return null; }
    if (!raw) return null;
    let email = null;
    try {
      const parsed = JSON.parse(raw);
      email = typeof parsed === 'string' ? parsed : (parsed && parsed.email);
    } catch (error) {
      email = raw;
    }
    return email ? String(email).trim().toLowerCase() : null;
  }

  function migrateLegacySession() {
    const email = legacySessionEmail();
    if (email) {
      try { localStorage.removeItem(LEGACY_SESSION_KEY); } catch (error) { /* blocked */ }
      if (state.accounts[email] && !storedSessions().length) startSession(email, true);
    }
  }

  function readSession() {
    migrateLegacySession();
    const found = storedSessions();
    if (!found.length) {
      state.session = null;
      return null;
    }

    let session = null;
    found.forEach(item => {
      const parsed = parseSession(item.raw);
      if (!parsed) {
        removeStoredSession(item.area);
        return;
      }
      if (!session) {
        parsed.area = item.area;
        session = parsed;
      } else {
        removeStoredSession(item.area);
      }
    });

    if (!session) {
      state.session = null;
      return null;
    }

    const valid = session.email &&
      session.token &&
      typeof session.expiresAt === 'number' &&
      session.expiresAt > Date.now() &&
      state.accounts[session.email];

    if (!valid) {
      clearSession();
      return null;
    }

    state.session = session;
    return session;
  }

  function getSession() {
    return state.session || readSession();
  }

  function sanitizeNext(value) {
    if (!value) return null;
    let url;
    try { url = new URL(value, window.location.href); } catch (error) { return null; }
    if (url.origin !== window.location.origin) return null;
    const file = url.pathname.split('/').pop();
    if (PROTECTED_FILES.indexOf(file) === -1) return null;
    return file + url.search + url.hash;
  }

  function currentFile() {
    const file = window.location.pathname.split('/').pop();
    return file || PAGES.login;
  }

  function redirectToLogin(reason) {
    const next = sanitizeNext(currentFile() + window.location.search + window.location.hash);
    const params = new URLSearchParams();
    if (next) params.set('next', next);
    if (reason) params.set('reason', reason);
    const query = params.toString();
    window.location.replace(PAGES.login + (query ? '?' + query : ''));
  }

  /* ---------- Language ---------- */
  function getLang() {
    const saved = load(LANG_KEY, 'en');
    return ['en', 'fr', 'ar'].indexOf(saved) === -1 ? 'en' : saved;
  }

  function dayNames() {
    return DAYS_I18N[state.lang] || DAYS_I18N.en;
  }

  function monthNames() {
    return MONTHS_I18N[state.lang] || MONTHS_I18N.en;
  }

  function t(key, vars) {
    const entry = I18N[key];
    let value = entry ? (entry[state.lang] || entry.en || key) : key;
    if (vars) Object.keys(vars).forEach(name => {
      value = value.split('{' + name + '}').join(String(vars[name]));
    });
    return value;
  }

  function subjectLabel(key) {
    const entry = I18N['subject.' + key];
    return entry ? (entry[state.lang] || entry.en || key) : key;
  }

  function levelLabel(key) {
    const entry = I18N['level.' + key];
    return entry ? (entry[state.lang] || entry.en || key) : key;
  }

  function applyTranslations() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';

    const titleKey = 'meta.title.' + state.page;
    document.title = I18N[titleKey] ? t(titleKey) : t('meta.title');
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = t('meta.description');

    document.querySelectorAll('[data-i18n]').forEach(el => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(el => {
      el.setAttribute('aria-label', t(el.dataset.i18nAria));
    });

    const switcher = document.getElementById('langSwitch');
    if (switcher) {
      switcher.querySelectorAll('button[data-lang]').forEach(button => {
        button.classList.toggle('active', button.dataset.lang === state.lang);
      });
    }

    highlightNav(state.page);
    updateClock();
  }

  function setLang(next) {
    if (['en', 'fr', 'ar'].indexOf(next) === -1 || next === state.lang) return;
    state.lang = next;
    saveJson(LANG_KEY, state.lang);
    applyTranslations();
    document.dispatchEvent(new CustomEvent('focusline:lang'));
  }

  /* ---------- Theme ---------- */
  function getTheme() {
    const saved = load(THEME_KEY, 'system');
    return ['light', 'dark', 'system'].indexOf(saved) === -1 ? 'system' : saved;
  }

  function prefersLight() {
    try {
      return window.matchMedia('(prefers-color-scheme: light)').matches;
    } catch (error) {
      return false;
    }
  }

  function applyTheme(pref) {
    const resolved = pref === 'light' || (pref === 'system' && prefersLight()) ? 'light' : 'dark';
    state.theme = pref;
    document.documentElement.dataset.theme = resolved;
  }

  function setTheme(pref) {
    if (['light', 'dark', 'system'].indexOf(pref) === -1) return;
    saveJson(THEME_KEY, pref);
    applyTheme(pref);
    document.querySelectorAll('[data-set-theme]').forEach(button => {
      button.classList.toggle('active', button.dataset.setTheme === pref);
    });
    document.dispatchEvent(new CustomEvent('focusline:theme'));
  }

  function wireTheme() {
    try {
      const media = window.matchMedia('(prefers-color-scheme: light)');
      const onChange = () => { if (state.theme === 'system') applyTheme('system'); };
      if (media.addEventListener) media.addEventListener('change', onChange);
      else if (media.addListener) media.addListener(onChange);
    } catch (error) { /* matchMedia unavailable */ }
  }

  /* ---------- Clock ---------- */
  function pad(number) {
    return String(number).padStart(2, '0');
  }

  function updateClock() {
    const dateEl = document.getElementById('clockDate');
    const clockEl = document.getElementById('clock');
    if (!dateEl && !clockEl) return;
    const now = new Date();
    if (dateEl) {
      dateEl.textContent = dayNames()[now.getDay()] + ' ' + pad(now.getDate()) + ' ' +
        monthNames()[now.getMonth()] + ' ' + now.getFullYear();
    }
    if (clockEl) {
      clockEl.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
    }
  }

  function highlightNav(page) {
    document.querySelectorAll('.main-nav a[data-nav]').forEach(link => {
      const active = link.dataset.nav === page;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function wireLanguage() {
    if (state.wired) return;
    const switcher = document.getElementById('langSwitch');
    if (switcher) {
      switcher.addEventListener('click', event => {
        const button = event.target.closest('button[data-lang]');
        if (button) setLang(button.dataset.lang);
      });
    }
    state.wired = true;
  }

  function wireClock() {
    updateClock();
    window.setInterval(updateClock, 1000);
  }

  function wireStorage() {
    window.addEventListener('storage', event => {
      if (event.key === SESSION_KEY || event.key === LEGACY_SESSION_KEY) {
        const session = readSession();
        if (!session && state.guard) redirectToLogin('auth');
      }
    });
  }

  function wireLogout() {
    const button = document.getElementById('logout');
    if (!button || button.dataset.wired === '1') return;
    button.dataset.wired = '1';
    button.addEventListener('click', () => {
      clearSession();
      window.location.replace(PAGES.login + '?reason=logout');
    });
  }

  /* ---------- Dates and entries ---------- */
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

  function entryFor(account, date) {
    if (!account || !account.entries) return null;
    return account.entries[dateKey(date)] || null;
  }

  function savedTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (isNaN(date.getTime())) return '';
    return pad(date.getHours()) + ':' + pad(date.getMinutes());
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

  function currentStreak(account) {
    let day = new Date();
    day.setHours(0, 0, 0, 0);
    if (!entryFor(account, day)) day = addDays(day, -1);

    let count = 0;
    while (entryFor(account, day)) {
      count++;
      day = addDays(day, -1);
    }
    return count;
  }

  function weekEntries(account) {
    return lastDays(7).map(date => entryFor(account, date)).filter(Boolean);
  }

  function localeName() {
    if (state.lang === 'ar') return 'ar';
    if (state.lang === 'fr') return 'fr-FR';
    return 'en-GB';
  }

  function formatDate(value, withTime) {
    const date = value instanceof Date ? value : new Date(value);
    if (isNaN(date.getTime())) return '—';
    try {
      return new Intl.DateTimeFormat(localeName(), withTime
        ? { dateStyle: 'medium', timeStyle: 'short' }
        : { dateStyle: 'medium' }).format(date);
    } catch (error) {
      return date.toISOString().slice(0, 10);
    }
  }

  function formatDuration(minutes) {
    const value = Math.max(0, Math.floor(Number(minutes) || 0));
    if (value < 60) return value + 'm';
    const hours = Math.floor(value / 60);
    const rest = value % 60;
    return rest ? hours + 'h ' + rest + 'm' : hours + 'h';
  }

  /* ---------- Small helpers ---------- */
  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    return String(Date.now()) + '-' + Math.random().toString(36).slice(2, 8);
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

  function levelByKey(key) {
    return LEVELS.find(level => level.key === key);
  }

  function attemptLock(email) {
    const data = load(ATTEMPTS_KEY, {});
    const item = data && data[email];
    if (!item || !item.until) return 0;
    return Math.max(0, item.until - Date.now());
  }

  function recordFailure(email) {
    const data = load(ATTEMPTS_KEY, {});
    const store = data && typeof data === 'object' && !Array.isArray(data) ? data : {};
    const now = Date.now();
    const item = store[email] && store[email].until > now
      ? store[email]
      : { count: 0, until: 0 };
    item.count = (item.count || 0) + 1;
    if (item.count >= 5) {
      item.count = 0;
      item.until = now + 30000;
    }
    store[email] = item;
    saveJson(ATTEMPTS_KEY, store);
    return Math.max(0, item.until - now);
  }

  function clearFailures(email) {
    const data = load(ATTEMPTS_KEY, {});
    if (!data || !data[email]) return;
    delete data[email];
    saveJson(ATTEMPTS_KEY, data);
  }

  /* ---------- CSV and feedback ---------- */
  function exportCsv(account) {
    if (!account) return;
    const keys = Object.keys(account.entries || {}).sort().reverse();
    const rows = [[t('csv.date'), t('csv.saved'), t('csv.minutes'), t('csv.focus'), t('csv.subjects'), t('csv.note')]];

    keys.forEach(key => {
      const entry = account.entries[key];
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
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  let toastTimer = null;

  function toast(message, kind) {
    let element = document.getElementById('focuslineToast');
    if (!element) {
      element = document.createElement('div');
      element.id = 'focuslineToast';
      element.className = 'toast';
      element.setAttribute('role', 'status');
      document.body.appendChild(element);
    }
    element.textContent = message;
    element.dataset.kind = kind || 'ok';
    element.classList.add('show');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => element.classList.remove('show'), 2800);
  }

  /* ---------- Boot ---------- */
  function init(options) {
    const settings = options || {};
    state.page = settings.page || (document.body && document.body.dataset.page) || 'dashboard';
    state.lang = getLang();
    state.theme = getTheme();
    state.accounts = getAccounts();
    state.guard = Boolean(settings.guard);

    applyTheme(state.theme);
    wireTheme();
    wireLanguage();
    wireClock();
    wireStorage();
    wireLogout();

    let account = null;
    let reason = null;

    if (state.guard) {
      const session = readSession();
      if (!session) {
        redirectToLogin('auth');
        return { redirected: true, account: null, reason: null };
      }
      account = state.accounts[session.email] || null;
      if (!account) {
        clearSession();
        redirectToLogin('auth');
        return { redirected: true, account: null, reason: null };
      }
      state.account = account;
      if (normaliseUser(account)) persistAccount(account);
    } else {
      const session = readSession();
      if (session && state.accounts[session.email]) {
        const params = new URLSearchParams(window.location.search);
        const next = sanitizeNext(params.get('next'));
        window.location.replace(next || PAGES.dashboard);
        return { redirected: true, account: null, reason: null };
      }
      const params = new URLSearchParams(window.location.search);
      const rawReason = params.get('reason');
      if (rawReason === 'expired') reason = 'auth.expired';
      else if (rawReason === 'logout') reason = 'auth.loggedOut';
      else if (rawReason === 'auth') reason = 'auth.required';
    }

    applyTranslations();
    return { account: account, reason: reason, redirected: false };
  }

  window.Focusline = {
    init: init,
    t: t,
    subjectLabel: subjectLabel,
    levelLabel: levelLabel,
    getLang: getLang,
    setLang: setLang,
    getTheme: getTheme,
    setTheme: setTheme,
    getAccounts: getAccounts,
    getAccount: getAccount,
    persistAccount: persistAccount,
    normaliseUser: normaliseUser,
    createAccount: createAccount,
    verifyPassword: verifyPassword,
    setPassword: setPassword,
    startSession: startSession,
    clearSession: clearSession,
    readSession: readSession,
    getSession: getSession,
    sanitizeNext: sanitizeNext,
    dateKey: dateKey,
    parseKey: parseKey,
    addDays: addDays,
    lastDays: lastDays,
    entryFor: entryFor,
    savedTime: savedTime,
    daysUntil: daysUntil,
    deadlineLabel: deadlineLabel,
    currentStreak: currentStreak,
    weekEntries: weekEntries,
    formatDate: formatDate,
    formatDuration: formatDuration,
    clamp: clamp,
    makeId: makeId,
    mostCommon: mostCommon,
    colourFor: colourFor,
    levelByKey: levelByKey,
    dayNames: dayNames,
    monthNames: monthNames,
    exportCsv: exportCsv,
    toast: toast,
    attemptLock: attemptLock,
    recordFailure: recordFailure,
    clearFailures: clearFailures,
    LEVELS: LEVELS,
    SUBJECTS: SUBJECTS
  };
})(window);
