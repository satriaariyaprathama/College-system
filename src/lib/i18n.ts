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
    selectActiveSemesterFirst: string;
    tbd: string;
    close: string;
    dismissNotification: string;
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
    aiHub: string;
    mobileHome: string;
    mobileCourses: string;
    mobileStudy: string;
    mobileTasks: string;
    mobileProjects: string;
    mobileReview: string;
    mobileAi: string;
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
    courseTargetAvgSublabel: (avg: string) => string;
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
    addToTasksBtn: string;
    strategyTaskSavedBadge: string;
    attendanceQuickAdjust: string;
    quickAbsentMinusAria: string;
    quickAbsentPlusAria: string;
    evidenceActionAttendance: string;
    evidenceActionStudy: string;
    evidenceActionTasks: string;
    dpaEditBtn: string;
    dpaDateLabel: string;
    dpaNotesLabel: string;
    dpaNotesPlaceholder: string;
    dpaSaveBtn: string;
    toastStrategyTaskAdded: string;
    toastStrategyTaskErr: string;
    toastAbsentErr: string;
    toastDpaDetailsSaved: string;
    toastDpaDetailsErr: string;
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
    timerTitle: string;
    timerSubtitle: string;
    timerStatusIdle: string;
    timerStatusRunning: string;
    timerStatusPaused: string;
    timerSelectCourse: string;
    timerNoteLabel: string;
    timerNoNote: string;
    timerModeLabel: string;
    timerModePomodoro: string;
    timerModeDeep: string;
    timerModeFree: string;
    timerRemainingLabel: string;
    timerTargetReached: string;
    timerSelectCourseFirst: string;
    timerTopicPlaceholder: string;
    timerStartBtn: string;
    timerPauseBtn: string;
    timerResumeBtn: string;
    timerFinishBtn: string;
    timerResetBtn: string;
    timerTooShort: string;
    timerLoggedToast: (minutes: number) => string;
    timerLogErr: string;
    timerElapsedHint: string;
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
    viewCardDeck: string;
    viewTimetable: string;
    conflictCountBadge: (count: number) => string;
    conflictBannerTitle: string;
    conflictBannerDesc: (count: number) => string;
    conflictBadge: string;
    timetableEmptyDay: string;
    meetingDotsLabel: string;
    meetingDotsHint: string;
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
      clarifyBtn: string;
      clarifyLoading: string;
      clarifyContinueBtn: string;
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
    quickCapturePlaceholder: string;
    quickAddBtn: string;
    aiParseBtn: string;
    quickAddEmptyToast: string;
    quickAddErr: string;
    quickAddedToast: string;
    kanbanDndHint: string;
    selectedAgendaTitle: string;
    selectedAgendaEmpty: string;
    addTaskOnDateBtn: string;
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
    toastResetSemesterErr: string;
    toastUpdateSemesterErr: string;
    toastSemesterUpdated: string;
    toastAddSemesterErr: string;
    toastSemesterAdded: string;
    toastDeleteSemesterErr: string;
    toastSemesterDeleted: string;
  };
  loginPage: {
    subtitle: string;
    signInTab: string;
    registerTab: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    signInBtn: string;
    createAccountBtn: string;
    signupNotice: string;
    footer: string;
    switchToSignupPrefix: string;
    switchToSignup: string;
  };
  signupPage: {
    subtitle: string;
    switchToLoginPrefix: string;
    switchToLogin: string;
    emailConfirmNotice: string;
  };
  onboarding: {
    subtitle: string;
    title: string;
    description: string;
    switchAccountBtn: string;
    profileSectionTitle: string;
    profileSectionDesc: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    universityLabel: string;
    universityPlaceholder: string;
    programLabel: string;
    programPlaceholder: string;
    targetSksLabel: string;
    targetSksHint: string;
    semesterSectionTitle: string;
    semesterSectionDesc: string;
    academicYearLabel: string;
    academicYearPlaceholder: string;
    semesterNumberLabel: string;
    semesterNumberPlaceholder: string;
    semesterLabelLabel: string;
    semesterLabelPlaceholder: string;
    startDateLabel: string;
    endDateLabel: string;
    optionalSuffix: string;
    submitBtn: string;
    submittingBtn: string;
    errNoSession: string;
    errProfileSave: string;
    errSemesterInsert: string;
    errFullNameRequired: string;
    errTargetSksInvalid: string;
    errAcademicYearRequired: string;
    errSemesterNumberInvalid: string;
    errDateInvalid: string;
    errEndDateBeforeStart: string;
    errUnknown: string;
    footer: string;
  };
  projects: {
    loadingPage: string;
    newProjectBtn: string;
    tabProjectsShort: string;
    tabProjectsFull: string;
    tabPortfolioShort: string;
    tabPortfolioFull: string;
    allStatuses: string;
    loadingProjects: string;
    emptyProjects: string;
    statuses: Record<"idea" | "planned" | "in_progress" | "completed" | "archived", string>;
    portfolioBadge: (val: string) => string;
    linkLabel: string;
    taskProgress: string;
    noTasks: string;
    tasksDoneProgress: (done: number, total: number, pct: number) => string;
    detailFallbackTitle: string;
    relatedTasksTitle: string;
    noRelatedTasks: string;
    tasksCompletedSummary: (done: number, total: number, pct: number) => string;
    updateLogTitle: string;
    updatePlaceholder: string;
    addUpdateBtn: string;
    emptyUpdates: string;
    deleteUpdateTitle: string;
    workbenchHint: string;
    quickTaskPlaceholder: string;
    quickTaskAddBtn: string;
    quickTaskAddedToast: string;
    quickTaskErr: string;
    taskToggleErr: string;
    taskToggleDoneTitle: string;
    taskToggleOpenTitle: string;
    modalEditTitle: string;
    modalCreateTitle: string;
    fieldName: string;
    fieldCategory: string;
    categoryPlaceholder: string;
    fieldStatus: string;
    fieldDescription: string;
    fieldStartDate: string;
    fieldTargetDate: string;
    fieldRelatedCourse: string;
    noCourseOption: string;
    legacyCourseSuffix: string;
    fieldRepoUrl: string;
    fieldNotes: string;
    fieldPortfolioShowcase: string;
    portfolioNo: string;
    portfolioMaybe: string;
    portfolioYes: string;
    saveProjectBtn: string;
    deleteModalTitle: string;
    deleteModalDesc: string;
    deleteModalBtn: string;
    toastUpdateErr: string;
    toastUpdated: string;
    toastAddErr: string;
    toastAdded: string;
    toastAddUpdateErr: string;
    toastUpdateAdded: string;
    toastDeleteUpdateErr: string;
    toastDeleteErr: string;
    toastDeleted: string;
    portfolio: {
      intro: string;
      filterReady: string;
      filterDraft: string;
      filterAll: string;
      loading: string;
      empty: string;
      badgeReady: string;
      badgeDraft: string;
      statusPrefix: string;
      openLink: string;
      viewCaseStudy: string;
      caseStudyTitle: string;
      milestonesTitle: string;
      noMilestones: string;
      copyMarkdownBtn: string;
      copiedToast: string;
      copyErrToast: string;
    };
  };
  review: {
    loadingPage: string;
    tabWeekly: string;
    tabMonthly: string;
    tabSemester: string;
    tabTimeline: string;
    weekly: {
      selectWeekLabel: string;
      mondayPrefix: (date: string) => string;
      setPlanBtn: string;
      logReviewBtn: string;
      weekPeriodLabel: string;
      loading: string;
      planTitle: string;
      planSubtitle: string;
      editPlanBtn: string;
      planEmptyTitle: string;
      planEmptyDesc: string;
      setTargetsBtn: string;
      topPrioritiesTitle: string;
      keyAssignmentsTitle: string;
      deadlinePrefix: string;
      studyFocusTitle: string;
      reviewTitle: string;
      reviewSubtitle: string;
      editReviewBtn: string;
      reviewEmptyTitle: string;
      reviewEmptyDesc: string;
      logReviewShortBtn: string;
      winsTitle: string;
      blockersTitle: string;
      pendingPrefix: string;
      improveTitle: string;
      modalPlanTitle: string;
      modalPlanHint: string;
      fieldPriorities: string;
      prioritiesPlaceholder: string;
      fieldTasksOpen: string;
      tasksOpenPlaceholder: string;
      fieldDeadline: string;
      deadlinePlaceholder: string;
      fieldLearning: string;
      learningPlaceholder: string;
      savePlanBtn: string;
      modalReviewTitle: string;
      modalReviewHint: string;
      fieldDone: string;
      donePlaceholder: string;
      fieldUnclear: string;
      unclearPlaceholder: string;
      fieldPending: string;
      pendingPlaceholder: string;
      fieldImprove: string;
      improvePlaceholder: string;
      saveReviewBtn: string;
      prevWeekBtn: string;
      nextWeekBtn: string;
      pullTelemetryBtn: string;
      telemetryBusy: string;
      telemetryNoData: string;
      telemetryFilled: string;
      telemetryPullErr: string;
      telemetryOverwriteConfirm: string;
      toastLoadErr: string;
      toastSavePlanErr: string;
      toastPlanSaved: string;
      toastSaveReviewErr: string;
      toastReviewSaved: string;
    };
    monthly: {
      months: string[];
      selectMonthLabel: string;
      setPlanBtn: string;
      logReviewBtn: string;
      monthlyPeriodLabel: string;
      loading: string;
      planTitle: string;
      planSubtitle: string;
      editPlanBtn: string;
      planEmptyTitle: (month: string) => string;
      planEmptyDesc: string;
      formulatePlanBtn: string;
      primaryFocusTitle: string;
      academicGoalsTitle: string;
      projectGoalsTitle: string;
      prioritiesNotesTitle: string;
      reviewTitle: string;
      reviewSubtitle: string;
      editReviewBtn: string;
      reviewEmptyTitle: (month: string) => string;
      reviewEmptyDesc: string;
      logReviewShortBtn: string;
      accomplishmentsTitle: string;
      skillPrefix: string;
      projectPrefix: string;
      obstaclesTitle: string;
      solutionPrefix: string;
      unresolvedPrefix: string;
      nextFocusTitle: string;
      modalPlanTitle: string;
      fieldFocus: string;
      focusPlaceholder: string;
      fieldAcademicGoals: string;
      academicGoalsPlaceholder: string;
      fieldProjectGoals: string;
      projectGoalsPlaceholder: string;
      fieldPriorities: string;
      prioritiesPlaceholder: string;
      savePlanBtn: string;
      modalReviewTitle: string;
      fieldDone: string;
      donePlaceholder: string;
      fieldLearningSummary: string;
      learningSummaryPlaceholder: string;
      fieldProblems: string;
      problemsPlaceholder: string;
      fieldImprovements: string;
      improvementsPlaceholder: string;
      fieldNextFocus: string;
      nextFocusPlaceholder: string;
      saveReviewBtn: string;
      prevMonthBtn: string;
      nextMonthBtn: string;
      pullTelemetryBtn: string;
      telemetryBusy: string;
      telemetryNoData: string;
      telemetryFilled: string;
      telemetryPullErr: string;
      telemetryOverwriteConfirm: string;
      toastSavePlanErr: string;
      toastPlanSaved: string;
      toastSaveReviewErr: string;
      toastReviewSaved: string;
    };
    semester: {
      compassTitle: string;
      compassDesc: string;
      configureCompassBtn: string;
      coreFocusBadge: (smt: number) => string;
      compassEmptyFocus: string;
      branchAcademic: string;
      branchAcademicMobile: string;
      noAcademicTargets: string;
      branchSkills: string;
      noSkillsTargets: string;
      branchProjects: string;
      noProjectsTargets: string;
      branchDiscipline: string;
      branchDisciplineMobile: string;
      noDisciplineTargets: string;
      roadmapTitle: string;
      roadmapDesc: string;
      projectedGpaLabel: string;
      targetSksLabel: (total: number, goal: number) => string;
      cardTooltip: string;
      statusActive: string;
      statusDone: string;
      statusPlan: string;
      cumulLabel: (cumul: number, goal: number) => string;
      targetIpkShort: (ipk: string) => string;
      retroTitle: string;
      retroDesc: string;
      editReviewBtn: string;
      createReviewBtn: string;
      selectSemesterHint: string;
      loadingReview: string;
      emptyRetroTitle: (smt: number) => string;
      emptyRetroDesc: string;
      createRetroNowBtn: string;
      retroSavedBadge: string;
      targetGpaBadge: (ipk: string) => string;
      catalogGpaBadge: (ipk: string) => string;
      enrolledSksText: (sks: number) => string;
      retroReportTitle: string;
      pillarAcademicTitle: string;
      pillarAcademicLabel: string;
      notRecorded: string;
      pillarSkillsTitle: string;
      pillarSkillsLabel: string;
      pillarPortfolioLabel: string;
      pillarEvalTitle: string;
      pillarProblemsLabel: string;
      noProblems: string;
      pillarImprovementsLabel: string;
      pillarNextFocusLabel: string;
      modalCompassTitle: (smt: number) => string;
      fieldCoreFocus: string;
      coreFocusHint: string;
      coreFocusPlaceholder: string;
      fieldAcademicTarget: string;
      bulletsHint: string;
      academicTargetPlaceholder: string;
      fieldSkillsTarget: string;
      skillsHint: string;
      skillsTargetPlaceholder: string;
      fieldProjectsTarget: string;
      projectsHint: string;
      projectsTargetPlaceholder: string;
      fieldDisciplineTarget: string;
      disciplineHint: string;
      disciplineTargetPlaceholder: string;
      saveCompassBtn: string;
      modalSimTitle: (smt: number) => string;
      simDesc: (smt: number, goal: number) => string;
      fieldSimSks: string;
      fieldSimGpa: string;
      applySimBtn: string;
      modalRetroTitle: (smt: number) => string;
      fieldRetroAcademic: string;
      retroAcademicPlaceholder: string;
      fieldRetroSkills: string;
      retroSkillsPlaceholder: string;
      fieldRetroProjects: string;
      retroProjectsPlaceholder: string;
      fieldRetroProblems: string;
      retroProblemsPlaceholder: string;
      fieldRetroImprovements: string;
      retroImprovementsPlaceholder: string;
      fieldRetroNextFocus: string;
      retroNextFocusPlaceholder: string;
      saveRetroBtn: string;
      toastSaveCompassErr: string;
      toastCompassSaved: string;
      toastSaveReviewErr: string;
      toastReviewSaved: string;
      toastSimSaved: string;
      toastSimSaveErr: string;
      canvasDraftAiBtn: string;
      canvasDraftingBtn: string;
      canvasZoomIn: string;
      canvasZoomOut: string;
      canvasResetLayout: string;
      canvasFitView: string;
      canvasResetZoomHint: string;
      canvasToggleSizeAria: string;
      canvasResizeHandleAria: string;
      canvasDragHint: string;
      canvasMobileModeTouch: string;
      canvasMobileModeStack: string;
      canvasTouchHint: string;
      canvasQuickJumpCore: string;
      canvasCollapseAria: string;
      canvasSaveBtn: string;
      canvasSavedBadge: string;
      canvasUnsavedBadge: string;
      canvasSavedToast: string;
      canvasSaveErrToast: string;
      canvasAiDraftToast: string;
      canvasAiErrToast: string;
      canvasAddItem: string;
      canvasItemPlaceholder: string;
      canvasRemoveItemAria: string;
      canvasEditHint: string;
      canvasLiveCourses: (courses: number, sks: number) => string;
      canvasLiveProjects: (count: number) => string;
      canvasLiveTasks: (count: number) => string;
      canvasLiveQuota: (logged: string, target: string) => string;
      canvasNoSemesterHint: string;
      canvasCoreFocusLabel: string;
      canvasCoreFocusPlaceholder: string;
      simSelectHint: string;
      simInspectorTitle: (smt: number) => string;
      simSksLabel: string;
      simTargetIpsLabel: string;
      simWorkloadLabel: string;
      simPresetsLabel: string;
      simPresetBalanced: string;
      simPresetFastTrack: string;
      simPresetReset: string;
      simCourseGradesTitle: string;
      simCourseGradesDesc: string;
      simCourseGradesEmpty: string;
      simGradeLabel: string;
      simIpsResult: (gpa: string) => string;
      simApplyToSemesterBtn: string;
      simApplyToast: string;
      simSaveBtn: string;
      simSavingBtn: string;
      simSavedToast: string;
      simSaveErrToast: string;
      simUnsavedBadge: string;
      simSavedBadge: string;
      simTrajectoryTitle: string;
      simTrajectoryDesc: string;
      simIpsLegend: string;
      simIpkLegend: string;
      simSksProgressLabel: (total: number, goal: number) => string;
      simProjectedIpk: (ipk: string) => string;
    };
    calendar: {
      prevMonthAria: string;
      nextMonthAria: string;
      academicMilestoneLegend: string;
      selectedAgendaTitle: string;
      selectedAgendaEmpty: string;
      addMilestoneOnDateBtn: string;
      eventsOnDate: (count: number) => string;
      dpaTitle: string;
      dpaDesc: string;
      dpaProgress: (done: number) => string;
      dpaMeetingBadge: (num: number) => string;
      dpaCompleted: string;
      dpaMarkCompleted: string;
      dpaDateUnrecorded: string;
      dpaAdvisorNotes: string;
      dpaEditDetailsBtn: string;
      dpaTopics: Record<number, string>;
      timelineTitle: string;
      timelineDesc: string;
      allTypes: string;
      eventTypes: Record<string, string>;
      newMilestoneBtn: string;
      loadingMilestones: string;
      emptyMilestones: string;
      toDateSeparator: string;
      officialSourceLink: string;
      modalDpaTitle: (num: number) => string;
      fieldDpaTopic: string;
      dpaTopicPlaceholder: string;
      fieldDpaDate: string;
      fieldDpaNotes: string;
      dpaNotesPlaceholder: string;
      dpaCompletedCheckbox: string;
      saveDpaBtn: string;
      modalEventEditTitle: string;
      modalEventNewTitle: string;
      fieldEventName: string;
      eventNamePlaceholder: string;
      fieldEventType: string;
      fieldEventStart: string;
      fieldEventEnd: string;
      fieldEventNotes: string;
      eventNotesPlaceholder: string;
      fieldEventLink: string;
      saveMilestoneBtn: string;
      deleteTitle: string;
      deleteDesc: string;
      deleteBtn: string;
      toastDpaToggleErr: string;
      toastDpaUpdated: string;
      toastDpaSaveErr: string;
      toastDpaSaved: string;
      toastEventUpdateErr: string;
      toastEventUpdated: string;
      toastEventAddErr: string;
      toastEventAdded: string;
      toastEventDeleteErr: string;
      toastEventDeleted: string;
    };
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
      detectBtn: string;
      detectingBtn: string;
      detectSuccess: (count: number) => string;
      detectError: string;
      customModelOption: string;
      customModelLabel: string;
      modelDefaultOption: (model: string) => string;
      savedKeyPrefixLabel: string;
      replaceKeyPlaceholder: string;
      providerGeminiLabel: string;
      providerOpenRouterLabel: string;
      providerGroqLabel: string;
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
      drawerTitle: string;
      drawerSubtitle: string;
      openDrawerBtn: string;
      openFullPageBtn: string;
      hubTitle: string;
      hubSubtitle: string;
      launchpadTitle: string;
      telemetryTitle: string;
      sessionsTitle: string;
      newSessionBtn: string;
      newSessionTitle: string;
      renameSessionAria: string;
      renamePlaceholder: string;
      saveRenameAria: string;
      cancelRenameAria: string;
      deleteSessionAria: string;
      sessionAlreadyEmptyToast: string;
      sessionRenamedToast: string;
      sessionDeletedToast: string;
      conversationPickerAria: string;
      modelPickerAria: string;
      providerLabel: string;
      modelListLabel: string;
      detectModelsBtn: string;
      keyReadyBadge: string;
      keyMissingBadge: string;
      customModelPlaceholder: string;
      modelSwitchedToast: (provider: string, model: string) => string;
      detectModelsErr: string;
      sessionMsgCount: (count: number) => string;
      floatingCopilotAria: string;
      refreshContextBtn: string;
      shortcutHint: string;
      closeDrawerAria: string;
      clearChatBtn: string;
      starterScheduleChip: string;
      starterTaskChip: string;
      starterPrioritiesChip: string;
      starterClarifyChip: string;
      starterReviewChip: string;
      starterStudyPlanChip: string;
      starterWeeklyPlanChip: string;
      starterMonthlyPlanChip: string;
      starterProjectChip: string;
      starterWeeklyReviewChip: string;
      askInAiHubBtn: string;
      continueInAiHubBtn: string;
      aiEvaluateWeekBtn: string;
      aiEvaluateWeekPrompt: string;
      aiEvaluateMonthPrompt: string;
      aiPlanWeekBtn: string;
      aiPlanWeekPrompt: (weekStart: string) => string;
      aiPlanMonthBtn: string;
      aiPlanMonthPrompt: (monthStart: string) => string;
      aiDraftProjectBtn: string;
      aiDraftProjectPrompt: (seed?: string) => string;
      aiDraftNoteBtn: string;
      aiDraftNotePrompt: (topic?: string) => string;
      aiReviewWeekBtn: string;
      aiReviewWeekPrompt: (weekStart: string) => string;
      aiReviewMonthBtn: string;
      aiReviewMonthPrompt: (monthStart: string) => string;
      aiReviewSemesterBtn: string;
      aiReviewSemesterPrompt: (semesterNumber: number) => string;
      byokMissingBanner: string;
      inputPlaceholder: string;
      sendBtn: string;
      thinkingText: string;
      emptyStateTitle: string;
      emptyStateDesc: string;
      noKeyDrawerHint: string;
      contextLoading: string;
      contextCourses: (count: number) => string;
      contextTasks: (count: number) => string;
      contextFocusMinutes: (minutes: number) => string;
      cardTaskTitle: string;
      cardScheduleTitle: string;
      cardSprintTitle: string;
      cardNoteTitle: string;
      cardWeeklyPlanTitle: string;
      cardWeeklyReviewTitle: string;
      cardMonthlyPlanTitle: string;
      cardMonthlyReviewTitle: string;
      cardCompassTitle: string;
      cardSemesterReviewTitle: string;
      cardEventTitle: string;
      cardDpaTitle: string;
      cardProjectTitle: string;
      cardProjectUpdateTitle: string;
      cardCourseTitle: string;
      cardLectureNoteTitle: string;
      cardTaskStatusTitle: string;
      fieldTitle: string;
      fieldCourse: string;
      fieldPriority: string;
      fieldDueDate: string;
      fieldDescription: string;
      fieldTaskStatus: string;
      fieldSubmissionState: string;
      fieldProjectName: string;
      fieldProjectCategory: string;
      fieldProjectStatus: string;
      fieldProjectPortfolio: string;
      fieldProjectCourse: string;
      fieldProjectDesc: string;
      fieldSelectProject: string;
      fieldUpdateDate: string;
      fieldUpdateContent: string;
      fieldCourseName: string;
      fieldCourseCode: string;
      fieldCourseCredits: string;
      fieldCourseLecturer: string;
      fieldCourseDay: string;
      fieldCourseStart: string;
      fieldCourseEnd: string;
      fieldCourseRoom: string;
      fieldCourseGrade: string;
      fieldCourseStudyHours: string;
      fieldNoteMeeting: string;
      fieldNoteDate: string;
      fieldNoteTopic: string;
      fieldNoteConcepts: string;
      fieldNoteBody: string;
      fieldNoteUnclear: string;
      fieldNoteConclusion: string;
      fieldReviewDone: string;
      fieldReviewPending: string;
      fieldReviewUnclear: string;
      fieldReviewLearning: string;
      fieldReviewProject: string;
      fieldReviewBlocked: string;
      fieldReviewImprove: string;
      fieldReviewProblems: string;
      fieldReviewNextFocus: string;
      fieldRetroAcademic: string;
      fieldRetroSkills: string;
      fieldRetroSelfLearning: string;
      fieldRetroPortfolio: string;
      fieldDpaMeeting: string;
      fieldDpaDate: string;
      fieldDpaTopic: string;
      fieldDpaNotes: string;
      fieldDpaCompleted: string;
      fieldWeekStart: string;
      fieldWeeklyPriorities: string;
      fieldWeeklyOpenTasks: string;
      fieldWeeklyDeadlines: string;
      fieldWeeklyLearning: string;
      fieldMonthStart: string;
      fieldMonthlyFocus: string;
      fieldMonthlyAcademic: string;
      fieldMonthlyProjects: string;
      fieldMonthlyPriorities: string;
      fieldMonthlyNotes: string;
      fieldCompassFocus: string;
      fieldCompassAcademic: string;
      fieldCompassLearning: string;
      fieldCompassProjects: string;
      fieldCompassPriorities: string;
      fieldEventName: string;
      fieldEventType: string;
      fieldEventStart: string;
      fieldEventEnd: string;
      fieldEventNotes: string;
      noCourseOption: string;
      saveTaskBtn: string;
      savedTaskBadge: string;
      taskSavedToast: string;
      taskSaveErr: string;
      sprintLogBtn: string;
      sprintSavedToast: string;
      sprintSaveErr: string;
      sprintOpenLearningBtn: string;
      saveWeeklyPlanBtn: string;
      weeklyPlanSavedToast: string;
      weeklyPlanSaveErr: string;
      saveMonthlyPlanBtn: string;
      monthlyPlanSavedToast: string;
      monthlyPlanSaveErr: string;
      saveCompassBtn: string;
      compassSavedToast: string;
      compassSaveErr: string;
      saveEventBtn: string;
      eventSavedToast: string;
      eventSaveErr: string;
      openReviewBtn: string;
      saveProjectBtn: string;
      projectSavedToast: string;
      projectSaveErr: string;
      openProjectsBtn: string;
      saveProjectUpdateBtn: string;
      projectUpdateSavedToast: string;
      projectUpdateSaveErr: string;
      saveCourseBtn: string;
      courseSavedToast: string;
      courseSaveErr: string;
      openAcademicsBtn: string;
      saveLectureNoteBtn: string;
      lectureNoteSavedToast: string;
      lectureNoteSaveErr: string;
      openNotesBtn: string;
      saveTaskStatusBtn: string;
      taskStatusSavedToast: string;
      taskStatusSaveErr: string;
      openTasksBtn: string;
      saveWeeklyReviewBtn: string;
      weeklyReviewSavedToast: string;
      weeklyReviewSaveErr: string;
      saveMonthlyReviewBtn: string;
      monthlyReviewSavedToast: string;
      monthlyReviewSaveErr: string;
      saveSemesterReviewBtn: string;
      semesterReviewSavedToast: string;
      semesterReviewSaveErr: string;
      saveDpaBtn: string;
      dpaSavedToast: string;
      dpaSaveErr: string;
      attendanceRiskLabel: string;
      attendanceSafeLabel: string;
      attendanceAlert: (absent: number, max: number) => string;
      followUpsLabel: string;
      poweredByShort: (provider: string, model: string) => string;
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
      selectActiveSemesterFirst: "Pilih semester aktif pada sidebar terlebih dahulu.",
      tbd: "Belum ditentukan",
      close: "Tutup",
      dismissNotification: "Tutup notifikasi",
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
      aiHub: "Flight AI Hub",
      mobileHome: "Beranda",
      mobileCourses: "Akademik",
      mobileStudy: "Belajar",
      mobileTasks: "Tugas",
      mobileProjects: "Proyek",
      mobileReview: "Evaluasi",
      mobileAi: "AI",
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
      courseTargetAvgSublabel: (avg) => `Proyeksi MK: ${avg}`,
      actualSksLabel: "SKS Terdaftar Aktual",
      plannedSksNote: (planned) => `(Rencana: ${planned})`,
      activeCoursesLabel: "Mata Kuliah Aktif",
      coursesUnit: "Matkul",
      scheduledInCatalog: "Terjadwal di katalog kuliah",
      zeroCourses: "0 Matkul",
      registerCourseLink: "Daftar",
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
      addToTasksBtn: "Jadikan Tugas",
      strategyTaskSavedBadge: "Tersimpan",
      attendanceQuickAdjust: "Sesuaikan absen cepat:",
      quickAbsentMinusAria: "Kurangi jumlah absen",
      quickAbsentPlusAria: "Tambah jumlah absen",
      evidenceActionAttendance: "Kelola Presensi",
      evidenceActionStudy: "Buka Study Deck",
      evidenceActionTasks: "Lihat Tugas Kritis",
      dpaEditBtn: "Ubah detail sesi DPA",
      dpaDateLabel: "Tanggal Bimbingan",
      dpaNotesLabel: "Catatan Bimbingan",
      dpaNotesPlaceholder: "Hasil konsultasi / arahan dosen pembimbing...",
      dpaSaveBtn: "Simpan",
      toastStrategyTaskAdded: "Prioritas AI berhasil ditambahkan ke Tugas Kuliah.",
      toastStrategyTaskErr: "Gagal menambahkan tugas dari AI",
      toastAbsentErr: "Gagal memperbarui presensi",
      toastDpaDetailsSaved: "Detail sesi bimbingan DPA diperbarui.",
      toastDpaDetailsErr: "Gagal memperbarui detail sesi DPA",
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
      timerTitle: "Focus Timer Cockpit",
      timerSubtitle:
        "Timer Pomodoro berjalan langsung — durasi terhitung otomatis dan bisa langsung disimpan ke riwayat belajar.",
      timerStatusIdle: "Siap",
      timerStatusRunning: "Berjalan",
      timerStatusPaused: "Jeda",
      timerSelectCourse: "Matkul Fokus",
      timerNoteLabel: "Materi Belum Paham (Opsional)",
      timerNoNote: "Tidak ditautkan",
      timerModeLabel: "Mode:",
      timerModePomodoro: "Pomodoro 25m",
      timerModeDeep: "Deep Study 50m",
      timerModeFree: "Stopwatch Bebas",
      timerRemainingLabel: "Sisa",
      timerTargetReached: "Target tercapai!",
      timerSelectCourseFirst: "Pilih mata kuliah fokus terlebih dahulu.",
      timerTopicPlaceholder: "Topik yang sedang didalami (opsional)",
      timerStartBtn: "Mulai",
      timerPauseBtn: "Jeda",
      timerResumeBtn: "Lanjutkan",
      timerFinishBtn: "Selesaikan & Simpan",
      timerResetBtn: "Reset",
      timerTooShort: "Sesi terlalu singkat (minimal 30 detik) untuk disimpan.",
      timerLoggedToast: (minutes) =>
        `Sesi fokus ${minutes} menit tersimpan ke riwayat belajar.`,
      timerLogErr: "Gagal menyimpan sesi fokus",
      timerElapsedHint: "Waktu terhitung otomatis selama timer berjalan.",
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
      viewCardDeck: "Kartu Matkul",
      viewTimetable: "Matriks Jadwal",
      conflictCountBadge: (count) => `${count} jadwal bentrok`,
      conflictBannerTitle: "Peringatan Bentrok Jadwal",
      conflictBannerDesc: (count) =>
        `${count} mata kuliah memiliki jam yang bertabrakan pada hari yang sama. Tinjau kembali jadwal di bawah.`,
      conflictBadge: "Bentrok",
      timetableEmptyDay: "Tidak ada jadwal",
      meetingDotsLabel: "Penanda Pertemuan",
      meetingDotsHint: "Klik titik ke-N untuk mengatur absen",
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
        clarifyBtn: "Bedah dengan AI",
        clarifyLoading: "Menyiapkan penjelasan konsep...",
        clarifyContinueBtn: "Lanjut Log Sesi di Study Deck",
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
      quickCapturePlaceholder: "Tempel pengumuman tugas atau tulis judul singkat...",
      quickAddBtn: "Tambah Cepat",
      aiParseBtn: "AI Parse",
      quickAddEmptyToast: "Tulis judul tugas terlebih dahulu.",
      quickAddErr: "Gagal menambah tugas cepat",
      quickAddedToast: "Tugas cepat ditambahkan ke Inbox.",
      kanbanDndHint:
        "Seret kartu antar kolom di desktop; tombol aksi tetap tersedia di mobile.",
      selectedAgendaTitle: "Agenda Tanggal Terpilih",
      selectedAgendaEmpty: "Tidak ada tugas pada tanggal ini.",
      addTaskOnDateBtn: "Tambah Tugas di Tanggal Ini",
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
      desc: "Kelola proyek mata kuliah, capstone, dan etalase portofolio Anda.",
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
      toastResetSemesterErr: "Gagal mengatur ulang semester aktif",
      toastUpdateSemesterErr: "Gagal memperbarui semester",
      toastSemesterUpdated: "Semester berhasil diperbarui.",
      toastAddSemesterErr: "Gagal menambah semester",
      toastSemesterAdded: "Semester baru ditambahkan.",
      toastDeleteSemesterErr: "Gagal menghapus semester",
      toastSemesterDeleted: "Semester dihapus.",
    },
    loginPage: {
      subtitle: "Pusat Kendali Akademik Mahasiswa",
      signInTab: "Masuk",
      registerTab: "Daftar",
      fullNameLabel: "Nama Lengkap",
      fullNamePlaceholder: "mis. Budi Santoso",
      emailLabel: "Alamat Email",
      emailPlaceholder: "mahasiswa@kampus.ac.id",
      passwordLabel: "Kata Sandi",
      signInBtn: "Masuk",
      createAccountBtn: "Buat Akun",
      signupNotice: "Akun berhasil dibuat. Silakan cek email untuk verifikasi, lalu masuk.",
      footer: "Pusat kendali akademik & sistem manajemen perkuliahan personal.",
      switchToSignupPrefix: "Belum punya akun? ",
      switchToSignup: "Daftar sekarang",
    },
    signupPage: {
      subtitle: "Buat Akun Baru",
      switchToLoginPrefix: "Sudah punya akun? ",
      switchToLogin: "Masuk",
      emailConfirmNotice: "Akun berhasil dibuat. Silakan cek email untuk verifikasi, lalu lanjutkan ke kalibrasi onboarding.",
    },
    onboarding: {
      subtitle: "Pusat Kendali Akademik Mahasiswa",
      title: "Kalibrasi Flight Deck",
      description: "Atur profil akademik dan semester aktif pertama Anda sebelum masuk ke pusat kendali.",
      switchAccountBtn: "Keluar / Ganti Akun",
      profileSectionTitle: "Profil Akademik",
      profileSectionDesc: "Identitas dan target kelulusan yang memandu seluruh telemetri.",
      fullNameLabel: "Nama Lengkap",
      fullNamePlaceholder: "mis. Budi Santoso",
      universityLabel: "Perguruan Tinggi / Universitas",
      universityPlaceholder: "mis. Universitas Indonesia",
      programLabel: "Program Studi",
      programPlaceholder: "mis. Teknik Informatika",
      targetSksLabel: "Target SKS Lulus",
      targetSksHint: "20–300 SKS. Default 144 untuk program sarjana.",
      semesterSectionTitle: "Semester Aktif Pertama",
      semesterSectionDesc: "Semester ini menjadi titik awal pelacakan mata kuliah, tugas, dan telemetri.",
      academicYearLabel: "Tahun Akademik",
      academicYearPlaceholder: "mis. 2026/2027",
      semesterNumberLabel: "Semester Ke-",
      semesterNumberPlaceholder: "mis. 1",
      semesterLabelLabel: "Label Semester (opsional)",
      semesterLabelPlaceholder: "mis. Ganjil / Semester 1",
      startDateLabel: "Tanggal Mulai",
      endDateLabel: "Tanggal Selesai",
      optionalSuffix: "(opsional)",
      submitBtn: "Selesaikan Kalibrasi",
      submittingBtn: "Menyimpan...",
      errNoSession: "Sesi tidak ditemukan. Silakan masuk kembali.",
      errProfileSave: "Gagal menyimpan profil",
      errSemesterInsert: "Gagal membuat semester pertama",
      errFullNameRequired: "Nama lengkap wajib diisi.",
      errTargetSksInvalid: "Target SKS harus bilangan bulat antara 20 dan 300.",
      errAcademicYearRequired: "Tahun akademik wajib diisi.",
      errSemesterNumberInvalid: "Semester ke- harus bilangan bulat antara 1 dan 14.",
      errDateInvalid: "Format tanggal tidak valid.",
      errEndDateBeforeStart: "Tanggal selesai tidak boleh sebelum tanggal mulai.",
      errUnknown: "Terjadi kesalahan. Coba lagi.",
      footer: "Pusat kendali akademik & sistem manajemen perkuliahan personal.",
    },
    projects: {
      loadingPage: "Memuat Proyek...",
      newProjectBtn: "Proyek Baru",
      tabProjectsShort: "Proyek",
      tabProjectsFull: "Semua Proyek",
      tabPortfolioShort: "Portofolio",
      tabPortfolioFull: "Etalase Portofolio",
      allStatuses: "Semua Status",
      loadingProjects: "Memuat daftar proyek...",
      emptyProjects: "Belum ada proyek yang ditemukan.",
      statuses: {
        idea: "Ide",
        planned: "Terencana",
        in_progress: "Dikerjakan",
        completed: "Selesai",
        archived: "Diarsipkan",
      },
      portfolioBadge: (val) => `Portofolio: ${val}`,
      linkLabel: "Tautan",
      taskProgress: "Progres Tugas",
      noTasks: "Belum ada tugas",
      tasksDoneProgress: (done, total, pct) => `${done} / ${total} selesai — ${pct}%`,
      detailFallbackTitle: "Detail Proyek",
      relatedTasksTitle: "Tugas Terkait",
      noRelatedTasks: "Belum ada tugas yang ditautkan ke proyek ini.",
      tasksCompletedSummary: (done, total, pct) => `${done} / ${total} tugas tuntas — ${pct}%`,
      updateLogTitle: "Log Perkembangan Proyek",
      updatePlaceholder: "mis. Skema basis data selesai dan endpoint API siap diuji",
      addUpdateBtn: "Tambah Log",
      emptyUpdates: "Belum ada catatan perkembangan proyek.",
      deleteUpdateTitle: "Hapus log",
      workbenchHint:
        "Workspace taktis: ubah status, kelola tugas terkait, dan catat milestone tanpa menutup panel.",
      quickTaskPlaceholder: "Tambah tugas proyek (judul singkat)...",
      quickTaskAddBtn: "Tambah",
      quickTaskAddedToast: "Tugas proyek ditambahkan.",
      quickTaskErr: "Gagal menambah tugas proyek",
      taskToggleErr: "Gagal mengubah status tugas",
      taskToggleDoneTitle: "Tandai selesai",
      taskToggleOpenTitle: "Buka kembali tugas",
      modalEditTitle: "Ubah Proyek",
      modalCreateTitle: "Proyek Baru",
      fieldName: "Nama Proyek",
      fieldCategory: "Kategori",
      categoryPlaceholder: "Mata Kuliah / Capstone / Portofolio",
      fieldStatus: "Status",
      fieldDescription: "Deskripsi",
      fieldStartDate: "Tanggal Mulai",
      fieldTargetDate: "Target Selesai",
      fieldRelatedCourse: "Mata Kuliah Terkait",
      noCourseOption: "Tidak Ada / Proyek Mandiri",
      legacyCourseSuffix: "(Kustom / Lama)",
      fieldRepoUrl: "URL Repositori / Demo",
      fieldNotes: "Catatan",
      fieldPortfolioShowcase: "Etalase Portofolio",
      portfolioNo: "Tidak",
      portfolioMaybe: "Mungkin (Draf Etalase)",
      portfolioYes: "Ya (Portofolio Unggulan)",
      saveProjectBtn: "Simpan Proyek",
      deleteModalTitle: "Hapus Proyek",
      deleteModalDesc: "Proyek dan riwayat update terkait akan dihapus permanen.",
      deleteModalBtn: "Ya, Hapus Proyek",
      toastUpdateErr: "Gagal memperbarui proyek",
      toastUpdated: "Proyek diperbarui.",
      toastAddErr: "Gagal menambah proyek",
      toastAdded: "Proyek baru ditambahkan.",
      toastAddUpdateErr: "Gagal menambah log perkembangan",
      toastUpdateAdded: "Perkembangan proyek ditambahkan.",
      toastDeleteUpdateErr: "Gagal menghapus log",
      toastDeleteErr: "Gagal menghapus proyek",
      toastDeleted: "Proyek dihapus.",
      portfolio: {
        intro: "Koleksi proyek unggulan terkurasi untuk lamaran magang dan etalase portofolio profesional.",
        filterReady: "Status: Siap Tampil",
        filterDraft: "Status: Draf Portofolio",
        filterAll: "Semua Proyek Etalase",
        loading: "Memuat etalase portofolio...",
        empty: "Belum ada item portofolio. Tandai status portofolio proyek sebagai 'Ya' atau 'Mungkin' di tab Semua Proyek.",
        badgeReady: "Siap Tampil",
        badgeDraft: "Draf Portofolio",
        statusPrefix: "Status:",
        openLink: "Buka Tautan",
        viewCaseStudy: "Lihat Studi Kasus",
        caseStudyTitle: "Pratinjau Studi Kasus Portofolio",
        milestonesTitle: "Log Milestone",
        noMilestones: "Belum ada milestone tercatat untuk proyek ini.",
        copyMarkdownBtn: "Salin Ringkasan Markdown",
        copiedToast: "Ringkasan Markdown disalin ke clipboard.",
        copyErrToast: "Gagal menyalin Markdown",
      },
    },
    review: {
      loadingPage: "Memuat Rencana & Evaluasi...",
      tabWeekly: "Rencana Mingguan",
      tabMonthly: "Rencana Bulanan",
      tabSemester: "Semester & Kompas",
      tabTimeline: "Kalender & DPA",
      weekly: {
        selectWeekLabel: "Pilih Minggu Evaluasi",
        mondayPrefix: (date) => `(Senin: ${date})`,
        setPlanBtn: "Atur Rencana Mingguan",
        logReviewBtn: "Catat Evaluasi Mingguan",
        weekPeriodLabel: "Periode Minggu:",
        loading: "Memuat data mingguan...",
        planTitle: "Rencana Mingguan (Target Awal Pekan)",
        planSubtitle: "Disusun setiap Senin pagi",
        editPlanBtn: "Ubah Rencana",
        planEmptyTitle: "Belum ada rencana strategis untuk minggu ini",
        planEmptyDesc: "Tetapkan sasaran dan prioritas utama di awal pekan untuk mengarahkan fokus belajar Anda.",
        setTargetsBtn: "Atur Target Mingguan",
        topPrioritiesTitle: "3 Prioritas Strategis Utama",
        keyAssignmentsTitle: "Tugas & Tenggat Utama:",
        deadlinePrefix: "Tenggat:",
        studyFocusTitle: "Fokus Belajar Mandiri & Konsep:",
        reviewTitle: "Evaluasi Mingguan (Refleksi & Capaian)",
        reviewSubtitle: "Dievaluasi setiap Minggu malam",
        editReviewBtn: "Ubah Evaluasi",
        reviewEmptyTitle: "Belum ada evaluasi mingguan tercatat",
        reviewEmptyDesc: "Bandingkan hasil nyata dengan target di sebelah kiri untuk refleksi yang objektif.",
        logReviewShortBtn: "Catat Evaluasi Mingguan",
        winsTitle: "Capaian & Keberhasilan Pekan Ini",
        blockersTitle: "Hambatan & Materi Belum Paham",
        pendingPrefix: "Tertunda:",
        improveTitle: "Komitmen Perbaikan Diri:",
        modalPlanTitle: "Rencana Strategis Mingguan (Target Awal Pekan)",
        modalPlanHint: "Tetapkan 3 prioritas inti dan tenggat mendesak di awal pekan agar jadwal belajar Anda tetap terarah.",
        fieldPriorities: "3 Prioritas Strategis Minggu Ini",
        prioritiesPlaceholder: "1. Selesaikan draf laporan praktikum sebelum Kamis\n2. Konsultasi perwalian dengan DPA\n3. Pendalaman algoritma graf",
        fieldTasksOpen: "Tugas Utama & Kewajiban Terbuka",
        tasksOpenPlaceholder: "Tugas yang perlu dikerjakan, laporan kuliah, atau proyek yang jatuh tempo pekan ini...",
        fieldDeadline: "Tenggat Mendekat (Opsional)",
        deadlinePlaceholder: "mis. Rabu 23:59 WIB - Kuis Online E-Learning",
        fieldLearning: "Fokus Belajar Mandiri & Penguasaan Konsep",
        learningPlaceholder: "Keterampilan teknis, bab materi, atau konsep yang ingin dikuasai pekan ini...",
        savePlanBtn: "Simpan Rencana Mingguan",
        modalReviewTitle: "Refleksi Mingguan (Evaluasi Capaian)",
        modalReviewHint: "Evaluasi hasil akhir pekan: materi yang dikuasai, kendala konseptual, dan perbaikan ke depan.",
        fieldDone: "Tugas Selesai & Konsep Dikuasai",
        donePlaceholder: "Tugas praktikum terkumpul, nilai kuis, struktur data pohon dipahami...",
        fieldUnclear: "Materi Belum Paham & Kendala Konseptual",
        unclearPlaceholder: "Konsep teoritis yang masih membingungkan dan butuh arahan dosen/asisten...",
        fieldPending: "Tugas Tertunda & Hambatan",
        pendingPlaceholder: "Tugas atau target proyek yang tertunda atau terhambat pekan ini...",
        fieldImprove: "Komitmen Perbaikan untuk Minggu Depan",
        improvePlaceholder: "Kebiasaan yang perlu diperbaiki: hindari begadang, mulai kerjakan tugas sejak Senin...",
        saveReviewBtn: "Simpan Evaluasi Mingguan",
        prevWeekBtn: "← Minggu Lalu",
        nextWeekBtn: "Minggu Depan →",
        pullTelemetryBtn: "Tarik Telemetri Periode Ini",
        telemetryBusy: "Menarik telemetri...",
        telemetryNoData: "Belum ada data aktual pada periode ini.",
        telemetryFilled: "Telemetri periode ini berhasil ditarik ke form.",
        telemetryPullErr: "Gagal menarik telemetri",
        telemetryOverwriteConfirm:
          "Sebagian field sudah berisi. Ganti dengan telemetri periode ini?",
        toastLoadErr: "Gagal memuat Evaluasi Mingguan",
        toastSavePlanErr: "Gagal menyimpan Rencana Mingguan",
        toastPlanSaved: "Rencana Mingguan tersimpan.",
        toastSaveReviewErr: "Gagal menyimpan Evaluasi Mingguan",
        toastReviewSaved: "Evaluasi Mingguan tersimpan.",
      },
      monthly: {
        months: [
          "Januari", "Februari", "Maret", "April", "Mei", "Juni",
          "Juli", "Agustus", "September", "Oktober", "November", "Desember",
        ],
        selectMonthLabel: "Pilih Bulan Evaluasi",
        setPlanBtn: "Atur Rencana Bulanan",
        logReviewBtn: "Catat Evaluasi Bulanan",
        monthlyPeriodLabel: "Periode Bulan:",
        loading: "Memuat data bulanan...",
        planTitle: "Rencana Bulanan (Sasaran Strategis)",
        planSubtitle: "Dirumuskan pada awal bulan",
        editPlanBtn: "Ubah Rencana",
        planEmptyTitle: (month) => `Belum ada sasaran strategis untuk ${month}`,
        planEmptyDesc: "Tetapkan fokus utama, target perkuliahan, dan capaian proyek untuk bulan ini.",
        formulatePlanBtn: "Susun Rencana Bulanan",
        primaryFocusTitle: "Fokus Utama Bulan Ini",
        academicGoalsTitle: "Target Akademik & Perkuliahan",
        projectGoalsTitle: "Capaian Proyek & Keahlian",
        prioritiesNotesTitle: "Prioritas Strategis & Catatan:",
        reviewTitle: "Evaluasi Bulanan (Refleksi Akhir Bulan)",
        reviewSubtitle: "Dievaluasi pada akhir bulan",
        editReviewBtn: "Ubah Evaluasi",
        reviewEmptyTitle: (month) => `Belum ada evaluasi tercatat untuk ${month}`,
        reviewEmptyDesc: "Bandingkan pencapaian nyata dengan sasaran strategis di sebelah kiri.",
        logReviewShortBtn: "Catat Evaluasi Bulanan",
        accomplishmentsTitle: "Capaian Akademik & Belajar Mandiri",
        skillPrefix: "Keahlian:",
        projectPrefix: "Proyek:",
        obstaclesTitle: "Kendala & Langkah Perbaikan",
        solutionPrefix: "Solusi:",
        unresolvedPrefix: "Materi belum paham:",
        nextFocusTitle: "Komitmen & Fokus Bulan Berikutnya",
        modalPlanTitle: "Rencana Strategis Bulanan (Perumusan Target)",
        fieldFocus: "Fokus Utama Bulan Ini",
        focusPlaceholder: "mis. Kuasai SQL Lanjutan & Selesaikan Proyek Rekayasa Web",
        fieldAcademicGoals: "Target Akademik & Perkuliahan",
        academicGoalsPlaceholder: "Target nilai kuis, persiapan UTS/UAS, kehadiran kuliah 100%...",
        fieldProjectGoals: "Capaian Proyek & Keahlian",
        projectGoalsPlaceholder: "Fitur utama proyek yang dirilis, teknologi baru yang dipelajari...",
        fieldPriorities: "Prioritas Strategis & Langkah Aksi",
        prioritiesPlaceholder: "Deliverable prioritas utama bulan ini...",
        savePlanBtn: "Simpan Rencana Bulanan",
        modalReviewTitle: "Refleksi Bulanan (Evaluasi & Tinjauan)",
        fieldDone: "Capaian Akademik & Konsep Dikuasai",
        donePlaceholder: "Bab perkuliahan yang selesai, UTS/kuis yang berhasil ditempuh...",
        fieldLearningSummary: "Ringkasan Belajar Mandiri & Proyek",
        learningSummaryPlaceholder: "Keahlian teknis baru yang dikuasai, repositori GitHub/proyek selesai...",
        fieldProblems: "Tantangan & Kendala yang Dihadapi",
        problemsPlaceholder: "Kendala manajemen waktu, topik teoretis yang menantang...",
        fieldImprovements: "Solusi & Penyesuaian Strategis",
        improvementsPlaceholder: "Langkah taktis mengatasi kendala dan menjaga ritme belajar...",
        fieldNextFocus: "Komitmen & Fokus Utama Bulan Depan",
        nextFocusPlaceholder: "Fokus strategis utama untuk bulan berikutnya...",
        saveReviewBtn: "Simpan Evaluasi Bulanan",
        prevMonthBtn: "← Bulan Lalu",
        nextMonthBtn: "Bulan Depan →",
        pullTelemetryBtn: "Tarik Telemetri Periode Ini",
        telemetryBusy: "Menarik telemetri...",
        telemetryNoData: "Belum ada data aktual pada periode ini.",
        telemetryFilled: "Telemetri periode ini berhasil ditarik ke form.",
        telemetryPullErr: "Gagal menarik telemetri",
        telemetryOverwriteConfirm:
          "Sebagian field sudah berisi. Ganti dengan telemetri periode ini?",
        toastSavePlanErr: "Gagal menyimpan Rencana Bulanan",
        toastPlanSaved: "Rencana Bulanan tersimpan.",
        toastSaveReviewErr: "Gagal menyimpan Evaluasi Bulanan",
        toastReviewSaved: "Evaluasi Bulanan tersimpan.",
      },
      semester: {
        compassTitle: "Peta Pikiran Kompas Semester",
        compassDesc: "Arsitektur kompas strategis: fokus utama, target akademik, penguasaan keahlian, dan capaian portofolio.",
        configureCompassBtn: "Atur Kompas Semester",
        coreFocusBadge: (smt) => `FOKUS INTI SEMESTER ${smt}`,
        compassEmptyFocus: "Klik 'Atur Kompas Semester' untuk menentukan fokus strategis utama semester ini",
        branchAcademic: "Akademik & Nilai",
        branchAcademicMobile: "Target Akademik & Nilai",
        noAcademicTargets: "Belum ada target akademik.",
        branchSkills: "Keahlian & Belajar Mandiri",
        noSkillsTargets: "Belum ada target keahlian.",
        branchProjects: "Proyek & Portofolio",
        noProjectsTargets: "Belum ada target proyek.",
        branchDiscipline: "Disiplin & DPA",
        branchDisciplineMobile: "Disiplin & Bimbingan DPA",
        noDisciplineTargets: "Belum ada komitmen disiplin.",
        roadmapTitle: "Peta Jalan Kelulusan (Rencana Sarjana 8 Semester)",
        roadmapDesc: "Ketuk kartu semester mana saja untuk menyimulasikan target SKS & IPK.",
        projectedGpaLabel: "Proyeksi IPK:",
        targetSksLabel: (total, goal) => `Target: ${total}/${goal} SKS`,
        cardTooltip: "Ketuk untuk menyesuaikan target SKS dan IPK semester ini",
        statusActive: "Aktif",
        statusDone: "Lulus",
        statusPlan: "Rencana",
        cumulLabel: (cumul, goal) => `Kumul: ${cumul}/${goal}`,
        targetIpkShort: (ipk) => `Target: ${ipk}`,
        retroTitle: "Retrospektif & Capaian Semester",
        retroDesc: "Evaluasi menyeluruh performa akademik, perkembangan keahlian, hasil portofolio, dan komitmen perbaikan.",
        editReviewBtn: "Ubah Evaluasi Semester",
        createReviewBtn: "Evaluasi Semester Ini",
        selectSemesterHint: "Pilih semester di header/sidebar untuk melihat dan mencatat evaluasi.",
        loadingReview: "Memuat evaluasi semester...",
        emptyRetroTitle: (smt) => `Retrospektif Semester ${smt} belum dicatat`,
        emptyRetroDesc: "Lengkapi evaluasi akhir semester untuk mengarsipkan capaian IPK, portofolio, dan komitmen semester berikutnya.",
        createRetroNowBtn: "Buat Evaluasi Semester Sekarang",
        retroSavedBadge: "Retrospektif Tersimpan",
        targetGpaBadge: (ipk) => `Target IPK: ${ipk}`,
        catalogGpaBadge: (ipk) => `Proyeksi MK: ${ipk}`,
        enrolledSksText: (sks) => `${sks} SKS Terdaftar`,
        retroReportTitle: "Laporan Retrospektif:",
        pillarAcademicTitle: "Penguasaan & Performa Akademik",
        pillarAcademicLabel: "Progres Kuliah & Capaian Nilai:",
        notRecorded: "Belum dicatat.",
        pillarSkillsTitle: "Keahlian & Portofolio Proyek",
        pillarSkillsLabel: "Pertumbuhan Keahlian Mandiri:",
        pillarPortfolioLabel: "Ringkasan Portofolio & Proyek:",
        pillarEvalTitle: "Evaluasi & Langkah Perbaikan",
        pillarProblemsLabel: "Kendala yang Dihadapi:",
        noProblems: "Tidak ada kendala besar yang dilaporkan.",
        pillarImprovementsLabel: "Langkah Perbaikan Diri:",
        pillarNextFocusLabel: "Fokus Strategis Semester Depan:",
        modalCompassTitle: (smt) => `Atur Kompas Semester ${smt}`,
        fieldCoreFocus: "Fokus Inti Semester (Pusat Peta)",
        coreFocusHint: "Tuliskan 1 kalimat visi atau tema strategis utama semester ini.",
        coreFocusPlaceholder: "mis. Menguasai Fondasi Rekayasa Perangkat Lunak & Meraih Magang Riset",
        fieldAcademicTarget: "1. Target Akademik & Nilai (Maks 2–3 Poin)",
        bulletsHint: "Gunakan baris baru atau tanda '-' untuk memisahkan poin ringkas.",
        academicTargetPlaceholder: "- Target IPS ≥ 3.85\n- Nilai A di semua mata kuliah praktikum\n- Menguasai kompleksitas algoritma dasar",
        fieldSkillsTarget: "2. Keahlian & Belajar Mandiri (Maks 2–3 Poin)",
        skillsHint: "Kemahiran teknis di luar kurikulum kelas (mis. Docker, Go, Next.js).",
        skillsTargetPlaceholder: "- Menguasai containerization Docker\n- Arsitektur Next.js App Router\n- Peta jalan sertifikasi cloud",
        fieldProjectsTarget: "3. Capaian Proyek & Portofolio (Maks 2–3 Poin)",
        projectsHint: "Proyek perangkat lunak unggulan untuk dipublikasikan di portofolio / GitHub.",
        projectsTargetPlaceholder: "- Merilis platform Kuliah Hub ke produksi\n- Membangun etalase portofolio pribadi\n- Membuat utilitas CLI open-source",
        fieldDisciplineTarget: "4. Komitmen Disiplin & Bimbingan DPA (Maks 2–3 Poin)",
        disciplineHint: "Standar kehadiran kuliah dan konsultasi pembimbing akademik.",
        disciplineTargetPlaceholder: "- Kehadiran kuliah 100%\n- 3x konsultasi DPA tepat waktu\n- Unggah tugas 24 jam sebelum tenggat",
        saveCompassBtn: "Simpan Kompas Semester",
        modalSimTitle: (smt) => `Simulator Rencana Studi: Semester ${smt}`,
        simDesc: (smt, goal) => `Sesuaikan rencana beban SKS dan target IPK untuk Semester ${smt}. Sistem akan memperbarui proyeksi kelulusan ${goal} SKS secara otomatis.`,
        fieldSimSks: "Target Beban SKS",
        fieldSimGpa: "Target IPK Semester",
        applySimBtn: "Terapkan Simulasi",
        modalRetroTitle: (smt) => `Retrospektif Semester ${smt}`,
        fieldRetroAcademic: "Performa Perkuliahan & Penguasaan Materi",
        retroAcademicPlaceholder: "Ringkasan capaian belajar di seluruh mata kuliah, target IPK yang diraih...",
        fieldRetroSkills: "Keahlian Teknis & Kompetensi yang Diperoleh",
        retroSkillsPlaceholder: "Framework baru, arsitektur, sertifikasi, atau bahasa pemrograman yang dikuasai...",
        fieldRetroProjects: "Proyek & Karya Portofolio yang Dirilis",
        retroProjectsPlaceholder: "Proyek unggulan semester ini yang layak masuk etalase profesional...",
        fieldRetroProblems: "Tantangan & Kendala yang Dihadapi",
        retroProblemsPlaceholder: "Hambatan alokasi waktu, dinamika kerja tim, topik teori yang sulit...",
        fieldRetroImprovements: "Langkah Perbaikan Diri yang Konkret",
        retroImprovementsPlaceholder: "Peningkatan pola belajar, disiplin presensi, manajemen tenggat proaktif...",
        fieldRetroNextFocus: "Sasaran Strategis Semester Berikutnya",
        retroNextFocusPlaceholder: "Target beban SKS, mata kuliah pilihan, atau rencana magang industri...",
        saveRetroBtn: "Simpan Evaluasi Semester",
        toastSaveCompassErr: "Gagal menyimpan Kompas Semester",
        toastCompassSaved: "Kompas Semester tersimpan.",
        toastSaveReviewErr: "Gagal menyimpan Evaluasi Semester",
        toastReviewSaved: "Evaluasi Semester tersimpan.",
        toastSimSaved: "Target SKS & IPK berhasil disimpan dan disinkronkan.",
        toastSimSaveErr: "Gagal menyinkronkan target ke cloud",
        canvasDraftAiBtn: "Drafkan dengan AI",
        canvasDraftingBtn: "Menyusun draf...",
        canvasZoomIn: "Perbesar kanvas",
        canvasZoomOut: "Perkecil kanvas",
        canvasResetLayout: "Atur Ulang Tata Letak",
        canvasFitView: "Muat Semua",
        canvasResetZoomHint: "Klik untuk kembali ke 100%",
        canvasToggleSizeAria: "Perbesar atau perkecil kartu",
        canvasResizeHandleAria: "Ubah ukuran kartu",
        canvasDragHint: "Geser kartu pilar untuk mengatur tata letak, seret latar untuk menggeser kanvas.",
        canvasMobileModeTouch: "Kanvas",
        canvasMobileModeStack: "Kartu",
        canvasTouchHint: "Geser 1 jari untuk menggeser kanvas, cubit 2 jari atau tombol +/- untuk zoom, ketuk chip di bawah untuk fokus.",
        canvasQuickJumpCore: "Fokus Inti",
        canvasCollapseAria: "Buka atau lipat kartu",
        canvasSaveBtn: "Simpan Kompas",
        canvasSavedBadge: "Kompas tersimpan",
        canvasUnsavedBadge: "Perubahan belum disimpan",
        canvasSavedToast: "Kompas Semester tersimpan.",
        canvasSaveErrToast: "Gagal menyimpan Kompas Semester",
        canvasAiDraftToast: "Draf Kompas dari AI siap ditinjau. Sunting lalu simpan.",
        canvasAiErrToast: "Gagal menyusun draf Kompas",
        canvasAddItem: "Tambah target",
        canvasItemPlaceholder: "Tulis target baru...",
        canvasRemoveItemAria: "Hapus target ini",
        canvasEditHint: "Klik kartu untuk mengedit langsung.",
        canvasLiveCourses: (courses, sks) => `${courses} MK · ${sks} SKS`,
        canvasLiveProjects: (count) => `${count} proyek aktif`,
        canvasLiveTasks: (count) => `${count} tugas terbuka`,
        canvasLiveQuota: (logged, target) => `Belajar ${logged}/${target} jam`,
        canvasNoSemesterHint: "Pilih semester aktif terlebih dahulu untuk mengatur Kompas.",
        canvasCoreFocusLabel: "Fokus Inti Semester",
        canvasCoreFocusPlaceholder: "Tulis visi strategis utama semester ini...",
        simSelectHint: "Ketuk kartu semester untuk membuka workbench inline.",
        simInspectorTitle: (smt) => `Workbench Simulasi Semester ${smt}`,
        simSksLabel: "Beban SKS",
        simTargetIpsLabel: "Target IPS",
        simWorkloadLabel: "Evaluasi Beban",
        simPresetsLabel: "Preset Cepat",
        simPresetBalanced: "Seimbang (20 SKS)",
        simPresetFastTrack: "Fast Track",
        simPresetReset: "Reset Default",
        simCourseGradesTitle: "Simulasi Nilai Mata Kuliah (What-If)",
        simCourseGradesDesc: "Ubah nilai huruf untuk melihat IPS hasil kalkulasi tanpa menyimpan ke database.",
        simCourseGradesEmpty: "Belum ada mata kuliah terdaftar di semester aktif ini.",
        simGradeLabel: "Nilai",
        simIpsResult: (gpa) => `IPS Simulasi: ${gpa}`,
        simApplyToSemesterBtn: "Terapkan ke Target Semester Ini",
        simApplyToast: "Target IPS semester ini diperbarui dari simulasi nilai.",
        simSaveBtn: "Simpan Roadmap ke Cloud",
        simSavingBtn: "Menyimpan...",
        simSavedToast: "Roadmap berhasil disimpan & disinkronkan.",
        simSaveErrToast: "Gagal menyimpan roadmap",
        simUnsavedBadge: "Belum disimpan",
        simSavedBadge: "Tersimpan",
        simTrajectoryTitle: "Kurva Trajektori 8 Semester",
        simTrajectoryDesc: "Proyeksi IPS tiap semester, garis IPK kumulatif, dan progres SKS menuju target kelulusan.",
        simIpsLegend: "IPS per semester",
        simIpkLegend: "IPK kumulatif",
        simSksProgressLabel: (total, goal) => `${total}/${goal} SKS terkumpul`,
        simProjectedIpk: (ipk) => `Proyeksi IPK: ${ipk}`,
      },
      calendar: {
        prevMonthAria: "Bulan sebelumnya",
        nextMonthAria: "Bulan berikutnya",
        academicMilestoneLegend: "Agenda akademik",
        selectedAgendaTitle: "Agenda Tanggal Terpilih",
        selectedAgendaEmpty: "Tidak ada milestone pada tanggal ini.",
        addMilestoneOnDateBtn: "Tambah Milestone pada Tanggal Ini",
        eventsOnDate: (count) => `${count} milestone`,
        dpaTitle: "Bimbingan DPA (Dosen Pembimbing Akademik)",
        dpaDesc: "Protokol standar perwalian: 3 sesi konsultasi wajib per semester (Perwalian KRS, Evaluasi Tengah Semester, dan Evaluasi Akhir Semester).",
        dpaProgress: (done) => `Progres: ${done} dari 3 Selesai`,
        dpaMeetingBadge: (num) => `Pertemuan DPA #${num}`,
        dpaCompleted: "Selesai",
        dpaMarkCompleted: "Tandai Selesai",
        dpaDateUnrecorded: "Tanggal belum dicatat",
        dpaAdvisorNotes: "Catatan Dosen Pembimbing:",
        dpaEditDetailsBtn: "Ubah Detail & Catatan",
        dpaTopics: {
          1: "Perwalian KRS & Rencana Studi Awal Semester",
          2: "Evaluasi Tengah Semester (Pasca-UTS) & Tinjauan Target SKS",
          3: "Evaluasi Akhir Semester, Hasil Studi & Refleksi IPK",
        },
        timelineTitle: "Kalender Akademik & Agenda Semester",
        timelineDesc: "Jadwal UTS, UAS, pengisian KRS, pembayaran UKT, dan hari libur resmi kampus.",
        allTypes: "Semua Jenis",
        eventTypes: {
          "Midterm (UTS)": "Ujian Tengah Semester (UTS)",
          "Final Exam (UAS)": "Ujian Akhir Semester (UAS)",
          "Course Registration (KRS)": "Pengisian KRS",
          "Tuition Payment": "Pembayaran UKT",
          "Holiday": "Hari Libur",
          "Administrative": "Administratif",
          "Other": "Lainnya",
        },
        newMilestoneBtn: "Agenda Baru",
        loadingMilestones: "Memuat agenda akademik...",
        emptyMilestones: "Belum ada agenda akademik terjadwal pada semester ini.",
        toDateSeparator: "s.d.",
        officialSourceLink: "Sumber Resmi / Pengumuman",
        modalDpaTitle: (num) => `Konsultasi Dosen Pembimbing #${num}`,
        fieldDpaTopic: "Topik Konsultasi",
        dpaTopicPlaceholder: "mis. Rencana Studi Awal & Pengisian KRS",
        fieldDpaDate: "Tanggal Konsultasi",
        fieldDpaNotes: "Masukan & Arahan Dosen Pembimbing",
        dpaNotesPlaceholder: "Arahan dosen mengenai mata kuliah pilihan, target IPK, atau kendala studi...",
        dpaCompletedCheckbox: "Tandai konsultasi ini sudah selesai",
        saveDpaBtn: "Simpan Konsultasi",
        modalEventEditTitle: "Ubah Agenda Akademik",
        modalEventNewTitle: "Agenda Akademik Baru",
        fieldEventName: "Nama Agenda / Kegiatan",
        eventNamePlaceholder: "mis. Ujian Tengah Semester (UTS)",
        fieldEventType: "Jenis Agenda",
        fieldEventStart: "Tanggal Mulai",
        fieldEventEnd: "Tanggal Selesai (Opsional)",
        fieldEventNotes: "Catatan & Keterangan",
        eventNotesPlaceholder: "Syarat minimal kehadiran, tata tertib ujian...",
        fieldEventLink: "Tautan Sumber Resmi / Pengumuman",
        saveMilestoneBtn: "Simpan Agenda",
        deleteTitle: "Hapus Milestone Akademik",
        deleteDesc: "Agenda kalender akademik ini akan dihapus permanen.",
        deleteBtn: "Ya, Hapus Milestone",
        toastDpaToggleErr: "Gagal memperbarui status DPA",
        toastDpaUpdated: "Status bimbingan DPA diperbarui.",
        toastDpaSaveErr: "Gagal menyimpan konsultasi DPA",
        toastDpaSaved: "Catatan bimbingan DPA tersimpan.",
        toastEventUpdateErr: "Gagal memperbarui agenda",
        toastEventUpdated: "Agenda akademik diperbarui.",
        toastEventAddErr: "Gagal membuat agenda",
        toastEventAdded: "Agenda akademik ditambahkan.",
        toastEventDeleteErr: "Gagal menghapus agenda",
        toastEventDeleted: "Agenda akademik dihapus.",
      },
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
        detectBtn: "Deteksi Model",
        detectingBtn: "Mendeteksi...",
        detectSuccess: (count) => `${count} model terdeteksi otomatis.`,
        detectError: "Gagal mendeteksi daftar model",
        customModelOption: "Model Kustom...",
        customModelLabel: "Nama Model Kustom",
        modelDefaultOption: (model) => `Default Rekomendasi (${model})`,
        savedKeyPrefixLabel: "Key Tersimpan",
        replaceKeyPlaceholder: "Tempel API Key baru untuk mengganti key tersimpan...",
        providerGeminiLabel: "Google Gemini (v1beta · Auto-Fallback)",
        providerOpenRouterLabel: "OpenRouter (Multi-Model)",
        providerGroqLabel: "Groq (Inferensi Cepat Llama)",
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
        drawerTitle: "Flight Copilot",
        drawerSubtitle: "Asisten akademik kontekstual: tugas, jadwal, presensi, & sprint belajar.",
        openDrawerBtn: "Flight Copilot",
        openFullPageBtn: "Halaman Penuh",
        hubTitle: "Flight AI Hub",
        hubSubtitle: "Pusat asisten AI kontekstual berbasis telemetri jadwal, tugas, presensi, & belajar.",
        launchpadTitle: "Aksi Cepat AI",
        telemetryTitle: "Telemetri Terbaca AI",
        sessionsTitle: "Riwayat Sesi",
        newSessionBtn: "Sesi Baru",
        newSessionTitle: "Percakapan Baru",
        renameSessionAria: "Ubah nama sesi",
        renamePlaceholder: "Judul percakapan...",
        saveRenameAria: "Simpan nama",
        cancelRenameAria: "Batal ubah nama",
        deleteSessionAria: "Hapus sesi ini",
        sessionAlreadyEmptyToast: "Sesi baru siap — langsung ketik pesan Anda.",
        sessionRenamedToast: "Nama sesi diperbarui.",
        sessionDeletedToast: "Sesi dihapus.",
        conversationPickerAria: "Pilih percakapan",
        modelPickerAria: "Pilih provider & model AI",
        providerLabel: "Provider AI",
        modelListLabel: "Pilih Model",
        detectModelsBtn: "Deteksi",
        keyReadyBadge: "Key Siap",
        keyMissingBadge: "Belum Ada Key",
        customModelPlaceholder: "ID model kustom (Enter)...",
        modelSwitchedToast: (provider, model) => `Model aktif: ${provider} · ${model}`,
        detectModelsErr: "Gagal memuat daftar model",
        sessionMsgCount: (count) => `${count} pesan`,
        floatingCopilotAria: "Buka Asisten AI Kuliah Hub (Ctrl/⌘ + K)",
        refreshContextBtn: "Segarkan Telemetri",
        shortcutHint: "Ctrl/⌘ + K",
        closeDrawerAria: "Tutup Flight Copilot",
        clearChatBtn: "Bersihkan Obrolan",
        starterScheduleChip: "Jadwal & risiko absen hari ini",
        starterTaskChip: "Buat tugas dari teks WA/Moodle",
        starterPrioritiesChip: "Prioritas belajar minggu ini",
        starterClarifyChip: "Bantu jelaskan konsep yang belum paham",
        starterReviewChip: "Analisis progres & hambatan minggu ini",
        starterStudyPlanChip: "Susun sprint belajar mandiri 2 jam",
        starterWeeklyPlanChip: "Rencanakan target mingguan sekarang",
        starterMonthlyPlanChip: "Susun fokus & target bulanan",
        starterProjectChip: "Buat proyek baru + rencana tugas",
        starterWeeklyReviewChip: "Buat refleksi & evaluasi mingguan",
        askInAiHubBtn: "Tanya di Flight AI",
        continueInAiHubBtn: "Bahas lebih lanjut di Flight AI",
        aiEvaluateWeekBtn: "Analisis AI",
        aiEvaluateWeekPrompt: "Analisis target, tugas terbuka, sesi belajar, dan hambatan saya minggu ini lalu beri langkah praktis berikutnya.",
        aiEvaluateMonthPrompt: "Evaluasi fokus bulanan, progres proyek, dan target SKS/IPK saya bulan ini secara objektif.",
        aiPlanWeekBtn: "Rencanakan Target dengan AI",
        aiPlanWeekPrompt: (weekStart) =>
          `Bantu saya merencanakan target mingguan untuk minggu mulai ${weekStart} berdasarkan mata kuliah, jadwal, tugas aktif, proyek, dan target semesterku agar siap disimpan ke Rencana Mingguan.`,
        aiPlanMonthBtn: "Rencanakan Fokus dengan AI",
        aiPlanMonthPrompt: (monthStart) =>
          `Bantu saya merencanakan fokus dan target bulanan untuk bulan ${monthStart} berdasarkan mata kuliah, proyek, dan jadwal terdekat agar siap disimpan ke Rencana Bulanan.`,
        aiDraftProjectBtn: "Rancang dengan AI",
        aiDraftProjectPrompt: (seed) =>
          seed?.trim()
            ? `Bantu saya merancang proyek baru "${seed.trim()}" lengkap dengan kategori, deskripsi, target tanggal, dan 2-3 tugas awal agar siap disimpan ke menu Proyek.`
            : "Bantu saya merancang proyek baru (ide/kuliah/portofolio) sesuai mata kuliah dan target semester saya agar siap disimpan ke menu Proyek beserta tugas awalnya.",
        aiDraftNoteBtn: "Susun Catatan dengan AI",
        aiDraftNotePrompt: (topic) =>
          topic?.trim()
            ? `Bantu saya merapikan catatan kuliah tentang "${topic.trim()}" menjadi topik, konsep kunci, ringkasan, poin belum jelas, dan kesimpulan agar siap disimpan.`
            : "Bantu saya membuat catatan kuliah terstruktur (mata kuliah, topik, konsep kunci, ringkasan, dan kesimpulan) agar siap disimpan.",
        aiReviewWeekBtn: "Susun Evaluasi dengan AI",
        aiReviewWeekPrompt: (weekStart) =>
          `Susun draf evaluasi & refleksi mingguan untuk minggu mulai ${weekStart} dari progres tugas, sesi belajar, dan proyek saya agar siap disimpan ke Evaluasi Mingguan.`,
        aiReviewMonthBtn: "Susun Evaluasi dengan AI",
        aiReviewMonthPrompt: (monthStart) =>
          `Susun draf evaluasi bulanan untuk bulan ${monthStart} berdasarkan capaian akademik, proyek, belajar mandiri, dan perbaikan ke depan agar siap disimpan.`,
        aiReviewSemesterBtn: "Susun Retrospektif dengan AI",
        aiReviewSemesterPrompt: (semesterNumber) =>
          `Susun draf retrospektif/evaluasi Semester ${semesterNumber} mencakup progres akademik, perkembangan skill, ringkasan proyek, kendala, dan fokus semester berikutnya agar siap disimpan.`,
        byokMissingBanner: "API Key AI (Gemini / OpenAI / Groq) belum terhubung. Tambahkan key BYOK di Pengaturan untuk mulai mengobrol.",
        inputPlaceholder: "Tanya Copilot soal jadwal, tugas, atau strategi belajar...",
        sendBtn: "Kirim",
        thinkingText: "Copilot sedang membaca telemetri semester...",
        emptyStateTitle: "Copilot siap menerbangkan semester Anda",
        emptyStateDesc: "Copilot membaca jadwal, presensi, tugas aktif, dan kuota belajar Anda. Mulai dengan salah satu prompt di atas.",
        noKeyDrawerHint: "API Key AI belum diatur. Buka Pengaturan untuk mengaktifkan Copilot dengan key BYOK Anda.",
        contextLoading: "Memuat telemetri semester...",
        contextCourses: (count) => `${count} MK`,
        contextTasks: (count) => `${count} tugas aktif`,
        contextFocusMinutes: (minutes) => `Fokus ${Math.round(minutes / 60)} jam/minggu`,
        cardTaskTitle: "Draf Tugas",
        cardScheduleTitle: "Briefing Jadwal & Presensi",
        cardSprintTitle: "Sprint Belajar",
        cardNoteTitle: "Klarifikasi Konsep",
        cardWeeklyPlanTitle: "Draf Target Mingguan",
        cardWeeklyReviewTitle: "Draf Evaluasi Mingguan",
        cardMonthlyPlanTitle: "Draf Rencana Bulanan",
        cardMonthlyReviewTitle: "Draf Evaluasi Bulanan",
        cardCompassTitle: "Draf Kompas Semester",
        cardSemesterReviewTitle: "Draf Evaluasi Semester",
        cardEventTitle: "Draf Agenda Kalender",
        cardDpaTitle: "Draf Bimbingan DPA",
        cardProjectTitle: "Draf Proyek Baru",
        cardProjectUpdateTitle: "Log Progres Proyek",
        cardCourseTitle: "Draf Mata Kuliah Baru",
        cardLectureNoteTitle: "Draf Catatan Kuliah",
        cardTaskStatusTitle: "Perbarui Status Tugas",
        fieldTitle: "Judul tugas",
        fieldCourse: "Mata kuliah",
        fieldPriority: "Prioritas",
        fieldDueDate: "Tenggat (WIB)",
        fieldDescription: "Deskripsi",
        fieldTaskStatus: "Status tugas",
        fieldSubmissionState: "Status pengumpulan",
        fieldProjectName: "Nama proyek",
        fieldProjectCategory: "Kategori (mis. Web / Riset)",
        fieldProjectStatus: "Status proyek",
        fieldProjectPortfolio: "Siap portofolio",
        fieldProjectCourse: "Mata kuliah terkait (opsional)",
        fieldProjectDesc: "Deskripsi & scope proyek",
        fieldSelectProject: "Pilih proyek",
        fieldUpdateDate: "Tanggal progres",
        fieldUpdateContent: "Catatan progres",
        fieldCourseName: "Nama mata kuliah",
        fieldCourseCode: "Kode MK",
        fieldCourseCredits: "SKS",
        fieldCourseLecturer: "Dosen pengampu",
        fieldCourseDay: "Hari",
        fieldCourseStart: "Jam mulai",
        fieldCourseEnd: "Jam selesai",
        fieldCourseRoom: "Ruang",
        fieldCourseGrade: "Target nilai",
        fieldCourseStudyHours: "Target belajar (jam/mg)",
        fieldNoteMeeting: "Pertemuan ke-",
        fieldNoteDate: "Tanggal catatan",
        fieldNoteTopic: "Topik pembahasan",
        fieldNoteConcepts: "Konsep kunci",
        fieldNoteBody: "Isi catatan",
        fieldNoteUnclear: "Poin belum jelas",
        fieldNoteConclusion: "Kesimpulan",
        fieldReviewDone: "Selesai minggu/bulan ini",
        fieldReviewPending: "Masih tertunda",
        fieldReviewUnclear: "Materi masih membingungkan",
        fieldReviewLearning: "Progres belajar mandiri",
        fieldReviewProject: "Progres proyek",
        fieldReviewBlocked: "Kendala proyek",
        fieldReviewImprove: "Perbaikan berikutnya",
        fieldReviewProblems: "Kendala utama",
        fieldReviewNextFocus: "Fokus periode berikutnya",
        fieldRetroAcademic: "Progres akademik semester",
        fieldRetroSkills: "Perkembangan keahlian",
        fieldRetroSelfLearning: "Refleksi belajar mandiri",
        fieldRetroPortfolio: "Ringkasan portofolio",
        fieldDpaMeeting: "Sesi DPA ke-",
        fieldDpaDate: "Tanggal bimbingan",
        fieldDpaTopic: "Topik bimbingan",
        fieldDpaNotes: "Catatan hasil bimbingan",
        fieldDpaCompleted: "Tandai bimbingan selesai",
        fieldWeekStart: "Mulai minggu (Senin)",
        fieldWeeklyPriorities: "Prioritas utama minggu ini",
        fieldWeeklyOpenTasks: "Daftar tugas terbuka",
        fieldWeeklyDeadlines: "Deadline terdekat",
        fieldWeeklyLearning: "Fokus belajar / skill",
        fieldMonthStart: "Bulan mulai",
        fieldMonthlyFocus: "Fokus utama bulan ini",
        fieldMonthlyAcademic: "Target akademik",
        fieldMonthlyProjects: "Target proyek",
        fieldMonthlyPriorities: "Prioritas bulanan",
        fieldMonthlyNotes: "Catatan strategi",
        fieldCompassFocus: "Visi inti semester",
        fieldCompassAcademic: "Pilar akademik & nilai",
        fieldCompassLearning: "Pilar keahlian & belajar",
        fieldCompassProjects: "Pilar proyek & portofolio",
        fieldCompassPriorities: "Pilar disiplin & DPA",
        fieldEventName: "Nama agenda",
        fieldEventType: "Kategori agenda",
        fieldEventStart: "Tanggal mulai",
        fieldEventEnd: "Tanggal selesai (opsional)",
        fieldEventNotes: "Catatan agenda",
        noCourseOption: "Tanpa mata kuliah",
        saveTaskBtn: "Simpan ke Tugas",
        savedTaskBadge: "Tersimpan",
        taskSavedToast: "Tugas berhasil disimpan.",
        taskSaveErr: "Gagal menyimpan tugas",
        sprintLogBtn: "Catat Sesi Sprint",
        sprintSavedToast: "Sesi sprint belajar tercatat.",
        sprintSaveErr: "Gagal mencatat sesi sprint",
        sprintOpenLearningBtn: "Buka Study Deck",
        saveWeeklyPlanBtn: "Simpan ke Rencana Mingguan",
        weeklyPlanSavedToast: "Target mingguan berhasil disimpan.",
        weeklyPlanSaveErr: "Gagal menyimpan rencana mingguan",
        saveMonthlyPlanBtn: "Simpan ke Rencana Bulanan",
        monthlyPlanSavedToast: "Rencana bulanan berhasil disimpan.",
        monthlyPlanSaveErr: "Gagal menyimpan rencana bulanan",
        saveCompassBtn: "Terapkan ke Kompas Semester",
        compassSavedToast: "Kompas semester berhasil diperbarui.",
        compassSaveErr: "Gagal memperbarui kompas semester",
        saveEventBtn: "Simpan ke Kalender Akademik",
        eventSavedToast: "Agenda akademik berhasil disimpan.",
        eventSaveErr: "Gagal menyimpan agenda akademik",
        openReviewBtn: "Buka Rencana & Evaluasi",
        saveProjectBtn: "Simpan ke Proyek",
        projectSavedToast: "Proyek baru berhasil dibuat.",
        projectSaveErr: "Gagal menyimpan proyek",
        openProjectsBtn: "Buka Proyek",
        saveProjectUpdateBtn: "Catat Progres Proyek",
        projectUpdateSavedToast: "Log progres proyek tercatat.",
        projectUpdateSaveErr: "Gagal mencatat progres proyek",
        saveCourseBtn: "Tambah ke Mata Kuliah",
        courseSavedToast: "Mata kuliah berhasil ditambahkan.",
        courseSaveErr: "Gagal menambah mata kuliah",
        openAcademicsBtn: "Buka Akademik",
        saveLectureNoteBtn: "Simpan Catatan Kuliah",
        lectureNoteSavedToast: "Catatan kuliah berhasil disimpan.",
        lectureNoteSaveErr: "Gagal menyimpan catatan kuliah",
        openNotesBtn: "Buka Catatan",
        saveTaskStatusBtn: "Perbarui Tugas",
        taskStatusSavedToast: "Status tugas berhasil diperbarui.",
        taskStatusSaveErr: "Gagal memperbarui status tugas",
        openTasksBtn: "Buka Tugas",
        saveWeeklyReviewBtn: "Simpan ke Evaluasi Mingguan",
        weeklyReviewSavedToast: "Evaluasi mingguan berhasil disimpan.",
        weeklyReviewSaveErr: "Gagal menyimpan evaluasi mingguan",
        saveMonthlyReviewBtn: "Simpan ke Evaluasi Bulanan",
        monthlyReviewSavedToast: "Evaluasi bulanan berhasil disimpan.",
        monthlyReviewSaveErr: "Gagal menyimpan evaluasi bulanan",
        saveSemesterReviewBtn: "Simpan ke Evaluasi Semester",
        semesterReviewSavedToast: "Evaluasi semester berhasil disimpan.",
        semesterReviewSaveErr: "Gagal menyimpan evaluasi semester",
        saveDpaBtn: "Simpan Bimbingan DPA",
        dpaSavedToast: "Catatan bimbingan DPA tersimpan.",
        dpaSaveErr: "Gagal menyimpan bimbingan DPA",
        attendanceRiskLabel: "Risiko presensi",
        attendanceSafeLabel: "Presensi aman",
        attendanceAlert: (absent, max) => `${absent} absen dari batas ${max}`,
        followUpsLabel: "Pertanyaan lanjutan",
        poweredByShort: (provider, model) => `${provider} · ${model}`,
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
      selectActiveSemesterFirst: "Please select an active semester in the sidebar first.",
      tbd: "TBD",
      close: "Close",
      dismissNotification: "Dismiss notification",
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
      aiHub: "Flight AI Hub",
      mobileHome: "Home",
      mobileCourses: "Academics",
      mobileStudy: "Study",
      mobileTasks: "Tasks",
      mobileProjects: "Projects",
      mobileReview: "Review",
      mobileAi: "AI",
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
      courseTargetAvgSublabel: (avg) => `Course Target Avg: ${avg}`,
      actualSksLabel: "Enrolled Credits",
      plannedSksNote: (planned) => `(Planned: ${planned})`,
      activeCoursesLabel: "Active Courses",
      coursesUnit: "Courses",
      scheduledInCatalog: "Scheduled in course catalog",
      zeroCourses: "0 Courses",
      registerCourseLink: "Enroll",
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
      addToTasksBtn: "Add to Tasks",
      strategyTaskSavedBadge: "Saved",
      attendanceQuickAdjust: "Quick absence adjust:",
      quickAbsentMinusAria: "Decrease absences",
      quickAbsentPlusAria: "Increase absences",
      evidenceActionAttendance: "Manage Attendance",
      evidenceActionStudy: "Open Study Deck",
      evidenceActionTasks: "View Critical Assignments",
      dpaEditBtn: "Edit DPA session details",
      dpaDateLabel: "Advisory Date",
      dpaNotesLabel: "Advisory Notes",
      dpaNotesPlaceholder: "Consultation outcome / advisor guidance...",
      dpaSaveBtn: "Save",
      toastStrategyTaskAdded: "AI priority added to Tasks successfully.",
      toastStrategyTaskErr: "Failed to add AI task",
      toastAbsentErr: "Failed to update attendance",
      toastDpaDetailsSaved: "DPA advisory session details updated.",
      toastDpaDetailsErr: "Failed to update DPA session details",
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
      timerTitle: "Focus Timer Cockpit",
      timerSubtitle:
        "A live Pomodoro timer — elapsed time is tracked automatically and can be saved straight into your study history.",
      timerStatusIdle: "Ready",
      timerStatusRunning: "Running",
      timerStatusPaused: "Paused",
      timerSelectCourse: "Focus Course",
      timerNoteLabel: "Unresolved Topic (Optional)",
      timerNoNote: "Not linked",
      timerModeLabel: "Mode:",
      timerModePomodoro: "Pomodoro 25m",
      timerModeDeep: "Deep Study 50m",
      timerModeFree: "Free Stopwatch",
      timerRemainingLabel: "Left",
      timerTargetReached: "Target reached!",
      timerSelectCourseFirst: "Select a focus course first.",
      timerTopicPlaceholder: "Topic you are working on (optional)",
      timerStartBtn: "Start",
      timerPauseBtn: "Pause",
      timerResumeBtn: "Resume",
      timerFinishBtn: "Finish & Save",
      timerResetBtn: "Reset",
      timerTooShort: "Session is too short (at least 30 seconds) to save.",
      timerLoggedToast: (minutes) =>
        `${minutes}-minute focus session saved to your study history.`,
      timerLogErr: "Failed to save focus session",
      timerElapsedHint: "Elapsed time is tracked automatically while the timer runs.",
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
      viewCardDeck: "Course Cards",
      viewTimetable: "Timetable Matrix",
      conflictCountBadge: (count) => `${count} conflicts`,
      conflictBannerTitle: "Schedule Conflict Warning",
      conflictBannerDesc: (count) =>
        `${count} course(s) overlap in time on the same day. Review the weekly matrix below.`,
      conflictBadge: "Conflict",
      timetableEmptyDay: "No classes",
      meetingDotsLabel: "Meeting Dots",
      meetingDotsHint: "Click the Nth dot to set absences",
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
        clarifyBtn: "Break Down with AI",
        clarifyLoading: "Generating concept explanation...",
        clarifyContinueBtn: "Continue to Study Deck Session",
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
      quickCapturePlaceholder: "Paste an assignment announcement or type a short title...",
      quickAddBtn: "Quick Add",
      aiParseBtn: "AI Parse",
      quickAddEmptyToast: "Type a task title first.",
      quickAddErr: "Failed to quick add task",
      quickAddedToast: "Quick task added to Inbox.",
      kanbanDndHint:
        "Drag cards between columns on desktop; action buttons stay touch-friendly on mobile.",
      selectedAgendaTitle: "Selected Date Agenda",
      selectedAgendaEmpty: "No tasks on this date.",
      addTaskOnDateBtn: "Add Task on Date",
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
      desc: "Manage coursework projects, capstone builds, and your portfolio showcase.",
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
      toastResetSemesterErr: "Failed to reset active semester",
      toastUpdateSemesterErr: "Failed to update semester",
      toastSemesterUpdated: "Semester updated.",
      toastAddSemesterErr: "Failed to add semester",
      toastSemesterAdded: "Semester added.",
      toastDeleteSemesterErr: "Failed to delete semester",
      toastSemesterDeleted: "Semester deleted.",
    },
    loginPage: {
      subtitle: "Executive Academic Flight Deck",
      signInTab: "Sign In",
      registerTab: "Register",
      fullNameLabel: "Full Name",
      fullNamePlaceholder: "e.g. John Doe",
      emailLabel: "Email Address",
      emailPlaceholder: "student@university.edu",
      passwordLabel: "Password",
      signInBtn: "Sign In",
      createAccountBtn: "Create Account",
      signupNotice: "Account created. Please check your email for confirmation, then log in.",
      footer: "Executive academic flight deck & personal college management system.",
      switchToSignupPrefix: "No account yet? ",
      switchToSignup: "Register now",
    },
    signupPage: {
      subtitle: "Create a New Account",
      switchToLoginPrefix: "Already have an account? ",
      switchToLogin: "Sign In",
      emailConfirmNotice: "Account created. Please check your email for verification, then continue to onboarding calibration.",
    },
    onboarding: {
      subtitle: "Executive Academic Flight Deck",
      title: "Flight Deck Calibration",
      description: "Set up your academic profile and first active semester before entering the control deck.",
      switchAccountBtn: "Sign Out / Switch Account",
      profileSectionTitle: "Academic Profile",
      profileSectionDesc: "Identity and graduation target that drive all telemetry.",
      fullNameLabel: "Full Name",
      fullNamePlaceholder: "e.g. John Doe",
      universityLabel: "College / University",
      universityPlaceholder: "e.g. State University",
      programLabel: "Study Program",
      programPlaceholder: "e.g. Computer Science",
      targetSksLabel: "Target Graduation Credits (SKS)",
      targetSksHint: "20–300 credits. Default 144 for a bachelor's program.",
      semesterSectionTitle: "First Active Semester",
      semesterSectionDesc: "This semester is the starting point for courses, tasks, and telemetry.",
      academicYearLabel: "Academic Year",
      academicYearPlaceholder: "e.g. 2026/2027",
      semesterNumberLabel: "Semester Number",
      semesterNumberPlaceholder: "e.g. 1",
      semesterLabelLabel: "Semester Label (optional)",
      semesterLabelPlaceholder: "e.g. Fall / Semester 1",
      startDateLabel: "Start Date",
      endDateLabel: "End Date",
      optionalSuffix: "(optional)",
      submitBtn: "Finish Calibration",
      submittingBtn: "Saving...",
      errNoSession: "No session found. Please sign in again.",
      errProfileSave: "Failed to save profile",
      errSemesterInsert: "Failed to create the first semester",
      errFullNameRequired: "Full name is required.",
      errTargetSksInvalid: "Target credits must be an integer between 20 and 300.",
      errAcademicYearRequired: "Academic year is required.",
      errSemesterNumberInvalid: "Semester number must be an integer between 1 and 14.",
      errDateInvalid: "Invalid date format.",
      errEndDateBeforeStart: "End date cannot be before the start date.",
      errUnknown: "Something went wrong. Please try again.",
      footer: "Executive academic flight deck & personal college management system.",
    },
    projects: {
      loadingPage: "Loading Projects...",
      newProjectBtn: "New Project",
      tabProjectsShort: "Projects",
      tabProjectsFull: "All Projects",
      tabPortfolioShort: "Portfolio",
      tabPortfolioFull: "Portfolio Showcase",
      allStatuses: "All Statuses",
      loadingProjects: "Loading projects...",
      emptyProjects: "No projects found.",
      statuses: {
        idea: "Idea",
        planned: "Planned",
        in_progress: "In Progress",
        completed: "Completed",
        archived: "Archived",
      },
      portfolioBadge: (val) => `portfolio: ${val}`,
      linkLabel: "link",
      taskProgress: "Task Progress",
      noTasks: "No tasks",
      tasksDoneProgress: (done, total, pct) => `${done} / ${total} done — ${pct}%`,
      detailFallbackTitle: "Project",
      relatedTasksTitle: "Related Tasks",
      noRelatedTasks: "No tasks associated with this project yet.",
      tasksCompletedSummary: (done, total, pct) => `${done} / ${total} tasks completed — ${pct}%`,
      updateLogTitle: "Project Update Log",
      updatePlaceholder: "e.g. Database schema finalized and API endpoints ready",
      addUpdateBtn: "Add Update",
      emptyUpdates: "No project updates logged yet.",
      deleteUpdateTitle: "Delete update",
      workbenchHint:
        "Tactical workspace: switch status, manage related tasks, and log milestones without closing the panel.",
      quickTaskPlaceholder: "Add project task (short title)...",
      quickTaskAddBtn: "Add",
      quickTaskAddedToast: "Project task added.",
      quickTaskErr: "Failed to add project task",
      taskToggleErr: "Failed to change task status",
      taskToggleDoneTitle: "Mark as done",
      taskToggleOpenTitle: "Reopen task",
      modalEditTitle: "Edit Project",
      modalCreateTitle: "New Project",
      fieldName: "Project Name",
      fieldCategory: "Category",
      categoryPlaceholder: "Coursework / Capstone / Portfolio",
      fieldStatus: "Status",
      fieldDescription: "Description",
      fieldStartDate: "Start Date",
      fieldTargetDate: "Target Date",
      fieldRelatedCourse: "Related Course",
      noCourseOption: "None / Independent Project",
      legacyCourseSuffix: "(Custom / Legacy)",
      fieldRepoUrl: "Repository / Live URL",
      fieldNotes: "Notes",
      fieldPortfolioShowcase: "Portfolio Showcase",
      portfolioNo: "No",
      portfolioMaybe: "Maybe (Draft Showcase)",
      portfolioYes: "Yes (Flagship Portfolio)",
      saveProjectBtn: "Save Project",
      deleteModalTitle: "Delete Project",
      deleteModalDesc: "This project and its update history will be permanently deleted.",
      deleteModalBtn: "Yes, Delete Project",
      toastUpdateErr: "Failed to update project",
      toastUpdated: "Project updated.",
      toastAddErr: "Failed to add project",
      toastAdded: "New project added.",
      toastAddUpdateErr: "Failed to add project update",
      toastUpdateAdded: "Project update added.",
      toastDeleteUpdateErr: "Failed to delete update",
      toastDeleteErr: "Failed to delete project",
      toastDeleted: "Project deleted.",
      portfolio: {
        intro: "Curated collection of flagship projects spotlighted for internship applications and professional career showcases.",
        filterReady: "Status: Showcase Ready",
        filterDraft: "Status: Draft Portfolio",
        filterAll: "All Showcase Projects",
        loading: "Loading portfolio showcase...",
        empty: "No portfolio showcase items yet. Mark project portfolio status as 'Yes' or 'Maybe' on the All Projects tab.",
        badgeReady: "Showcase Ready",
        badgeDraft: "Draft Portfolio",
        statusPrefix: "Status:",
        openLink: "Open Link",
        viewCaseStudy: "View Case Study",
        caseStudyTitle: "Portfolio Case-Study Preview",
        milestonesTitle: "Milestone Log",
        noMilestones: "No milestones logged for this project yet.",
        copyMarkdownBtn: "Copy Markdown Summary",
        copiedToast: "Markdown summary copied to clipboard.",
        copyErrToast: "Failed to copy Markdown",
      },
    },
    review: {
      loadingPage: "Loading Plan & Review...",
      tabWeekly: "Weekly Plan",
      tabMonthly: "Monthly Plan",
      tabSemester: "Semester & Compass",
      tabTimeline: "Calendar & DPA",
      weekly: {
        selectWeekLabel: "Select Evaluation Week",
        mondayPrefix: (date) => `(Monday: ${date})`,
        setPlanBtn: "Set Weekly Plan",
        logReviewBtn: "Log Weekly Review",
        weekPeriodLabel: "Week Period:",
        loading: "Loading weekly data...",
        planTitle: "Weekly Plan (Early Week Targets)",
        planSubtitle: "Formulated every Monday morning",
        editPlanBtn: "Edit Plan",
        planEmptyTitle: "No strategic plan set for this week",
        planEmptyDesc: "Define core objectives and priorities early to guide your academic focus throughout the week.",
        setTargetsBtn: "Set Weekly Targets",
        topPrioritiesTitle: "Top 3 Strategic Priorities",
        keyAssignmentsTitle: "Key Assignments & Deadlines:",
        deadlinePrefix: "Deadline:",
        studyFocusTitle: "Self-Study & Conceptual Focus:",
        reviewTitle: "Weekly Review (Retrospective & Outcomes)",
        reviewSubtitle: "Evaluated every Sunday evening",
        editReviewBtn: "Edit Review",
        reviewEmptyTitle: "No weekly review logged yet",
        reviewEmptyDesc: "Compare realized outcomes against the targeted objectives on the left for objective reflection.",
        logReviewShortBtn: "Log Weekly Review",
        winsTitle: "Weekly Wins & Milestones",
        blockersTitle: "Roadblocks & Unresolved Topics",
        pendingPrefix: "Pending:",
        improveTitle: "Self-Improvement Commitment:",
        modalPlanTitle: "Weekly Strategic Plan (Early Week Targets)",
        modalPlanHint: "Define 3 core priorities and impending deadlines early in the week to structure your study schedule with executive focus.",
        fieldPriorities: "Top 3 Strategic Priorities This Week",
        prioritiesPlaceholder: "1. Complete lab report draft before Thursday\n2. Semester advisory consultation with DPA\n3. Deep-dive into graph algorithms",
        fieldTasksOpen: "Key Assignments & Open Obligations",
        tasksOpenPlaceholder: "Assignments to draft, coursework deliverables, or projects due this week...",
        fieldDeadline: "Imminent Deadlines (Optional)",
        deadlinePlaceholder: "e.g. Wednesday 11:59 PM - E-Learning Online Quiz",
        fieldLearning: "Self-Study & Conceptual Focus",
        learningPlaceholder: "Technical skills, chapters, or concepts to master this week...",
        savePlanBtn: "Save Weekly Plan",
        modalReviewTitle: "Weekly Retrospective (Outcomes Evaluation)",
        modalReviewHint: "Reflect on week-ending outcomes: mastery achieved, conceptual roadblocks, and honest self-critique.",
        fieldDone: "Completed Tasks & Mastered Concepts",
        donePlaceholder: "Lab tasks submitted, quiz distinctions, tree data structures understood...",
        fieldUnclear: "Unresolved Topics & Conceptual Roadblocks",
        unclearPlaceholder: "Theoretical concepts that remain unclear and require lecturer/TA guidance...",
        fieldPending: "Deferred Tasks & Blockers",
        pendingPlaceholder: "Assignments or project deliverables postponed or obstructed this week...",
        fieldImprove: "Self-Improvement Commitments for Next Week",
        improvePlaceholder: "Habits to refine: avoid late nights, commence assignments early on Monday...",
        saveReviewBtn: "Save Weekly Review",
        prevWeekBtn: "← Previous Week",
        nextWeekBtn: "Next Week →",
        pullTelemetryBtn: "Pull Period Telemetry",
        telemetryBusy: "Pulling telemetry...",
        telemetryNoData: "No actual data recorded for this period yet.",
        telemetryFilled: "Period telemetry pulled into the form.",
        telemetryPullErr: "Failed to pull telemetry",
        telemetryOverwriteConfirm:
          "Some fields already contain text. Replace them with this period's telemetry?",
        toastLoadErr: "Failed to load Weekly Review",
        toastSavePlanErr: "Failed to save Weekly Plan",
        toastPlanSaved: "Weekly Plan saved.",
        toastSaveReviewErr: "Failed to save Weekly Review",
        toastReviewSaved: "Weekly Review saved.",
      },
      monthly: {
        months: [
          "January", "February", "March", "April", "May", "June",
          "July", "August", "September", "October", "November", "December",
        ],
        selectMonthLabel: "Select Review Month",
        setPlanBtn: "Set Monthly Plan",
        logReviewBtn: "Log Monthly Review",
        monthlyPeriodLabel: "Monthly Period:",
        loading: "Loading monthly data...",
        planTitle: "Monthly Plan (Strategic Objectives)",
        planSubtitle: "Formulated at the start of the month",
        editPlanBtn: "Edit Plan",
        planEmptyTitle: (month) => `No strategic objectives set for ${month}`,
        planEmptyDesc: "Define your primary focus, coursework milestones, and project deliverables for the upcoming month.",
        formulatePlanBtn: "Formulate Monthly Plan",
        primaryFocusTitle: "Primary Monthly Focus",
        academicGoalsTitle: "Academic & Coursework Goals",
        projectGoalsTitle: "Projects & Skill Milestones",
        prioritiesNotesTitle: "Strategic Priorities & Notes:",
        reviewTitle: "Monthly Review (End-of-Month Retrospective)",
        reviewSubtitle: "Evaluated at month end",
        editReviewBtn: "Edit Review",
        reviewEmptyTitle: (month) => `No review logged for ${month} yet`,
        reviewEmptyDesc: "Compare realized achievements against targeted objectives on the left for strategic reflection.",
        logReviewShortBtn: "Log Monthly Review",
        accomplishmentsTitle: "Academic Accomplishments & Self-Study",
        skillPrefix: "Skill:",
        projectPrefix: "Project:",
        obstaclesTitle: "Obstacles & Improvement Actions",
        solutionPrefix: "Solution:",
        unresolvedPrefix: "Unresolved topics:",
        nextFocusTitle: "Next Month Commitment & Focus",
        modalPlanTitle: "Monthly Strategic Plan (Target Formulation)",
        fieldFocus: "Primary Monthly Focus",
        focusPlaceholder: "e.g. Master Complex SQL & Ship Web Engineering Project",
        fieldAcademicGoals: "Academic & Coursework Goals",
        academicGoalsPlaceholder: "Quiz score targets, Midterm/Final preparation, 100% lecture attendance...",
        fieldProjectGoals: "Projects & Skill Milestones",
        projectGoalsPlaceholder: "Key product features to ship, new technologies to research...",
        fieldPriorities: "Strategic Priorities & Action Steps",
        prioritiesPlaceholder: "Key priority deliverables this month...",
        savePlanBtn: "Save Monthly Plan",
        modalReviewTitle: "Monthly Retrospective (Evaluation & Review)",
        fieldDone: "Academic Milestones & Mastered Concepts",
        donePlaceholder: "Completed coursework chapters, exams/quizzes successfully taken...",
        fieldLearningSummary: "Self-Study & Project Deliverables Summary",
        learningSummaryPlaceholder: "New technical skills acquired, GitHub repositories/projects completed...",
        fieldProblems: "Challenges & Obstacles Encountered",
        problemsPlaceholder: "Time management bottlenecks, complex theoretical concepts...",
        fieldImprovements: "Solutions & Strategic Adjustments",
        improvementsPlaceholder: "Tactical adjustments to overcome difficulties and maintain velocity...",
        fieldNextFocus: "Commitments & Key Focus for Next Month",
        nextFocusPlaceholder: "Core strategic focal points for the upcoming month...",
        saveReviewBtn: "Save Monthly Review",
        prevMonthBtn: "← Previous Month",
        nextMonthBtn: "Next Month →",
        pullTelemetryBtn: "Pull Period Telemetry",
        telemetryBusy: "Pulling telemetry...",
        telemetryNoData: "No actual data recorded for this period yet.",
        telemetryFilled: "Period telemetry pulled into the form.",
        telemetryPullErr: "Failed to pull telemetry",
        telemetryOverwriteConfirm:
          "Some fields already contain text. Replace them with this period's telemetry?",
        toastSavePlanErr: "Failed to save Monthly Plan",
        toastPlanSaved: "Monthly Plan saved.",
        toastSaveReviewErr: "Failed to save Monthly Review",
        toastReviewSaved: "Monthly Review saved.",
      },
      semester: {
        compassTitle: "Semester Compass Mind Map",
        compassDesc: "Strategic compass architecture: primary focus, academic targets, skill acquisition, and tangible portfolio milestones.",
        configureCompassBtn: "Configure Semester Compass",
        coreFocusBadge: (smt) => `SEMESTER ${smt} CORE FOCUS`,
        compassEmptyFocus: "Click 'Configure Semester Compass' to define the primary strategic focus for this semester",
        branchAcademic: "Academic & Grades",
        branchAcademicMobile: "Academic & Grades Target",
        noAcademicTargets: "No academic targets defined.",
        branchSkills: "Skills & Self-Study",
        noSkillsTargets: "No technical skills defined.",
        branchProjects: "Projects & Portfolio",
        noProjectsTargets: "No project targets defined.",
        branchDiscipline: "Discipline & DPA",
        branchDisciplineMobile: "Discipline & DPA Guidance",
        noDisciplineTargets: "No discipline commitments defined.",
        roadmapTitle: "Academic Graduation Roadmap (8-Semester Bachelor Plan)",
        roadmapDesc: "Tap any semester card to simulate SKS & GPA targets.",
        projectedGpaLabel: "Projected GPA:",
        targetSksLabel: (total, goal) => `Target: ${total}/${goal} SKS`,
        cardTooltip: "Tap to adjust targeted SKS and GPA for this semester",
        statusActive: "Active",
        statusDone: "Done",
        statusPlan: "Plan",
        cumulLabel: (cumul, goal) => `Cumul: ${cumul}/${goal}`,
        targetIpkShort: (ipk) => `Target: ${ipk}`,
        retroTitle: "Semester Retrospective & Outcomes",
        retroDesc: "Comprehensive evaluation of academic performance, skill growth, portfolio deliverables, and strategic improvement commitments.",
        editReviewBtn: "Edit Semester Review",
        createReviewBtn: "Review This Semester",
        selectSemesterHint: "Please select a semester in the header/sidebar to view and log reviews.",
        loadingReview: "Loading semester review...",
        emptyRetroTitle: (smt) => `Semester ${smt} retrospective not logged yet`,
        emptyRetroDesc: "Complete the end-of-semester evaluation to archive GPA achievements, portfolio growth, and strategic commitments for the upcoming semester.",
        createRetroNowBtn: "Create Semester Review Now",
        retroSavedBadge: "Retrospective Saved",
        targetGpaBadge: (ipk) => `Target GPA: ${ipk}`,
        catalogGpaBadge: (ipk) => `Course Target Avg: ${ipk}`,
        enrolledSksText: (sks) => `${sks} SKS Enrolled`,
        retroReportTitle: "Retrospective Report:",
        pillarAcademicTitle: "Academic Mastery & Performance",
        pillarAcademicLabel: "Coursework Progress & Grade Trajectory:",
        notRecorded: "Not recorded.",
        pillarSkillsTitle: "Skills & Project Portfolio",
        pillarSkillsLabel: "Independent Skill Growth:",
        pillarPortfolioLabel: "Portfolio & Project Summary:",
        pillarEvalTitle: "Evaluation & Actionable Improvements",
        pillarProblemsLabel: "Roadblocks Encountered:",
        noProblems: "No major obstacles reported.",
        pillarImprovementsLabel: "Actionable Self-Improvements:",
        pillarNextFocusLabel: "Next Semester Strategic Focus:",
        modalCompassTitle: (smt) => `Configure Semester ${smt} Compass`,
        fieldCoreFocus: "Semester Core Focus (Center Hub)",
        coreFocusHint: "Provide a 1-sentence overarching vision or strategic theme for this semester.",
        coreFocusPlaceholder: "e.g. Master Software Engineering Foundations & Secure High-Impact Research Internship",
        fieldAcademicTarget: "1. Academic & Grades Target (Max 2-3 Bullet Points)",
        bulletsHint: "Use newlines or hyphen '-' to separate concise bullet points.",
        academicTargetPlaceholder: "- Target Semester GPA ≥ 3.85\n- Grade A across all lab courses\n- Master core algorithm complexities",
        fieldSkillsTarget: "2. Skills & Self-Study (Max 2-3 Bullet Points)",
        skillsHint: "Technical proficiencies outside class curriculum (e.g. Docker, Go, Next.js).",
        skillsTargetPlaceholder: "- Master Docker containerization\n- Next.js 16 App Router architecture\n- Cloud certification roadmap",
        fieldProjectsTarget: "3. Projects & Portfolio Milestones (Max 2-3 Bullet Points)",
        projectsHint: "Flagship software projects to publish on your public portfolio / GitHub.",
        projectsTargetPlaceholder: "- Ship Kuliah Hub platform to production\n- Deploy personal portfolio showcase\n- Build open-source CLI utility",
        fieldDisciplineTarget: "4. Discipline & DPA Guidance Commitments (Max 2-3 Bullet Points)",
        disciplineHint: "Lecture attendance standards and academic advisory consultations.",
        disciplineTargetPlaceholder: "- 100% lecture attendance\n- 3x timely DPA advisor meetings\n- Submit assignments 24h before deadline",
        saveCompassBtn: "Save Semester Compass",
        modalSimTitle: (smt) => `Study Plan Simulator: Semester ${smt}`,
        simDesc: (smt, goal) => `Adjust the planned SKS credit allocation and targeted GPA for Semester ${smt}. The system dynamically updates your ${goal}-SKS graduation projection.`,
        fieldSimSks: "Targeted Credit Load (SKS)",
        fieldSimGpa: "Targeted Semester GPA",
        applySimBtn: "Apply Simulation",
        modalRetroTitle: (smt) => `Semester ${smt} Retrospective`,
        fieldRetroAcademic: "Coursework Performance & Subject Mastery",
        retroAcademicPlaceholder: "Summary of learning outcomes across enrolled courses, GPA milestones achieved...",
        fieldRetroSkills: "Acquired Technical Skills & Competencies",
        retroSkillsPlaceholder: "New frameworks, architectures, certifications, or programming languages mastered...",
        fieldRetroProjects: "Shipped Projects & Portfolio Deliverables",
        retroProjectsPlaceholder: "Flagship projects developed this semester worthy of professional showcase...",
        fieldRetroProblems: "Challenges & Roadblocks Encountered",
        retroProblemsPlaceholder: "Time allocation bottlenecks, team collaboration frictions, complex theoretical topics...",
        fieldRetroImprovements: "Actionable Self-Improvements",
        retroImprovementsPlaceholder: "Study regimen enhancements, attendance discipline, proactive deadline staging...",
        fieldRetroNextFocus: "Next Semester Strategic Objectives",
        retroNextFocusPlaceholder: "Target SKS load, elective courses to pursue, industry internship aspirations...",
        saveRetroBtn: "Save Semester Review",
        toastSaveCompassErr: "Failed to save Semester Compass",
        toastCompassSaved: "Semester Compass saved.",
        toastSaveReviewErr: "Failed to save Semester Review",
        toastReviewSaved: "Semester Review saved.",
        toastSimSaved: "Target Credits & GPA saved and synced successfully.",
        toastSimSaveErr: "Failed to sync target to cloud",
        canvasDraftAiBtn: "Draft with AI",
        canvasDraftingBtn: "Drafting...",
        canvasZoomIn: "Zoom in canvas",
        canvasZoomOut: "Zoom out canvas",
        canvasResetLayout: "Reset Layout",
        canvasFitView: "Fit View",
        canvasResetZoomHint: "Click to reset to 100%",
        canvasToggleSizeAria: "Expand or compact card",
        canvasResizeHandleAria: "Resize card",
        canvasDragHint: "Drag pillar cards to arrange the layout, drag the background to pan the canvas.",
        canvasMobileModeTouch: "Canvas",
        canvasMobileModeStack: "Cards",
        canvasTouchHint: "Drag with 1 finger to pan, pinch with 2 fingers or +/- to zoom, tap chips below to jump.",
        canvasQuickJumpCore: "Core Focus",
        canvasCollapseAria: "Collapse or expand card",
        canvasSaveBtn: "Save Compass",
        canvasSavedBadge: "Compass saved",
        canvasUnsavedBadge: "Unsaved changes",
        canvasSavedToast: "Semester Compass saved.",
        canvasSaveErrToast: "Failed to save Semester Compass",
        canvasAiDraftToast: "AI Compass draft ready for review. Edit then save.",
        canvasAiErrToast: "Failed to draft the Compass",
        canvasAddItem: "Add target",
        canvasItemPlaceholder: "Write a new target...",
        canvasRemoveItemAria: "Remove this target",
        canvasEditHint: "Click a card to edit inline.",
        canvasLiveCourses: (courses, sks) => `${courses} courses · ${sks} SKS`,
        canvasLiveProjects: (count) => `${count} active projects`,
        canvasLiveTasks: (count) => `${count} open tasks`,
        canvasLiveQuota: (logged, target) => `Studied ${logged}/${target} h`,
        canvasNoSemesterHint: "Select an active semester first to configure the Compass.",
        canvasCoreFocusLabel: "Semester Core Focus",
        canvasCoreFocusPlaceholder: "Write this semester's strategic vision...",
        simSelectHint: "Tap any semester card to open the inline workbench.",
        simInspectorTitle: (smt) => `Semester ${smt} Simulation Workbench`,
        simSksLabel: "Credit Load (SKS)",
        simTargetIpsLabel: "Target GPA",
        simWorkloadLabel: "Workload Evaluation",
        simPresetsLabel: "Quick Presets",
        simPresetBalanced: "Balanced (20 SKS)",
        simPresetFastTrack: "Fast Track",
        simPresetReset: "Reset Default",
        simCourseGradesTitle: "What-If Course Grade Simulator",
        simCourseGradesDesc: "Change letter grades to preview the computed GPA without writing to the database.",
        simCourseGradesEmpty: "No courses enrolled in the active semester yet.",
        simGradeLabel: "Grade",
        simIpsResult: (gpa) => `Simulated GPA: ${gpa}`,
        simApplyToSemesterBtn: "Apply to This Semester Target",
        simApplyToast: "Semester target GPA updated from the grade simulation.",
        simSaveBtn: "Save Roadmap to Cloud",
        simSavingBtn: "Saving...",
        simSavedToast: "Roadmap saved & synced successfully.",
        simSaveErrToast: "Failed to save the roadmap",
        simUnsavedBadge: "Unsaved",
        simSavedBadge: "Saved",
        simTrajectoryTitle: "8-Semester Trajectory Curve",
        simTrajectoryDesc: "Projected semester GPA, cumulative GPA line, and credit progress toward graduation.",
        simIpsLegend: "Semester GPA",
        simIpkLegend: "Cumulative GPA",
        simSksProgressLabel: (total, goal) => `${total}/${goal} credits earned`,
        simProjectedIpk: (ipk) => `Projected GPA: ${ipk}`,
      },
      calendar: {
        prevMonthAria: "Previous month",
        nextMonthAria: "Next month",
        academicMilestoneLegend: "Academic milestone",
        selectedAgendaTitle: "Selected Date Agenda",
        selectedAgendaEmpty: "No milestones on this date.",
        addMilestoneOnDateBtn: "Add Milestone on Date",
        eventsOnDate: (count) => `${count} milestone${count === 1 ? "" : "s"}`,
        dpaTitle: "Academic Advisor (DPA) Guidance Milestones",
        dpaDesc: "Standard academic advisory protocol: 3 mandatory consultations per semester (KRS Consultation, Midterm Progress Review, and Post-Final Exam Evaluation).",
        dpaProgress: (done) => `Progress: ${done} of 3 Completed`,
        dpaMeetingBadge: (num) => `Advisory Meeting #${num}`,
        dpaCompleted: "Completed",
        dpaMarkCompleted: "Mark as Completed",
        dpaDateUnrecorded: "Date not recorded",
        dpaAdvisorNotes: "Advisor Notes:",
        dpaEditDetailsBtn: "Edit Details & Notes",
        dpaTopics: {
          1: "Course Registration (KRS) & Initial Study Plan",
          2: "Midterm Evaluation (Post-UTS) & Credit Target Review",
          3: "Final Semester Evaluation, Exam Results & GPA Reflection",
        },
        timelineTitle: "Academic Calendar & Semester Milestones",
        timelineDesc: "Schedule of Midterm, Final Exams, KRS registration, tuition payment, and official university holidays.",
        allTypes: "All Types",
        eventTypes: {
          "Midterm (UTS)": "Midterm (UTS)",
          "Final Exam (UAS)": "Final Exam (UAS)",
          "Course Registration (KRS)": "Course Registration (KRS)",
          "Tuition Payment": "Tuition Payment",
          "Holiday": "Holiday",
          "Administrative": "Administrative",
          "Other": "Other",
        },
        newMilestoneBtn: "New Milestone",
        loadingMilestones: "Loading academic milestones...",
        emptyMilestones: "No academic milestones scheduled for this semester.",
        toDateSeparator: "to",
        officialSourceLink: "Official Source / Announcement",
        modalDpaTitle: (num) => `Academic Advisor Consultation #${num}`,
        fieldDpaTopic: "Consultation Topic",
        dpaTopicPlaceholder: "e.g. Initial Study Plan & Course Registration (KRS)",
        fieldDpaDate: "Consultation Date",
        fieldDpaNotes: "Advisor Feedback & Recommendations",
        dpaNotesPlaceholder: "Advisor counsel on elective courses, GPA targets, or study challenges...",
        dpaCompletedCheckbox: "Mark this consultation as completed",
        saveDpaBtn: "Save Consultation",
        modalEventEditTitle: "Edit Academic Milestone",
        modalEventNewTitle: "New Academic Milestone",
        fieldEventName: "Milestone / Event Name",
        eventNamePlaceholder: "e.g. Midterm Examination (UTS)",
        fieldEventType: "Event Type",
        fieldEventStart: "Start Date",
        fieldEventEnd: "End Date (Optional)",
        fieldEventNotes: "Notes & Remarks",
        eventNotesPlaceholder: "Minimum attendance requirements, examination guidelines...",
        fieldEventLink: "Official Source / Announcement Link",
        saveMilestoneBtn: "Save Milestone",
        deleteTitle: "Delete Academic Milestone",
        deleteDesc: "This academic calendar milestone will be permanently deleted.",
        deleteBtn: "Yes, Delete Milestone",
        toastDpaToggleErr: "Failed to update DPA status",
        toastDpaUpdated: "Academic advisor status updated.",
        toastDpaSaveErr: "Failed to save DPA consultation",
        toastDpaSaved: "Academic advisor notes saved.",
        toastEventUpdateErr: "Failed to update milestone",
        toastEventUpdated: "Academic milestone updated.",
        toastEventAddErr: "Failed to create milestone",
        toastEventAdded: "Academic milestone added.",
        toastEventDeleteErr: "Failed to delete milestone",
        toastEventDeleted: "Academic milestone deleted.",
      },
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
        detectBtn: "Detect Models",
        detectingBtn: "Detecting...",
        detectSuccess: (count) => `Detected ${count} model(s).`,
        detectError: "Failed to detect models",
        customModelOption: "Custom Model...",
        customModelLabel: "Custom Model ID",
        modelDefaultOption: (model) => `Recommended Default (${model})`,
        savedKeyPrefixLabel: "Saved Key",
        replaceKeyPlaceholder: "Paste a new API Key to replace the stored key...",
        providerGeminiLabel: "Google Gemini (v1beta · Auto-Fallback)",
        providerOpenRouterLabel: "OpenRouter (Multi-Model)",
        providerGroqLabel: "Groq (Llama Fast Inference)",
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
        drawerTitle: "Flight Copilot",
        drawerSubtitle: "Contextual academic assistant for tasks, schedules, attendance, and study sprints.",
        openDrawerBtn: "Flight Copilot",
        openFullPageBtn: "Full Workspace",
        hubTitle: "Flight AI Hub",
        hubSubtitle: "Unified contextual AI command center reading your schedules, tasks, attendance, and study telemetry.",
        launchpadTitle: "Quick AI Launchpad",
        telemetryTitle: "Live Telemetry Snapshot",
        sessionsTitle: "Conversation History",
        newSessionBtn: "New Chat",
        newSessionTitle: "New Conversation",
        renameSessionAria: "Rename session",
        renamePlaceholder: "Conversation title...",
        saveRenameAria: "Save title",
        cancelRenameAria: "Cancel rename",
        deleteSessionAria: "Delete session",
        sessionAlreadyEmptyToast: "Fresh session is ready — type your message below.",
        sessionRenamedToast: "Session renamed.",
        sessionDeletedToast: "Session deleted.",
        conversationPickerAria: "Select conversation",
        modelPickerAria: "Select AI provider & model",
        providerLabel: "AI Provider",
        modelListLabel: "Choose Model",
        detectModelsBtn: "Detect",
        keyReadyBadge: "Key Ready",
        keyMissingBadge: "No Key",
        customModelPlaceholder: "Custom model ID (Enter)...",
        modelSwitchedToast: (provider, model) => `Active model: ${provider} · ${model}`,
        detectModelsErr: "Failed to load model list",
        sessionMsgCount: (count) => `${count} msgs`,
        floatingCopilotAria: "Open Kuliah Hub AI Assistant (Ctrl/⌘ + K)",
        refreshContextBtn: "Refresh Telemetry",
        shortcutHint: "Ctrl/⌘ + K",
        closeDrawerAria: "Close Flight Copilot",
        clearChatBtn: "Clear Chat",
        starterScheduleChip: "Today's schedule & absence risk",
        starterTaskChip: "Create a task from WA/Moodle text",
        starterPrioritiesChip: "This week's study priorities",
        starterClarifyChip: "Explain a concept I still struggle with",
        starterReviewChip: "Analyze this week's progress & blockers",
        starterStudyPlanChip: "Plan a 2-hour self-study sprint",
        starterWeeklyPlanChip: "Plan my weekly targets now",
        starterMonthlyPlanChip: "Draft monthly focus & goals",
        starterProjectChip: "Create a new project + starter tasks",
        starterWeeklyReviewChip: "Draft weekly reflection & review",
        askInAiHubBtn: "Ask Flight AI",
        continueInAiHubBtn: "Discuss further in Flight AI",
        aiEvaluateWeekBtn: "AI Insight",
        aiEvaluateWeekPrompt: "Analyze my targets, open tasks, study sessions, and blockers this week and recommend practical next steps.",
        aiEvaluateMonthPrompt: "Evaluate my monthly focus, project progress, and GPA/SKS trajectory this month objectively.",
        aiPlanWeekBtn: "Draft Targets with AI",
        aiPlanWeekPrompt: (weekStart) =>
          `Help me plan my weekly targets for the week starting ${weekStart} based on my active courses, schedule, open tasks, projects, and semester targets so it is ready to save to Weekly Plan.`,
        aiPlanMonthBtn: "Draft Monthly Plan with AI",
        aiPlanMonthPrompt: (monthStart) =>
          `Help me plan my monthly focus and targets for ${monthStart} based on my active courses, projects, and upcoming events so it is ready to save to Monthly Plan.`,
        aiDraftProjectBtn: "Design with AI",
        aiDraftProjectPrompt: (seed) =>
          seed?.trim()
            ? `Help me design a new project "${seed.trim()}" with category, description, target date, and 2-3 starter tasks ready to save to Projects.`
            : "Help me design a new academic or portfolio project grounded in my current courses and semester goals, ready to save with starter tasks.",
        aiDraftNoteBtn: "Draft Note with AI",
        aiDraftNotePrompt: (topic) =>
          topic?.trim()
            ? `Structure a lecture note about "${topic.trim()}" into topic, key concepts, summary notes, unclear points, and conclusion ready to save.`
            : "Help me create a structured lecture note (course, topic, key concepts, summary, and conclusion) ready to save.",
        aiReviewWeekBtn: "Draft Review with AI",
        aiReviewWeekPrompt: (weekStart) =>
          `Draft my weekly reflection and review for the week starting ${weekStart} using my task completions, study sessions, and project activity so it is ready to save.`,
        aiReviewMonthBtn: "Draft Review with AI",
        aiReviewMonthPrompt: (monthStart) =>
          `Draft my monthly evaluation for ${monthStart} summarizing academic progress, projects, self-study, and next improvements ready to save.`,
        aiReviewSemesterBtn: "Draft Retrospective with AI",
        aiReviewSemesterPrompt: (semesterNumber) =>
          `Draft my Semester ${semesterNumber} retrospective covering academic progress, skill growth, project portfolio summary, challenges, and next focus ready to save.`,
        byokMissingBanner: "No AI API Key connected yet. Add your BYOK Gemini / OpenAI / Groq key in Settings to start chatting.",
        inputPlaceholder: "Ask Copilot about schedules, tasks, or study strategy...",
        sendBtn: "Send",
        thinkingText: "Copilot is reading your semester telemetry...",
        emptyStateTitle: "Copilot is ready to fly your semester",
        emptyStateDesc: "Copilot reads your schedule, attendance, open tasks, and study quota. Start with one of the prompts above.",
        noKeyDrawerHint: "No AI API Key configured. Open Settings to enable the Copilot with your BYOK key.",
        contextLoading: "Loading semester telemetry...",
        contextCourses: (count) => `${count} courses`,
        contextTasks: (count) => `${count} active tasks`,
        contextFocusMinutes: (minutes) => `Focus ${Math.round(minutes / 60)} h/week`,
        cardTaskTitle: "Task Draft",
        cardScheduleTitle: "Schedule & Attendance Brief",
        cardSprintTitle: "Study Sprint",
        cardNoteTitle: "Concept Clarification",
        cardWeeklyPlanTitle: "Weekly Plan Draft",
        cardWeeklyReviewTitle: "Weekly Review Draft",
        cardMonthlyPlanTitle: "Monthly Plan Draft",
        cardMonthlyReviewTitle: "Monthly Review Draft",
        cardCompassTitle: "Semester Compass Draft",
        cardSemesterReviewTitle: "Semester Retrospective Draft",
        cardEventTitle: "Calendar Event Draft",
        cardDpaTitle: "DPA Guidance Draft",
        cardProjectTitle: "New Project Draft",
        cardProjectUpdateTitle: "Project Progress Log",
        cardCourseTitle: "New Course Draft",
        cardLectureNoteTitle: "Lecture Note Draft",
        cardTaskStatusTitle: "Update Task Status",
        fieldTitle: "Task title",
        fieldCourse: "Course",
        fieldPriority: "Priority",
        fieldDueDate: "Deadline (WIB)",
        fieldDescription: "Description",
        fieldTaskStatus: "Task status",
        fieldSubmissionState: "Submission state",
        fieldProjectName: "Project name",
        fieldProjectCategory: "Category (e.g. Web / Research)",
        fieldProjectStatus: "Project status",
        fieldProjectPortfolio: "Portfolio ready",
        fieldProjectCourse: "Related course (optional)",
        fieldProjectDesc: "Description & scope",
        fieldSelectProject: "Select project",
        fieldUpdateDate: "Update date",
        fieldUpdateContent: "Progress log",
        fieldCourseName: "Course name",
        fieldCourseCode: "Course code",
        fieldCourseCredits: "Credits (SKS)",
        fieldCourseLecturer: "Lecturer",
        fieldCourseDay: "Day",
        fieldCourseStart: "Start time",
        fieldCourseEnd: "End time",
        fieldCourseRoom: "Room",
        fieldCourseGrade: "Target grade",
        fieldCourseStudyHours: "Study target (h/wk)",
        fieldNoteMeeting: "Meeting #",
        fieldNoteDate: "Note date",
        fieldNoteTopic: "Topic",
        fieldNoteConcepts: "Key concepts",
        fieldNoteBody: "Notes",
        fieldNoteUnclear: "Unclear points",
        fieldNoteConclusion: "Conclusion",
        fieldReviewDone: "Completed this period",
        fieldReviewPending: "Still pending",
        fieldReviewUnclear: "Unclear material",
        fieldReviewLearning: "Self-study progress",
        fieldReviewProject: "Project progress",
        fieldReviewBlocked: "Project blockers",
        fieldReviewImprove: "Next improvements",
        fieldReviewProblems: "Key challenges",
        fieldReviewNextFocus: "Next period focus",
        fieldRetroAcademic: "Semester academic progress",
        fieldRetroSkills: "Skill growth",
        fieldRetroSelfLearning: "Self-learning reflection",
        fieldRetroPortfolio: "Portfolio summary",
        fieldDpaMeeting: "DPA session #",
        fieldDpaDate: "Session date",
        fieldDpaTopic: "Discussion topic",
        fieldDpaNotes: "Guidance notes",
        fieldDpaCompleted: "Mark session completed",
        fieldWeekStart: "Week start (Monday)",
        fieldWeeklyPriorities: "Key weekly priorities",
        fieldWeeklyOpenTasks: "Open tasks list",
        fieldWeeklyDeadlines: "Upcoming deadlines",
        fieldWeeklyLearning: "Weekly learning focus",
        fieldMonthStart: "Month start",
        fieldMonthlyFocus: "Main monthly focus",
        fieldMonthlyAcademic: "Academic goals",
        fieldMonthlyProjects: "Project goals",
        fieldMonthlyPriorities: "Monthly priorities",
        fieldMonthlyNotes: "Strategy notes",
        fieldCompassFocus: "Core semester focus",
        fieldCompassAcademic: "Academic & grades pillar",
        fieldCompassLearning: "Skills & study pillar",
        fieldCompassProjects: "Projects & portfolio pillar",
        fieldCompassPriorities: "Discipline & DPA pillar",
        fieldEventName: "Event title",
        fieldEventType: "Event category",
        fieldEventStart: "Start date",
        fieldEventEnd: "End date (optional)",
        fieldEventNotes: "Event notes",
        noCourseOption: "No course",
        saveTaskBtn: "Save to Tasks",
        savedTaskBadge: "Saved",
        taskSavedToast: "Task saved successfully.",
        taskSaveErr: "Failed to save the task",
        sprintLogBtn: "Log Sprint Session",
        sprintSavedToast: "Study sprint session logged.",
        sprintSaveErr: "Failed to log the sprint session",
        sprintOpenLearningBtn: "Open Study Deck",
        saveWeeklyPlanBtn: "Save to Weekly Plan",
        weeklyPlanSavedToast: "Weekly targets saved.",
        weeklyPlanSaveErr: "Failed to save weekly plan",
        saveMonthlyPlanBtn: "Save to Monthly Plan",
        monthlyPlanSavedToast: "Monthly plan saved.",
        monthlyPlanSaveErr: "Failed to save monthly plan",
        saveCompassBtn: "Apply to Semester Compass",
        compassSavedToast: "Semester compass updated.",
        compassSaveErr: "Failed to update semester compass",
        saveEventBtn: "Save to Academic Calendar",
        eventSavedToast: "Academic event saved.",
        eventSaveErr: "Failed to save academic event",
        openReviewBtn: "Open Plan & Review",
        saveProjectBtn: "Save to Projects",
        projectSavedToast: "New project created.",
        projectSaveErr: "Failed to save project",
        openProjectsBtn: "Open Projects",
        saveProjectUpdateBtn: "Log Project Progress",
        projectUpdateSavedToast: "Project progress logged.",
        projectUpdateSaveErr: "Failed to log project progress",
        saveCourseBtn: "Add to Courses",
        courseSavedToast: "Course added.",
        courseSaveErr: "Failed to add course",
        openAcademicsBtn: "Open Academics",
        saveLectureNoteBtn: "Save Lecture Note",
        lectureNoteSavedToast: "Lecture note saved.",
        lectureNoteSaveErr: "Failed to save lecture note",
        openNotesBtn: "Open Notes",
        saveTaskStatusBtn: "Update Task",
        taskStatusSavedToast: "Task status updated.",
        taskStatusSaveErr: "Failed to update task",
        openTasksBtn: "Open Tasks",
        saveWeeklyReviewBtn: "Save to Weekly Review",
        weeklyReviewSavedToast: "Weekly review saved.",
        weeklyReviewSaveErr: "Failed to save weekly review",
        saveMonthlyReviewBtn: "Save to Monthly Review",
        monthlyReviewSavedToast: "Monthly review saved.",
        monthlyReviewSaveErr: "Failed to save monthly review",
        saveSemesterReviewBtn: "Save to Semester Review",
        semesterReviewSavedToast: "Semester review saved.",
        semesterReviewSaveErr: "Failed to save semester review",
        saveDpaBtn: "Save DPA Session",
        dpaSavedToast: "DPA guidance saved.",
        dpaSaveErr: "Failed to save DPA guidance",
        attendanceRiskLabel: "Attendance risk",
        attendanceSafeLabel: "Attendance safe",
        attendanceAlert: (absent, max) => `${absent} absences of ${max} allowed`,
        followUpsLabel: "Follow-up questions",
        poweredByShort: (provider, model) => `${provider} · ${model}`,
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
