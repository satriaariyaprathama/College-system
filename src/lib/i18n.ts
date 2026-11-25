export type Lang = "id" | "en";

export interface I18nDictionary {
  common: {
    allSemesters: string;
    saveChanges: string;
    saving: string;
    cancel: string;
    delete: string;
    confirmDelete: string;
    processing: string;
    edit: string;
    loading: string;
    sks: string;
    hours: string;
    hoursShort: string;
    minutesShort: string;
    noDeadline: string;
    languageSwitch: string;
    languageLabel: string;
    activeTermLabel: string;
    navSectionLabel: string;
    settings: string;
    logout: string;
    menuAndPortals: string;
    universityPortals: string;
    semesterLabel: string;
    sessionExpired: string;
  };
  nav: {
    brandSubtitle: string;
    mobileSubtitle: string;
    dashboard: string;
    academics: string;
    learning: string;
    tasks: string;
    projects: string;
    review: string;
    mobileHome: string;
    mobileCourses: string;
    mobileStudy: string;
    mobileTasks: string;
    mobileProjects: string;
    mobileReview: string;
  };
  submissionStates: {
    not_started: string;
    drafting: string;
    ready_to_upload: string;
    submitted: string;
  };
  taskStatuses: {
    inbox: string;
    planned: string;
    in_progress: string;
    review: string;
    done: string;
  };
  taskSources: {
    elearning: string;
    dosen: string;
    dosenFull: string;
    personal: string;
    personalFull: string;
  };
  priorities: {
    low: string;
    medium: string;
    high: string;
  };
  days: Record<number, string>;
  weekdaysShort: string[];
  dashboard: {
    liveBadge: string;
    welcomeBack: (name: string) => string;
    commandCenterTitle: string;
    prevDay: string;
    nextDay: string;
    backToToday: string;
    todayBtn: string;
    todaySnapshot: string;
    dateSimulation: string;
    loadingTelemetry: string;
    healthTitle: string;
    healthSubtitle: string;
    healthScoreLabel: string;
    zoneOptimal: string;
    zoneAttention: string;
    zoneCritical: string;
    prescriptivePlanLabel: string;
    telemetryEvidenceLabel: (count: number) => string;
    metricActiveTasks: string;
    metricOverdue: string;
    metricAttendanceAlert: string;
    metricPendingLms: string;
    metricStudyQuota: string;
    todayScheduleTitle: string;
    allCoursesLink: string;
    noClassTodayTitle: string;
    noClassTodayDesc: string;
    openStudyDeckBtn: string;
    roomUnassigned: string;
    elearningBtn: string;
    waBtn: string;
    attendanceRadarTitle: string;
    manageLink: string;
    attendanceAllSafe: string;
    absentSummary: (absent: number, max: number, pct: number) => string;
    criticalAssignmentsTitle: string;
    criticalAssignmentsDesc: string;
    openTasksLink: string;
    noCriticalTasks: string;
    generalCourse: string;
    deadlineLabel: string;
    markDoneTitle: string;
    openElearningPortal: string;
    overdueBadge: string;
    lmsBadge: string;
    dpaTitle: string;
    dpaSubtitle: string;
    dpaProgress: (done: number) => string;
    dpaScheduleLabel: string;
    dpaUnscheduled: string;
    dpaTopics: [string, string, string];
    degreeTitle: (targetSks: number) => string;
    degreeSubtitleDefault: string;
    degreeSubtitleWithInfo: (info: string) => string;
    targetIpkLabel: string;
    targetIpkSublabel: string;
    actualSksLabel: string;
    plannedSksNote: (planned: number) => string;
    activeCoursesLabel: string;
    coursesUnit: string;
    scheduledInCatalog: string;
    zeroCourses: string;
    registerCourseLink: string;
    weeklyStudyLabel: string;
    studyTargetUnit: (target: string) => string;
    notesToStudyDeck: (count: number) => string;
    bachelorProgressLabel: (targetSks: number) => string;
    toastTaskLoadErr: string;
    toastCourseLoadErr: string;
    toastNoteLoadErr: string;
    toastDpaLoadErr: string;
    toastSubUpdateErr: string;
    toastSubUpdated: string;
    toastTaskUpdateErr: string;
    toastTaskDone: string;
    toastTaskReopened: string;
    toastDpaUpdateErr: string;
    toastDpaSaveErr: string;
    toastDpaUpdated: string;
  };
  learning: {
    pageTitle: string;
    pageDesc: (weekStart: string, weekEnd: string) => string;
    logSessionBtn: string;
    schemaMissingTitle: string;
    schemaMissingDescPrefix: string;
    schemaMissingDescMid: string;
    schemaMissingDescSuffix: string;
    heroPill: string;
    heroEmptyTitle: string;
    heroDoneTitle: string;
    heroProgressTitle: (logged: string, target: string) => string;
    heroDesc: string;
    fulfillmentLabel: string;
    completedCoursesLabel: string;
    unresolvedBadgeLabel: string;
    weekendRadarTitle: string;
    normalRadarTitle: string;
    radarDesc: (count: number, courseName: string, deficitHours: string) => string;
    catchUpBtn: (code: string) => string;
    courseQuotaSectionTitle: string;
    manageCatalogLink: string;
    loadingDeck: string;
    noCoursesTitle: string;
    noCoursesDesc: string;
    openCatalogBtn: string;
    courseTargetMet: string;
    courseDeficit: (hours: string) => string;
    lecturerUnset: string;
    weeklyTargetLabel: string;
    decreaseTargetAria: string;
    increaseTargetAria: string;
    unresolvedCountText: (count: number) => string;
    noUnresolvedText: string;
    logSessionShortBtn: string;
    unresolvedQueueTitle: string;
    unresolvedQueueSubtitle: string;
    openCountBadge: (count: number) => string;
    unresolvedEmptyText: string;
    meetingNumber: (num: number) => string;
    studyAndResolveBtn: string;
    sessionHistoryTitle: string;
    sessionHistorySubtitle: string;
    sessionsThisWeek: (count: number) => string;
    sessionsEmptyText: string;
    logFirstSessionBtn: string;
    defaultCourseName: string;
    sourceTracker: string;
    sourceManual: string;
    resolvedBadge: string;
    deleteSessionTitle: string;
    modalTitle: string;
    fieldCourse: string;
    selectCoursePlaceholder: string;
    fieldLinkNote: string;
    noNoteLinked: string;
    meetingPrefix: (num: number | string) => string;
    studyTopicPrefix: string;
    clarifyFocusPrefix: string;
    fieldStudyDate: string;
    fieldDurationMinutes: string;
    fieldTopicCovered: string;
    topicPlaceholder: string;
    fieldSummaryNotes: string;
    summaryPlaceholder: string;
    markResolvedCheckbox: string;
    saveSessionBtn: string;
    deleteConfirmTitle: string;
    deleteConfirmDesc: string;
    deleteConfirmBtn: string;
    toastCourseErr: string;
    toastNoteErr: string;
    toastSessionErr: string;
    toastSelectCourse: string;
    toastInvalidDuration: string;
    toastSessionSaved: string;
    toastSaveErr: string;
    toastTargetErr: string;
    toastTargetUpdated: (hours: number) => string;
    toastDeleteErr: string;
    toastSessionDeleted: string;
  };
  academics: {
    loadingPage: string;
    pageTitle: string;
    pageDesc: string;
    activeSksLabel: string;
    addCourseBtn: string;
    tabCoursesShort: string;
    tabCoursesFull: string;
    tabAttendanceShort: string;
    tabAttendanceFull: string;
    tabNotesShort: string;
    tabNotesFull: string;
    loadingDeck: string;
    emptyCoursesTitle: string;
    emptyCoursesDesc: string;
    registerFirstCourseBtn: string;
    targetGradeBadge: (grade: string) => string;
    editCourseTitle: string;
    deleteCourseTitle: string;
    lecturerUnset: string;
    scheduleUnset: string;
    attendanceLabel: string;
    studyLabel: string;
    elearningBtn: string;
    waTitle: string;
    logStudyTitle: string;
    attendanceRuleTitle: string;
    attendanceRuleDesc: string;
    absentSummary: (absent: number, max: number, total: number) => string;
    presentPct: (pct: number) => string;
    quickAbsentCounter: string;
    modalEditTitle: string;
    modalCreateTitle: string;
    fieldCourseName: string;
    courseNamePlaceholder: string;
    fieldCourseCode: string;
    fieldCredits: string;
    fieldTargetGrade: string;
    fieldColor: string;
    fieldLecturer: string;
    lecturerPlaceholder: string;
    fieldDay: string;
    fieldStartTime: string;
    fieldEndTime: string;
    fieldRoom: string;
    roomPlaceholder: string;
    fieldTotalMeetings: string;
    fieldAbsentCount: string;
    fieldWeeklyStudyTarget: string;
    fieldElearningUrl: string;
    fieldWaUrl: string;
    saveCourseBtn: string;
    deleteModalTitle: string;
    deleteModalDesc: string;
    deleteModalBtn: string;
    toastSelectSemester: string;
    toastCourseLoadErr: string;
    toastCourseUpdated: string;
    toastCourseUpdateErr: string;
    toastCourseAdded: string;
    toastCourseAddErr: string;
    toastCourseDeleted: string;
    toastCourseDeleteErr: string;
    toastAbsentErr: string;
    toastCekalAlert: (name: string, count: number) => string;
    toastLimitAlert: (name: string) => string;
    notes: {
      searchPlaceholder: string;
      allCourses: string;
      newNoteBtn: string;
      loadingNotes: string;
      emptyNotes: string;
      meetingLabel: (num: number) => string;
      editNoteTitle: string;
      deleteNoteTitle: string;
      keyConceptsLabel: string;
      unclearResolvedLabel: string;
      unclearLabel: string;
      resolveInStudyDeck: string;
      noDate: string;
      materialSlide: string;
      modalEditTitle: string;
      modalCreateTitle: string;
      noCourseWarning: string;
      fieldCourse: string;
      selectCourse: string;
      fieldMeetingNumber: string;
      fieldNoteDate: string;
      fieldTopic: string;
      topicPlaceholder: string;
      fieldKeyConcepts: string;
      keyConceptsPlaceholder: string;
      fieldNotes: string;
      notesPlaceholder: string;
      fieldUnclearPoints: string;
      unclearPlaceholder: string;
      fieldConclusion: string;
      conclusionPlaceholder: string;
      fieldLink: string;
      saveNoteBtn: string;
      deleteTitle: string;
      deleteDesc: string;
      deleteBtn: string;
      toastLoadErr: string;
      toastValidCourse: string;
      toastUpdated: string;
      toastUpdateErr: string;
      toastSaved: string;
      toastSaveErr: string;
      toastDeleted: string;
      toastDeleteErr: string;
    };
  };
  tasks: {
    pageTitle: string;
    pageDesc: string;
    newTaskBtn: string;
    views: {
      list: string;
      kanban: string;
      calendar: string;
    };
    showCompleted: string;
    allStatuses: string;
    allCourses: string;
    loadingTasks: string;
    emptyTasks: string;
    modalEditTitle: string;
    modalCreateTitle: string;
    fieldTitle: string;
    titlePlaceholder: string;
    fieldSource: string;
    fieldSubmissionState: string;
    fieldCourse: string;
    generalCourseOption: string;
    fieldProject: string;
    noProjectOption: string;
    fieldDueDate: string;
    fieldPriority: string;
    fieldStatus: string;
    fieldDescription: string;
    descriptionPlaceholder: string;
    fieldLink: string;
    saveTaskBtn: string;
    deleteTitle: string;
    deleteDesc: string;
    deleteBtn: string;
    deadlinePrefix: string;
    lmsMoodle: string;
    taskLink: string;
    projectPrefix: string;
    associatedProject: string;
    submissionTooltip: string;
    editTaskTitle: string;
    deleteTaskTitle: string;
    kanbanSwipeGuide: string;
    kanbanColumnsCount: string;
    cycleSubmission: string;
    advanceBtn: string;
    emptyColumn: string;
    prevMonthAria: string;
    nextMonthAria: string;
    moreTasks: (count: number) => string;
    overdueBadge: string;
    toastUpdateErr: string;
    toastUpdated: string;
    toastAddErr: string;
    toastAdded: string;
    toastDeleteErr: string;
    toastDeleted: string;
    toastStatusErr: string;
    toastSubErr: string;
  };
  projectsPage: {
    title: string;
    desc: string;
  };
  reviewPage: {
    title: string;
    desc: string;
  };
  settingsPage: {
    title: string;
    desc: string;
    profileTitle: string;
    profileDesc: string;
    fieldFullName: string;
    fullNamePlaceholder: string;
    fieldProgram: string;
    programPlaceholder: string;
    fieldUniversity: string;
    universityPlaceholder: string;
    fieldTargetSks: string;
    saveProfileBtn: string;
    profileSaved: string;
    profileSaveErr: string;
    portalsTitle: string;
    portalsDesc: string;
    portalLabelPlaceholder: string;
    portalUrlPlaceholder: string;
    addPortalBtn: string;
    emptyPortals: string;
    portalInvalid: string;
    portalAdded: string;
    portalRemoved: string;
    accountTitle: string;
    accountFallback: string;
    semesterCatalogTitle: string;
    semesterCatalogDesc: string;
    addSemesterBtn: string;
    activeBadge: string;
    setActiveBtn: string;
    switchedSemester: (label: string) => string;
    emptySemesters: string;
    modalEditSemester: string;
    modalNewSemester: string;
    fieldAcademicYear: string;
    fieldSemesterNumber: string;
    fieldSemesterLabel: string;
    semesterLabelPlaceholder: string;
    fieldStartDate: string;
    fieldEndDate: string;
    isCurrentCheckbox: string;
    saveSemesterBtn: string;
    deleteSemesterTitle: string;
    deleteSemesterDesc: string;
    deleteSemesterBtn: string;
  };
  ai: {
    noKeyTitle: string;
    noKeyHint: string;
    goToSettings: string;
    genericError: string;
    settings: {
      cardTitle: string;
      cardDesc: string;
      providerLabel: string;
      apiKeyLabel: string;
      apiKeyPlaceholder: string;
      modelLabel: string;
      modelPlaceholder: string;
      byokNotice: string;
      saveBtn: string;
      testBtn: string;
      testingBtn: string;
      clearBtn: string;
      savedToast: string;
      clearedToast: string;
      testSuccess: (provider: string, model: string) => string;
      testError: string;
      statusConfigured: string;
      statusNotSet: string;
    };
    copilot: {
      analyzeBtn: string;
      modalTitle: string;
      loadingText: string;
      conceptTitle: string;
      analogyTitle: string;
      checklistTitle: string;
      applyToSessionBtn: string;
      poweredBy: (provider: string, model: string) => string;
    };
    parser: {
      sectionTitle: string;
      sectionDesc: string;
      placeholder: string;
      parseBtn: string;
      parsingBtn: string;
      emptyInputToast: string;
      parsedSuccessToast: string;
    };
    strategist: {
      analyzeBtn: string;
      analyzingBtn: string;
      panelTitle: string;
      studyFocusLabel: string;
      dismissBtn: string;
      refreshBtn: string;
      urgencyHigh: string;
      urgencyMedium: string;
      urgencyLow: string;
    };
  };
}

export const DICTIONARY: Record<Lang, I18nDictionary> = {
  id: {
    common: {
      allSemesters: "Semua Semester",
      saveChanges: "Simpan Perubahan",
      saving: "Menyimpan...",
      cancel: "Batal",
      delete: "Hapus",
      confirmDelete: "Ya, Hapus",
      processing: "Memproses...",
      edit: "Ubah",
      loading: "Memuat...",
      sks: "SKS",
      hours: "Jam",
      hoursShort: "j",
      minutesShort: "mnt",
      noDeadline: "Tanpa tenggat",
      languageSwitch: "Pilih Bahasa",
      languageLabel: "Bahasa",
      activeTermLabel: "Semester Aktif",
      navSectionLabel: "Menu Utama",
      settings: "Pengaturan",
      logout: "Keluar",
      menuAndPortals: "Menu & Navigasi",
      universityPortals: "Portal Kampus",
      semesterLabel: "Semester",
      sessionExpired: "Sesi login berakhir. Silakan masuk kembali.",
    },
    nav: {
      brandSubtitle: "Pusat Kendali Akademik",
      mobileSubtitle: "Academic Flight Deck",
      dashboard: "Dashboard",
      academics: "Akademik & Jadwal",
      learning: "Study Deck (Belajar Mandiri)",
      tasks: "Tugas Kuliah",
      projects: "Proyek & Portofolio",
      review: "Rencana & Evaluasi",
      mobileHome: "Beranda",
      mobileCourses: "Akademik",
      mobileStudy: "Belajar",
      mobileTasks: "Tugas",
      mobileProjects: "Proyek",
      mobileReview: "Evaluasi",
    },
    submissionStates: {
      not_started: "Belum Dimulai",
      drafting: "Sedang Dikerjakan",
      ready_to_upload: "Siap Unggah ke LMS",
      submitted: "Sudah Terunggah (Moodle)",
    },
    taskStatuses: {
      inbox: "Daftar Masuk",
      planned: "Terjadwal",
      in_progress: "Dikerjakan",
      review: "Tinjauan",
      done: "Selesai",
    },
    taskSources: {
      elearning: "E-Learning (Moodle)",
      dosen: "Dosen Pengampu",
      dosenFull: "Tugas Langsung Dosen / Kelas",
      personal: "Pribadi",
      personalFull: "Mandiri / Pribadi",
    },
    priorities: {
      low: "Rendah",
      medium: "Sedang",
      high: "Tinggi",
    },
    days: {
      1: "Senin",
      2: "Selasa",
      3: "Rabu",
      4: "Kamis",
      5: "Jumat",
      6: "Sabtu",
      7: "Minggu",
    },
    weekdaysShort: ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"],
    dashboard: {
      liveBadge: "Flight Deck Aktif",
      welcomeBack: (name) => `Selamat datang kembali, ${name}`,
      commandCenterTitle: "Pusat Kendali Akademik",
      prevDay: "Hari Sebelumnya",
      nextDay: "Hari Berikutnya",
      backToToday: "Kembali ke Hari Ini",
      todayBtn: "Hari Ini",
      todaySnapshot: "Ringkasan Hari Ini",
      dateSimulation: "Simulasi Tanggal",
      loadingTelemetry: "Menyiapkan telemetri akademik...",
      healthTitle: "Telemetri Kesehatan Akademik (Mesin Heuristik)",
      healthSubtitle:
        "Analisis real-time ambang batas presensi 75%, presisi tenggat E-Learning, dan ritme belajar.",
      healthScoreLabel: "Skor Akademik",
      zoneOptimal: "Zona Optimal",
      zoneAttention: "Perlu Perhatian",
      zoneCritical: "Status Kritis",
      prescriptivePlanLabel: "Rekomendasi Tindakan Prioritas:",
      telemetryEvidenceLabel: (count) => `Bukti Telemetri (${count} Catatan):`,
      metricActiveTasks: "Tugas Aktif",
      metricOverdue: "Terlambat",
      metricAttendanceAlert: "Alert Presensi",
      metricPendingLms: "Tunda LMS",
      metricStudyQuota: "Kuota Belajar",
      todayScheduleTitle: "Jadwal Kuliah Hari Ini",
      allCoursesLink: "Semua Matkul",
      noClassTodayTitle: "Tidak Ada Jadwal Kuliah Hari Ini",
      noClassTodayDesc:
        "Waktu optimal untuk mengejar target 2 jam belajar mandiri atau menyelesaikan tugas E-Learning.",
      openStudyDeckBtn: "Buka Study Deck",
      roomUnassigned: "Ruang belum ditentukan",
      elearningBtn: "E-Learning",
      waBtn: "WA",
      attendanceRadarTitle: "Radar Presensi Kuliah (75%)",
      manageLink: "Kelola",
      attendanceAllSafe:
        "Seluruh mata kuliah aman di atas batas minimal presensi 75%.",
      absentSummary: (absent, max, pct) =>
        `${absent}/${max} absen (${pct}% hadir)`,
      criticalAssignmentsTitle: "Radar Tugas Kritis & Unggahan LMS",
      criticalAssignmentsDesc:
        "Tugas E-Learning & kuliah yang melewati tenggat atau mendekati zona kritis ≤ 48 jam (WIB).",
      openTasksLink: "Buka Tugas Kuliah",
      noCriticalTasks:
        "Tidak ada tugas mendesak dalam 48 jam ke depan. Gunakan waktu luang untuk menuntaskan kuota Belajar Mandiri!",
      generalCourse: "Mata Kuliah Umum",
      deadlineLabel: "Tenggat",
      markDoneTitle: "Tandai selesai",
      openElearningPortal: "Buka Portal E-Learning",
      overdueBadge: "Terlambat",
      lmsBadge: "LMS E-Learning",
      dpaTitle: "Bimbingan DPA (Dosen Pembimbing)",
      dpaSubtitle:
        "Target wajib 3x konsultasi perwalian per semester (KRS, Pasca-UTS, Evaluasi Akhir)",
      dpaProgress: (done) => `${done} / 3 Selesai`,
      dpaScheduleLabel: "Jadwal:",
      dpaUnscheduled: "Belum dijadwalkan",
      dpaTopics: [
        "Sesi 1: Perwalian KRS Awal Semester",
        "Sesi 2: Evaluasi Tengah Semester (Pasca-UTS)",
        "Sesi 3: Evaluasi Akhir Semester & Persiapan UAS/KRS",
      ],
      degreeTitle: (targetSks) => `Beban Studi & Target Kelulusan ${targetSks} SKS`,
      degreeSubtitleDefault: "Peta akumulasi SKS dan target IPK menuju kelulusan",
      degreeSubtitleWithInfo: (info) => `Peta akumulasi SKS menuju kelulusan — ${info}`,
      targetIpkLabel: "Target IPK",
      targetIpkSublabel: "Skala 4.00",
      actualSksLabel: "SKS Terdaftar Aktual",
      plannedSksNote: (planned) => `(Rencana: ${planned})`,
      activeCoursesLabel: "Mata Kuliah Aktif",
      coursesUnit: "Matkul",
      scheduledInCatalog: "Terjadwal di katalog kuliah",
      zeroCourses: "0 Matkul",
      registerCourseLink: "+ Daftar",
      weeklyStudyLabel: "Belajar Mandiri Minggu Ini",
      studyTargetUnit: (target) => `/ ${target} Jam`,
      notesToStudyDeck: (count) => `${count} catatan kuliah · Buka Study Deck →`,
      bachelorProgressLabel: (targetSks) => `Progres Kelulusan (${targetSks} SKS)`,
      toastTaskLoadErr: "Gagal memuat tugas",
      toastCourseLoadErr: "Gagal memuat matkul",
      toastNoteLoadErr: "Gagal memuat catatan",
      toastDpaLoadErr: "Gagal memuat bimbingan DPA",
      toastSubUpdateErr: "Gagal memperbarui status pengumpulan",
      toastSubUpdated: "Status pengumpulan LMS diperbarui.",
      toastTaskUpdateErr: "Gagal memperbarui status tugas",
      toastTaskDone: "Tugas ditandai selesai!",
      toastTaskReopened: "Tugas dibuka kembali.",
      toastDpaUpdateErr: "Gagal memperbarui bimbingan DPA",
      toastDpaSaveErr: "Gagal menyimpan milestone DPA",
      toastDpaUpdated: "Status bimbingan DPA diperbarui.",
    },
    learning: {
      pageTitle: "Study Deck — Belajar Mandiri",
      pageDesc: (weekStart, weekEnd) =>
        `Ritme pendalaman materi mingguan per mata kuliah (${weekStart} s.d. ${weekEnd} WIB).`,
      logSessionBtn: "Catat Sesi Belajar Mandiri",
      schemaMissingTitle: "Migrasi Database Belajar Mandiri Belum Diterapkan",
      schemaMissingDescPrefix: "Tabel",
      schemaMissingDescMid:
        "belum ditemukan di Supabase. Jalankan skrip SQL di",
      schemaMissingDescSuffix:
        "melalui Supabase SQL Editor agar sesi belajar dapat disimpan.",
      heroPill: "Kuota Belajar Mandiri Mingguan",
      heroEmptyTitle: "Siapkan Sesi Belajar Mandiri Pertama Minggu Ini",
      heroDoneTitle: "Target Kuota Belajar Mandiri Minggu Ini Tuntas!",
      heroProgressTitle: (logged, target) =>
        `Progres Belajar Minggu Ini: ${logged} / ${target} Jam`,
      heroDesc:
        "Tatap muka kelas hanya ~2 jam/minggu. Pertahankan minimal 2 jam belajar mandiri per matkul untuk menuntaskan konsep teknis & persiapan praktikum/UAS.",
      fulfillmentLabel: "Pencapaian",
      completedCoursesLabel: "Matkul Tuntas",
      unresolvedBadgeLabel: "Materi Belum Paham",
      weekendRadarTitle: "Radar Kejar Target Akhir Pekan (Jumat–Minggu)",
      normalRadarTitle: "Prioritas Kuota Belajar Mandiri Minggu Ini",
      radarDesc: (count, courseName, deficitHours) =>
        `${count} mata kuliah belum memenuhi target mingguan. Prioritas utama: ${courseName} (defisit ${deficitHours} jam).`,
      catchUpBtn: (code) => `Kejar Target ${code}`,
      courseQuotaSectionTitle: "Kuota Belajar Mandiri Per Mata Kuliah",
      manageCatalogLink: "Kelola Mata Kuliah →",
      loadingDeck: "Memuat Study Deck belajar mandiri...",
      noCoursesTitle: "Belum Ada Mata Kuliah Terdaftar",
      noCoursesDesc:
        "Daftarkan mata kuliah KRS semester aktif Anda terlebih dahulu agar sistem dapat melacak target belajar mandiri 2 jam/minggu secara otomatis.",
      openCatalogBtn: "Buka Katalog Matkul",
      courseTargetMet: "100% Tuntas",
      courseDeficit: (hours) => `Defisit ${hours} Jam`,
      lecturerUnset: "Dosen belum diisi",
      weeklyTargetLabel: "Target Mingguan:",
      decreaseTargetAria: "Kurangi target jam",
      increaseTargetAria: "Tambah target jam",
      unresolvedCountText: (count) => `${count} materi belum paham`,
      noUnresolvedText: "Semua materi tuntas",
      logSessionShortBtn: "Catat Sesi",
      unresolvedQueueTitle: "Antrean Materi Belum Paham",
      unresolvedQueueSubtitle:
        "Terhubung ke catatan kuliah (Poin Belum Tuntas)",
      openCountBadge: (count) => `${count} Belum Tuntas`,
      unresolvedEmptyText:
        "Semua poin belum paham dari catatan kuliah sudah tuntas! Tambahkan catatan baru selepas kuliah di tab Catatan Kuliah.",
      meetingNumber: (num) => `Pertemuan ${num}`,
      studyAndResolveBtn: "Pelajari & Selesaikan",
      sessionHistoryTitle: "Riwayat Sesi Belajar Mandiri",
      sessionHistorySubtitle:
        "Menampung input manual maupun sinkronisasi otomatis dari Activity Tracker",
      sessionsThisWeek: (count) => `${count} sesi minggu ini`,
      sessionsEmptyText:
        "Belum ada sesi belajar mandiri minggu ini. Mulai 30–60 menit mendalami materi kuliah sekarang!",
      logFirstSessionBtn: "Catat Sesi Pertama",
      defaultCourseName: "Mata Kuliah",
      sourceTracker: "Activity Tracker",
      sourceManual: "Manual",
      resolvedBadge: "Poin Tuntas",
      deleteSessionTitle: "Hapus Sesi",
      modalTitle: "Catat Sesi Belajar Mandiri",
      fieldCourse: "Mata Kuliah",
      selectCoursePlaceholder: "Pilih Mata Kuliah...",
      fieldLinkNote: "Tautkan ke Materi Belum Paham (Opsional)",
      noNoteLinked: "Tidak ditautkan",
      meetingPrefix: (num) => `Pertemuan ${num}`,
      studyTopicPrefix: "Bedah Materi:",
      clarifyFocusPrefix: "Fokus klarifikasi:",
      fieldStudyDate: "Tanggal Belajar (WIB)",
      fieldDurationMinutes: "Durasi (Menit)",
      fieldTopicCovered: "Topik yang Dipelajari",
      topicPlaceholder:
        "mis. Perulangan Bersarang & Array 2D / Logika Predikat",
      fieldSummaryNotes: "Ringkasan Pemahaman / Catatan Sesi",
      summaryPlaceholder:
        "Apa yang sudah berhasil dipahami atau latihan soal yang diselesaikan...",
      markResolvedCheckbox:
        "Tandai materi belum paham terkait sudah terjawab & tuntas",
      saveSessionBtn: "Simpan Perubahan",
      deleteConfirmTitle: "Hapus Sesi Belajar Mandiri",
      deleteConfirmDesc:
        "Sesi belajar yang dihapus akan mengurangi realisasi jam belajar mandiri Anda pada minggu tersebut.",
      deleteConfirmBtn: "Ya, Hapus Sesi",
      toastCourseErr: "Gagal memuat matkul",
      toastNoteErr: "Gagal memuat catatan kuliah",
      toastSessionErr: "Gagal memuat sesi belajar",
      toastSelectCourse: "Pilih mata kuliah terlebih dahulu.",
      toastInvalidDuration: "Durasi belajar harus antara 1 hingga 960 menit.",
      toastSessionSaved:
        "Sesi belajar mandiri berhasil dicatat! Kuota mingguan diperbarui.",
      toastSaveErr: "Gagal menyimpan sesi belajar",
      toastTargetErr: "Gagal mengubah target mingguan",
      toastTargetUpdated: (hours) =>
        `Target belajar mingguan diperbarui menjadi ${hours} jam/minggu.`,
      toastDeleteErr: "Gagal menghapus sesi",
      toastSessionDeleted: "Sesi belajar dihapus.",
    },
    academics: {
      loadingPage: "Memuat Katalog Akademik...",
      pageTitle: "Akademik & Mata Kuliah",
      pageDesc:
        "Katalog mata kuliah, radar presensi 75%, kuota belajar mandiri, dan catatan kuliah.",
      activeSksLabel: "SKS Aktif",
      addCourseBtn: "Tambah Matkul",
      tabCoursesShort: "Matkul",
      tabCoursesFull: "Daftar Mata Kuliah",
      tabAttendanceShort: "Presensi",
      tabAttendanceFull: "Radar Presensi Kuliah (75%)",
      tabNotesShort: "Catatan",
      tabNotesFull: "Catatan Kuliah",
      loadingDeck: "Memuat Daftar Mata Kuliah...",
      emptyCoursesTitle: "Katalog Mata Kuliah Masih Kosong",
      emptyCoursesDesc:
        "Belum ada mata kuliah terdaftar di semester ini. Daftarkan mata kuliah KRS Anda untuk mengaktifkan radar presensi 75% dan target belajar mandiri.",
      registerFirstCourseBtn: "Daftarkan Matkul Pertama",
      targetGradeBadge: (grade) => `Target ${grade}`,
      editCourseTitle: "Ubah Mata Kuliah",
      deleteCourseTitle: "Hapus Mata Kuliah",
      lecturerUnset: "Dosen belum diisi",
      scheduleUnset: "Jadwal belum diatur",
      attendanceLabel: "Presensi 75%:",
      studyLabel: "Belajar Mandiri:",
      elearningBtn: "E-Learning",
      waTitle: "Grup WhatsApp Kelas",
      logStudyTitle: "Catat Sesi Belajar Mandiri",
      attendanceRuleTitle:
        "Batas Minimal Presensi 75% (Standar Akademik)",
      attendanceRuleDesc:
        "Untuk 14 pertemuan standar per semester, toleransi maksimal ketidakhadiran adalah 3 kali (25%). Mencapai 4 kali absen atau lebih memicu status Cekal UAS (Kehadiran < 75%).",
      absentSummary: (absent, max, total) =>
        `Absen: ${absent} / ${max} maks (${total}x)`,
      presentPct: (pct) => `${pct}% Hadir`,
      quickAbsentCounter: "Penghitung Absen Cepat:",
      modalEditTitle: "Ubah Mata Kuliah",
      modalCreateTitle: "Daftarkan Mata Kuliah Baru",
      fieldCourseName: "Nama Mata Kuliah",
      courseNamePlaceholder: "mis. Algoritma & Pemrograman",
      fieldCourseCode: "Kode Matkul",
      fieldCredits: "Bobot SKS",
      fieldTargetGrade: "Target Nilai",
      fieldColor: "Warna Identitas",
      fieldLecturer: "Dosen Pengampu",
      lecturerPlaceholder: "Nama dosen beserta gelar",
      fieldDay: "Hari Kuliah",
      fieldStartTime: "Jam Mulai",
      fieldEndTime: "Jam Selesai",
      fieldRoom: "Ruang / Lab",
      roomPlaceholder: "Gedung A, Ruang 3.02",
      fieldTotalMeetings: "Total Pertemuan",
      fieldAbsentCount: "Jumlah Absen",
      fieldWeeklyStudyTarget: "Target Belajar Mandiri (Jam / Minggu)",
      fieldElearningUrl: "URL E-Learning / LMS",
      fieldWaUrl: "URL Grup WhatsApp Kelas",
      saveCourseBtn: "Simpan Perubahan",
      deleteModalTitle: "Hapus Mata Kuliah",
      deleteModalDesc:
        "Hapus mata kuliah ini dari katalog semester? Tugas dan catatan kuliah terkait akan dilepaskan tautannya tetapi tidak dihapus.",
      deleteModalBtn: "Ya, Hapus Matkul",
      toastSelectSemester: "Pilih semester aktif di sidebar terlebih dahulu.",
      toastCourseLoadErr: "Gagal memuat mata kuliah",
      toastCourseUpdated: "Data mata kuliah diperbarui.",
      toastCourseUpdateErr: "Gagal memperbarui matkul",
      toastCourseAdded: "Mata kuliah baru berhasil didaftarkan.",
      toastCourseAddErr: "Gagal menambah matkul",
      toastCourseDeleted: "Mata kuliah dihapus dari katalog.",
      toastCourseDeleteErr: "Gagal menghapus matkul",
      toastAbsentErr: "Gagal memperbarui presensi",
      toastCekalAlert: (name, count) =>
        `Cekal UAS (Kehadiran < 75%): ${name} mencapai ${count} ketidakhadiran!`,
      toastLimitAlert: (name) =>
        `Batas Akhir 75%: Kuota absen ${name} habis (0 sisa).`,
      notes: {
        searchPlaceholder: "Cari konsep, topik, atau materi kuliah...",
        allCourses: "Semua Mata Kuliah",
        newNoteBtn: "Catatan Baru",
        loadingNotes: "Memuat catatan kuliah...",
        emptyNotes:
          "Belum ada ringkasan kuliah semester ini. Catat konsep kunci dan poin belum tuntas selepas kelas agar mudah diselesaikan di Study Deck.",
        meetingLabel: (num) => `Pertemuan ${num}`,
        editNoteTitle: "Ubah Catatan",
        deleteNoteTitle: "Hapus Catatan",
        keyConceptsLabel: "Konsep Kunci:",
        unclearResolvedLabel: "Poin Belum Tuntas (Tuntas)",
        unclearLabel: "Materi Belum Paham:",
        resolveInStudyDeck: "Selesaikan di Study Deck →",
        noDate: "Tanpa tanggal",
        materialSlide: "Materi / Slide",
        modalEditTitle: "Ubah Catatan Kuliah",
        modalCreateTitle: "Catatan Kuliah Baru",
        noCourseWarning:
          "Silakan daftarkan mata kuliah pada tab Daftar Mata Kuliah terlebih dahulu sebelum membuat catatan.",
        fieldCourse: "Mata Kuliah",
        selectCourse: "Pilih Mata Kuliah...",
        fieldMeetingNumber: "Pertemuan Ke-",
        fieldNoteDate: "Tanggal Kuliah",
        fieldTopic: "Topik / Materi",
        topicPlaceholder: "Topik pertemuan hari ini",
        fieldKeyConcepts: "Konsep Kunci / Intisari",
        keyConceptsPlaceholder: "Poin inti atau definisi penting...",
        fieldNotes: "Ringkasan Terstruktur",
        notesPlaceholder: "Penjelasan detail atau contoh kode...",
        fieldUnclearPoints: "Materi Belum Paham (Poin Belum Tuntas)",
        unclearPlaceholder: "Akan otomatis masuk ke antrean Study Deck...",
        fieldConclusion: "Kesimpulan",
        conclusionPlaceholder: "Kesimpulan utama sesi ini",
        fieldLink: "Tautan Materi / Slide / LMS",
        saveNoteBtn: "Simpan Perubahan",
        deleteTitle: "Hapus Catatan Kuliah",
        deleteDesc: "Catatan kuliah yang dihapus tidak dapat dikembalikan.",
        deleteBtn: "Ya, Hapus Catatan",
        toastLoadErr: "Gagal memuat catatan kuliah",
        toastValidCourse: "Pilih mata kuliah yang valid dari katalog.",
        toastUpdated: "Catatan kuliah diperbarui.",
        toastUpdateErr: "Gagal memperbarui catatan",
        toastSaved: "Catatan kuliah berhasil disimpan.",
        toastSaveErr: "Gagal menyimpan catatan",
        toastDeleted: "Catatan kuliah dihapus.",
        toastDeleteErr: "Gagal menghapus catatan",
      },
    },
    tasks: {
      pageTitle: "Tugas Kuliah",
      pageDesc:
        "Pelacakan tugas kuliah terintegrasi, status unggahan LMS Moodle, dan tenggat waktu matkul.",
      newTaskBtn: "Tugas Baru",
      views: {
        list: "Daftar",
        kanban: "Papan Kanban",
        calendar: "Kalender",
      },
      showCompleted: "Tampilkan Selesai",
      allStatuses: "Semua Status",
      allCourses: "Semua Mata Kuliah",
      loadingTasks: "Memuat daftar tugas...",
      emptyTasks: "Belum ada tugas yang sesuai filter.",
      modalEditTitle: "Ubah Tugas Kuliah",
      modalCreateTitle: "Tugas Kuliah Baru",
      fieldTitle: "Judul / Nama Tugas",
      titlePlaceholder: "mis. Tugas 3 - Perancangan Skema Relasional",
      fieldSource: "Sumber Tugas",
      fieldSubmissionState: "Status Unggahan LMS",
      fieldCourse: "Mata Kuliah",
      generalCourseOption: "Umum / Non-Mata Kuliah",
      fieldProject: "Proyek Terkait (Opsional)",
      noProjectOption: "Tidak tertaut ke proyek",
      fieldDueDate: "Tenggat Waktu (Deadline)",
      fieldPriority: "Prioritas",
      fieldStatus: "Status Pengerjaan",
      fieldDescription: "Deskripsi / Instruksi Tugas",
      descriptionPlaceholder: "Instruksi tugas, format pengumpulan (PDF/ZIP)...",
      fieldLink: "Tautan E-Learning / Referensi",
      saveTaskBtn: "Simpan Perubahan",
      deleteTitle: "Hapus Tugas",
      deleteDesc: "Tugas yang dihapus tidak dapat dikembalikan.",
      deleteBtn: "Ya, Hapus Tugas",
      deadlinePrefix: "Tenggat",
      lmsMoodle: "LMS Moodle",
      taskLink: "Tautan Tugas",
      projectPrefix: "Proyek",
      associatedProject: "Proyek Terkait",
      submissionTooltip: "Status Pengumpulan LMS",
      editTaskTitle: "Ubah Tugas",
      deleteTaskTitle: "Hapus Tugas",
      kanbanSwipeGuide: "Geser kiri/kanan untuk melihat kolom status →",
      kanbanColumnsCount: "5 Kolom",
      cycleSubmission: "Ubah Status LMS",
      advanceBtn: "Lanjutkan →",
      emptyColumn: "Kosong",
      prevMonthAria: "Bulan Sebelumnya",
      nextMonthAria: "Bulan Berikutnya",
      moreTasks: (count) => `+${count} lainnya`,
      overdueBadge: "Terlambat",
      toastUpdateErr: "Gagal memperbarui tugas",
      toastUpdated: "Tugas berhasil diperbarui.",
      toastAddErr: "Gagal menambah tugas",
      toastAdded: "Tugas baru ditambahkan.",
      toastDeleteErr: "Gagal menghapus tugas",
      toastDeleted: "Tugas dihapus.",
      toastStatusErr: "Gagal mengubah status",
      toastSubErr: "Gagal mengubah status pengumpulan",
    },
    projectsPage: {
      title: "Proyek & Portofolio",
      desc: "Kelola proyek kuliah, riset mandiri, dan karya portofolio Anda.",
    },
    reviewPage: {
      title: "Rencana & Evaluasi",
      desc: "Perencanaan target strategis, evaluasi berkala (mingguan, bulanan, semester), bimbingan DPA, dan kalender akademik.",
    },
    settingsPage: {
      title: "Pengaturan & Profil Akademik",
      desc: "Sesuaikan profil mahasiswa, institusi kampus, target SKS, portal tautan cepat, dan katalog semester aktif.",
      profileTitle: "Profil Akademik & Kampus",
      profileDesc: "Data opsional ini ditampilkan pada header Dashboard & peta kelulusan Anda.",
      fieldFullName: "Nama Lengkap",
      fullNamePlaceholder: "Nama panggilan atau lengkap Anda",
      fieldProgram: "Program Studi / Jurusan (Opsional)",
      programPlaceholder: "mis. S1 Sistem Informasi / Teknik Informatika",
      fieldUniversity: "Universitas / Kampus (Opsional)",
      universityPlaceholder: "mis. Universitas Anda (kosongkan jika tidak perlu)",
      fieldTargetSks: "Target SKS Kelulusan",
      saveProfileBtn: "Simpan Profil",
      profileSaved: "Profil & preferensi akademik diperbarui.",
      profileSaveErr: "Gagal memperbarui profil",
      portalsTitle: "Portal Akademik Kampus (Opsional)",
      portalsDesc: "Tambahkan tautan cepat SIAKAD, LMS, atau portal kampus Anda agar muncul di sidebar.",
      portalLabelPlaceholder: "Nama Portal (mis. SIAKAD / LMS)",
      portalUrlPlaceholder: "https://lms.kampus.ac.id",
      addPortalBtn: "Tambah Portal",
      emptyPortals: "Belum ada portal kampus ditambahkan. Bagian portal di sidebar disembunyikan sampai Anda menambahkannya di sini.",
      portalInvalid: "Masukkan nama portal dan URL http/https yang valid.",
      portalAdded: "Portal kampus ditambahkan ke sidebar.",
      portalRemoved: "Portal kampus dihapus.",
      accountTitle: "Akun Pengguna",
      accountFallback: "Mahasiswa Terautentikasi",
      semesterCatalogTitle: "Katalog Semester",
      semesterCatalogDesc: "Konfigurasi daftar semester akademik dan rentang tanggal perkuliahan.",
      addSemesterBtn: "Tambah Semester",
      activeBadge: "Aktif",
      setActiveBtn: "Jadikan Aktif",
      switchedSemester: (label) => `Beralih ke ${label}.`,
      emptySemesters: 'Belum ada semester tercatat. Tambahkan semester awal Anda, mis. "2026/2027 — Semester 1".',
      modalEditSemester: "Ubah Semester",
      modalNewSemester: "Semester Baru",
      fieldAcademicYear: "Tahun Akademik",
      fieldSemesterNumber: "Nomor Semester",
      fieldSemesterLabel: "Label Semester (Opsional)",
      semesterLabelPlaceholder: "mis. Semester 1 - Ganjil",
      fieldStartDate: "Tanggal Mulai",
      fieldEndDate: "Tanggal Selesai",
      isCurrentCheckbox: "Tetapkan sebagai semester aktif saat ini",
      saveSemesterBtn: "Simpan Semester",
      deleteSemesterTitle: "Hapus Semester",
      deleteSemesterDesc: "Hapus semester ini? Data terkait (tugas, catatan, mata kuliah) akan dilepaskan tautannya dari semester ini.",
      deleteSemesterBtn: "Ya, Hapus Semester",
    },
    ai: {
      noKeyTitle: "API Key AI Belum Diatur",
      noKeyHint: "Atur API Key (Gemini / OpenRouter / Groq) di halaman Pengaturan untuk menggunakan fitur AI.",
      goToSettings: "Buka Pengaturan AI",
      genericError: "Gagal memproses permintaan AI",
      settings: {
        cardTitle: "Asisten AI (BYOK — Multi-Provider)",
        cardDesc: "Simpan API Key Anda secara lokal di browser untuk mengaktifkan Study Copilot, Smart Task Parser, dan Hybrid Strategist.",
        providerLabel: "Provider AI",
        apiKeyLabel: "API Key",
        apiKeyPlaceholder: "Tempel API Key Anda di sini...",
        modelLabel: "Model Kustom (Opsional)",
        modelPlaceholder: "Kosongkan untuk model default terbaik",
        byokNotice: "Keamanan BYOK: Key hanya disimpan di localStorage browser Anda dan dikirim langsung ke endpoint provider pilihan, tidak pernah disimpan di server Kuliah Hub.",
        saveBtn: "Simpan Konfigurasi AI",
        testBtn: "Uji Koneksi",
        testingBtn: "Menguji...",
        clearBtn: "Hapus Key",
        savedToast: "Konfigurasi AI berhasil disimpan di browser.",
        clearedToast: "API Key untuk provider ini dihapus.",
        testSuccess: (provider, model) => `Koneksi ${provider} aktif (${model}).`,
        testError: "Koneksi AI gagal",
        statusConfigured: "Aktif",
        statusNotSet: "Belum Diatur",
      },
      copilot: {
        analyzeBtn: "Bedah dengan AI",
        modalTitle: "AI Study Copilot — Bedah Materi",
        loadingText: "Menyusun penjelasan konsep, analogi, & rencana belajar 2 jam...",
        conceptTitle: "Penjelasan Konsep",
        analogyTitle: "Analogi Praktis",
        checklistTitle: "Checklist Belajar Mandiri (2 Jam)",
        applyToSessionBtn: "Catat ke Sesi Belajar",
        poweredBy: (provider, model) => `Ditenagai ${provider} (${model})`,
      },
      parser: {
        sectionTitle: "Tempel Info Tugas (WA / Moodle)",
        sectionDesc: "AI mengekstrak teks pengumuman menjadi judul, matkul, tenggat WIB, prioritas, dan deskripsi otomatis.",
        placeholder: "Contoh: [PBO] Tugas 3 buat class diagram dikumpulkan Jumat jam 23.59 di Moodle ya...",
        parseBtn: "Ekstrak dengan AI",
        parsingBtn: "Mengekstrak...",
        emptyInputToast: "Tempel teks pengumuman tugas terlebih dahulu.",
        parsedSuccessToast: "Info tugas berhasil diekstrak ke formulir!",
      },
      strategist: {
        analyzeBtn: "Analisis Strategis AI",
        analyzingBtn: "Menganalisis...",
        panelTitle: "Rekomendasi Strategis AI Minggu Ini",
        studyFocusLabel: "Fokus Belajar Mandiri",
        dismissBtn: "Tutup",
        refreshBtn: "Analisis Ulang",
        urgencyHigh: "Tinggi",
        urgencyMedium: "Sedang",
        urgencyLow: "Rendah",
      },
    },
  },
  en: {
    common: {
      allSemesters: "All Semesters",
      saveChanges: "Save Changes",
      saving: "Saving...",
      cancel: "Cancel",
      delete: "Delete",
      confirmDelete: "Yes, Delete",
      processing: "Processing...",
      edit: "Edit",
      loading: "Loading...",
      sks: "SKS",
      hours: "hrs",
      hoursShort: "h",
      minutesShort: "min",
      noDeadline: "No deadline",
      languageSwitch: "Switch Language",
      languageLabel: "Language",
      activeTermLabel: "Active Term",
      navSectionLabel: "Navigation",
      settings: "Settings",
      logout: "Logout",
      menuAndPortals: "Menu & Navigation",
      universityPortals: "Campus Portals",
      semesterLabel: "Semester",
      sessionExpired: "Session expired. Please sign in again.",
    },
    nav: {
      brandSubtitle: "Academic Flight Deck",
      mobileSubtitle: "Academic Flight Deck",
      dashboard: "Dashboard",
      academics: "Academics & Schedule",
      learning: "Study Deck",
      tasks: "Tasks & Assignments",
      projects: "Projects & Portfolio",
      review: "Plan & Review",
      mobileHome: "Home",
      mobileCourses: "Academics",
      mobileStudy: "Study",
      mobileTasks: "Tasks",
      mobileProjects: "Projects",
      mobileReview: "Review",
    },
    submissionStates: {
      not_started: "Not Started",
      drafting: "Drafting",
      ready_to_upload: "Ready to Submit",
      submitted: "Submitted",
    },
    taskStatuses: {
      inbox: "Inbox",
      planned: "Planned",
      in_progress: "In Progress",
      review: "Review",
      done: "Done",
    },
    taskSources: {
      elearning: "E-Learning LMS",
      dosen: "Lecturer",
      dosenFull: "Direct Lecturer / In-Class",
      personal: "Personal",
      personalFull: "Personal / Independent",
    },
    priorities: {
      low: "Low",
      medium: "Medium",
      high: "High",
    },
    days: {
      1: "Monday",
      2: "Tuesday",
      3: "Wednesday",
      4: "Thursday",
      5: "Friday",
      6: "Saturday",
      7: "Sunday",
    },
    weekdaysShort: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    dashboard: {
      liveBadge: "Live Flight Deck",
      welcomeBack: (name) => `Welcome back, ${name}`,
      commandCenterTitle: "Academic Command Center",
      prevDay: "Previous Day",
      nextDay: "Next Day",
      backToToday: "Back to Today",
      todayBtn: "Today",
      todaySnapshot: "Today's Snapshot",
      dateSimulation: "Date Simulation",
      loadingTelemetry: "Loading academic telemetry...",
      healthTitle: "Academic Health Telemetry (Heuristic Engine)",
      healthSubtitle:
        "Real-time evaluation of 75% attendance threshold, LMS submission deadlines, and study pacing.",
      healthScoreLabel: "Health Score",
      zoneOptimal: "Optimal Zone",
      zoneAttention: "Needs Attention",
      zoneCritical: "Critical State",
      prescriptivePlanLabel: "Prescriptive Action Plan:",
      telemetryEvidenceLabel: (count) => `Telemetry Evidence (${count} Records):`,
      metricActiveTasks: "Active Tasks",
      metricOverdue: "Overdue",
      metricAttendanceAlert: "Attendance Alert",
      metricPendingLms: "Pending LMS",
      metricStudyQuota: "Study Quota",
      todayScheduleTitle: "Today's Schedule",
      allCoursesLink: "All Courses",
      noClassTodayTitle: "No Scheduled Classes Today",
      noClassTodayDesc:
        "Ideal window to catch up on your 2-hour independent study quota or wrap up E-Learning deliverables.",
      openStudyDeckBtn: "Open Study Deck",
      roomUnassigned: "Room unassigned",
      elearningBtn: "E-Learning",
      waBtn: "WA",
      attendanceRadarTitle: "Attendance Radar (75%)",
      manageLink: "Manage",
      attendanceAllSafe:
        "All enrolled courses are safely above the 75% minimum attendance threshold.",
      absentSummary: (absent, max, pct) =>
        `${absent}/${max} absent (${pct}% present)`,
      criticalAssignmentsTitle: "Critical Assignments & LMS Submission Radar",
      criticalAssignmentsDesc:
        "E-Learning & course assignments past due or entering the critical ≤ 48h window (WIB).",
      openTasksLink: "Open Tasks",
      noCriticalTasks:
        "No urgent assignments in the next 48 hours. Use this window to complete your Independent Study quota!",
      generalCourse: "General Course",
      deadlineLabel: "Deadline",
      markDoneTitle: "Mark as done",
      openElearningPortal: "Open E-Learning Portal",
      overdueBadge: "Overdue",
      lmsBadge: "LMS E-Learning",
      dpaTitle: "Academic Advisor (DPA) Guidance",
      dpaSubtitle:
        "Mandatory 3 advisory milestones per semester (Course Plan, Mid-Term, Final Evaluation)",
      dpaProgress: (done) => `${done} / 3 Completed`,
      dpaScheduleLabel: "Date:",
      dpaUnscheduled: "Not scheduled",
      dpaTopics: [
        "Session 1: Initial Semester Study Plan (KRS) Advising",
        "Session 2: Mid-Semester Evaluation (Post-UTS)",
        "Session 3: Final Semester Review & Exam Prep",
      ],
      degreeTitle: (targetSks) => `Degree Workload & ${targetSks} SKS Roadmap`,
      degreeSubtitleDefault: "Cumulative credit roadmap and GPA target toward graduation",
      degreeSubtitleWithInfo: (info) => `Cumulative credit roadmap toward graduation — ${info}`,
      targetIpkLabel: "Target GPA",
      targetIpkSublabel: "4.00 Scale",
      actualSksLabel: "Enrolled Credits",
      plannedSksNote: (planned) => `(Planned: ${planned})`,
      activeCoursesLabel: "Active Courses",
      coursesUnit: "Courses",
      scheduledInCatalog: "Scheduled in course catalog",
      zeroCourses: "0 Courses",
      registerCourseLink: "+ Enroll",
      weeklyStudyLabel: "Weekly Independent Study",
      studyTargetUnit: (target) => `/ ${target} hrs`,
      notesToStudyDeck: (count) => `${count} lecture notes · Open Study Deck →`,
      bachelorProgressLabel: (targetSks) => `Degree Progress (${targetSks} SKS)`,
      toastTaskLoadErr: "Failed to load tasks",
      toastCourseLoadErr: "Failed to load courses",
      toastNoteLoadErr: "Failed to load notes",
      toastDpaLoadErr: "Failed to load advisor milestones",
      toastSubUpdateErr: "Failed to update submission state",
      toastSubUpdated: "LMS submission status updated.",
      toastTaskUpdateErr: "Failed to update task status",
      toastTaskDone: "Task marked as completed!",
      toastTaskReopened: "Task reopened.",
      toastDpaUpdateErr: "Failed to update advisor milestone",
      toastDpaSaveErr: "Failed to save advisor milestone",
      toastDpaUpdated: "Academic advisor status updated.",
    },
    learning: {
      pageTitle: "Study Deck",
      pageDesc: (weekStart, weekEnd) =>
        `Weekly independent study pacing per course (${weekStart} to ${weekEnd} WIB).`,
      logSessionBtn: "Log Independent Study",
      schemaMissingTitle: "Study Sessions Database Migration Missing",
      schemaMissingDescPrefix: "Table",
      schemaMissingDescMid: "was not found in Supabase. Run the SQL script at",
      schemaMissingDescSuffix:
        "via the Supabase SQL Editor to enable saving study sessions.",
      heroPill: "Weekly Independent Study Quota",
      heroEmptyTitle: "Log Your First Independent Study Session This Week",
      heroDoneTitle: "Weekly Independent Study Quota Completed!",
      heroProgressTitle: (logged, target) =>
        `Weekly Study Progress: ${logged} / ${target} hrs`,
      heroDesc:
        "In-class lectures average ~2 hrs/week. Maintain at least 2 hours of independent study per course to master technical concepts and prepare for labs/exams.",
      fulfillmentLabel: "Fulfillment",
      completedCoursesLabel: "Courses Met",
      unresolvedBadgeLabel: "Unresolved Topics",
      weekendRadarTitle: "Weekend Study Catch-Up Radar (Fri–Sun)",
      normalRadarTitle: "Weekly Study Quota Priority",
      radarDesc: (count, courseName, deficitHours) =>
        `${count} course(s) have not met their weekly quota yet. Top priority: ${courseName} (${deficitHours} hrs remaining).`,
      catchUpBtn: (code) => `Catch Up ${code}`,
      courseQuotaSectionTitle: "Independent Study Quota by Course",
      manageCatalogLink: "Manage Courses →",
      loadingDeck: "Loading Study Deck...",
      noCoursesTitle: "No Courses Enrolled Yet",
      noCoursesDesc:
        "Register your active semester courses first so the deck can track your 2 hrs/week independent study target automatically.",
      openCatalogBtn: "Open Course Catalog",
      courseTargetMet: "100% Met",
      courseDeficit: (hours) => `${hours} hrs left`,
      lecturerUnset: "Lecturer unassigned",
      weeklyTargetLabel: "Weekly Target:",
      decreaseTargetAria: "Decrease target hours",
      increaseTargetAria: "Increase target hours",
      unresolvedCountText: (count) => `${count} unresolved concept(s)`,
      noUnresolvedText: "All concepts clear",
      logSessionShortBtn: "Log Session",
      unresolvedQueueTitle: "Unresolved Topics Queue",
      unresolvedQueueSubtitle: "Synced from Lecture Notes (Unclear Concepts)",
      openCountBadge: (count) => `${count} Open`,
      unresolvedEmptyText:
        "All unclear concepts from your lecture notes are resolved! Add new doubts after class in the Lecture Notes tab.",
      meetingNumber: (num) => `Meeting ${num}`,
      studyAndResolveBtn: "Study & Resolve",
      sessionHistoryTitle: "Independent Study History",
      sessionHistorySubtitle:
        "Captures manual logs as well as automatic sync from Activity Tracker",
      sessionsThisWeek: (count) => `${count} sessions this week`,
      sessionsEmptyText:
        "No independent study sessions logged this week yet. Start a 30–60 minute deep-dive session now!",
      logFirstSessionBtn: "Log First Session",
      defaultCourseName: "Course",
      sourceTracker: "Activity Tracker",
      sourceManual: "Manual",
      resolvedBadge: "Concept Resolved",
      deleteSessionTitle: "Delete Session",
      modalTitle: "Log Independent Study",
      fieldCourse: "Course",
      selectCoursePlaceholder: "Select a Course...",
      fieldLinkNote: "Link to Unresolved Topic (Optional)",
      noNoteLinked: "Not linked",
      meetingPrefix: (num) => `Meeting ${num}`,
      studyTopicPrefix: "Deep Dive:",
      clarifyFocusPrefix: "Focus clarification:",
      fieldStudyDate: "Study Date (WIB)",
      fieldDurationMinutes: "Duration (Minutes)",
      fieldTopicCovered: "Topic Covered",
      topicPlaceholder: "e.g. Nested Loops & 2D Arrays / Predicate Logic",
      fieldSummaryNotes: "Session Summary / Key Takeaways",
      summaryPlaceholder:
        "What concepts became clear or practice exercises completed...",
      markResolvedCheckbox:
        "Mark linked unclear concept as understood and resolved",
      saveSessionBtn: "Save Changes",
      deleteConfirmTitle: "Delete Study Session",
      deleteConfirmDesc:
        "Deleting this study session will deduct its duration from your weekly independent study total.",
      deleteConfirmBtn: "Yes, Delete Session",
      toastCourseErr: "Failed to load courses",
      toastNoteErr: "Failed to load lecture notes",
      toastSessionErr: "Failed to load study sessions",
      toastSelectCourse: "Please select a course first.",
      toastInvalidDuration: "Study duration must be between 1 and 960 minutes.",
      toastSessionSaved:
        "Independent study session logged! Weekly quota updated.",
      toastSaveErr: "Failed to save study session",
      toastTargetErr: "Failed to update weekly target",
      toastTargetUpdated: (hours) =>
        `Weekly study target updated to ${hours} hrs/week.`,
      toastDeleteErr: "Failed to delete session",
      toastSessionDeleted: "Study session deleted.",
    },
    academics: {
      loadingPage: "Loading Academic Catalog...",
      pageTitle: "Academics & Schedule",
      pageDesc:
        "Course catalog, 75% attendance radar, independent study targets, and lecture notes.",
      activeSksLabel: "Active SKS",
      addCourseBtn: "Add Course",
      tabCoursesShort: "Courses",
      tabCoursesFull: "Course Catalog",
      tabAttendanceShort: "Attendance",
      tabAttendanceFull: "Attendance Radar (75%)",
      tabNotesShort: "Notes",
      tabNotesFull: "Lecture Notes",
      loadingDeck: "Loading Course Catalog...",
      emptyCoursesTitle: "Course Catalog Is Empty",
      emptyCoursesDesc:
        "No courses registered for this semester yet. Add your enrolled courses to activate the 75% attendance radar and weekly study targets.",
      registerFirstCourseBtn: "Register First Course",
      targetGradeBadge: (grade) => `Target ${grade}`,
      editCourseTitle: "Edit Course",
      deleteCourseTitle: "Delete Course",
      lecturerUnset: "Lecturer unassigned",
      scheduleUnset: "Schedule not set",
      attendanceLabel: "75% Attendance:",
      studyLabel: "Independent Study:",
      elearningBtn: "E-Learning",
      waTitle: "Class WhatsApp Group",
      logStudyTitle: "Log Independent Study",
      attendanceRuleTitle:
        "75% Minimum Attendance Threshold",
      attendanceRuleDesc:
        "For a standard 14-meeting semester, maximum permitted absences are 3 sessions (25%). Reaching 4 or more absences triggers Exam Barred (Attendance < 75%) status.",
      absentSummary: (absent, max, total) =>
        `Absent: ${absent} / ${max} max (${total}x)`,
      presentPct: (pct) => `${pct}% Present`,
      quickAbsentCounter: "Quick Absence Counter:",
      modalEditTitle: "Edit Course",
      modalCreateTitle: "Register New Course",
      fieldCourseName: "Course Name",
      courseNamePlaceholder: "e.g. Algorithms & Programming",
      fieldCourseCode: "Course Code",
      fieldCredits: "Credits (SKS)",
      fieldTargetGrade: "Target Grade",
      fieldColor: "Accent Color",
      fieldLecturer: "Lecturer",
      lecturerPlaceholder: "Lecturer name & title",
      fieldDay: "Class Day",
      fieldStartTime: "Start Time",
      fieldEndTime: "End Time",
      fieldRoom: "Room / Lab",
      roomPlaceholder: "Building A, Room 3.02",
      fieldTotalMeetings: "Total Meetings",
      fieldAbsentCount: "Absences",
      fieldWeeklyStudyTarget: "Independent Study Target (hrs / week)",
      fieldElearningUrl: "E-Learning (Moodle) URL",
      fieldWaUrl: "Class WhatsApp Group URL",
      saveCourseBtn: "Save Changes",
      deleteModalTitle: "Delete Course",
      deleteModalDesc:
        "Remove this course from the semester catalog? Linked tasks and lecture notes will be unlinked but not deleted.",
      deleteModalBtn: "Yes, Delete Course",
      toastSelectSemester: "Please select an active semester in the sidebar first.",
      toastCourseLoadErr: "Failed to load courses",
      toastCourseUpdated: "Course details updated.",
      toastCourseUpdateErr: "Failed to update course",
      toastCourseAdded: "New course registered.",
      toastCourseAddErr: "Failed to add course",
      toastCourseDeleted: "Course removed from catalog.",
      toastCourseDeleteErr: "Failed to delete course",
      toastAbsentErr: "Failed to update attendance",
      toastCekalAlert: (name, count) =>
        `Exam Barred (Attendance < 75%): ${name} reached ${count} absences!`,
      toastLimitAlert: (name) =>
        `75% Final Limit: ${name} has 0 absence quota remaining.`,
      notes: {
        searchPlaceholder: "Search concepts, topics, or lecture notes...",
        allCourses: "All Courses",
        newNoteBtn: "New Note",
        loadingNotes: "Loading lecture notes...",
        emptyNotes:
          "No lecture notes recorded for this semester yet. Capture key concepts and unclear points after class to resolve them in Study Deck.",
        meetingLabel: (num) => `Meeting ${num}`,
        editNoteTitle: "Edit Note",
        deleteNoteTitle: "Delete Note",
        keyConceptsLabel: "Key Concepts:",
        unclearResolvedLabel: "Unclear Concepts (Resolved)",
        unclearLabel: "Unresolved Topics:",
        resolveInStudyDeck: "Resolve in Study Deck →",
        noDate: "No date",
        materialSlide: "Slides / Material",
        modalEditTitle: "Edit Lecture Note",
        modalCreateTitle: "New Lecture Note",
        noCourseWarning:
          "Please register at least one course in the Tactical Course Deck tab before creating lecture notes.",
        fieldCourse: "Course",
        selectCourse: "Select Course...",
        fieldMeetingNumber: "Meeting #",
        fieldNoteDate: "Lecture Date",
        fieldTopic: "Topic / Material",
        topicPlaceholder: "Today's lecture topic",
        fieldKeyConcepts: "Key Concepts / Takeaways",
        keyConceptsPlaceholder: "Core definitions or key formulas...",
        fieldNotes: "Structured Summary",
        notesPlaceholder: "Detailed explanations or code snippets...",
        fieldUnclearPoints: "Unresolved Topics / Unclear Concepts",
        unclearPlaceholder: "Automatically queued in Study Deck...",
        fieldConclusion: "Conclusion",
        conclusionPlaceholder: "Main takeaway from this session",
        fieldLink: "Slides / LMS Resource Link",
        saveNoteBtn: "Save Changes",
        deleteTitle: "Delete Lecture Note",
        deleteDesc: "Deleted lecture notes cannot be recovered.",
        deleteBtn: "Yes, Delete Note",
        toastLoadErr: "Failed to load lecture notes",
        toastValidCourse: "Please select a valid course from the catalog.",
        toastUpdated: "Lecture note updated.",
        toastUpdateErr: "Failed to update note",
        toastSaved: "Lecture note saved.",
        toastSaveErr: "Failed to save note",
        toastDeleted: "Lecture note deleted.",
        toastDeleteErr: "Failed to delete note",
      },
    },
    tasks: {
      pageTitle: "Tasks & Assignments",
      pageDesc:
        "Integrated assignment tracking, LMS upload workflow radar, and course deliverables.",
      newTaskBtn: "New Task",
      views: {
        list: "List",
        kanban: "Kanban",
        calendar: "Calendar",
      },
      showCompleted: "Show Completed",
      allStatuses: "All Statuses",
      allCourses: "All Courses",
      loadingTasks: "Loading tasks...",
      emptyTasks: "No tasks found.",
      modalEditTitle: "Edit Task",
      modalCreateTitle: "New Task",
      fieldTitle: "Task Title / Name",
      titlePlaceholder: "e.g. Assignment 3 - Relational Schema Design",
      fieldSource: "Task Source",
      fieldSubmissionState: "Submission State",
      fieldCourse: "Course (Academic Catalog)",
      generalCourseOption: "General / Non-Course Task",
      fieldProject: "Project (Optional)",
      noProjectOption: "Not linked to a project",
      fieldDueDate: "Due Date / Deadline",
      fieldPriority: "Priority",
      fieldStatus: "Task Status",
      fieldDescription: "Description / Assignment Prompt",
      descriptionPlaceholder:
        "Assignment instructions, submission format (PDF/ZIP)...",
      fieldLink: "E-Learning / Resource Link",
      saveTaskBtn: "Save Changes",
      deleteTitle: "Delete Task",
      deleteDesc: "Deleted tasks cannot be recovered.",
      deleteBtn: "Yes, Delete Task",
      deadlinePrefix: "Deadline",
      lmsMoodle: "LMS Moodle",
      taskLink: "Task Link",
      projectPrefix: "Project",
      associatedProject: "Associated Project",
      submissionTooltip: "Submission Workflow State",
      editTaskTitle: "Edit Task",
      deleteTaskTitle: "Delete Task",
      kanbanSwipeGuide: "Swipe left/right to navigate status columns →",
      kanbanColumnsCount: "5 Columns",
      cycleSubmission: "Cycle Submission",
      advanceBtn: "Advance →",
      emptyColumn: "Empty",
      prevMonthAria: "Previous Month",
      nextMonthAria: "Next Month",
      moreTasks: (count) => `+${count} more`,
      overdueBadge: "Overdue",
      toastUpdateErr: "Failed to update task",
      toastUpdated: "Task updated.",
      toastAddErr: "Failed to add task",
      toastAdded: "New task added.",
      toastDeleteErr: "Failed to delete task",
      toastDeleted: "Task deleted.",
      toastStatusErr: "Failed to change status",
      toastSubErr: "Failed to update submission state",
    },
    projectsPage: {
      title: "Projects & Portfolio",
      desc: "Manage coursework projects, self-learning builds, and your portfolio showcase.",
    },
    reviewPage: {
      title: "Plan & Review",
      desc: "Strategic goal planning, periodic retrospectives (weekly, monthly, semester), academic advisor (DPA) guidance, and academic calendar timeline.",
    },
    settingsPage: {
      title: "Settings & Academic Profile",
      desc: "Customize your student profile, campus details, credit target, quick portal links, and active semester catalog.",
      profileTitle: "Academic & Campus Profile",
      profileDesc: "These optional details appear in your Dashboard header and graduation roadmap.",
      fieldFullName: "Full Name",
      fullNamePlaceholder: "Your full or preferred name",
      fieldProgram: "Major / Study Program (Optional)",
      programPlaceholder: "e.g. Computer Science / Information Systems",
      fieldUniversity: "University / Institution (Optional)",
      universityPlaceholder: "e.g. Your University (leave blank to hide)",
      fieldTargetSks: "Graduation Credit Target (SKS)",
      saveProfileBtn: "Save Profile",
      profileSaved: "Profile & academic preferences updated.",
      profileSaveErr: "Failed to update profile",
      portalsTitle: "Campus Quick Portals (Optional)",
      portalsDesc: "Add quick links to your university LMS, student portal, or schedule system to display in the sidebar.",
      portalLabelPlaceholder: "Portal Name (e.g. LMS / Student Portal)",
      portalUrlPlaceholder: "https://lms.university.edu",
      addPortalBtn: "Add Portal",
      emptyPortals: "No campus portals added yet. The sidebar portals section stays hidden until you add links here.",
      portalInvalid: "Please enter a valid portal name and http/https URL.",
      portalAdded: "Campus portal added to sidebar.",
      portalRemoved: "Campus portal removed.",
      accountTitle: "User Account",
      accountFallback: "Authenticated Student",
      semesterCatalogTitle: "Semester Catalog",
      semesterCatalogDesc: "Configure academic semesters and term date ranges.",
      addSemesterBtn: "Add Semester",
      activeBadge: "Active",
      setActiveBtn: "Set Active",
      switchedSemester: (label) => `Switched to ${label}.`,
      emptySemesters: 'No semesters recorded yet. Add your initial term, e.g. "2026/2027 — Semester 1".',
      modalEditSemester: "Edit Semester",
      modalNewSemester: "New Semester",
      fieldAcademicYear: "Academic Year",
      fieldSemesterNumber: "Semester Number",
      fieldSemesterLabel: "Semester Label (Optional)",
      semesterLabelPlaceholder: "e.g. Semester 1 - Fall",
      fieldStartDate: "Start Date",
      fieldEndDate: "End Date",
      isCurrentCheckbox: "Set as currently active semester",
      saveSemesterBtn: "Save Semester",
      deleteSemesterTitle: "Delete Semester",
      deleteSemesterDesc: "Delete this semester? Linked tasks, notes, and courses will be unlinked from this term.",
      deleteSemesterBtn: "Yes, Delete Semester",
    },
    ai: {
      noKeyTitle: "AI API Key Not Configured",
      noKeyHint: "Set your API Key (Gemini / OpenRouter / Groq) in Settings to unlock AI features.",
      goToSettings: "Open AI Settings",
      genericError: "Failed to process AI request",
      settings: {
        cardTitle: "AI Assistant (BYOK — Multi-Provider)",
        cardDesc: "Store your API Key locally in your browser to power Study Copilot, Smart Task Parser, and Hybrid Strategist.",
        providerLabel: "AI Provider",
        apiKeyLabel: "API Key",
        apiKeyPlaceholder: "Paste your API Key here...",
        modelLabel: "Custom Model (Optional)",
        modelPlaceholder: "Leave blank for recommended default",
        byokNotice: "BYOK Security: Keys are stored strictly in your browser localStorage and sent directly to your chosen provider endpoint — never stored on Kuliah Hub servers.",
        saveBtn: "Save AI Config",
        testBtn: "Test Connection",
        testingBtn: "Testing...",
        clearBtn: "Clear Key",
        savedToast: "AI configuration saved locally in browser.",
        clearedToast: "API Key cleared for this provider.",
        testSuccess: (provider, model) => `${provider} connection active (${model}).`,
        testError: "AI connection failed",
        statusConfigured: "Configured",
        statusNotSet: "Not Set",
      },
      copilot: {
        analyzeBtn: "Analyze with AI",
        modalTitle: "AI Study Copilot — Concept Breakdown",
        loadingText: "Generating concept breakdown, analogy, & 2-hour study checklist...",
        conceptTitle: "Concept Explanation",
        analogyTitle: "Practical Analogy",
        checklistTitle: "2-Hour Self-Study Checklist",
        applyToSessionBtn: "Log as Study Session",
        poweredBy: (provider, model) => `Powered by ${provider} (${model})`,
      },
      parser: {
        sectionTitle: "Paste Assignment Info (WA / Moodle)",
        sectionDesc: "AI extracts messy announcements into title, course, WIB deadline, priority, and description.",
        placeholder: "Example: [OOP] Assignment 3 class diagram due Friday 23:59 on Moodle...",
        parseBtn: "Extract with AI",
        parsingBtn: "Extracting...",
        emptyInputToast: "Paste assignment announcement text first.",
        parsedSuccessToast: "Assignment details extracted into form!",
      },
      strategist: {
        analyzeBtn: "AI Strategic Analysis",
        analyzingBtn: "Analyzing...",
        panelTitle: "Weekly AI Strategic Priorities",
        studyFocusLabel: "Self-Study Focus",
        dismissBtn: "Dismiss",
        refreshBtn: "Re-analyze",
        urgencyHigh: "High",
        urgencyMedium: "Medium",
        urgencyLow: "Low",
      },
    },
  },
};
