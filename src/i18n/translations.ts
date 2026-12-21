export type Language = "en" | "ta";

export interface TranslationDictionary {
  brand: {
    name: string;
    tagline: string;
  };
  languageSwitch: {
    label: string;
    english: string;
    tamil: string;
  };
  accessibility: {
    toolbarLabel: string;
    textSizeLabel: string;
    decreaseText: string;
    normalText: string;
    increaseText: string;
  };
  dobSelect: {
    dayLabel: string;
    dayPlaceholder: string;
    monthLabel: string;
    monthPlaceholder: string;
    yearLabel: string;
    yearPlaceholder: string;
    months: string[];
  };
  confirmDialog: {
    title: string;
    cancelButton: string;
    confirmButton: string;
    stopSharingBody: string;
    disableHelperBody: string;
    disableRxBody: string;
    rejectApplicationBody: string;
    suspendDoctorBody: string;
    removeRowBody: string;
  };
  nav: {
    home: string;
    patient: string;
    doctors: string;
    nurse: string;
    hospital: string;
    forPatients: string;
    forDoctors: string;
    signIn: string;
    signOut: string;
    register: string;
    myHealthCard: string;
    myRecords: string;
    share: string;
    medicines: string;
    help: string;
    privacy: string;
    scanPrescription: string;
    findPatient: string;
    searchPatient: string;
    scanQr: string;
    myPatients: string;
    doctorMyPatients: string;
    prescribe: string;
    transfers: string;
    myHospitals: string;
    patients: string;
    intake: string;
    dashboard: string;
    doctorRequests: string;
    ourDoctors: string;
    nurses: string;
    hospitalDetails: string;
    doctorChecks: string;
    hospitalApplications: string;
    notifications: string;
    checkIn: string;
    waitingList: string;
    staff: string;
    clinic: string;
    openMenu: string;
    closeMenu: string;
    alerts: string;
    menuShort: string;
    closeShort: string;
    accountLabel: string;
    signedInAs: string;
  };
  common: {
    backToHome: string;
    back: string;
    next: string;
    save: string;
    cancel: string;
    close: string;
    loading: string;
    stepOf: string;
    yesAllow: string;
    noDontAllow: string;
    tryAgain: string;
    needHelp: string;
    waitingStatusLabel: string;
    allergyWarningLabel: string;
    comingNextPhase: string;
    dbNotConnectedTitle: string;
    dbNotConnectedBody: string;
    signInToContinueTitle: string;
    signInToContinueBody: string;
    optional: string;
    remove: string;
  };
  landing: {
    heroTitle: string;
    heroSubtitle: string;
    heroGenerationalNote: string;
    heroPrimaryCta: string;
    heroSecondaryCta: string;
    openWorkspaceCta: string;
    heroImageAlt: string;
    highlightsTitle: string;
    healthCardHighlight: {
      title: string;
      description: string;
      points: [string, string, string];
      imageAlt: string;
    };
    recordsHighlight: {
      title: string;
      description: string;
      points: [string, string, string];
      imageAlt: string;
    };
    rolesSectionTitle: string;
    roleCards: {
      patientTitle: string;
      patientDesc: string;
      patientCta: string;
      doctorTitle: string;
      doctorDesc: string;
      doctorCta: string;
      nurseTitle: string;
      nurseDesc: string;
      nurseCta: string;
      hospitalTitle: string;
      hospitalDesc: string;
      hospitalCta: string;
    };
    howItWorksTitle: string;
    howItWorksSubtitle: string;
    howItWorksSteps: {
      step1Number: string;
      step1Title: string;
      step1Description: string;
      step1Points: [string, string, string];
      step1ImageAlt: string;
      step2Number: string;
      step2Title: string;
      step2Description: string;
      step2Points: [string, string, string];
      step2ImageAlt: string;
      step3Number: string;
      step3Title: string;
      step3Description: string;
      step3Points: [string, string, string];
      step3ImageAlt: string;
    };
    footerDemoNotice: string;
  };
  entryPages: {
    patients: {
      eyebrow: string;
      title: string;
      subtitle: string;
      note: string;
      bullets: [string, string, string];
      featuresTitle: string;
      features: [
        { title: string; description: string },
        { title: string; description: string },
        { title: string; description: string },
      ];
      howItWorksTitle: string;
      howItWorksSubtitle: string;
      steps: [
        { number: string; title: string; description: string },
        { number: string; title: string; description: string },
        { number: string; title: string; description: string },
      ];
      readyTitle: string;
      readyBody: string;
      primaryCta: string;
      secondaryCta: string;
    };
    doctors: {
      eyebrow: string;
      title: string;
      subtitle: string;
      note: string;
      bullets: [string, string, string];
      featuresTitle: string;
      features: [
        { title: string; description: string },
        { title: string; description: string },
        { title: string; description: string },
      ];
      howItWorksTitle: string;
      howItWorksSubtitle: string;
      steps: [
        { number: string; title: string; description: string },
        { number: string; title: string; description: string },
        { number: string; title: string; description: string },
      ];
      readyTitle: string;
      readyBody: string;
      primaryCta: string;
      secondaryCta: string;
    };
    nurses: {
      eyebrow: string;
      title: string;
      subtitle: string;
      note: string;
      bullets: [string, string, string];
      featuresTitle: string;
      features: [
        { title: string; description: string },
        { title: string; description: string },
        { title: string; description: string },
      ];
      howItWorksTitle: string;
      howItWorksSubtitle: string;
      steps: [
        { number: string; title: string; description: string },
        { number: string; title: string; description: string },
        { number: string; title: string; description: string },
      ];
      readyTitle: string;
      readyBody: string;
      primaryCta: string;
      secondaryCta: string;
    };
    hospitals: {
      eyebrow: string;
      title: string;
      subtitle: string;
      note: string;
      bullets: [string, string, string];
      featuresTitle: string;
      features: [
        { title: string; description: string },
        { title: string; description: string },
        { title: string; description: string },
      ];
      howItWorksTitle: string;
      howItWorksSubtitle: string;
      steps: [
        { number: string; title: string; description: string },
        { number: string; title: string; description: string },
        { number: string; title: string; description: string },
      ];
      readyTitle: string;
      readyBody: string;
      primaryCta: string;
      secondaryCta: string;
    };
  };
  directoryPicker: {
    searchLabel: string;
    searchPlaceholder: string;
    clearSearch: string;
    coimbatoreHeading: string;
    allCitiesHeading: string;
    showOtherCities: string;
    showCoimbatoreOnly: string;
    doctorsAtHospitalTitle: string;
    noHospitalsFound: string;
    noDoctorsAtHospital: string;
    loadingDirectory: string;
    skipForNow: string;
    selectedBadge: string;
    changeHospital: string;
    demoTestingNote: string;
    demoDirectoryOnlyBadge: string;
  };
  register: {
    title: string;
    subtitle: string;
    step1Title: string;
    step1Help: string;
    whoIsThisFor: string;
    rolePatientLabel: string;
    rolePatientDesc: string;
    roleGuardianLabel: string;
    roleGuardianDesc: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    passwordHint: string;
    yourNameLabel: string;
    yourNamePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    phoneHint: string;
    patientPhoneLabel: string;
    patientPhoneHint: string;
    dependentNoPhoneNote: string;
    birthTimeLabel: string;
    birthTimeHint: string;
    createAccountButton: string;
    creatingAccount: string;
    confirmEmailTitle: string;
    confirmEmailBody: string;
    goToSignIn: string;
    step2Title: string;
    step2Help: string;
    patientNameLabel: string;
    patientNamePlaceholder: string;
    dobLabel: string;
    genderLabel: string;
    genderOptions: {
      female: string;
      male: string;
      other: string;
      preferNotToSay: string;
    };
    isMinorLabel: string;
    step3Title: string;
    step3Help: string;
    bloodGroupLabel: string;
    bloodGroupUnsure: string;
    heightLabel: string;
    heightPlaceholder: string;
    weightLabel: string;
    weightPlaceholder: string;
    addressLabel: string;
    addressPlaceholder: string;
    step4Title: string;
    step4Help: string;
    primaryHospitalLabel: string;
    primaryHospitalNone: string;
    primaryDoctorLabel: string;
    primaryDoctorNone: string;
    submitCardButton: string;
    creatingCard: string;
    alreadyHaveAccount: string;
    errors: {
      fixBeforeContinuing: string;
      invalidEmail: string;
      invalidPhone: string;
      phoneExists: string;
      duplicateAdult: string;
      duplicateDependent: string;
      passwordTooShort: string;
      nameRequired: string;
      dobRequired: string;
      dobFuture: string;
      invalidMeasurements: string;
      accountExists: string;
      genericSignup: string;
      genericCreateCard: string;
    };
  };
  login: {
    title: string;
    subtitle: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    submitButton: string;
    signingIn: string;
    noAccountYet: string;
    createCardLink: string;
    errors: {
      missingFields: string;
      invalidCredentials: string;
      emailNotConfirmed: string;
      rateLimited: string;
      profileLoadFailed: string;
      generic: string;
    };
    roleHints: {
      patient: string;
      doctor: string;
      nurse: string;
      hospital: string;
    };
  };
  authGates: {
    doctorApply: {
      eyebrow: string;
      title: string;
      body: string;
      secondaryCta: string;
      stepsTitle: string;
      steps: [
        { number: string; title: string; description: string },
        { number: string; title: string; description: string },
        { number: string; title: string; description: string },
      ];
      backToGate: string;
      signupTitle: string;
      signupSubtitle: string;
      signupButton: string;
      creatingAccount: string;
      emailConfirmTitle: string;
      emailConfirmBody: string;
      goToSignIn: string;
    };
    nurseApply: {
      eyebrow: string;
      title: string;
      body: string;
      secondaryCta: string;
      stepsTitle: string;
      steps: [
        { number: string; title: string; description: string },
        { number: string; title: string; description: string },
        { number: string; title: string; description: string },
      ];
      backToGate: string;
      signupTitle: string;
      signupSubtitle: string;
      signupButton: string;
      creatingAccount: string;
      emailConfirmTitle: string;
      emailConfirmBody: string;
      goToSignIn: string;
    };
    hospitalRegister: {
      eyebrow: string;
      title: string;
      body: string;
      secondaryCta: string;
      stepsTitle: string;
      steps: [
        { number: string; title: string; description: string },
        { number: string; title: string; description: string },
        { number: string; title: string; description: string },
      ];
      backToGate: string;
      signupTitle: string;
      signupSubtitle: string;
      signupButton: string;
      creatingAccount: string;
      emailConfirmTitle: string;
      emailConfirmBody: string;
      goToSignIn: string;
    };
  };
  healthCard: {
    pageTitle: string;
    pageSubtitle: string;
    cardHeading: string;
    cardNumberLabel: string;
    dobLabel: string;
    bloodGroupLabel: string;
    genderLabel: string;
    clinicLabel: string;
    doctorLabel: string;
    minorLabel: string;
    notSet: string;
    qrCaption: string;
    printCard: string;
    copyNumber: string;
    copiedNumber: string;
    updateDetails: string;
    addAnotherCard: string;
    selectCardLabel: string;
    noCardTitle: string;
    noCardBody: string;
    createCardAction: string;
    editTitle: string;
    editSuccess: string;
    recordsTabTitle: string;
    recordsTabBody: string;
    shareTabTitle: string;
    shareTabBody: string;
    helpTabTitle: string;
    helpTabBody: string;
    helpHowCardWorksTitle: string;
    helpHowCardWorksBody: string;
    helpConsentTitle: string;
    helpConsentBody: string;
    goToMyCard: string;
    primaryDoctorSectionTitle: string;
    primaryDoctorChangeNote: string;
    primaryDoctorManageShareLink: string;
    removeDoctorButton: string;
  };
  records: {
    pageTitle: string;
    pageSubtitle: string;
    addReportButton: string;
    familyHistoryButton: string;
    vitalsButton: string;
    searchPlaceholder: string;
    filterTypeLabel: string;
    filterAllTypes: string;
    filterDateLabel: string;
    filterHospitalLabel: string;
    filterAllHospitals: string;
    clearFilters: string;
    addedByYou: string;
    addedByDoctor: string;
    addedByFamily: string;
    addedByClinic: string;
    viewFile: string;
    zoomIn: string;
    zoomOut: string;
    zoomReset: string;
    downloadFile: string;
    openInNewTab: string;
    signedUrlNote: string;
    signedUrlExpired: string;
    refreshLink: string;
    loadingFile: string;
    fileLoadError: string;
    noRecordsTitle: string;
    noRecordsBody: string;
    noFilterMatchTitle: string;
    noFilterMatchBody: string;
    categories: {
      prescription: string;
      lab_report: string;
      scan_xray: string;
      discharge_summary: string;
      vaccination: string;
      surgery_record: string;
      allergy_record: string;
      insurance: string;
      other: string;
    };
    upload: {
      title: string;
      subtitle: string;
      step1Title: string;
      step1Help: string;
      step2Title: string;
      step2Help: string;
      takePhotoButton: string;
      chooseFilesButton: string;
      dropHereText: string;
      supportedFormatsHint: string;
      selectedFilesTitle: string;
      step3Title: string;
      step3Help: string;
      reportTitleLabel: string;
      reportTitlePlaceholder: string;
      reportDateLabel: string;
      moreDetailsToggle: string;
      hospitalLabel: string;
      hospitalNone: string;
      doctorLabel: string;
      doctorPlaceholder: string;
      tagsLabel: string;
      tagsPlaceholder: string;
      notesLabel: string;
      notesPlaceholder: string;
      uploadButton: string;
      uploadingLabel: string;
      progressWaiting: string;
      progressUploading: string;
      progressDone: string;
      progressError: string;
      successTitle: string;
      successBody: string;
      viewMyRecords: string;
      addAnotherReport: string;
      errors: {
        tooLarge: string;
        unsupportedType: string;
        emptyFile: string;
        noFilesSelected: string;
        titleRequired: string;
        uploadFailed: string;
      };
    };
  };
  familyHistory: {
    pageTitle: string;
    pageSubtitle: string;
    promptHeading: string;
    quickChipsLabel: string;
    chips: {
      diabetes: string;
      heartDisease: string;
      bloodPressure: string;
      cancer: string;
      asthma: string;
      other: string;
    };
    conditionLabel: string;
    conditionPlaceholder: string;
    relationLabel: string;
    relations: {
      mother: string;
      father: string;
      sister: string;
      brother: string;
      grandmother: string;
      grandfather: string;
      auntUncle: string;
      other: string;
    };
    onsetAgeLabel: string;
    onsetAgePlaceholder: string;
    notesLabel: string;
    notesPlaceholder: string;
    addButton: string;
    savingButton: string;
    hereditaryLabel: string;
    hereditaryHint: string;
    ageYears: string;
    emptyTitle: string;
    emptyBody: string;
    errorRequired: string;
    errorInvalidAge: string;
    errorSave: string;
    backToRecords: string;
  };
  vitals: {
    pageTitle: string;
    pageSubtitle: string;
    formTitle: string;
    dateLabel: string;
    bpSystolicLabel: string;
    bpDiastolicLabel: string;
    pulseLabel: string;
    temperatureLabel: string;
    heightLabel: string;
    weightLabel: string;
    saveButton: string;
    savingButton: string;
    chartTitle: string;
    chartSubtitle: string;
    chartEmpty: string;
    bpLabel: string;
    pulseUnit: string;
    tempUnit: string;
    heightUnit: string;
    weightUnit: string;
    historyTitle: string;
    emptyTitle: string;
    emptyBody: string;
    errorAtLeastOne: string;
    errorOutOfRange: string;
    errorSave: string;
    backToRecords: string;
  };
  share: {
    pageTitle: string;
    pageSubtitle: string;
    pendingTitle: string;
    pendingEmpty: string;
    requestPrompt: string;
    clinicRequestPrompt: string;
    reasonLabel: string;
    durationLabel: string;
    durationToday: string;
    durationWeek: string;
    durationMonth: string;
    durationUntilStop: string;
    scopeLabel: string;
    scopeAll: string;
    scopePick: string;
    scopeNurseLimited: string;
    scopeSummaryAll: string;
    scopeSummaryLimited: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    passwordHint: string;
    passwordWrong: string;
    activeTitle: string;
    activeEmptyTitle: string;
    activeEmptyBody: string;
    stopSharing: string;
    sharedSince: string;
    expiresOn: string;
    noExpiry: string;
    proactiveTitle: string;
    proactiveHelp: string;
    selectDoctorLabel: string;
    selectDoctorPlaceholder: string;
    shareNowButton: string;
    sharingSaved: string;
    sharingStopped: string;
    sharingDenied: string;
    errorLoad: string;
    errorAction: string;
    extraCategories: {
      allergies: string;
      conditions: string;
      medicines: string;
      surgeries: string;
      vaccinations: string;
      visits: string;
      clinical_notes: string;
    };
    noNotNow: string;
    primaryDoctorYesAllow: string;
    primaryDoctorConsentTitle: string;
    primaryDoctorConsentBody: string;
    primaryDoctorNoNote: string;
    primaryDoctorDemoNote: string;
    primaryDoctorPickCategoryError: string;
    primaryDoctorGrantFailedAfterCard: string;
  };
  doctor: {
    title: string;
    subtitle: string;
    searchLabel: string;
    searchPlaceholder: string;
    searchButton: string;
    scanQrButton: string;
    onboardingTitle: string;
    onboardingSubtitle: string;
    applyTitle: string;
    applySubtitle: string;
    applyActionLink: string;
    nurseApplyTitle: string;
    nurseApplySubtitle: string;
    displayNameLabel: string;
    displayNamePlaceholder: string;
    regNoLabel: string;
    regNoPlaceholder: string;
    councilLabel: string;
    councilPlaceholder: string;
    specialtyLabel: string;
    hospitalLabel: string;
    selectHospitalPlaceholder: string;
    officialEmailLabel: string;
    officialEmailPlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    idDocLabel: string;
    certDocLabel: string;
    docHelpHint: string;
    missingDocsError: string;
    submitCredentialsButton: string;
    submittingCredentials: string;
    pendingTitle: string;
    pendingBody: string;
    rejectedTitle: string;
    rejectedReasonLabel: string;
    suspendedTitle: string;
    suspendedBody: string;
    notDoctorTitle: string;
    notDoctorBody: string;
    sharedPatientsTitle: string;
    sharedPatientsEmptyTitle: string;
    sharedPatientsEmptyBody: string;
    pendingRequestsTitle: string;
    pendingRequestItem: string;
    openPatientButton: string;
    backToList: string;
    myPatientsTab: string;
    findByCardTab: string;
    myPatientsTitle: string;
    myPatientsPrivacyNote: string;
    myPatientsEmptyTitle: string;
    myPatientsEmptyBody: string;
    myPatientsErrorLoad: string;
    myPatientsSearchLabel: string;
    myPatientsSearchPlaceholder: string;
    filterAll: string;
    filterShared: string;
    filterWaiting: string;
    noFilterMatches: string;
    clearFilterButton: string;
    tapToRequestLabel: string;
    hideRequestLabel: string;
    colPatientName: string;
    colAge: string;
    colCardNumber: string;
    colStatus: string;
    colAction: string;
    ageYears: string;
    ageUnknown: string;
    statusWaiting: string;
    statusShared: string;
    statusSharedUntil: string;
    statusExpired: string;
    requestSentWaiting: string;
    requestAccessTitle: string;
    cardExistsNoPiiNote: string;
    askPermissionButton: string;
    requestReasonLabel: string;
    requestReasonPlaceholder: string;
    sendRequestButton: string;
    requestSentMessage: string;
    rateLimitedMessage: string;
    noCardMatchTitle: string;
    noCardMatchBody: string;
    allergySectionTitle: string;
    noAllergiesNoted: string;
    recordsSectionTitle: string;
    familySectionTitle: string;
    vitalsSectionTitle: string;
    viewReportButton: string;
    clinicalNoteDisclaimer: string;
  };
  nurse: {
    title: string;
    subtitle: string;
    notNurseTitle: string;
    notNurseBody: string;
    applyActionLink: string;
    pendingBody: string;
    limitedScopeNote: string;
    noPrescribeRule: string;
    workspaceBadge: string;
    backToDesk: string;
    searchLabel: string;
    searchPlaceholder: string;
    searchButton: string;
    requestAccessTitle: string;
    askPermissionButton: string;
    requestSentMessage: string;
    sharedQueueTitle: string;
    sharedQueueEmptyTitle: string;
    sharedQueueEmptyBody: string;
    waitingLabel: string;
    scanQrButton: string;
    openPatientButton: string;
    tabs: {
      intake: string;
      vitals: string;
    };
    intakeSection: {
      title: string;
      subtitle: string;
      cardSummaryTitle: string;
      allergyAlertsTitle: string;
      latestVitalsTitle: string;
      noVitalsYet: string;
      recordVitalsNow: string;
      checklistTitle: string;
      checklistSubtitle: string;
      readinessNote: string;
      checklistItems: {
        complaint: string;
        treatments: string;
        surgeries: string;
        allergies: string;
        accidents: string;
        communicable: string;
        medicines: string;
      };
    };
    vitalsSection: {
      title: string;
      subtitle: string;
      historyTitle: string;
    };
  };
  admin: {
    title: string;
    subtitle: string;
    notAdminTitle: string;
    notAdminBody: string;
    doctorQueueLink: string;
    pendingDoctorsTitle: string;
    pendingDoctorsEmpty: string;
    pendingNursesTitle: string;
    pendingNursesEmpty: string;
    verifiedDoctorsTitle: string;
    viewIdDoc: string;
    viewCertificate: string;
    approveButton: string;
    rejectButton: string;
    rejectReasonLabel: string;
    rejectReasonPlaceholder: string;
    rejectReasonRequired: string;
    verifyButton: string;
    suspendButton: string;
    rolesSectionTitle: string;
    rolesHelp: string;
    roleLabel: string;
    hospitalLabel: string;
    noHospital: string;
    saveRoleButton: string;
    roleUpdatedMessage: string;
    linkDoctorTitle: string;
    selectDoctorLabel: string;
    linkHospitalButton: string;
    linkedMessage: string;
    errorLoadDoctors: string;
    errorLoadData: string;
    errorAction: string;
  };
  scan: {
    title: string;
    subtitle: string;
    publicBadge: string;
    cameraButton: string;
    stopCameraButton: string;
    cameraNotSupported: string;
    cameraPermissionHint: string;
    usbScannerLabel: string;
    usbScannerHint: string;
    usbScannerPlaceholder: string;
    manualLabel: string;
    manualPlaceholder: string;
    findCardButton: string;
    openingPrescription: string;
    staffCardLoginRequired: string;
    invalidCodeError: string;
    notFoundError: string;
    foundPatientTitle: string;
    requestReasonLabel: string;
    requestReasonPlaceholder: string;
    sendRequestButton: string;
    requestSentTitle: string;
    requestSentBody: string;
    notAuthorizedTitle: string;
    notAuthorizedBody: string;
    backToDoctor: string;
  };
  mfa: {
    setupTitle: string;
    setupSubtitle: string;
    step1Qr: string;
    manualSecretLabel: string;
    codeLabel: string;
    codePlaceholder: string;
    verifyButton: string;
    verifyingButton: string;
    challengeTitle: string;
    challengeSubtitle: string;
    invalidCode: string;
    loadError: string;
    verifiedSuccess: string;
  };
  inactivity: {
    title: string;
    body: string;
    staySignedIn: string;
    signOutNow: string;
  };
  clinicalChart: {
    noPermissionTitle: string;
    noPermissionBody: string;
    askPermissionButton: string;
    requestSentNotice: string;
    quickSummaryTitle: string;
    quickSummarySubtitle: string;
    coralStripTitle: string;
    noAllergiesLabel: string;
    noConditionsLabel: string;
    noCurrentMedicinesLabel: string;
    familyFlagsTitle: string;
    recentVisitsTitle: string;
    recentReportsTitle: string;
    noVisitsYet: string;
    noReportsYet: string;
    nurseRestrictedBanner: string;
    tabs: {
      timeline: string;
      familyHistory: string;
      files: string;
      medicines: string;
      vitals: string;
      longTermCare: string;
      notes: string;
    };
    actions: {
      addVisitNote: string;
      addVitals: string;
      uploadFile: string;
      addMedicine: string;
      addCondition: string;
      addAllergy: string;
    };
    timelineFilterAll: string;
    timelineFilterVisits: string;
    timelineFilterTreatments: string;
    timelineFilterTests: string;
    timelineFilterPrescriptions: string;
    timelineFilterNotes: string;
    timelineEmpty: string;
    visitForm: {
      title: string;
      visitDate: string;
      complaint: string;
      complaintPlaceholder: string;
      diagnosis: string;
      diagnosisPlaceholder: string;
      treatment: string;
      treatmentPlaceholder: string;
      followUpDate: string;
      linkedCondition: string;
      noConditionLink: string;
      initialNote: string;
      initialNotePlaceholder: string;
      saveVisit: string;
      savedSuccess: string;
    };
    vitalsForm: {
      title: string;
      savedSuccess: string;
    };
    uploadForm: {
      title: string;
      cannotDeleteNotice: string;
      savedSuccess: string;
    };
    medicineForm: {
      title: string;
      nameLabel: string;
      namePlaceholder: string;
      dosageLabel: string;
      dosagePlaceholder: string;
      frequencyLabel: string;
      frequencyPlaceholder: string;
      startedDateLabel: string;
      conditionLabel: string;
      isCurrentLabel: string;
      saveButton: string;
      savedSuccess: string;
      currentBadge: string;
      pastBadge: string;
      emptyTitle: string;
    };
    longTermCare: {
      title: string;
      chooseCondition: string;
      addConditionTitle: string;
      conditionNameLabel: string;
      conditionNamePlaceholder: string;
      conditionStatusLabel: string;
      statusActive: string;
      statusControlled: string;
      statusResolved: string;
      saveCondition: string;
      emptyTitle: string;
      emptyBody: string;
      visitsHeading: string;
      medicinesHeading: string;
      notesHeading: string;
    };
    notesSection: {
      title: string;
      subtitle: string;
      newNoteLabel: string;
      newNotePlaceholder: string;
      saveNote: string;
      editVersionButton: string;
      saveNewVersionButton: string;
      versionLabel: string;
      previousVersionsToggle: string;
      otherAuthorReadOnly: string;
      emptyTitle: string;
      savedSuccess: string;
    };
    allergiesSection: {
      title: string;
      addTitle: string;
      allergenLabel: string;
      allergenPlaceholder: string;
      reactionLabel: string;
      reactionPlaceholder: string;
      severityLabel: string;
      severityMild: string;
      severityModerate: string;
      severitySevere: string;
      saveAllergy: string;
    };
    cannotDeletePatientItemsNotice: string;
  };
  audit: {
    pageTitle: string;
    pageSubtitle: string;
    viewAuditLink: string;
    stopSharingShortcut: string;
    emptyTitle: string;
    emptyBody: string;
    ipLabel: string;
    actions: {
      opened_patient_chart: string;
      viewed_file: string;
      downloaded_file: string;
      added_visit_note: string;
      added_clinical_note: string;
      edited_clinical_note: string;
      added_vitals: string;
      uploaded_clinical_file: string;
      added_medicine: string;
      added_condition: string;
      added_allergy: string;
      card_lookup: string;
      access_requested_by_doctor: string;
      access_requested_by_doctor_scan: string;
      access_requested_by_nurse_scan: string;
      access_grant_approved: string;
      access_grant_proactive: string;
      access_request_denied: string;
      access_grant_revoked: string;
      consent_password_failed: string;
      transfer_requested: string;
      transfer_summary_added: string;
      transfer_request_approved: string;
      transfer_request_denied: string;
      emergency_helper_enabled: string;
      emergency_helper_disabled: string;
      emergency_helper_approved_access: string;
      emergency_helper_approved_transfer: string;
      emergency_helper_denied_access: string;
      emergency_helper_denied_transfer: string;
      prescription_created: string;
      prescription_disabled: string;
      prescription_public_lookup: string;
      my_patients_list_viewed: string;
      primary_doctor_access_requested: string;
      defaultAction: string;
    };
    emergencyHelperTag: string;
  };
  transfers: {
    pageTitle: string;
    pageSubtitle: string;
    requestTransferButton: string;
    requestModalTitle: string;
    requestModalHint: string;
    previousHospitalLabel: string;
    previousHospitalPlaceholder: string;
    previousDoctorLabel: string;
    previousDoctorPlaceholder: string;
    reasonLabel: string;
    reasonPlaceholder: string;
    sendTransferButton: string;
    sendingTransfer: string;
    transferSentMessage: string;
    viewTransfersLink: string;
    filterAll: string;
    filterPending: string;
    filterApproved: string;
    filterDenied: string;
    filterExpired: string;
    directionOutgoing: string;
    directionIncoming: string;
    cardNumberLabel: string;
    fromHospitalLabel: string;
    fromDoctorLabel: string;
    toHospitalLabel: string;
    requestingDoctorLabel: string;
    expiresLabel: string;
    noSummaryNote: string;
    summaryLockedNotice: string;
    summaryUnlockedTitle: string;
    addSummaryTitle: string;
    addSummaryHint: string;
    summaryPlaceholder: string;
    saveSummaryButton: string;
    savingSummary: string;
    summarySavedMessage: string;
    emptyTitle: string;
    emptyBody: string;
    statusLabels: {
      pending: string;
      approved: string;
      denied: string;
      expired: string;
    };
    disclaimer: string;
    validationError: string;
    loadError: string;
  };
  notifications: {
    bellLabel: string;
    pageTitle: string;
    pageSubtitle: string;
    markAllRead: string;
    markRead: string;
    unreadLabel: string;
    pendingDecisionsTitle: string;
    pendingDecisionsSubtitle: string;
    noPendingDecisions: string;
    transferPrompt: string;
    transferFromLine: string;
    whatTheySeeLabel: string;
    whatTheySeeValue: string;
    durationQuestion: string;
    summaryReadyNote: string;
    expiresNote: string;
    delegateBannerTitle: string;
    delegateBannerBody: string;
    recentAlertsTitle: string;
    emptyTitle: string;
    emptyBody: string;
    openLink: string;
    approvedNotice: string;
    deniedNotice: string;
    expiredError: string;
  };
  emergencyHelper: {
    sectionTitle: string;
    sectionSubtitle: string;
    statusOff: string;
    statusOn: string;
    offDefaultNote: string;
    emailLabel: string;
    emailPlaceholder: string;
    findPersonButton: string;
    findingPerson: string;
    notFoundError: string;
    foundCandidateLabel: string;
    relationLabel: string;
    relationPlaceholder: string;
    optInCheckbox: string;
    enableButton: string;
    enabling: string;
    disableButton: string;
    disabling: string;
    enabledSuccess: string;
    disabledSuccess: string;
    activeHelperLabel: string;
    lastUpdatedLabel: string;
  };
  prescriptions: {
    sectionTitle: string;
    sectionSubtitle: string;
    createTitle: string;
    diagnosisLabel: string;
    diagnosisPlaceholder: string;
    expiryLabel: string;
    notesLabel: string;
    notesPlaceholder: string;
    medicinesHeading: string;
    medicineNameLabel: string;
    medicineNamePlaceholder: string;
    strengthLabel: string;
    strengthPlaceholder: string;
    doseLabel: string;
    dosePlaceholder: string;
    frequencyLabel: string;
    frequencyPlaceholder: string;
    durationLabel: string;
    durationPlaceholder: string;
    instructionsLabel: string;
    instructionsPlaceholder: string;
    addRowButton: string;
    removeRowButton: string;
    issueButton: string;
    issuingButton: string;
    issuedSuccess: string;
    printButton: string;
    openPublicLink: string;
    disableButton: string;
    disablingButton: string;
    disabledSuccess: string;
    statusActive: string;
    statusDisabled: string;
    statusExpired: string;
    regNoLabel: string;
    issuedOnLabel: string;
    validUntilLabel: string;
    barcodeCaption: string;
    emptyTitle: string;
    validationError: string;
    saveError: string;
    patientListTitle: string;
    patientListSubtitle: string;
  };
  publicRx: {
    badge: string;
    patientHeading: string;
    yearsOld: string;
    privacyBanner: string;
    hospitalLabel: string;
    doctorLabel: string;
    regNoLabel: string;
    issuedLabel: string;
    expiresLabel: string;
    diagnosisLabel: string;
    notesLabel: string;
    medicinesTitle: string;
    colMedicine: string;
    colStrength: string;
    colDose: string;
    colFrequency: string;
    colDuration: string;
    colInstructions: string;
    printButton: string;
    scanAnotherButton: string;
    notFoundTitle: string;
    notFoundBody: string;
    disabledBody: string;
    expiredBody: string;
    rateLimitedTitle: string;
    rateLimitedBody: string;
    disclaimer: string;
  };
  pages: {
    doctor: {
      title: string;
      description: string;
      searchPlaceholder: string;
      searchAction: string;
      scanAction: string;
      emptyTitle: string;
      emptyBody: string;
      errorTitle: string;
      errorBody: string;
    };
    nurse: {
      title: string;
      description: string;
      waitingPreview: string;
      emptyTitle: string;
      emptyBody: string;
      actionLabel: string;
    };
    admin: {
      title: string;
      description: string;
      emptyTitle: string;
      emptyBody: string;
      actionLabel: string;
    };
    scan: {
      title: string;
      description: string;
      emptyTitle: string;
      emptyBody: string;
      actionLabel: string;
    };
    notFound: {
      title: string;
      body: string;
      actionLabel: string;
    };
    hospitalRegister: {
      title: string;
      subtitle: string;
      body: string;
      primaryCta: string;
      secondaryCta: string;
      signInPrompt: string;
      pendingBanner: string;
      approvedTitle: string;
      approvedBody: string;
      openAdminCta: string;
      rejectedTitle: string;
      rejectedReasonLabel: string;
      reapplyHint: string;
      step1Title: string;
      step2Title: string;
      step3Title: string;
      hospitalChoiceLabel: string;
      hospitalChoicePlaceholder: string;
      notListedOption: string;
      newHospitalNameLabel: string;
      newHospitalNamePlaceholder: string;
      cityLabel: string;
      cityPlaceholder: string;
      registrationNoLabel: string;
      registrationNoPlaceholder: string;
      contactPersonLabel: string;
      contactPersonPlaceholder: string;
      contactPhoneLabel: string;
      contactPhonePlaceholder: string;
      contactEmailLabel: string;
      contactEmailPlaceholder: string;
      documentLabel: string;
      documentHint: string;
      documentSelected: string;
      submitButton: string;
      submittingButton: string;
      errors: {
        chooseHospital: string;
        newHospitalRequired: string;
        cityRequired: string;
        regNoRequired: string;
        contactPersonRequired: string;
        contactPhoneRequired: string;
        contactEmailRequired: string;
        documentRequired: string;
        submitFailed: string;
      };
    };
    privacy: {
      title: string;
      subtitle: string;
      points: [string, string, string];
      actionLabel: string;
    };
    publicHelp: {
      title: string;
      subtitle: string;
      points: [string, string, string];
      primaryCta: string;
      secondaryCta: string;
    };
    medicines: {
      title: string;
      subtitle: string;
      noCardTitle: string;
      noCardBody: string;
      createCardAction: string;
      viewRecordsAction: string;
    };
    doctorPatients: {
      title: string;
      body: string;
      primaryCta: string;
      secondaryCta: string;
    };
    doctorPrescribe: {
      title: string;
      body: string;
      primaryCta: string;
      secondaryCta: string;
    };
    doctorHospitals: {
      title: string;
      body: string;
      primaryCta: string;
      secondaryCta: string;
    };
    nurseIntake: {
      title: string;
      body: string;
      primaryCta: string;
      secondaryCta: string;
    };
    adminDoctorRequests: {
      title: string;
      body: string;
      primaryCta: string;
    };
    adminOurDoctors: {
      title: string;
      body: string;
      primaryCta: string;
    };
    adminNurses: {
      title: string;
      body: string;
      primaryCta: string;
    };
    adminHospital: {
      title: string;
      body: string;
      primaryCta: string;
    };
    superAdminHospitals: {
      title: string;
      subtitle: string;
      body: string;
      primaryCta: string;
      pendingTitle: string;
      pendingEmpty: string;
      reviewedTitle: string;
      reviewedEmpty: string;
      listedHospitalBadge: string;
      newHospitalBadge: string;
      regNoLabel: string;
      cityLabel: string;
      contactPersonLabel: string;
      contactPhoneLabel: string;
      contactEmailLabel: string;
      viewDocumentButton: string;
      approveButton: string;
      rejectButton: string;
      confirmRejectButton: string;
      rejectReasonLabel: string;
      rejectReasonPlaceholder: string;
      rejectReasonRequired: string;
      statusPending: string;
      statusApproved: string;
      statusRejected: string;
      approvedToast: string;
      rejectedToast: string;
      confirmRejectTitle: string;
      confirmRejectBody: string;
    };
    hospitalPortal: {
      notAdminTitle: string;
      notAdminBody: string;
      noHospitalTitle: string;
      noHospitalBody: string;
      dashboardTitle: string;
      dashboardSubtitle: string;
      waitingDoctorsStat: string;
      waitingNursesStat: string;
      doctorsHereStat: string;
      openRequestsButton: string;
      openDoctorsButton: string;
      openNursesButton: string;
      openDetailsButton: string;
      requestsTitle: string;
      requestsSubtitle: string;
      requestsEmptyTitle: string;
      requestsEmptyBody: string;
      specialtyLabel: string;
      regNoLabel: string;
      messageLabel: string;
      approveButton: string;
      rejectButton: string;
      confirmRejectButton: string;
      rejectReasonLabel: string;
      rejectReasonPlaceholder: string;
      rejectReasonRequired: string;
      confirmRejectTitle: string;
      confirmRejectDoctorBody: string;
      doctorApprovedToast: string;
      doctorRejectedToast: string;
      doctorsTitle: string;
      doctorsSubtitle: string;
      doctorsEmptyTitle: string;
      doctorsEmptyBody: string;
      removeButton: string;
      removeReasonLabel: string;
      removeReasonPlaceholder: string;
      removeReasonRequired: string;
      confirmRemoveTitle: string;
      confirmRemoveDoctorBody: string;
      doctorRemovedToast: string;
      nursesTitle: string;
      nursesSubtitle: string;
      pendingNursesHeading: string;
      pendingNursesEmpty: string;
      activeNursesHeading: string;
      activeNursesEmpty: string;
      viewIdButton: string;
      viewCertButton: string;
      confirmRejectNurseBody: string;
      confirmRemoveNurseBody: string;
      nurseApprovedToast: string;
      nurseRejectedToast: string;
      nurseRemovedToast: string;
      detailsTitle: string;
      detailsSubtitle: string;
      nameLabel: string;
      areaLabel: string;
      phoneLabel: string;
      addressLabel: string;
      cityLabel: string;
      regNoReadonlyLabel: string;
      saveDetailsButton: string;
      savingDetailsButton: string;
      detailsSavedToast: string;
      nameRequired: string;
      backToDashboard: string;
    };
    doctorHospitalsPage: {
      title: string;
      subtitle: string;
      notDoctorTitle: string;
      notDoctorBody: string;
      pendingVerificationTitle: string;
      pendingVerificationBody: string;
      joinAnotherButton: string;
      chooseHospitalLabel: string;
      messageLabel: string;
      messagePlaceholder: string;
      submitRequestButton: string;
      submittingRequestButton: string;
      cancelFormButton: string;
      requestSentToast: string;
      emptyTitle: string;
      emptyBody: string;
      statusWaiting: string;
      statusApproved: string;
      statusNotApproved: string;
      statusRemoved: string;
      reasonLabel: string;
      leaveButton: string;
      confirmLeaveTitle: string;
      confirmLeaveBody: string;
      leftHospitalToast: string;
      chooseHospitalError: string;
    };
  };
}

export const translations: Record<Language, TranslationDictionary> = {
  en: {
    brand: {
      name: "UniCase",
      tagline: "Your health story, safely in your hands.",
    },
    languageSwitch: {
      label: "Choose language",
      english: "English",
      tamil: "தமிழ்",
    },
    accessibility: {
      toolbarLabel: "Reading comfort and display settings",
      textSizeLabel: "Text size",
      decreaseText: "Smaller text",
      normalText: "Normal text",
      increaseText: "Larger text",
    },
    dobSelect: {
      dayLabel: "Day",
      dayPlaceholder: "Day",
      monthLabel: "Month",
      monthPlaceholder: "Month",
      yearLabel: "Year",
      yearPlaceholder: "Year",
      months: [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
      ],
    },
    confirmDialog: {
      title: "Are you sure?",
      cancelButton: "No, keep it",
      confirmButton: "Yes, continue",
      stopSharingBody:
        "This doctor or clinic will immediately lose access to your Health Card and records.",
      disableHelperBody:
        "Your emergency helper will no longer be able to approve requests for you.",
      disableRxBody:
        "Pharmacies scanning this prescription code will see that it has been disabled.",
      rejectApplicationBody:
        "This staff application will be rejected with the reason you entered.",
      suspendDoctorBody:
        "This doctor will no longer be able to open patient charts until re-verified.",
      removeRowBody: "This medicine row will be removed from the prescription.",
    },
    nav: {
      home: "Home",
      patient: "Patient",
      doctors: "Doctors",
      nurse: "Nurse",
      hospital: "Hospital",
      forPatients: "For Patients",
      forDoctors: "For Doctors",
      signIn: "Sign in",
      signOut: "Sign out",
      register: "Get my Health Card",
      myHealthCard: "My Health Card",
      myRecords: "My Records",
      share: "Share",
      medicines: "Medicines",
      help: "Help",
      privacy: "Privacy",
      scanPrescription: "Scan prescription",
      findPatient: "Find patient",
      searchPatient: "Find patient",
      scanQr: "Scan QR",
      myPatients: "Shared With Me",
      doctorMyPatients: "My patients",
      prescribe: "Prescribe",
      transfers: "Transfers",
      myHospitals: "My hospitals",
      patients: "Patients",
      intake: "Intake",
      dashboard: "Dashboard",
      doctorRequests: "Doctor requests",
      ourDoctors: "Our doctors",
      nurses: "Nurses",
      hospitalDetails: "Hospital details",
      doctorChecks: "Doctor checks",
      hospitalApplications: "Hospital applications",
      notifications: "Notifications",
      checkIn: "Check-In",
      waitingList: "Waiting",
      staff: "Care Team",
      clinic: "Clinic",
      openMenu: "Open menu",
      closeMenu: "Close menu",
      alerts: "Alerts",
      menuShort: "Menu",
      closeShort: "Close",
      accountLabel: "Account",
      signedInAs: "Signed in as",
    },
    common: {
      backToHome: "Back to Home",
      back: "Back",
      next: "Continue",
      save: "Save Changes",
      cancel: "Cancel",
      close: "Close",
      loading: "Loading your details...",
      stepOf: "Step {current} of {total}",
      yesAllow: "Yes, allow",
      noDontAllow: "No, don't allow",
      tryAgain: "Try again",
      needHelp: "Go to Home",
      waitingStatusLabel: "Waiting",
      allergyWarningLabel: "Allergy warning",
      comingNextPhase: "This screen is ready for the next phase.",
      dbNotConnectedTitle: "The database is not connected yet.",
      dbNotConnectedBody:
        "You can still explore the screens and layout. Once your Supabase environment settings are added, sign-up, sign-in, My Health Card, and My Records will connect right here.",
      signInToContinueTitle: "Please sign in to open My Records",
      signInToContinueBody:
        "Your Health Card and records are private to you. Sign in or create a free account to continue.",
      optional: "Optional",
      remove: "Remove",
    },
    landing: {
      heroTitle: "All your health records, in one safe place.",
      heroSubtitle:
        "Your doctor always makes the medical decisions. Nothing is shared until you say yes.",
      heroGenerationalNote:
        "Easy to read for elders, and fast and organized for younger families and clinics.",
      heroPrimaryCta: "Get my Health Card",
      heroSecondaryCta: "Sign in",
      openWorkspaceCta: "Open My Workspace",
      heroImageAlt:
        "An older patient smiling and showing a green Health Card to a friendly doctor in a bright clinic",
      highlightsTitle: "Everything you need, clearly organized",
      healthCardHighlight: {
        title: "Your Health Card",
        description:
          "A personal Health Card with your own QR code and ID number. Show it on your phone or keep a printed copy in your wallet.",
        points: [
          "Works on any smartphone or on printed paper at the clinic desk",
          "Helps reception and nurses find your card without long forms",
          "Parents and family members can manage cards for elders or children",
        ],
        imageAlt:
          "A green QR Health Card resting beside a smartphone and printed paper card on a sunlit desk",
      },
      recordsHighlight: {
        title: "Your Records",
        description:
          "Keep lab reports, scan summaries, allergies, vitals, and medicines together in one calm timeline so nothing gets misplaced.",
        points: [
          "Save prescriptions, blood tests, and X-rays sorted by visit date",
          "Read current medicines in plain words: what to take, when, and why",
          "Track blood pressure, blood sugar, and weight across hospital visits",
        ],
        imageAlt:
          "Organized medical folders, a lab report, a prescription sheet, and a timeline tablet on a bright table",
      },
      rolesSectionTitle: "Choose how you use UniCase",
      roleCards: {
        patientTitle: "I'm a Patient or Family member",
        patientDesc:
          "Keep your Health Card, past reports, and prescriptions safe on your phone or paper.",
        patientCta: "Continue as Patient",
        doctorTitle: "I'm a Doctor",
        doctorDesc:
          "View records a patient chooses to share and write clear digital prescriptions.",
        doctorCta: "Continue as Doctor",
        nurseTitle: "I'm a Nurse",
        nurseDesc:
          "Help patients check in calmly and record vitals when they grant access.",
        nurseCta: "Continue as Nurse",
        hospitalTitle: "I'm a Hospital",
        hospitalDesc:
          "Connect your doctors and nurses in one organized clinic workspace.",
        hospitalCta: "Continue as Hospital",
      },
      howItWorksTitle: "How it works",
      howItWorksSubtitle:
        "Three simple steps designed for older adults, younger family helpers, and care teams.",
      howItWorksSteps: {
        step1Number: "1",
        step1Title: "Get your Health Card",
        step1Description:
          "Create your personal card in a few calm steps, on your own or with a family member helping.",
        step1Points: [
          "Add your name, date of birth, and basic blood group",
          "Pick your usual hospital and doctor, or skip for later",
          "Use your QR Health Card right away on screen or paper",
        ],
        step1ImageAlt:
          "A younger family member sitting warmly with an older parent looking at a green Health Card together",
        step2Number: "2",
        step2Title: "Add your reports",
        step2Description:
          "Bring your paper folders and prescriptions together once so you do not have to carry heavy files.",
        step2Points: [
          "Upload PDFs or take a clear photo of paper lab reports",
          "Note allergies and ongoing medicines so doctors see them first",
          "Check extracted text side-by-side before saving scanned reports",
        ],
        step2ImageAlt:
          "Hands holding a smartphone over a paper lab report to save it into a neat digital folder",
        step3Number: "3",
        step3Title: "You choose who can see them",
        step3Description:
          "Your records stay private until you tap Allow for a doctor, nurse, or clinic visit.",
        step3Points: [
          "Review every access request clearly before approving",
          "Choose which report categories and how many days to share",
          "Stop sharing anytime and see every access in your history log",
        ],
        step3ImageAlt:
          "A patient and doctor seated across a table with a green consent shield between them",
      },
      footerDemoNotice: "Demo only. Do not enter real patient information.",
    },
    entryPages: {
      patients: {
        eyebrow: "Patient & Family Portal",
        title: "For Patients and Family members",
        subtitle: "Your Health Card and medical reports stay safely in your hands.",
        note: "Simple to read for elders, and fast for parents caring for children or relatives.",
        bullets: [
          "Get a personal Health Card with a QR code you can show on your phone or print.",
          "Store test reports, scan summaries, allergies, and prescriptions in one calm place.",
          "You choose which doctor or clinic can see your records, and you can stop sharing anytime.",
        ],
        featuresTitle: "Built around your privacy and comfort",
        features: [
          {
            title: "Personal QR Health Card",
            description:
              "Carry one easy-to-scan card on your phone or as a printed copy for every hospital visit.",
          },
          {
            title: "Reports & Medicines Together",
            description:
              "Keep prescriptions, blood tests, allergies, and vitals organized in a clear timeline.",
          },
          {
            title: "You Control Sharing",
            description:
              "Approve who can view your records and stop sharing whenever you wish with one tap.",
          },
        ],
        howItWorksTitle: "How it works for patients",
        howItWorksSubtitle: "Three calm steps to set up your UniCase Health Card.",
        steps: [
          {
            number: "1",
            title: "Create your Health Card",
            description: "Sign up with your name, mobile number, and date of birth to receive your card.",
          },
          {
            number: "2",
            title: "Add past reports & allergies",
            description: "Upload photos or PDFs of prescriptions, scans, and lab results whenever you are ready.",
          },
          {
            number: "3",
            title: "Share only when you approve",
            description: "Show your QR code at the clinic and approve access for the time period you choose.",
          },
        ],
        readyTitle: "Ready to create your Health Card?",
        readyBody: "Start fresh or sign in to open the cards saved under your account.",
        primaryCta: "Get my Health Card",
        secondaryCta: "Sign in",
      },
      doctors: {
        eyebrow: "Verified Clinician Portal",
        title: "For Doctors",
        subtitle: "Clear patient records with patient permission and verified access.",
        note: "Protected by credential verification and two-factor sign-in (MFA) before patient charts open.",
        bullets: [
          "Find patients who shared their Health Card or scan their QR code in seconds.",
          "Review allergies, vitals, and past reports before making every medical decision.",
          "Create clear prescriptions with a pharmacy barcode that patients can easily read.",
        ],
        featuresTitle: "Designed for focused, permission-first care",
        features: [
          {
            title: "Fast QR & Card Lookup",
            description:
              "Find a patient card safely and request time-limited access only when the patient approves.",
          },
          {
            title: "Allergies & History Upfront",
            description:
              "See allergies, vitals, past reports, and current medicines clearly before deciding treatment.",
          },
          {
            title: "Clear Digital Prescriptions",
            description:
              "Issue readable prescriptions with a pharmacy barcode patients and families can keep.",
          },
        ],
        howItWorksTitle: "How doctor verification works",
        howItWorksSubtitle: "We verify every clinician once to protect patient trust.",
        steps: [
          {
            number: "1",
            title: "Apply as Doctor",
            description: "Create your clinician login on the Doctor Application page and pick your hospital.",
          },
          {
            number: "2",
            title: "Upload ID & certificate",
            description: "Submit your medical council registration number, ID proof, and practice certificate.",
          },
          {
            number: "3",
            title: "Verify & turn on MFA",
            description: "Once reviewed and approved, complete two-factor sign-in to open your doctor workspace.",
          },
        ],
        readyTitle: "Already verified as a doctor?",
        readyBody: "Sign in to check your verification status or open patients who shared access with you.",
        primaryCta: "Sign in",
        secondaryCta: "Apply as Doctor",
      },
      nurses: {
        eyebrow: "Care Team Intake Portal",
        title: "For Nurses",
        subtitle: "Calm check-ins and vitals recording with limited, hospital-verified scope.",
        note: "Nurses receive intake and vitals access only after hospital verification and two-factor sign-in.",
        bullets: [
          "See patients who checked in and granted permission for today's visit.",
          "Record vitals like blood pressure, temperature, and weight clearly.",
          "Keep patient allergies and waiting status easy for doctors to spot.",
        ],
        featuresTitle: "Focused tools for calm clinic intake",
        features: [
          {
            title: "Permission-Based Queue",
            description:
              "View only patients who checked in and approved limited intake access for their visit.",
          },
          {
            title: "Simple Vitals Recording",
            description:
              "Log blood pressure, pulse, temperature, height, and weight cleanly before the doctor sees the patient.",
          },
          {
            title: "Visible Allergy Flags",
            description:
              "Highlight allergy alerts and visit readiness notes so doctors can act safely without hunting.",
          },
        ],
        howItWorksTitle: "How nurse onboarding works",
        howItWorksSubtitle: "Limited scope keeps clinic workflows fast and safe.",
        steps: [
          {
            number: "1",
            title: "Apply as Nurse",
            description: "Create your nurse login on the Nurse Application page and select your hospital.",
          },
          {
            number: "2",
            title: "Submit credentials",
            description: "Share your registration number along with your hospital ID and nursing certificate.",
          },
          {
            number: "3",
            title: "Approval & MFA sign-in",
            description: "After verification, complete two-factor sign-in to open intake and vitals tools.",
          },
        ],
        readyTitle: "Part of an approved care team?",
        readyBody: "Sign in with your nurse account or start a new nurse verification application.",
        primaryCta: "Sign in",
        secondaryCta: "Apply as Nurse",
      },
      hospitals: {
        eyebrow: "Hospital Admin Portal",
        title: "For Hospitals and Clinics",
        subtitle: "One simple workspace to manage your verified medical roster and hospital details.",
        note: "Hospital admin access requires document verification and two-factor sign-in (MFA).",
        bullets: [
          "Review and approve doctors and nurses joining your hospital.",
          "Keep your hospital details and care team list up to date.",
          "Every record access stays logged and requires patient approval.",
        ],
        featuresTitle: "Clear oversight for your entire care team",
        features: [
          {
            title: "Doctor Roster Verification",
            description:
              "Review incoming doctor requests and decide who appears actively under your hospital.",
          },
          {
            title: "Nurse Team Management",
            description:
              "Verify hospital nurses and keep active intake staff accurate at all times.",
          },
          {
            title: "Consent-First Audit Trail",
            description:
              "Keep hospital profile details current while every patient record access remains permission-gated.",
          },
        ],
        howItWorksTitle: "How hospital registration works",
        howItWorksSubtitle: "Bring your clinic or hospital onto UniCase in three steps.",
        steps: [
          {
            number: "1",
            title: "Register Hospital",
            description: "Create a hospital representative login on the Hospital Registration page.",
          },
          {
            number: "2",
            title: "Upload official documents",
            description: "Select your listed hospital or add a new one with registration details and proof.",
          },
          {
            number: "3",
            title: "Manage your roster",
            description: "After verification and MFA setup, review doctor and nurse requests from one dashboard.",
          },
        ],
        readyTitle: "Managing a registered hospital?",
        readyBody: "Sign in to review pending staff requests or register a new hospital with UniCase.",
        primaryCta: "Sign in",
        secondaryCta: "Register Hospital",
      },
    },
    directoryPicker: {
      searchLabel: "Search hospital, area, or doctor",
      searchPlaceholder: "Type hospital name, area, doctor, or specialty",
      clearSearch: "Clear search",
      coimbatoreHeading: "Hospitals in & around Coimbatore",
      allCitiesHeading: "All active hospitals",
      showOtherCities: "Show other cities",
      showCoimbatoreOnly: "Show Coimbatore & nearby",
      doctorsAtHospitalTitle: "Doctors at this hospital",
      noHospitalsFound: "No matching active hospitals found. Try clearing the search or checking other cities.",
      noDoctorsAtHospital: "No verified doctors are listed for this hospital yet.",
      loadingDirectory: "Loading hospitals and doctors...",
      skipForNow: "Skip for now",
      selectedBadge: "Selected",
      changeHospital: "Choose another hospital",
      demoTestingNote: "Hospitals and doctors shown here are demo data for testing.",
      demoDirectoryOnlyBadge: "Demo listing (needs active doctor account for live sharing)",
    },
    register: {
      title: "Get My Health Card",
      subtitle: "Answer a few short questions to create your personal card.",
      step1Title: "Create your account",
      step1Help: "Tell us who is registering and how you would like to sign in.",
      whoIsThisFor: "Who are you creating this account for?",
      rolePatientLabel: "For myself (Patient)",
      rolePatientDesc: "I am managing my own Health Card and records.",
      roleGuardianLabel: "For a family member (Attender)",
      roleGuardianDesc: "I am helping a parent, child, or relative.",
      emailLabel: "Email address",
      emailPlaceholder: "you@example.com",
      passwordLabel: "Choose a password",
      passwordPlaceholder: "At least 8 characters",
      passwordHint: "Use at least 8 letters or numbers you can remember.",
      yourNameLabel: "Your full name",
      yourNamePlaceholder: "Enter your full name",
      phoneLabel: "Mobile number",
      phonePlaceholder: "10-digit mobile number (starts with 6–9)",
      phoneHint: "Required. We save it as +91 followed by your 10 digits.",
      patientPhoneLabel: "Patient's mobile number",
      patientPhoneHint: "Required for adult Health Cards (10 digits starting with 6–9).",
      dependentNoPhoneNote:
        "Babies and dependents under 18 do not need their own mobile number.",
      birthTimeLabel: "Birth time",
      birthTimeHint: "Optional — helps tell twins or babies apart under the same guardian.",
      createAccountButton: "Create account & continue",
      creatingAccount: "Creating your account...",
      confirmEmailTitle: "Check your email to finish",
      confirmEmailBody:
        "We sent a confirmation link to your email address. Once you tap that link, sign in to create your Health Card.",
      goToSignIn: "Go to Sign In",
      step2Title: "About the patient",
      step2Help: "These details appear on the Health Card so clinics can identify you safely.",
      patientNameLabel: "Patient's full name",
      patientNamePlaceholder: "Full name as shown on clinic records",
      dobLabel: "Date of birth",
      genderLabel: "Gender",
      genderOptions: {
        female: "Female",
        male: "Male",
        other: "Other",
        preferNotToSay: "Prefer not to say",
      },
      isMinorLabel: "This Health Card is for a baby or child under 18",
      step3Title: "Health Card basics",
      step3Help: "Add anything you know now. You can update these anytime later.",
      bloodGroupLabel: "Blood group",
      bloodGroupUnsure: "Not sure yet",
      heightLabel: "Height (cm)",
      heightPlaceholder: "e.g. 165",
      weightLabel: "Weight (kg)",
      weightPlaceholder: "e.g. 62",
      addressLabel: "Home address",
      addressPlaceholder: "House / street, area, city",
      step4Title: "Usual hospital and doctor",
      step4Help: "Optional — pick a clinic or doctor you normally visit, or skip for now.",
      primaryHospitalLabel: "Usual hospital or clinic",
      primaryHospitalNone: "I do not have one selected yet",
      primaryDoctorLabel: "Usual doctor",
      primaryDoctorNone: "I do not have one selected yet",
      submitCardButton: "Create My Health Card",
      creatingCard: "Issuing your Health Card...",
      alreadyHaveAccount: "Already have a Health Card? Sign in",
      errors: {
        fixBeforeContinuing: "Please check the details below before continuing",
        invalidEmail: "Please enter a valid email address.",
        invalidPhone: "Please enter a 10-digit mobile number.",
        phoneExists: "This phone number is already used by another account.",
        duplicateAdult:
          "An adult Health Card with this name, date of birth, and phone number already exists.",
        duplicateDependent:
          "A child or baby Health Card with this name and birth date is already added under your account.",
        passwordTooShort: "Please choose a password with at least 8 characters.",
        nameRequired: "Please enter the full name.",
        dobRequired: "Please enter the date of birth.",
        dobFuture: "Date of birth cannot be in the future.",
        invalidMeasurements: "Please enter realistic height and weight numbers.",
        accountExists: "This email already has an account. Try signing in.",
        genericSignup:
          "We could not create your account right now. Please check your details and try again.",
        genericCreateCard:
          "We could not save your Health Card right now. Please try again in a moment.",
      },
    },
    login: {
      title: "Sign In to UniCase",
      subtitle: "Sign in with your email and password to open your UniCase workspace.",
      emailLabel: "Email address",
      emailPlaceholder: "you@example.com",
      passwordLabel: "Password",
      passwordPlaceholder: "Enter your password",
      submitButton: "Sign In",
      signingIn: "Signing you in...",
      noAccountYet: "New to UniCase?",
      createCardLink: "Create an account",
      errors: {
        missingFields: "Please enter both your email address and password.",
        invalidCredentials:
          "That email or password did not match. Please check and try again.",
        emailNotConfirmed:
          "Please confirm your email using the link we sent before signing in.",
        rateLimited:
          "Too many sign-in attempts in a short time. Please wait a couple of minutes and try again safely.",
        profileLoadFailed:
          "We signed you in, but could not load your account role right now. Please try again or sign out.",
        generic:
          "We could not sign you in right now. Please try again in a moment.",
      },
      roleHints: {
        patient: "Signing in as a patient or family guardian? We will open your Health Card after sign-in.",
        doctor: "Signing in as a doctor? We will check your account status and open the doctor workspace.",
        nurse: "Signing in as a nurse? We will verify your access and open the nurse workspace.",
        hospital: "Signing in for a hospital account? We will open the admin workspace for your role.",
      },
    },
    authGates: {
      doctorApply: {
        eyebrow: "Doctor Onboarding",
        title: "Doctor Account Application",
        body: "Sign in or create a doctor login to submit your medical registration, ID proof, and certificate for verification. Our team reviews credentials before doctor access opens.",
        secondaryCta: "Apply as Doctor",
        stepsTitle: "What happens next",
        steps: [
          {
            number: "1",
            title: "Sign in or create login",
            description: "Use your work email and Indian mobile number to begin your application.",
          },
          {
            number: "2",
            title: "Upload credentials & ID",
            description: "Add your council registration number, hospital, ID proof, and certificate.",
          },
          {
            number: "3",
            title: "Pending verification",
            description: "Your status stays pending until reviewed, then two-factor sign-in unlocks access.",
          },
        ],
        backToGate: "Back",
        signupTitle: "Create your doctor application login",
        signupSubtitle: "This creates a login strictly for your doctor verification application.",
        signupButton: "Create login & continue",
        creatingAccount: "Creating your login...",
        emailConfirmTitle: "Check your email to continue",
        emailConfirmBody:
          "We sent a confirmation link to your email address. After confirming, sign in to upload your doctor ID and credentials.",
        goToSignIn: "Go to Doctor Sign In",
      },
      nurseApply: {
        eyebrow: "Nurse Onboarding",
        title: "Nurse Account Application",
        body: "Sign in or create a nurse login to submit your hospital affiliation and credentials for verification. Verified nurses receive limited intake and vitals access only.",
        secondaryCta: "Apply as Nurse",
        stepsTitle: "What happens next",
        steps: [
          {
            number: "1",
            title: "Sign in or create login",
            description: "Use your email and Indian mobile number to start your nurse application.",
          },
          {
            number: "2",
            title: "Submit hospital & ID proof",
            description: "Select your hospital and upload your nursing ID and certificate.",
          },
          {
            number: "3",
            title: "Limited scope after approval",
            description: "Once verified and MFA is complete, you can handle intake and vitals only.",
          },
        ],
        backToGate: "Back",
        signupTitle: "Create your nurse application login",
        signupSubtitle: "This creates a login strictly for your nurse verification application.",
        signupButton: "Create login & continue",
        creatingAccount: "Creating your login...",
        emailConfirmTitle: "Check your email to continue",
        emailConfirmBody:
          "We sent a confirmation link to your email address. After confirming, sign in to upload your nursing credentials.",
        goToSignIn: "Go to Nurse Sign In",
      },
      hospitalRegister: {
        eyebrow: "Hospital Onboarding",
        title: "Hospital Registration",
        body: "Sign in or create a hospital login to register your hospital, upload official verification documents, and manage your verified doctor and nurse roster.",
        secondaryCta: "Register Hospital",
        stepsTitle: "What happens next",
        steps: [
          {
            number: "1",
            title: "Sign in or create login",
            description: "Start with an authorized hospital representative email and mobile number.",
          },
          {
            number: "2",
            title: "Hospital details & proof",
            description: "Choose a listed hospital or add your hospital details and upload registration proof.",
          },
          {
            number: "3",
            title: "Doctor roster setup",
            description: "After approval and MFA setup, manage doctors, nurses, and hospital details.",
          },
        ],
        backToGate: "Back",
        signupTitle: "Create your hospital admin login",
        signupSubtitle: "This creates a login strictly for submitting your hospital registration.",
        signupButton: "Create login & continue",
        creatingAccount: "Creating your login...",
        emailConfirmTitle: "Check your email to continue",
        emailConfirmBody:
          "We sent a confirmation link to your email address. After confirming, sign in to complete your hospital registration.",
        goToSignIn: "Go to Hospital Sign In",
      },
    },
    healthCard: {
      pageTitle: "My Health Card",
      pageSubtitle: "Show this card at the clinic or print a copy to carry with you.",
      cardHeading: "UniCase Health Card",
      cardNumberLabel: "Health Card Number",
      dobLabel: "Date of birth",
      bloodGroupLabel: "Blood group",
      genderLabel: "Gender",
      clinicLabel: "Usual clinic",
      doctorLabel: "Usual doctor",
      minorLabel: "Child under 18",
      notSet: "Not added yet",
      qrCaption: "Show this QR code when sharing with your doctor",
      printCard: "Print Health Card",
      copyNumber: "Copy Card Number",
      copiedNumber: "Card number copied",
      updateDetails: "Update Details",
      addAnotherCard: "Add Family Card",
      selectCardLabel: "Viewing card for",
      noCardTitle: "You do not have a Health Card yet",
      noCardBody:
        "Answer a few short questions to receive your official Health Card number and QR code.",
      createCardAction: "Create My Health Card",
      editTitle: "Update Health Card details",
      editSuccess: "Your Health Card details were updated.",
      recordsTabTitle: "My Records",
      recordsTabBody:
        "Keep your prescriptions, test reports, family health history, and daily vitals organized in one place.",
      shareTabTitle: "Share with my doctor",
      shareTabBody:
        "Doctor access requests and your \"Yes, allow\" / \"No, don't allow\" controls will connect here in the next phase.",
      helpTabTitle: "Help & Privacy",
      helpTabBody: "Simple answers about how UniCase protects your health story.",
      helpHowCardWorksTitle: "How My Health Card works",
      helpHowCardWorksBody:
        "Your Health Card number is created safely by the server and never changes. You can print this page or show the QR code on your phone.",
      helpConsentTitle: "You decide who sees your records",
      helpConsentBody:
        "Doctors and clinics cannot open your records unless you choose \"Yes, allow\". UniCase only organizes your information; your doctor makes all medical decisions.",
      goToMyCard: "View My Health Card",
      primaryDoctorSectionTitle: "Usual hospital and doctor",
      primaryDoctorChangeNote:
        "If you change or remove your usual doctor, you are removed from their patient list right away. If you already allowed them to see your records, that sharing stays active until you tap \"Stop sharing\" in Share.",
      primaryDoctorManageShareLink: "Go to Share settings",
      removeDoctorButton: "Remove usual doctor",
    },
    records: {
      pageTitle: "My Records",
      pageSubtitle: "Your prescriptions, lab reports, and scans — saved privately for you.",
      addReportButton: "Add a report",
      familyHistoryButton: "Family history",
      vitalsButton: "Vitals",
      searchPlaceholder: "Search by report title, doctor, or notes",
      filterTypeLabel: "Type",
      filterAllTypes: "All types",
      filterDateLabel: "Date",
      filterHospitalLabel: "Hospital",
      filterAllHospitals: "All hospitals",
      clearFilters: "Clear filters",
      addedByYou: "Added by You",
      addedByDoctor: "Added by Dr. {name}",
      addedByFamily: "Added by Family Attender",
      addedByClinic: "Added by Care Team",
      viewFile: "Open",
      zoomIn: "Zoom in",
      zoomOut: "Zoom out",
      zoomReset: "Reset",
      downloadFile: "Download file",
      openInNewTab: "Open full view",
      signedUrlNote: "Private link expires automatically in {seconds}s",
      signedUrlExpired: "Your private preview link timed out to protect your privacy.",
      refreshLink: "Refresh link",
      loadingFile: "Opening private preview...",
      fileLoadError:
        "We could not open this file right now. Please tap Refresh link or try again.",
      noRecordsTitle: "No reports added yet",
      noRecordsBody:
        "Adding a report feels just like adding a photo. Tap \"Add a report\" to save your first prescription, lab test, or scan.",
      noFilterMatchTitle: "No matching reports found",
      noFilterMatchBody:
        "Try clearing a filter or searching with another word.",
      categories: {
        prescription: "Prescription",
        lab_report: "Lab report",
        scan_xray: "X-ray / Scan",
        discharge_summary: "Discharge",
        vaccination: "Vaccine",
        surgery_record: "Surgery",
        allergy_record: "Allergy note",
        insurance: "Insurance",
        other: "Other",
      },
      upload: {
        title: "Add a report",
        subtitle: "Just like adding a photo — pick the type, add your file, and save.",
        step1Title: "What kind of report is this?",
        step1Help: "Pick the tile that fits best.",
        step2Title: "Take a photo or choose files",
        step2Help: "You can select one or several photos, PDFs, or scans at once.",
        takePhotoButton: "Take a photo",
        chooseFilesButton: "Choose files",
        dropHereText: "Or drag and drop files here on your computer",
        supportedFormatsHint:
          "Supports JPG, PNG, HEIC, PDF, DOC/DOCX, DICOM (.dcm), and audio notes up to 50 MB each.",
        selectedFilesTitle: "Files ready to save",
        step3Title: "Give your report a name and date",
        step3Help: "A simple title helps you find this report quickly later.",
        reportTitleLabel: "Report title",
        reportTitlePlaceholder: "e.g. Blood sugar check or Fever prescription",
        reportDateLabel: "Report date",
        moreDetailsToggle: "More details (hospital, doctor, notes)",
        hospitalLabel: "Hospital or clinic",
        hospitalNone: "Not listed / skip",
        doctorLabel: "Doctor's name",
        doctorPlaceholder: "e.g. Dr. Priya Nair",
        tagsLabel: "Labels (comma separated)",
        tagsPlaceholder: "e.g. blood test, checkup",
        notesLabel: "Notes for yourself",
        notesPlaceholder: "Anything you want to remember about this visit",
        uploadButton: "Save report",
        uploadingLabel: "Saving...",
        progressWaiting: "Waiting",
        progressUploading: "Uploading...",
        progressDone: "Saved",
        progressError: "Could not save",
        successTitle: "Your report is saved safely",
        successBody:
          "Only you (and anyone you choose to share with) can open it.",
        viewMyRecords: "View My Records",
        addAnotherReport: "Add another report",
        errors: {
          tooLarge:
            "\"{name}\" is {size} MB, which is over the 50 MB limit. Please pick a smaller photo or split the file.",
          unsupportedType:
            "\"{name}\" is a file type we cannot open safely. Please choose JPG, PNG, HEIC, PDF, DOC/DOCX, DICOM (.dcm), or audio.",
          emptyFile: "\"{name}\" looks empty. Please pick another file.",
          noFilesSelected: "Please choose at least one photo or file first.",
          titleRequired: "Please enter a short title for this report.",
          uploadFailed:
            "We could not save \"{name}\" right now. Please check your connection and try again.",
        },
      },
    },
    familyHistory: {
      pageTitle: "Family Health History",
      pageSubtitle: "Helpful background you can share with your doctor when needed.",
      promptHeading: "Who in your family has had...?",
      quickChipsLabel: "Tap a common condition to start",
      chips: {
        diabetes: "Diabetes",
        heartDisease: "Heart disease",
        bloodPressure: "Blood pressure",
        cancer: "Cancer",
        asthma: "Asthma",
        other: "Other",
      },
      conditionLabel: "Condition",
      conditionPlaceholder: "Type condition name",
      relationLabel: "Family member",
      relations: {
        mother: "Mother",
        father: "Father",
        sister: "Sister",
        brother: "Brother",
        grandmother: "Grandmother",
        grandfather: "Grandfather",
        auntUncle: "Aunt / Uncle",
        other: "Other relative",
      },
      onsetAgeLabel: "Age when found",
      onsetAgePlaceholder: "e.g. 52",
      notesLabel: "Notes",
      notesPlaceholder: "Any details you remember",
      addButton: "Add to Family History",
      savingButton: "Saving...",
      hereditaryLabel: "Hereditary",
      hereditaryHint: "Noted more than once in your family",
      ageYears: "Found around age {age}",
      emptyTitle: "No family history added yet",
      emptyBody:
        "Tap any condition chip above to note health conditions that run in your family.",
      errorRequired: "Please choose a family member and enter the condition.",
      errorInvalidAge: "Please enter a valid age between 0 and 120.",
      errorSave: "We could not save this entry right now. Please try again.",
      backToRecords: "Back to My Records",
    },
    vitals: {
      pageTitle: "Vitals Tracker",
      pageSubtitle: "Record blood pressure, pulse, temperature, or weight anytime.",
      formTitle: "Add today's reading",
      dateLabel: "Date",
      bpSystolicLabel: "BP Top (Systolic)",
      bpDiastolicLabel: "BP Bottom (Diastolic)",
      pulseLabel: "Pulse (bpm)",
      temperatureLabel: "Temperature (°C)",
      heightLabel: "Height (cm)",
      weightLabel: "Weight (kg)",
      saveButton: "Save reading",
      savingButton: "Saving...",
      chartTitle: "Recent trend",
      chartSubtitle: "Blood pressure and pulse across your recent readings",
      chartEmpty: "Add at least one reading to see your trend chart.",
      bpLabel: "Blood Pressure",
      pulseUnit: "bpm",
      tempUnit: "°C",
      heightUnit: "cm",
      weightUnit: "kg",
      historyTitle: "Saved readings",
      emptyTitle: "No readings recorded yet",
      emptyBody:
        "Add a blood pressure, pulse, temperature, or weight reading above to keep track over time.",
      errorAtLeastOne: "Please enter at least one measurement before saving.",
      errorOutOfRange: "Please check that your numbers are within realistic medical ranges.",
      errorSave: "We could not save this reading right now. Please try again.",
      backToRecords: "Back to My Records",
    },
    share: {
      pageTitle: "Share with my doctor",
      pageSubtitle:
        "Doctors and nurses can only see My Records when you tap \"Yes, allow\".",
      pendingTitle: "Waiting for your answer",
      pendingEmpty: "No doctors are waiting for permission right now.",
      requestPrompt: "{name} from {hospital} wants to see your records.",
      clinicRequestPrompt: "{name} nurse team from {hospital} wants to see your intake card and vitals.",
      reasonLabel: "Reason",
      durationLabel: "For how long",
      durationToday: "1 day (24 hours)",
      durationWeek: "7 days",
      durationMonth: "30 days",
      durationUntilStop: "Until I stop it",
      scopeLabel: "What to share",
      scopeAll: "Everything (all records, family history & vitals)",
      scopePick: "Pick specific types",
      scopeNurseLimited: "Limited intake & vitals only (Health Card, allergies & vitals)",
      scopeSummaryAll: "Everything",
      scopeSummaryLimited: "Intake & vitals only",
      passwordLabel: "Confirm with your password",
      passwordPlaceholder: "Enter your account password",
      passwordHint: "We ask for your password so nobody else can approve sharing on your phone.",
      passwordWrong: "That password did not match. Nothing was shared.",
      activeTitle: "Currently shared with",
      activeEmptyTitle: "Your records are private to you",
      activeEmptyBody:
        "Nobody outside your family has access right now. You can share with a doctor below or when a doctor scans your Health Card.",
      stopSharing: "Stop sharing",
      sharedSince: "Shared on {date}",
      expiresOn: "Ends on {date}",
      noExpiry: "Active until you stop it",
      proactiveTitle: "Share with a doctor",
      proactiveHelp:
        "Pick a verified doctor before or during your visit so they are ready to help.",
      selectDoctorLabel: "Choose a verified doctor",
      selectDoctorPlaceholder: "Select doctor...",
      shareNowButton: "Yes, allow",
      sharingSaved: "Sharing is now turned on for this doctor.",
      sharingStopped: "Sharing stopped. This doctor can no longer open your records.",
      sharingDenied: "Request declined. Nothing was shared.",
      errorLoad: "We could not load sharing details right now.",
      errorAction: "We could not update sharing right now. Please try again.",
      extraCategories: {
        allergies: "Allergies",
        conditions: "Long-term conditions",
        medicines: "Medicines",
        surgeries: "Surgeries",
        vaccinations: "Vaccinations",
        visits: "Doctor visits",
        clinical_notes: "Clinical notes",
      },
      noNotNow: "No, not now",
      primaryDoctorYesAllow: "Yes, allow {doctor} to see my records",
      primaryDoctorConsentTitle: "Allow {doctor} to see your records?",
      primaryDoctorConsentBody:
        "Choosing {doctor} adds you to their patient list with only your name, age, and Health Card number. Your medical records stay private unless you tap \"Yes, allow\".",
      primaryDoctorNoNote:
        "Your records will stay private. We will add a waiting request labelled \"You chose {doctor} as your doctor\" so you can approve it later at Share.",
      primaryDoctorDemoNote:
        "This doctor is a directory listing without a live login yet. You can save them as your usual doctor now and share records once they have a verified account.",
      primaryDoctorPickCategoryError: "Please pick at least one record type to share.",
      primaryDoctorGrantFailedAfterCard:
        "Your Health Card was saved, but sharing could not be turned on right now. You can turn it on from Share.",
    },
    doctor: {
      title: "Doctor Workspace",
      subtitle: "Enter a patient's Health Card number or scan their QR code.",
      searchLabel: "Enter the patient's Health Card number",
      searchPlaceholder: "Enter the patient's Health Card number (UCN-XXXX-XXXX-C)",
      searchButton: "Find Health Card",
      scanQrButton: "Scan QR",
      onboardingTitle: "Apply for a Doctor Account",
      onboardingSubtitle:
        "Submit your medical registration and documents for super admin verification.",
      applyTitle: "Doctor Account Application",
      applySubtitle:
        "Upload your ID and training certificate so we can verify your medical credentials.",
      applyActionLink: "Apply as a Doctor",
      nurseApplyTitle: "Nurse Account Application",
      nurseApplySubtitle:
        "Upload your nursing ID and certificate for your hospital administrator to approve.",
      displayNameLabel: "Full name",
      displayNamePlaceholder: "Dr. Priya Nair",
      regNoLabel: "Medical registration number",
      regNoPlaceholder: "e.g. TNMC-12345",
      councilLabel: "Medical or nursing council",
      councilPlaceholder: "e.g. Tamil Nadu Medical Council",
      specialtyLabel: "Specialty",
      hospitalLabel: "Hospital or clinic",
      selectHospitalPlaceholder: "Select hospital...",
      officialEmailLabel: "Official hospital email",
      officialEmailPlaceholder: "doctor@hospital.org",
      phoneLabel: "Phone number",
      phonePlaceholder: "10-digit contact number",
      idDocLabel: "Government or hospital ID (PDF, JPG, PNG)",
      certDocLabel: "Training / registration certificate (PDF, JPG, PNG)",
      docHelpHint: "Stored in a private credentials vault readable only by you and the verifier.",
      missingDocsError: "Please select both your ID document and your credential certificate.",
      submitCredentialsButton: "Submit application",
      submittingCredentials: "Submitting application...",
      pendingTitle: "We are checking your credentials.",
      pendingBody:
        "We are checking your credentials. You'll get an email when you're approved.",
      rejectedTitle: "Application not approved",
      rejectedReasonLabel: "Reason",
      suspendedTitle: "Account paused",
      suspendedBody:
        "Your doctor access is currently paused. Please contact your administrator.",
      notDoctorTitle: "Doctor Workspace",
      notDoctorBody:
        "This workspace is only for verified doctors. Sign in with a doctor account or apply for verification.",
      sharedPatientsTitle: "Patients sharing with you",
      sharedPatientsEmptyTitle: "No shared patients yet",
      sharedPatientsEmptyBody:
        "When a patient taps \"Yes, allow\" on your request or shares their card with you, they will appear here.",
      pendingRequestsTitle: "Requests waiting for patient answer",
      pendingRequestItem: "Waiting for patient reply",
      openPatientButton: "Open shared records",
      backToList: "Back to patient list",
      myPatientsTab: "My patients",
      findByCardTab: "Find by card",
      myPatientsTitle: "My patients",
      myPatientsPrivacyNote:
        "Patients who chose you as their usual doctor appear here. Before they allow sharing, you see only their name, age, and Health Card number.",
      myPatientsEmptyTitle: "No patients yet",
      myPatientsEmptyBody:
        "No patients yet. When someone chooses you as their doctor, they will appear here.",
      myPatientsErrorLoad:
        "We could not load your patient list right now. Please make sure two-factor verification is active and try again.",
      myPatientsSearchLabel: "Filter your patients",
      myPatientsSearchPlaceholder: "Search by name or Health Card number",
      filterAll: "All",
      filterShared: "Shared",
      filterWaiting: "Waiting",
      noFilterMatches: "No patients match this search or filter.",
      clearFilterButton: "Clear filter",
      tapToRequestLabel: "Request",
      hideRequestLabel: "Close",
      colPatientName: "Name",
      colAge: "Age",
      colCardNumber: "Health Card number",
      colStatus: "Status",
      colAction: "Action",
      ageYears: "{age} yrs",
      ageUnknown: "—",
      statusWaiting: "Waiting for permission",
      statusShared: "Shared with you",
      statusSharedUntil: "Shared with you (until {date})",
      statusExpired: "Expired",
      requestSentWaiting: "Request sent — waiting",
      requestAccessTitle: "Valid Health Card found",
      cardExistsNoPiiNote:
        "For patient privacy, names and records stay hidden until the patient taps \"Yes, allow\".",
      askPermissionButton: "Ask for permission",
      requestReasonLabel: "Short reason for visit",
      requestReasonPlaceholder: "e.g. Today's outpatient consultation",
      sendRequestButton: "Send sharing request",
      requestSentMessage:
        "Request sent. Ask the patient to tap \"Yes, allow\" on their phone.",
      rateLimitedMessage:
        "Too many Health Card lookups in a short time. Please wait a few minutes before searching again.",
      noCardMatchTitle: "No matching Health Card found",
      noCardMatchBody:
        "Check every letter and digit of the Health Card number (UCN-XXXX-XXXX-C) or tap Scan QR.",
      allergySectionTitle: "Allergy warnings",
      noAllergiesNoted: "No allergy records added by the patient yet.",
      recordsSectionTitle: "Shared reports (My Records)",
      familySectionTitle: "Family health history",
      vitalsSectionTitle: "Recent vitals",
      viewReportButton: "Open report",
      clinicalNoteDisclaimer:
        "UniCase organizes shared patient records. You make all clinical decisions.",
    },
    nurse: {
      title: "Nurse Desk",
      subtitle: "Guided intake and vitals only, for patients who granted access.",
      notNurseTitle: "Nurse Desk",
      notNurseBody:
        "This desk is for verified clinic nurses approved by a hospital administrator.",
      applyActionLink: "Apply as a Nurse",
      pendingBody:
        "We are checking your credentials. You'll get an email when you're approved.",
      limitedScopeNote:
        "Nurse access is strictly limited to guided intake, allergy warnings, and vitals for patients who granted access.",
      noPrescribeRule:
        "Nurses cannot prescribe medicines, issue prescriptions, or write doctor diagnosis notes.",
      workspaceBadge: "Guided intake & vitals only · Nurses cannot prescribe",
      backToDesk: "Back to Nurse Desk",
      searchLabel: "Look up patient by Health Card number",
      searchPlaceholder: "UCN-XXXX-XXXX-C",
      searchButton: "Find card",
      requestAccessTitle: "Valid Health Card found — request intake & vitals",
      askPermissionButton: "Request intake & vitals access",
      requestSentMessage:
        "Intake & vitals request sent. Ask the patient to tap \"Yes, allow\" under Share.",
      sharedQueueTitle: "Patients who granted access",
      sharedQueueEmptyTitle: "No shared patients right now",
      sharedQueueEmptyBody:
        "Tap Scan QR or look up a Health Card number when a patient arrives so they can tap \"Yes, allow\" for intake & vitals.",
      waitingLabel: "Active intake & vitals grant",
      scanQrButton: "Scan QR",
      openPatientButton: "Open intake & vitals",
      tabs: {
        intake: "Guided Intake",
        vitals: "Vitals",
      },
      intakeSection: {
        title: "Guided Intake Check-In",
        subtitle:
          "Verify patient identity, review allergy warnings, and check intake readiness before consultation.",
        cardSummaryTitle: "Patient Health Card Details",
        allergyAlertsTitle: "Allergy Safety Warnings",
        latestVitalsTitle: "Latest Vitals Snapshot",
        noVitalsYet: "No vitals recorded yet for this patient.",
        recordVitalsNow: "Record vitals now",
        checklistTitle: "Check-In Intake Areas",
        checklistSubtitle:
          "Review allergies and capture vitals below. Doctors handle clinical diagnosis and prescribing.",
        readinessNote:
          "Structured pre-filled patient intake forms integrate directly with this nurse check-in desk.",
        checklistItems: {
          complaint: "Main complaint & reason for today's visit",
          treatments: "Past treatments & procedures",
          surgeries: "Surgeries",
          allergies: "Allergies & reactions",
          accidents: "Accidents in the past year",
          communicable: "Communicable diseases",
          medicines: "Current medicines",
        },
      },
      vitalsSection: {
        title: "Vitals Recording & Trends",
        subtitle:
          "Record blood pressure, pulse, temperature, and weight for patients who granted access.",
        historyTitle: "Recorded Vitals History",
      },
    },
    admin: {
      title: "Hospital & Verification Admin",
      subtitle: "Review credential applications, verify doctors & nurses, and manage clinic links.",
      notAdminTitle: "Admin Workspace",
      notAdminBody:
        "This workspace is for hospital administrators and super admins. Sign in with an admin account or return Home.",
      doctorQueueLink: "Doctor Verification Queue",
      pendingDoctorsTitle: "Doctors waiting for verification",
      pendingDoctorsEmpty: "No pending doctor applications right now.",
      pendingNursesTitle: "Nurses waiting for hospital approval",
      pendingNursesEmpty: "No pending nurse applications right now.",
      verifiedDoctorsTitle: "Reviewed doctors",
      viewIdDoc: "View ID (60s link)",
      viewCertificate: "View Certificate (60s link)",
      approveButton: "Approve",
      rejectButton: "Reject",
      rejectReasonLabel: "Reason for rejection (required)",
      rejectReasonPlaceholder: "Explain what credential or document needs correction",
      rejectReasonRequired: "Please enter a short reason before rejecting.",
      verifyButton: "Verify doctor",
      suspendButton: "Pause access",
      rolesSectionTitle: "Assign user role & hospital",
      rolesHelp: "Only a super admin can assign doctor, nurse, or hospital admin roles.",
      roleLabel: "Role",
      hospitalLabel: "Assigned hospital",
      noHospital: "None",
      saveRoleButton: "Save role",
      roleUpdatedMessage: "User role updated.",
      linkDoctorTitle: "Link doctor to hospital",
      selectDoctorLabel: "Doctor",
      linkHospitalButton: "Link to hospital",
      linkedMessage: "Doctor linked to hospital.",
      errorLoadDoctors:
        "We could not load doctor applications right now. Please try again in a moment.",
      errorLoadData:
        "We could not load admin details right now. Please try again in a moment.",
      errorAction:
        "We could not save that change right now. Please try again in a moment.",
    },
    scan: {
      title: "Scan Prescription or Health Card",
      subtitle:
        "Use a camera or USB barcode scanner to open a prescription (/rx/...), or sign in as care-team staff to look up a Health Card.",
      publicBadge: "Public Prescription Scanner (No login needed)",
      cameraButton: "Start camera scan",
      stopCameraButton: "Stop camera",
      cameraNotSupported:
        "Camera scanning is not available right now. Use a USB scanner or type the code below instead.",
      cameraPermissionHint:
        "Camera access was blocked or unavailable. You can scan with a USB barcode scanner or type the code below.",
      usbScannerLabel: "USB barcode scanner or manual code",
      usbScannerHint:
        "Keep this box active for a USB barcode scanner — it opens automatically when scanned or on Enter.",
      usbScannerPlaceholder: "Scan /rx/... barcode or enter UCN-XXXX-XXXX-C",
      manualLabel: "Prescription link or Health Card number",
      manualPlaceholder: "/rx/rx_... or UCN-XXXX-XXXX-C",
      findCardButton: "Open / Find",
      openingPrescription: "Opening prescription...",
      staffCardLoginRequired:
        "Health Card lookups require Doctor or Nurse sign-in. Prescription barcodes (/rx/...) open without signing in.",
      invalidCodeError:
        "We could not recognize that barcode or card number. Scan a UniCase prescription (/rx/...) or Health Card (UCN-XXXX-XXXX-C).",
      notFoundError:
        "We could not find an active Health Card with that number. Please check with the patient.",
      foundPatientTitle: "Valid Health Card found",
      requestReasonLabel: "Reason for visit",
      requestReasonPlaceholder: "e.g. Clinic check-in",
      sendRequestButton: "Ask for permission",
      requestSentTitle: "Request sent to patient",
      requestSentBody:
        "Ask the patient to open Share on their UniCase app and tap \"Yes, allow\".",
      notAuthorizedTitle: "Verified care-team sign-in needed",
      notAuthorizedBody:
        "Only verified doctors and verified nurses with 2-step verification enabled can look up a Health Card.",
      backToDoctor: "Back to Doctor Workspace",
    },
    mfa: {
      setupTitle: "Set up 2-step authenticator",
      setupSubtitle:
        "Doctors and nurses must protect patient records with an authenticator app before opening any workspace.",
      step1Qr: "Scan this QR code in Google Authenticator, Authy, or Microsoft Authenticator:",
      manualSecretLabel: "Or enter this setup key manually:",
      codeLabel: "6-digit code from your authenticator app",
      codePlaceholder: "123456",
      verifyButton: "Verify & continue",
      verifyingButton: "Checking code...",
      challengeTitle: "Enter your 2-step verification code",
      challengeSubtitle:
        "Enter the 6-digit code from your authenticator app to unlock your care-team workspace.",
      invalidCode: "That 6-digit code did not work. Please check your authenticator app and try again.",
      loadError: "Could not start 2-step verification right now. Please try again.",
      verifiedSuccess: "2-step verification confirmed.",
    },
    inactivity: {
      title: "Still there?",
      body: "For patient privacy, you will be signed out automatically in {seconds} seconds because there has been no activity for 15 minutes.",
      staySignedIn: "Stay signed in",
      signOutNow: "Sign out now",
    },
    clinicalChart: {
      noPermissionTitle: "You don't have permission yet",
      noPermissionBody:
        "This patient has not shared their records with you yet, or their sharing permission has ended or been stopped.",
      askPermissionButton: "Ask for permission",
      requestSentNotice:
        "Permission request sent. Ask the patient to tap \"Yes, allow\" under Share on their phone.",
      quickSummaryTitle: "Quick Summary",
      quickSummarySubtitle: "Key warnings, conditions, and recent visits at a glance",
      coralStripTitle: "Safety & Active Summary",
      noAllergiesLabel: "No allergies recorded",
      noConditionsLabel: "No long-term conditions listed",
      noCurrentMedicinesLabel: "No current medicines listed",
      familyFlagsTitle: "Family history flags",
      recentVisitsTitle: "Last 3 visits",
      recentReportsTitle: "Most recent reports",
      noVisitsYet: "No clinic visits recorded yet.",
      noReportsYet: "No reports shared in this view.",
      nurseRestrictedBanner:
        "Nurse intake & vitals view: limited strictly to Health Card intake details, allergy warnings, and vitals.",
      tabs: {
        timeline: "Timeline",
        familyHistory: "Family History",
        files: "Files",
        medicines: "Medicines",
        vitals: "Vitals",
        longTermCare: "Long-term Care",
        notes: "Notes",
      },
      actions: {
        addVisitNote: "Add visit note",
        addVitals: "Add vitals",
        uploadFile: "Upload a file",
        addMedicine: "Add medicine",
        addCondition: "Add condition",
        addAllergy: "Add allergy",
      },
      timelineFilterAll: "All items",
      timelineFilterVisits: "Visits",
      timelineFilterTreatments: "Treatments",
      timelineFilterTests: "Tests & scans",
      timelineFilterPrescriptions: "Prescriptions",
      timelineFilterNotes: "Notes",
      timelineEmpty: "No matching timeline entries yet.",
      visitForm: {
        title: "Add visit note",
        visitDate: "Visit date",
        complaint: "Main reason for visit",
        complaintPlaceholder: "e.g. Follow-up for blood sugar and fatigue",
        diagnosis: "Clinical assessment / diagnosis",
        diagnosisPlaceholder: "Doctor's assessment",
        treatment: "Treatment plan",
        treatmentPlaceholder: "Care steps and instructions",
        followUpDate: "Next follow-up date",
        linkedCondition: "Link to long-term condition",
        noConditionLink: "Not linked to a specific condition",
        initialNote: "Shared clinical note (optional)",
        initialNotePlaceholder: "Additional note saved with author name and version",
        saveVisit: "Save visit note",
        savedSuccess: "Visit note saved to the shared record.",
      },
      vitalsForm: {
        title: "Add vitals reading",
        savedSuccess: "Vitals reading saved.",
      },
      uploadForm: {
        title: "Upload a clinical file",
        cannotDeleteNotice:
          "Files added to the patient's record stay owned by the patient and cannot be deleted by doctors.",
        savedSuccess: "File saved to the patient's record.",
      },
      medicineForm: {
        title: "Add medicine / prescription",
        nameLabel: "Medicine name",
        namePlaceholder: "e.g. Metformin",
        dosageLabel: "Dosage",
        dosagePlaceholder: "e.g. 500 mg",
        frequencyLabel: "How often",
        frequencyPlaceholder: "e.g. Twice daily after food",
        startedDateLabel: "Start date",
        conditionLabel: "Related condition",
        isCurrentLabel: "Patient is currently taking this medicine",
        saveButton: "Save medicine",
        savedSuccess: "Medicine added.",
        currentBadge: "Current",
        pastBadge: "Past",
        emptyTitle: "No medicines listed yet",
      },
      longTermCare: {
        title: "Long-term Care",
        chooseCondition: "Choose a condition",
        addConditionTitle: "Add long-term condition",
        conditionNameLabel: "Condition name",
        conditionNamePlaceholder: "e.g. Type 2 Diabetes",
        conditionStatusLabel: "Status",
        statusActive: "Active",
        statusControlled: "Controlled",
        statusResolved: "Resolved",
        saveCondition: "Save condition",
        emptyTitle: "No long-term conditions recorded yet",
        emptyBody: "Add a condition such as diabetes or hypertension to track visits and prescriptions over time.",
        visitsHeading: "Visits for this condition",
        medicinesHeading: "Prescription history for this condition",
        notesHeading: "Clinical notes for this condition",
      },
      notesSection: {
        title: "Shared Clinical Notes",
        subtitle: "One shared record. Each note shows who wrote it. Nobody can overwrite another person's note; edits save a new version.",
        newNoteLabel: "Write a clinical note",
        newNotePlaceholder: "Record consultation findings or care instructions...",
        saveNote: "Save note",
        editVersionButton: "Edit (new version)",
        saveNewVersionButton: "Save new version",
        versionLabel: "Version {version}",
        previousVersionsToggle: "Show earlier versions ({count})",
        otherAuthorReadOnly: "Written by {author} — only the original author can create an edited version.",
        emptyTitle: "No clinical notes added yet",
        savedSuccess: "Clinical note saved.",
      },
      allergiesSection: {
        title: "Allergies",
        addTitle: "Add allergy warning",
        allergenLabel: "Allergy to",
        allergenPlaceholder: "e.g. Penicillin, Peanuts",
        reactionLabel: "Reaction",
        reactionPlaceholder: "e.g. Skin rash or swelling",
        severityLabel: "Severity",
        severityMild: "Mild",
        severityModerate: "Moderate",
        severitySevere: "Severe",
        saveAllergy: "Save allergy warning",
      },
      cannotDeletePatientItemsNotice:
        "Patient-owned records cannot be deleted by doctors.",
    },
    audit: {
      pageTitle: "Who looked at my records",
      pageSubtitle:
        "Every time a doctor or nurse opens your chart, views a file, or downloads a report, it is recorded here.",
      viewAuditLink: "Who looked at my records",
      stopSharingShortcut: "Stop sharing",
      emptyTitle: "No activity recorded yet",
      emptyBody:
        "When you share your records or a doctor opens them, every visit and file view will appear here in plain language.",
      ipLabel: "Network IP",
      actions: {
        opened_patient_chart: "{actor}{hospital} opened your records on {time}",
        viewed_file: "{actor}{hospital} viewed file {file} on {time}",
        downloaded_file: "{actor}{hospital} downloaded file {file} on {time}",
        added_visit_note: "{actor}{hospital} added a visit note on {time}",
        added_clinical_note: "{actor}{hospital} wrote a clinical note on {time}",
        edited_clinical_note: "{actor}{hospital} saved a new note version on {time}",
        added_vitals: "{actor}{hospital} added a vitals reading on {time}",
        uploaded_clinical_file: "{actor}{hospital} uploaded file {file} on {time}",
        added_medicine: "{actor}{hospital} added medicine {file} on {time}",
        added_condition: "{actor}{hospital} added condition {file} on {time}",
        added_allergy: "{actor}{hospital} added allergy warning {file} on {time}",
        card_lookup: "{actor}{hospital} checked your Health Card number on {time}",
        access_requested_by_doctor: "{actor}{hospital} asked for permission to view your records on {time}",
        access_requested_by_doctor_scan: "{actor}{hospital} scanned your QR card and asked for permission on {time}",
        access_requested_by_nurse_scan: "{actor}{hospital} scanned your QR card for intake & vitals on {time}",
        access_grant_approved: "You allowed sharing with {actor} on {time}",
        access_grant_proactive: "You shared your records with {actor} on {time}",
        access_request_denied: "You declined a sharing request on {time}",
        access_grant_revoked: "You stopped sharing with {actor} on {time}",
        consent_password_failed: "An incorrect password was entered on the sharing screen on {time}",
        transfer_requested: "{actor}{hospital} requested a hospital transfer of your records on {time}",
        transfer_summary_added: "{actor}{hospital} added an optional transfer summary (waiting for your approval) on {time}",
        transfer_request_approved: "You approved hospital transfer sharing with {actor} on {time}",
        transfer_request_denied: "You declined a hospital transfer request on {time}",
        emergency_helper_enabled: "You turned ON Emergency Helper access for {file} on {time}",
        emergency_helper_disabled: "You turned OFF Emergency Helper access on {time}",
        emergency_helper_approved_access: "Emergency Helper {actor} allowed sharing with {file} on your behalf on {time}",
        emergency_helper_approved_transfer: "Emergency Helper {actor} approved hospital transfer to {file} on your behalf on {time}",
        emergency_helper_denied_access: "Emergency Helper {actor} declined a sharing request for {file} on {time}",
        emergency_helper_denied_transfer: "Emergency Helper {actor} declined a transfer request for {file} on {time}",
        prescription_created: "{actor}{hospital} issued a prescription on {time}",
        prescription_disabled: "{actor} disabled a prescription on {time}",
        prescription_public_lookup: "Someone scanned your prescription barcode on {time}",
        my_patients_list_viewed: "{actor}{hospital} checked their My patients list on {time}",
        primary_doctor_access_requested: "You saved a waiting request for your chosen doctor on {time}",
        defaultAction: "{actor}{hospital} recorded \"{raw}\" on {time}",
      },
      emergencyHelperTag: "Approved by Emergency Helper",
    },
    transfers: {
      pageTitle: "Hospital Transfers",
      pageSubtitle:
        "Request records from another hospital or add an optional summary when a patient moves care. Nothing is shared until the patient taps \"Yes, allow\".",
      requestTransferButton: "Request records (transfer)",
      requestModalTitle: "Request hospital transfer",
      requestModalHint:
        "Choose the patient's previous hospital and doctor. No records or summary are shared unless the patient taps \"Yes, allow\".",
      previousHospitalLabel: "Previous hospital or clinic",
      previousHospitalPlaceholder: "Select previous hospital...",
      previousDoctorLabel: "Previous doctor",
      previousDoctorPlaceholder: "Select previous doctor...",
      reasonLabel: "Reason for transfer",
      reasonPlaceholder: "e.g. Continuing cardiac follow-up after moving cities",
      sendTransferButton: "Send transfer request",
      sendingTransfer: "Sending request...",
      transferSentMessage:
        "Transfer request sent. The previous doctor and the patient have been notified. Access opens only if the patient taps \"Yes, allow\".",
      viewTransfersLink: "Open Transfers",
      filterAll: "All",
      filterPending: "Waiting",
      filterApproved: "Approved",
      filterDenied: "Declined",
      filterExpired: "Expired",
      directionOutgoing: "Requested by you",
      directionIncoming: "Transfer from your care",
      cardNumberLabel: "Health Card",
      fromHospitalLabel: "Previous hospital",
      fromDoctorLabel: "Previous doctor",
      toHospitalLabel: "Receiving hospital",
      requestingDoctorLabel: "Receiving doctor",
      expiresLabel: "Expires on {date}",
      noSummaryNote: "No optional transfer summary added yet.",
      summaryLockedNotice:
        "Transfer summary is waiting on patient consent — it stays hidden until the patient taps \"Yes, allow\".",
      summaryUnlockedTitle: "Transfer Summary from previous doctor",
      addSummaryTitle: "Add optional Transfer Summary",
      addSummaryHint:
        "Include diagnosis, treatment, current medicines, and allergies. Adding this summary does NOT share records until the patient approves.",
      summaryPlaceholder:
        "Diagnosis:\nTreatment given:\nCurrent medicines:\nAllergies:",
      saveSummaryButton: "Save Transfer Summary",
      savingSummary: "Saving summary...",
      summarySavedMessage:
        "Transfer Summary saved. It will stay locked until the patient taps \"Yes, allow\".",
      emptyTitle: "No hospital transfer requests yet",
      emptyBody:
        "Look up a Health Card number on Doctor Workspace and tap \"Request records (transfer)\" to start one.",
      statusLabels: {
        pending: "Waiting",
        approved: "Approved",
        denied: "Declined",
        expired: "Expired (7 days)",
      },
      disclaimer:
        "UniCase organizes transfer requests and summaries. Only the patient (or their approved delegate) unlocks access.",
      validationError: "Please choose the previous hospital, previous doctor, and enter a reason.",
      loadError: "We could not load hospital transfers right now. Please try again.",
    },
    notifications: {
      bellLabel: "Notifications",
      pageTitle: "Notifications",
      pageSubtitle:
        "Plain updates on who asked for your records, hospital transfers, and family approvals.",
      markAllRead: "Mark all read",
      markRead: "Mark read",
      unreadLabel: "New",
      pendingDecisionsTitle: "Needs your answer",
      pendingDecisionsSubtitle:
        "Nothing is shared unless you tap \"Yes, allow\". Requests expire after 7 days.",
      noPendingDecisions: "No doctors or hospitals are waiting for your answer right now.",
      transferPrompt:
        "{doctor} at {toHospital} is asking to view your records for a hospital transfer.",
      transferFromLine: "Transferring from: {fromHospital} ({fromDoctor})",
      whatTheySeeLabel: "What they would see",
      whatTheySeeValue: "Your shared Health Card, allergy warnings, visits, reports, and transfer summary",
      durationQuestion: "Choose how long they can view your records",
      summaryReadyNote: "Your previous doctor prepared an optional Transfer Summary (stays hidden unless you allow).",
      expiresNote: "Request expires on {date}",
      delegateBannerTitle: "Emergency Helper request",
      delegateBannerBody:
        "You are answering for {patient} because they turned on Emergency Helper for you. This approval will be clearly marked in their audit log.",
      recentAlertsTitle: "Recent updates",
      emptyTitle: "You are all caught up",
      emptyBody:
        "When a doctor asks to view your records, requests a hospital transfer, or leaves a note, you will see it here.",
      openLink: "Open",
      approvedNotice: "You allowed sharing. The doctor can now view the selected records.",
      deniedNotice: "Request declined. Nothing was shared.",
      expiredError: "This request expired after 7 days and can no longer be approved.",
    },
    emergencyHelper: {
      sectionTitle: "Who can say yes for me if I can't?",
      sectionSubtitle:
        "Optional Emergency Helper (OFF by default). Pick one trusted family member or attender who can approve doctor or hospital transfer requests if you are unwell.",
      statusOff: "Currently OFF — only you (and any linked guardian) can approve sharing",
      statusOn: "Currently ON for {name}",
      offDefaultNote:
        "They can only say \"Yes, allow\" or \"No, don't allow\" when a request arrives. They cannot open your private files, and every decision they make is labeled clearly in \"Who looked at my records\".",
      emailLabel: "Trusted person's UniCase email",
      emailPlaceholder: "family.member@example.com",
      findPersonButton: "Find account",
      findingPerson: "Checking...",
      notFoundError:
        "No UniCase patient or family account matched that email. Ask them to create a free account first.",
      foundCandidateLabel: "Account found",
      relationLabel: "Relationship",
      relationPlaceholder: "e.g. Spouse, Daughter, Son, Brother",
      optInCheckbox:
        "I choose this person as my Emergency Helper so they can approve doctor or hospital transfer requests if I cannot.",
      enableButton: "Turn ON Emergency Helper",
      enabling: "Saving...",
      disableButton: "Turn OFF in 1 tap",
      disabling: "Turning off...",
      enabledSuccess: "Emergency Helper is now ON for {name}. You can turn it off anytime in 1 tap.",
      disabledSuccess: "Emergency Helper has been turned OFF.",
      activeHelperLabel: "Trusted Emergency Helper",
      lastUpdatedLabel: "Turned on {date}",
    },
    prescriptions: {
      sectionTitle: "Structured Prescriptions",
      sectionSubtitle:
        "Create a printable prescription with a Code128 barcode for pharmacies. Patients or doctors can disable a prescription anytime.",
      createTitle: "Write a structured prescription",
      diagnosisLabel: "Diagnosis / reason",
      diagnosisPlaceholder: "e.g. Seasonal fever & throat infection",
      expiryLabel: "Valid until (optional)",
      notesLabel: "General advice / notes",
      notesPlaceholder: "e.g. Drink plenty of warm water; return if fever lasts 3 days",
      medicinesHeading: "Medicines",
      medicineNameLabel: "Medicine",
      medicineNamePlaceholder: "e.g. Paracetamol",
      strengthLabel: "Strength",
      strengthPlaceholder: "e.g. 500 mg",
      doseLabel: "Dose",
      dosePlaceholder: "e.g. 1 tablet",
      frequencyLabel: "Frequency",
      frequencyPlaceholder: "e.g. Twice daily",
      durationLabel: "Duration",
      durationPlaceholder: "e.g. 5 days",
      instructionsLabel: "Instructions",
      instructionsPlaceholder: "e.g. After food",
      addRowButton: "Add another medicine",
      removeRowButton: "Remove",
      issueButton: "Issue prescription & barcode",
      issuingButton: "Issuing prescription...",
      issuedSuccess: "Prescription issued with a private barcode.",
      printButton: "Print prescription",
      openPublicLink: "Open public view",
      disableButton: "Disable prescription",
      disablingButton: "Disabling...",
      disabledSuccess: "Prescription disabled. The public link and barcode will no longer open.",
      statusActive: "Active",
      statusDisabled: "Disabled",
      statusExpired: "Expired",
      regNoLabel: "Reg. No.",
      issuedOnLabel: "Issued on",
      validUntilLabel: "Valid until",
      barcodeCaption: "Scan at pharmacy (Code128)",
      emptyTitle: "No structured prescriptions issued yet",
      validationError: "Please add at least one medicine name before issuing.",
      saveError: "Could not issue this prescription right now. Please try again.",
      patientListTitle: "My Digital Prescriptions",
      patientListSubtitle:
        "Prescriptions issued by your doctor. You can print any active prescription or disable its barcode link anytime.",
    },
    publicRx: {
      badge: "Verified UniCase Prescription",
      patientHeading: "Patient",
      yearsOld: "{age} years",
      privacyBanner:
        "Privacy protected: only first name, age, prescriber, and medicines are shown here. No ID number, address, phone, or medical history is visible.",
      hospitalLabel: "Hospital / Clinic",
      doctorLabel: "Prescribed by",
      regNoLabel: "Reg. No.",
      issuedLabel: "Date issued",
      expiresLabel: "Valid until",
      diagnosisLabel: "Diagnosis",
      notesLabel: "Instructions / Advice",
      medicinesTitle: "Prescribed Medicines",
      colMedicine: "Medicine",
      colStrength: "Strength",
      colDose: "Dose",
      colFrequency: "Frequency",
      colDuration: "Duration",
      colInstructions: "Instructions",
      printButton: "Print prescription",
      scanAnotherButton: "Scan another prescription",
      notFoundTitle: "Prescription not found",
      notFoundBody:
        "This prescription link may be typed wrong, expired, or turned off by the patient or doctor.",
      disabledBody:
        "This prescription was turned off by the patient or doctor and can no longer be viewed.",
      expiredBody:
        "This prescription has passed its valid date and is no longer active.",
      rateLimitedTitle: "Too many checks from this connection",
      rateLimitedBody:
        "Please wait a few minutes before checking another prescription link.",
      disclaimer:
        "UniCase displays prescriptions shared for dispensing. Always verify with your pharmacist or doctor if unsure.",
    },
    pages: {
      doctor: {
        title: "Doctor Workspace",
        description: "Find a patient who has shared their card, or scan their QR code.",
        searchPlaceholder: "Search by patient name, phone, or card number",
        searchAction: "Search",
        scanAction: "Scan QR",
        emptyTitle: "No patient opened yet",
        emptyBody:
          "Use the search box above or tap Scan QR to open a patient's shared record once connected.",
        errorTitle: "Search connects in a later phase",
        errorBody:
          "Doctor search and shared visit views will be activated in the next phase. You can return Home or preview Scan QR.",
      },
      nurse: {
        title: "Nurse Desk",
        description: "Check patients in and keep the waiting list calm and clear.",
        waitingPreview: "Waiting status example — Dr. Meenakshi clinic queue",
        emptyTitle: "No patients checked in yet",
        emptyBody:
          "Patient check-ins and vitals notes will appear here when the clinic flow is connected.",
        actionLabel: "Scan QR",
      },
      admin: {
        title: "Hospital Admin",
        description: "Manage doctors, nurses, and clinic settings.",
        emptyTitle: "Clinic setup is ready",
        emptyBody: "Staff lists and clinic details will appear here in a later phase.",
        actionLabel: "Back to Home",
      },
      scan: {
        title: "Scan QR",
        description: "Point the camera at a patient's Health Card to request access.",
        emptyTitle: "Camera scanner comes next",
        emptyBody:
          "QR scanning will connect to patient consent in the sharing phase. You can return to the Doctor workspace.",
        actionLabel: "Go to Doctor Workspace",
      },
      notFound: {
        title: "We could not find that page",
        body: "The link may have changed or been typed wrong. Let us take you back to the home page.",
        actionLabel: "Back to Home",
      },
      hospitalRegister: {
        title: "Register your hospital",
        subtitle: "Apply for a Hospital Admin account in 3 simple steps.",
        body: "Sign in first to link your hospital and upload its registration document.",
        primaryCta: "Sign in",
        secondaryCta: "Back to Hospital page",
        signInPrompt: "Sign in with your account first. Your role stays as it is until an administrator approves your hospital.",
        pendingBanner: "We are checking your hospital. You will see the result here when you sign in.",
        approvedTitle: "Your hospital account is approved",
        approvedBody: "You can now open your Hospital Admin workspace after completing two-step verification.",
        openAdminCta: "Open Hospital Admin",
        rejectedTitle: "Your hospital application was not approved",
        rejectedReasonLabel: "Reason",
        reapplyHint: "You can update the details below and submit a new application.",
        step1Title: "Choose your hospital",
        step2Title: "Contact person and official details",
        step3Title: "Upload hospital registration document",
        hospitalChoiceLabel: "Select your hospital",
        hospitalChoicePlaceholder: "Choose a hospital from the list",
        notListedOption: "My hospital is not listed",
        newHospitalNameLabel: "Hospital name",
        newHospitalNamePlaceholder: "Enter the full hospital name",
        cityLabel: "City or town",
        cityPlaceholder: "e.g. Coimbatore, Pollachi, Tiruppur",
        registrationNoLabel: "Hospital registration number",
        registrationNoPlaceholder: "Official clinic or hospital registration number",
        contactPersonLabel: "Contact person name",
        contactPersonPlaceholder: "Full name of the hospital coordinator",
        contactPhoneLabel: "Contact phone number",
        contactPhonePlaceholder: "+91 98765 43210",
        contactEmailLabel: "Official hospital email",
        contactEmailPlaceholder: "admin@hospital.org",
        documentLabel: "Hospital registration certificate (PDF, JPG, PNG)",
        documentHint: "Upload a clear scan or photo of the hospital registration certificate (max 20 MB).",
        documentSelected: "Selected file",
        submitButton: "Submit hospital application",
        submittingButton: "Submitting...",
        errors: {
          chooseHospital: "Please choose your hospital or select 'My hospital is not listed'.",
          newHospitalRequired: "Please enter your hospital name.",
          cityRequired: "Please enter the hospital city or town.",
          regNoRequired: "Please enter the hospital registration number.",
          contactPersonRequired: "Please enter the contact person's name.",
          contactPhoneRequired: "Please enter a valid contact phone number.",
          contactEmailRequired: "Please enter a valid official email address.",
          documentRequired: "Please upload the hospital registration document.",
          submitFailed: "Could not submit your hospital application. Please check the details and try again.",
        },
      },
      privacy: {
        title: "Privacy and consent",
        subtitle: "You stay in control of your health records.",
        points: [
          "Nothing is shared with a doctor, nurse, or hospital until you say yes.",
          "You can stop sharing access at any time from your Share page.",
          "Every view and download of your records is logged so you can review who looked at them.",
        ],
        actionLabel: "Back to Home",
      },
      publicHelp: {
        title: "Help and guidance",
        subtitle: "Simple steps to get started with UniCase.",
        points: [
          "Patients and family attenders can start on the Patient page to create a Health Card.",
          "Doctors, nurses, and hospitals can sign in or submit an application from their role page.",
          "Pharmacists can check a prescription barcode from Scan prescription without creating an account.",
        ],
        primaryCta: "Back to Home",
        secondaryCta: "Scan prescription",
      },
      medicines: {
        title: "My Medicines",
        subtitle: "Prescriptions shared by your doctors, ready to view or print.",
        noCardTitle: "No Health Card selected yet",
        noCardBody:
          "Create or open your Health Card first to see your medicines and prescriptions.",
        createCardAction: "Get my Health Card",
        viewRecordsAction: "Open My Records",
      },
      doctorPatients: {
        title: "My patients",
        body: "Open Find patient to search or view patients who have shared their records with you.",
        primaryCta: "Find patient",
        secondaryCta: "Scan prescription",
      },
      doctorPrescribe: {
        title: "Prescribe",
        body: "First select a shared patient from Find patient, then add a prescription safely inside their chart.",
        primaryCta: "Find patient",
        secondaryCta: "Transfers",
      },
      doctorHospitals: {
        title: "My hospitals",
        body: "Your clinic memberships and hospital application status are shown in your doctor workspace.",
        primaryCta: "Find patient",
        secondaryCta: "Apply to join as a doctor",
      },
      nurseIntake: {
        title: "Patient intake",
        body: "Choose a patient from the Patients list to check them in and record vitals.",
        primaryCta: "Open Patients list",
        secondaryCta: "Scan QR",
      },
      adminDoctorRequests: {
        title: "Doctor requests",
        body: "Review pending doctor and nurse join requests from your hospital dashboard.",
        primaryCta: "Open Dashboard",
      },
      adminOurDoctors: {
        title: "Our doctors",
        body: "View active doctors at your hospital and manage their clinic status on your dashboard.",
        primaryCta: "Open Dashboard",
      },
      adminNurses: {
        title: "Nurses",
        body: "Manage nurse requests and active nurses at your hospital from your dashboard.",
        primaryCta: "Open Dashboard",
      },
      adminHospital: {
        title: "Hospital details",
        body: "View your hospital name, city, and care team setup from your dashboard.",
        primaryCta: "Open Dashboard",
      },
      superAdminHospitals: {
        title: "Hospital applications",
        subtitle: "Review hospital registration requests and decide who becomes a Hospital Admin.",
        body: "Review pending hospital applications alongside doctor verification checks.",
        primaryCta: "Open Doctor checks",
        pendingTitle: "Pending hospital applications",
        pendingEmpty: "No pending hospital applications right now.",
        reviewedTitle: "Reviewed hospital applications",
        reviewedEmpty: "No reviewed hospital applications yet.",
        listedHospitalBadge: "Listed hospital",
        newHospitalBadge: "New hospital",
        regNoLabel: "Registration No.",
        cityLabel: "City / Town",
        contactPersonLabel: "Contact person",
        contactPhoneLabel: "Phone",
        contactEmailLabel: "Official email",
        viewDocumentButton: "View registration document",
        approveButton: "Approve",
        rejectButton: "Reject",
        confirmRejectButton: "Confirm reject",
        rejectReasonLabel: "Reason for rejection (required)",
        rejectReasonPlaceholder: "Explain clearly what is missing or invalid",
        rejectReasonRequired: "Please enter a clear rejection reason before rejecting.",
        statusPending: "Pending",
        statusApproved: "Approved",
        statusRejected: "Rejected",
        approvedToast: "Hospital approved and Hospital Admin role granted.",
        rejectedToast: "Hospital application rejected.",
        confirmRejectTitle: "Reject this hospital application?",
        confirmRejectBody: "Are you sure you want to reject the application for {name}? The applicant's role will not change.",
      },
      hospitalPortal: {
        notAdminTitle: "Hospital Admin access required",
        notAdminBody: "Please sign in with an approved Hospital Admin account to open this hospital workspace.",
        noHospitalTitle: "No hospital linked yet",
        noHospitalBody: "Your account is not linked to a hospital yet. Apply from Register your hospital or contact UniCase support.",
        dashboardTitle: "Hospital Dashboard",
        dashboardSubtitle: "Review waiting requests, manage your care team, and keep your clinic details up to date.",
        waitingDoctorsStat: "Waiting doctor requests",
        waitingNursesStat: "Waiting nurse requests",
        doctorsHereStat: "Doctors here",
        openRequestsButton: "Review doctor requests",
        openDoctorsButton: "Our doctors",
        openNursesButton: "Manage nurses",
        openDetailsButton: "Hospital details",
        requestsTitle: "Doctor join requests",
        requestsSubtitle: "Doctors listed here already passed UniCase credential verification and are waiting for your hospital.",
        requestsEmptyTitle: "No waiting doctor requests",
        requestsEmptyBody: "When verified doctors ask to join your hospital, their cards will appear here.",
        specialtyLabel: "Specialty",
        regNoLabel: "Registration No.",
        messageLabel: "Message from doctor",
        approveButton: "Approve",
        rejectButton: "Reject",
        confirmRejectButton: "Confirm reject",
        rejectReasonLabel: "Reason (required)",
        rejectReasonPlaceholder: "Explain clearly why this request is not approved",
        rejectReasonRequired: "Please enter a clear reason (at least 3 characters).",
        confirmRejectTitle: "Reject this request?",
        confirmRejectDoctorBody: "Are you sure you want to reject {name} from joining your hospital?",
        doctorApprovedToast: "Doctor added to your hospital directory.",
        doctorRejectedToast: "Doctor request not approved.",
        doctorsTitle: "Our doctors",
        doctorsSubtitle: "Verified doctors currently listed at your hospital. Removing a doctor hides them from the directory right away.",
        doctorsEmptyTitle: "No active doctors at this hospital yet",
        doctorsEmptyBody: "Approve waiting doctor requests or invite doctors to join your hospital.",
        removeButton: "Remove",
        removeReasonLabel: "Reason for removal (required)",
        removeReasonPlaceholder: "Explain clearly why this doctor or nurse is being removed",
        removeReasonRequired: "Please enter a clear reason before removing.",
        confirmRemoveTitle: "Remove from hospital?",
        confirmRemoveDoctorBody: "Are you sure you want to remove {name} from your hospital? They will leave the directory at once, while keeping access only to patients who still have an active personal grant with them.",
        doctorRemovedToast: "Doctor removed from your hospital.",
        nursesTitle: "Hospital nurses",
        nursesSubtitle: "Approve waiting nurse requests or manage verified nurses at your hospital.",
        pendingNursesHeading: "Waiting nurse requests",
        pendingNursesEmpty: "No waiting nurse requests right now.",
        activeNursesHeading: "Nurses at this hospital",
        activeNursesEmpty: "No verified nurses at this hospital yet.",
        viewIdButton: "View ID document",
        viewCertButton: "View certificate",
        confirmRejectNurseBody: "Are you sure you want to reject the nurse request from {name}?",
        confirmRemoveNurseBody: "Are you sure you want to remove {name} from your hospital nurse team?",
        nurseApprovedToast: "Nurse verified and added to your hospital.",
        nurseRejectedToast: "Nurse request rejected.",
        nurseRemovedToast: "Nurse removed from your hospital.",
        detailsTitle: "Hospital details",
        detailsSubtitle: "Update how your hospital name, area, phone number, and address appear to patients.",
        nameLabel: "Hospital name",
        areaLabel: "Area / locality",
        phoneLabel: "Contact phone",
        addressLabel: "Street address",
        cityLabel: "City",
        regNoReadonlyLabel: "Registration No.",
        saveDetailsButton: "Save hospital details",
        savingDetailsButton: "Saving details...",
        detailsSavedToast: "Hospital details updated.",
        nameRequired: "Please enter the hospital name (at least 2 characters).",
        backToDashboard: "Back to dashboard",
      },
      doctorHospitalsPage: {
        title: "My hospitals",
        subtitle: "Your hospital memberships and requests. Patients can pick you under each approved hospital.",
        notDoctorTitle: "Doctor account needed",
        notDoctorBody: "Sign in as a verified doctor or submit your credentials to manage your hospital memberships.",
        pendingVerificationTitle: "Waiting for UniCase credential verification",
        pendingVerificationBody: "Once the UniCase team verifies your medical registration, you can request to join hospitals here.",
        joinAnotherButton: "Join another hospital",
        chooseHospitalLabel: "Choose a hospital to join",
        messageLabel: "Short message for the hospital (optional)",
        messagePlaceholder: "e.g. Visiting cardiologist on Monday and Thursday mornings",
        submitRequestButton: "Send join request",
        submittingRequestButton: "Sending request...",
        cancelFormButton: "Cancel",
        requestSentToast: "Hospital join request sent.",
        emptyTitle: "No hospital memberships yet",
        emptyBody: "Tap Join another hospital to request membership at a clinic or hospital.",
        statusWaiting: "Waiting for the hospital",
        statusApproved: "Approved",
        statusNotApproved: "Not approved",
        statusRemoved: "Left / Removed",
        reasonLabel: "Reason",
        leaveButton: "Leave hospital",
        confirmLeaveTitle: "Leave this hospital?",
        confirmLeaveBody: "Are you sure you want to leave {name}? You will no longer appear under this hospital in the directory.",
        leftHospitalToast: "You have left {name}.",
        chooseHospitalError: "Please choose a hospital from the list first.",
      },
    },
  },
  ta: {
    brand: {
      name: "UniCase",
      tagline: "உங்கள் உடல்நல விவரங்கள் பாதுகாப்பாக உங்கள் கையில்.",
    },
    languageSwitch: {
      label: "மொழியைத் தேர்ந்தெடுக்கவும்",
      english: "English",
      tamil: "தமிழ்",
    },
    accessibility: {
      toolbarLabel: "எழுத்து அளவு மற்றும் காட்சி அமைப்புகள்",
      textSizeLabel: "எழுத்து அளவு",
      decreaseText: "சிறிய எழுத்து",
      normalText: "சாதாரண எழுத்து",
      increaseText: "பெரிய எழுத்து",
    },
    dobSelect: {
      dayLabel: "நாள்",
      dayPlaceholder: "நாள்",
      monthLabel: "மாதம்",
      monthPlaceholder: "மாதம்",
      yearLabel: "ஆண்டு",
      yearPlaceholder: "ஆண்டு",
      months: [
        "ஜனவரி",
        "பிப்ரவரி",
        "மார்ச்",
        "ஏப்ரல்",
        "மே",
        "ஜூன்",
        "ஜூலை",
        "ஆகஸ்ட்",
        "செப்டம்பர்",
        "அக்டோபர்",
        "நவம்பர்",
        "டிசம்பர்",
      ],
    },
    confirmDialog: {
      title: "உறுதியாக உள்ளீர்களா?",
      cancelButton: "வேண்டாம், வைத்திரு",
      confirmButton: "ஆம், தொடரவும்",
      stopSharingBody:
        "இந்த மருத்துவர் அல்லது மருத்துவமனை உடனடியாக உங்கள் உடல்நல அட்டை மற்றும் பதிவுகளைப் பார்க்க முடியாது.",
      disableHelperBody:
        "உங்கள் அவசர உதவியாளர் இனி உங்கள் சார்பாக அனுமதி அளிக்க முடியாது.",
      disableRxBody:
        "இந்த மருந்துச் சீட்டுக் குறியீட்டை ஸ்கேன் செய்யும் மருந்தகங்கள் இது நிறுத்தப்பட்டதைக் காணும்.",
      rejectApplicationBody:
        "நீங்கள் குறிப்பிட்ட காரணத்துடன் இந்தப் பணியாளர் விண்ணப்பம் நிராகரிக்கப்படும்.",
      suspendDoctorBody:
        "மீண்டும் சரிபார்க்கப்படும் வரை இந்த மருத்துவர் நோயாளி பதிவுகளைத் திறக்க முடியாது.",
      removeRowBody: "இந்த மருந்து வரி மருந்துச் சீட்டில் இருந்து நீக்கப்படும்.",
    },
    nav: {
      home: "முகப்பு",
      patient: "நோயாளி",
      doctors: "மருத்துவர்கள்",
      nurse: "செவிலியர்",
      hospital: "மருத்துவமனை",
      forPatients: "நோயாளிகளுக்கு",
      forDoctors: "மருத்துவர்களுக்கு",
      signIn: "உள்நுழைக",
      signOut: "வெளியேறு",
      register: "என் உடல்நல அட்டை பெறுக",
      myHealthCard: "என் உடல்நல அட்டை",
      myRecords: "என் பதிவுகள்",
      share: "பகிர்",
      medicines: "மருந்துகள்",
      help: "உதவி",
      privacy: "தனியுரிமை",
      scanPrescription: "மருந்துச் சீட்டு ஸ்கேன்",
      findPatient: "நோயாளியைத் தேடு",
      searchPatient: "நோயாளியைத் தேடு",
      scanQr: "QR ஸ்கேன்",
      myPatients: "என்னுடன் பகிரப்பட்டவை",
      doctorMyPatients: "என் நோயாளிகள்",
      prescribe: "மருந்து எழுது",
      transfers: "இடமாற்றங்கள்",
      myHospitals: "என் மருத்துவமனைகள்",
      patients: "நோயாளிகள்",
      intake: "முதல் பதிவு",
      dashboard: "முகப்புப் பலகை",
      doctorRequests: "மருத்துவர் கோரிக்கைகள்",
      ourDoctors: "எங்கள் மருத்துவர்கள்",
      nurses: "செவிலியர்கள்",
      hospitalDetails: "மருத்துவமனை விவரம்",
      doctorChecks: "மருத்துவர் சரிபார்ப்பு",
      hospitalApplications: "மருத்துவமனை விண்ணப்பங்கள்",
      notifications: "அறிவிப்புகள்",
      checkIn: "பதிவு",
      waitingList: "காத்திருப்போர்",
      staff: "மருத்துவக் குழு",
      clinic: "மருத்துவமனை",
      openMenu: "பட்டியலைத் திற",
      closeMenu: "பட்டியலை மூடு",
      alerts: "அறிவிப்பு",
      menuShort: "பட்டியல்",
      closeShort: "மூடு",
      accountLabel: "கணக்கு",
      signedInAs: "உள்நுழைந்தவர்",
    },
    common: {
      backToHome: "முகப்புக்குச் செல்லவும்",
      back: "பின்செல்",
      next: "தொடர்க",
      save: "மாற்றங்களைச் சேமி",
      cancel: "ரத்து செய்",
      close: "மூடு",
      loading: "உங்கள் விவரங்கள் ஏற்றப்படுகின்றன...",
      stepOf: "படி {current} / {total}",
      yesAllow: "ஆம், அனுமதி",
      noDontAllow: "இல்லை, அனுமதிக்காதே",
      tryAgain: "மீண்டும் முயற்சிக்கவும்",
      needHelp: "முகப்புக்குச் செல்லவும்",
      waitingStatusLabel: "காத்திருப்பு",
      allergyWarningLabel: "ஒவ்வாமை எச்சரிக்கை",
      comingNextPhase: "இந்தப் பக்கம் அடுத்த கட்டத்திற்குத் தயாராக உள்ளது.",
      dbNotConnectedTitle: "தரவுத்தளம் இன்னும் இணைக்கப்படவில்லை.",
      dbNotConnectedBody:
        "நீங்கள் பக்கங்களையும் வடிவமைப்பையும் பார்க்கலாம். உங்கள் Supabase .env அமைப்புகளைச் சேர்த்ததும் பதிவு, உள்நுழைவு, என் உடல்நல அட்டை மற்றும் என் பதிவுகள் இங்கே இயங்கும்.",
      signInToContinueTitle: "என் பதிவுகளைத் திறக்க உள்நுழையவும்",
      signInToContinueBody:
        "உங்கள் உடல்நல அட்டையும் பதிவுகளும் உங்களுக்கு மட்டுமே சொந்தமானவை. தொடர உள்நுழையவும் அல்லது புதிய கணக்கு தொடங்கவும்.",
      optional: "விருப்பத்தேர்வு",
      remove: "நீக்கு",
    },
    landing: {
      heroTitle: "உங்கள் உடல்நலப் பதிவுகள் அனைத்தும் ஒரே பாதுகாப்பான இடத்தில்.",
      heroSubtitle:
        "மருத்துவ முடிவுகளை எப்போதும் உங்கள் மருத்துவரே எடுப்பார். நீங்கள் ஆம் என்று சொல்லும் வரை எதுவும் பகிரப்படாது.",
      heroGenerationalNote:
        "பெரியவர்களுக்குப் படிக்க எளிமையாகவும், இளைய குடும்பத்தினருக்கும் மருத்துவமனைகளுக்கும் வேகமாகவும் வடிவமைக்கப்பட்டுள்ளது.",
      heroPrimaryCta: "என் உடல்நல அட்டை பெறுக",
      heroSecondaryCta: "உள்நுழைக",
      openWorkspaceCta: "என் பணியிடத்தைத் திறக்கவும்",
      heroImageAlt:
        "ஒரு மூத்த நோயாளி புன்னகையுடன் தனது பச்சை உடல்நல அட்டையை மருத்துவரிடம் காட்டும் காட்சி",
      highlightsTitle: "தேவையான அனைத்தும் தெளிவாக ஒரே இடத்தில்",
      healthCardHighlight: {
        title: "உங்கள் உடல்நல அட்டை",
        description:
          "உங்கள் தனிப்பட்ட QR குறியீடு மற்றும் அடையாள எண்ணுடன் கூடிய உடல்நல அட்டை. கைபேசியில் காட்டலாம் அல்லது காகிதத்தில் அச்சிட்டு வைத்திருக்கலாம்.",
        points: [
          "கைபேசியிலும் சரி, அச்சிட்ட காகித அட்டையிலும் சரி எளிதாகப் பயன்படுத்தலாம்",
          "மருத்துவமனை வரவேற்பில் நீண்ட படிவங்கள் இல்லாமல் உடனே பதிவு செய்ய உதவும்",
          "பெற்றோர் மற்றும் குடும்ப உறுப்பினர்களின் அட்டைகளை ஒரே கணக்கில் நிர்வகிக்கலாம்",
        ],
        imageAlt:
          "மேசை மீது QR குறியீட்டுடன் கூடிய பச்சை உடல்நல அட்டை, கைபேசி மற்றும் காகித அட்டை",
      },
      recordsHighlight: {
        title: "உங்கள் பதிவுகள்",
        description:
          "ஆய்வக அறிக்கைகள், ஸ்கேன் சுருக்கங்கள், ஒவ்வாமைகள், உடல்நல அளவுகள் மற்றும் மருந்துகளை தேதி வாரியாகப் பாதுகாப்பாக வைத்திருங்கள்.",
        points: [
          "மருந்துச் சீட்டுகள், இரத்தப் பரிசோதனைகள் மற்றும் X-ray பதிவுகளை ஒரே இடத்தில் சேமிக்கலாம்",
          "எந்த மருந்தை, எப்போது, எதற்காக எடுக்க வேண்டும் என்பதைத் தெளிவான தமிழில் படிக்கலாம்",
          "இரத்த அழுத்தம், சர்க்கரை அளவு மற்றும் எடையை தொடர்ந்து கண்காணிக்கலாம்",
        ],
        imageAlt:
          "மேசை மீது ஒழுங்காக அடுக்கப்பட்ட மருத்துவ கோப்புகள், ஆய்வக அறிக்கை மற்றும் மருந்துச் சீட்டு",
      },
      rolesSectionTitle: "UniCase-ஐ நீங்கள் எப்படிப் பயன்படுத்துகிறீர்கள் என்பதைத் தேர்ந்தெடுக்கவும்",
      roleCards: {
        patientTitle: "நான் நோயாளி அல்லது குடும்ப உறுப்பினர்",
        patientDesc:
          "உங்கள் உடல்நல அட்டை, பழைய அறிக்கைகள் மற்றும் மருந்துச் சீட்டுகளைப் பாதுகாப்பாக வைத்திருங்கள்.",
        patientCta: "நோயாளியாகத் தொடர்க",
        doctorTitle: "நான் மருத்துவர்",
        doctorDesc:
          "நோயாளி அனுமதித்த பதிவுகளைப் பார்த்து தெளிவான மருந்துச் சீட்டுகளை வழங்குங்கள்.",
        doctorCta: "மருத்துவராகத் தொடர்க",
        nurseTitle: "நான் செவிலியர்",
        nurseDesc:
          "நோயாளி அனுமதி அளித்ததும் அமைதியாகப் பதிவு செய்து உடல்நல அளவுகளைக் குறியுங்கள்.",
        nurseCta: "செவிலியராகத் தொடர்க",
        hospitalTitle: "நான் மருத்துவமனை",
        hospitalDesc:
          "உங்கள் மருத்துவர்களையும் செவிலியர்களையும் ஒரே இடத்தில் இணைத்து நிர்வகியுங்கள்.",
        hospitalCta: "மருத்துவமனையாகத் தொடர்க",
      },
      howItWorksTitle: "இது எப்படி வேலை செய்கிறது",
      howItWorksSubtitle:
        "மூத்த குடிமக்கள், குடும்ப உறுப்பினர்கள் மற்றும் மருத்துவக் குழுக்கள் அனைவருக்கும் எளிய மூன்று படிகள்.",
      howItWorksSteps: {
        step1Number: "1",
        step1Title: "உங்கள் உடல்நல அட்டையைப் பெறுங்கள்",
        step1Description:
          "நீங்களாகவே அல்லது குடும்பத்தினர் உதவியுடன் சில எளிய படிகளில் உங்கள் அட்டையை உருவாக்குங்கள்.",
        step1Points: [
          "பெயர், பிறந்த தேதி மற்றும் இரத்த வகையை உள்ளிடுங்கள்",
          "உங்கள் வழக்கமான மருத்துவமனை மற்றும் மருத்துவரைத் தேர்வு செய்யுங்கள் அல்லது தவிர்க்கலாம்",
          "உடனே உங்கள் QR உடல்நல அட்டையைத் திரையிலோ காகிதத்திலோ பெறுங்கள்",
        ],
        step1ImageAlt:
          "ஒரு இளைய குடும்ப உறுப்பினரும் மூத்த பெற்றோரும் இணைந்து பச்சை உடல்நல அட்டையைப் பார்க்கும் காட்சி",
        step2Number: "2",
        step2Title: "உங்கள் அறிக்கைகளைச் சேருங்கள்",
        step2Description:
          "காகிதக் கோப்புகளை சுமந்து செல்லாமல் பழைய அறிக்கைகளையும் மருந்துச் சீட்டுகளையும் ஒரே இடத்தில் சேமிக்கவும்.",
        step2Points: [
          "PDF கோப்புகளைப் பதிவேற்றுங்கள் அல்லது காகித அறிக்கையைப் படம் பிடியுங்கள்",
          "மருத்துவர்கள் முதலில் பார்க்கும் வகையில் ஒவ்வாமை மற்றும் மருந்துகளைக் குறியுங்கள்",
          "ஸ்கேன் செய்த உரையைச் சேமிப்பதற்கு முன் அருகருகே சரிபார்க்கலாம்",
        ],
        step2ImageAlt:
          "காகித ஆய்வக அறிக்கையை கைபேசி மூலம் படம் பிடித்து டிஜிட்டல் கோப்பில் சேமிக்கும் காட்சி",
        step3Number: "3",
        step3Title: "யார் பார்க்கலாம் என்பதை நீங்களே தேர்வு செய்யுங்கள்",
        step3Description:
          "நீங்கள் அனுமதி அளிக்கும் வரை உங்கள் பதிவுகள் எப்போதும் உங்களுடையதாகவே இருக்கும்.",
        step3Points: [
          "மருத்துவர் அல்லது செவிலியரின் கோரிக்கையைப் படித்துப் பிறகே அனுமதி அளிக்கலாம்",
          "எந்தப் பிரிவுகளை, எத்தனை நாட்களுக்குப் பகிர வேண்டும் என்பதைத் தேர்ந்தெடுக்கலாம்",
          "எப்போது வேண்டுமானாலும் பகிர்வை நிறுத்தலாம்; பார்வை வரலாற்றையும் பார்க்கலாம்",
        ],
        step3ImageAlt:
          "மருத்துவர் மற்றும் நோயாளி நடுவே பாதுகாப்பான பச்சை அனுமதி கேடயத்துடன் உரையாடும் காட்சி",
      },
      footerDemoNotice:
        "மாதிரிக்கு மட்டுமே. உண்மையான நோயாளி தகவல்களை உள்ளிட வேண்டாம்.",
    },
    entryPages: {
      patients: {
        eyebrow: "நோயாளி மற்றும் குடும்பப் பகுதி",
        title: "நோயாளிகள் மற்றும் குடும்ப உறுப்பினர்களுக்கு",
        subtitle: "உங்கள் உடல்நல அட்டையும் அறிக்கைகளும் எப்போதும் உங்கள் கையில்.",
        note: "முதியவர்கள் எளிதாகப் படிக்கவும், குடும்பத்தினர் விரைவாகப் பராமரிக்கவும் உருவாக்கப்பட்டது.",
        bullets: [
          "கைபேசியிலோ காகிதத்திலோ காட்டக்கூடிய QR குறியீட்டுடன் கூடிய தனிப்பட்ட உடல்நல அட்டையைப் பெறுங்கள்.",
          "பரிசோதனை அறிக்கைகள், ஒவ்வாமை குறிப்புகள் மற்றும் மருந்துச் சீட்டுகளை ஒரே இடத்தில் சேமிக்கவும்.",
          "எந்த மருத்துவர் அல்லது மருத்துவமனை பார்க்கலாம் என்பதை நீங்களே தேர்வு செய்து எப்போது வேண்டுமானாலும் நிறுத்தலாம்.",
        ],
        featuresTitle: "உங்கள் தனியுரிமைக்கும் வசதிக்கும் முக்கியத்துவம்",
        features: [
          {
            title: "தனிப்பட்ட QR உடல்நல அட்டை",
            description:
              "ஒவ்வொரு மருத்துவமனை வருகைக்கும் கைபேசியிலோ அச்சிட்ட நகலிலோ காட்ட எளிய அட்டை.",
          },
          {
            title: "அறிக்கைகள் & மருந்துகள் ஒரே இடத்தில்",
            description:
              "மருந்துச் சீட்டுகள், இரத்தப் பரிசோதனைகள், ஒவ்வாமை மற்றும் அளவுகளைத் தெளிவான வரிசையில் வைத்திருங்கள்.",
          },
          {
            title: "பகிர்வு உங்கள் கட்டுப்பாட்டில்",
            description:
              "யார் பார்க்கலாம் என்பதை நீங்களே அனுமதித்து எப்போது வேண்டுமானாலும் நிறுத்தலாம்.",
          },
        ],
        howItWorksTitle: "நோயாளிகளுக்கு எப்படி வேலை செய்கிறது",
        howItWorksSubtitle: "உங்கள் UniCase உடல்நல அட்டையை உருவாக்க மூன்று எளிய படிகள்.",
        steps: [
          {
            number: "1",
            title: "உடல்நல அட்டையை உருவாக்குக",
            description: "உங்கள் பெயர், கைபேசி எண் மற்றும் பிறந்த தேதியுடன் பதிவு செய்து அட்டையைப் பெறுங்கள்.",
          },
          {
            number: "2",
            title: "பழைய அறிக்கைகளைச் சேர்க்கவும்",
            description: "மருந்துச் சீட்டுகள், ஸ்கேன் மற்றும் பரிசோதனைப் படங்களை அல்லது PDF-களைப் பதிவேற்றுங்கள்.",
          },
          {
            number: "3",
            title: "அனுமதித்த பிறகே பகிருங்கள்",
            description: "மருத்துவமனையில் QR குறியீட்டைக் காட்டி குறிப்பிட்ட நேரத்திற்கு மட்டும் அனுமதி அளியுங்கள்.",
          },
        ],
        readyTitle: "உங்கள் உடல்நல அட்டையை உருவாக்கத் தயாரா?",
        readyBody: "புதிதாகத் தொடங்குங்கள் அல்லது உங்கள் கணக்கில் உள்ள அட்டைகளைத் திறக்க உள்நுழைக.",
        primaryCta: "என் உடல்நல அட்டை பெறுக",
        secondaryCta: "உள்நுழைக",
      },
      doctors: {
        eyebrow: "சரிபார்க்கப்பட்ட மருத்துவர் பகுதி",
        title: "மருத்துவர்களுக்கு",
        subtitle: "நோயாளி அனுமதியுடன் தெளிவான மருத்துவப் பதிவுகள்.",
        note: "நோயாளி பதிவுகள் திறப்பதற்கு முன் சான்றிதழ் சரிபார்ப்பும் இரட்டைப் பாதுகாப்பு (MFA) உள்நுழைவும் கட்டாயம்.",
        bullets: [
          "உடல்நல அட்டையைப் பகிர்ந்த நோயாளிகளைத் தேடுங்கள் அல்லது QR குறியீட்டை ஸ்கேன் செய்யுங்கள்.",
          "மருத்துவ முடிவுகளை எடுப்பதற்கு முன் ஒவ்வாமை, உடல்நல அளவுகள் மற்றும் பழைய அறிக்கைகளைப் பாருங்கள்.",
          "மருந்தக பார்கோடுடன் கூடிய தெளிவான டிஜிட்டல் மருந்துச் சீட்டுகளை வழங்குங்கள்.",
        ],
        featuresTitle: "அனுமதி அடிப்படையிலான மருத்துவப் பராமரிப்பு",
        features: [
          {
            title: "விரைவான QR & அட்டைத் தேடல்",
            description:
              "நோயாளி அட்டையைப் பாதுகாப்பாகக் கண்டுபிடித்து அவர் அனுமதித்த பின் மட்டுமே பதிவுகளைத் திறங்கள்.",
          },
          {
            title: "ஒவ்வாமை & வரலாறு முதலில்",
            description:
              "சிகிச்சைக்கு முன் ஒவ்வாமை, அளவுகள், பழைய அறிக்கைகள் மற்றும் மருந்துகளைத் தெளிவாகப் பாருங்கள்.",
          },
          {
            title: "தெளிவான டிஜிட்டல் மருந்துச் சீட்டு",
            description:
              "நோயாளிகளும் மருந்தகங்களும் எளிதில் படிக்கும் பார்கோடுடன் மருந்துச் சீட்டுகளை வழங்குங்கள்.",
          },
        ],
        howItWorksTitle: "மருத்துவர் சரிபார்ப்பு முறை",
        howItWorksSubtitle: "நோயாளி நம்பிக்கையைப் பாதுகாக்க ஒவ்வொரு மருத்துவரும் ஒருமுறை சரிபார்க்கப்படுவார்.",
        steps: [
          {
            number: "1",
            title: "மருத்துவராக விண்ணப்பிக்கவும்",
            description: "மருத்துவர் விண்ணப்பப் பக்கத்தில் உங்கள் கணக்கைத் தொடங்கி மருத்துவமனையைத் தேர்ந்தெடுக்கவும்.",
          },
          {
            number: "2",
            title: "அடையாள & சான்றிதழ் பதிவேற்றம்",
            description: "மருத்துவப் பதிவு எண், அடையாள ஆவணம் மற்றும் சான்றிதழைச் சமர்ப்பிக்கவும்.",
          },
          {
            number: "3",
            title: "சரிபார்ப்பு & MFA உள்நுழைவு",
            description: "அங்கீகரிக்கப்பட்ட பின் இரட்டைப் பாதுகாப்பு உள்நுழைவை முடித்து மருத்துவர் பணியிடத்தைத் திறக்கவும்.",
          },
        ],
        readyTitle: "ஏற்கனவே சரிபார்க்கப்பட்ட மருத்துவரா?",
        readyBody: "உங்கள் சரிபார்ப்பு நிலையைப் பார்க்க அல்லது பகிரப்பட்ட நோயாளிகளைத் திறக்க உள்நுழைக.",
        primaryCta: "உள்நுழைக",
        secondaryCta: "மருத்துவராக விண்ணப்பிக்கவும்",
      },
      nurses: {
        eyebrow: "மருத்துவக் குழு பதிவுப் பகுதி",
        title: "செவிலியர்களுக்கு",
        subtitle: "மருத்துவமனை சரிபார்ப்புடன் கூடிய வரையறுக்கப்பட்ட வருகை மற்றும் உயிர் அளவீட்டு உதவி.",
        note: "மருத்துவமனை சரிபார்ப்பும் இரட்டைப் பாதுகாப்பு (MFA) உள்நுழைவும் முடிந்த பிறகே வருகை மற்றும் அளவுகள் திறக்கும்.",
        bullets: [
          "இன்றைய வருகைக்கு அனுமதி வழங்கிய நோயாளிகளைத் தெளிவாகப் பாருங்கள்.",
          "இரத்த அழுத்தம், வெப்பநிலை மற்றும் எடை போன்ற உடல்நல அளவுகளை எளிதாகப் பதிவு செய்யுங்கள்.",
          "மருத்துவர்கள் எளிதில் காணும் வகையில் ஒவ்வாமை மற்றும் காத்திருப்பு நிலையைக் குறியுங்கள்.",
        ],
        featuresTitle: "அமைதியான நோயாளி வரவேற்புக் கருவிகள்",
        features: [
          {
            title: "அனுமதி அடிப்படையிலான வரிசை",
            description:
              "இன்றைய வருகைக்கு அனுமதி வழங்கிய நோயாளிகளை மட்டுமே பாதுகாப்பாகப் பாருங்கள்.",
          },
          {
            title: "எளிய உடல்நல அளவீட்டுப் பதிவு",
            description:
              "இரத்த அழுத்தம், நாடித்துடிப்பு, வெப்பநிலை, உயரம் மற்றும் எடையை எளிதாகப் பதிவு செய்யுங்கள்.",
          },
          {
            title: "தெளிவான ஒவ்வாமை எச்சரிக்கைகள்",
            description:
              "மருத்துவர் பார்ப்பதற்கு முன் முக்கிய ஒவ்வாமை மற்றும் வருகைத் தயார் நிலையைக் காட்டுங்கள்.",
          },
        ],
        howItWorksTitle: "செவிலியர் இணைப்பு முறை",
        howItWorksSubtitle: "வரையறுக்கப்பட்ட அணுகல் மருத்துவப் பணியைப் பாதுகாப்பாகவும் விரைவாகவும் வைத்திருக்கிறது.",
        steps: [
          {
            number: "1",
            title: "செவிலியராக விண்ணப்பிக்கவும்",
            description: "செவிலியர் விண்ணப்பப் பக்கத்தில் உங்கள் கணக்கைத் தொடங்கி மருத்துவமனையைத் தேர்ந்தெடுக்கவும்.",
          },
          {
            number: "2",
            title: "சான்றிதழ்களைச் சமர்ப்பிக்கவும்",
            description: "பதிவு எண், மருத்துவமனை அடையாள ஆவணம் மற்றும் செவிலியர் சான்றிதழைப் பதிவேற்றவும்.",
          },
          {
            number: "3",
            title: "ஒப்புதல் & MFA உள்நுழைவு",
            description: "சரிபார்க்கப்பட்ட பிறகு இரட்டைப் பாதுகாப்பு உள்நுழைவுடன் வருகை மற்றும் அளவுகளைப் பதிவு செய்யலாம்.",
          },
        ],
        readyTitle: "அங்கீகரிக்கப்பட்ட மருத்துவக் குழுவில் உள்ளீர்களா?",
        readyBody: "உங்கள் செவிலியர் கணக்கில் உள்நுழைக அல்லது புதிய விண்ணப்பத்தைத் தொடங்குங்கள்.",
        primaryCta: "உள்நுழைக",
        secondaryCta: "செவிலியராக விண்ணப்பிக்கவும்",
      },
      hospitals: {
        eyebrow: "மருத்துவமனை நிர்வாகப் பகுதி",
        title: "மருத்துவமனைகள் மற்றும் கிளினிக்குகளுக்கு",
        subtitle: "உங்கள் சரிபார்க்கப்பட்ட மருத்துவர் மற்றும் செவிலியர் பட்டியலை நிர்வகிக்க ஒரே எளிய இடம்.",
        note: "மருத்துவமனை நிர்வாக அணுகலுக்கு ஆவணச் சரிபார்ப்பும் இரட்டைப் பாதுகாப்பு (MFA) உள்நுழைவும் தேவை.",
        bullets: [
          "உங்கள் மருத்துவமனையில் இணையும் மருத்துவர்கள் மற்றும் செவிலியர்களின் விண்ணப்பங்களைச் சரிபார்க்கவும்.",
          "மருத்துவமனை விவரங்களையும் பணியாளர் பட்டியலையும் புதுப்பித்து வைத்திருங்கள்.",
          "ஒவ்வொரு பதிவும் நோயாளியின் அனுமதியுடன் பாதுகாப்பாகப் பகிரப்படும்.",
        ],
        featuresTitle: "உங்கள் மருத்துவக் குழுவிற்கான தெளிவான மேற்பார்வை",
        features: [
          {
            title: "மருத்துவர் பட்டியல் சரிபார்ப்பு",
            description:
              "உங்கள் மருத்துவமனையில் இணைய வரும் மருத்துவர் கோரிக்கைகளை ஆய்வு செய்து அங்கீகரியுங்கள்.",
          },
          {
            title: "செவிலியர் குழு நிர்வாகம்",
            description:
              "மருத்துவமனை செவிலியர்களைச் சரிபார்த்து பணியாளர் பட்டியலை எப்போதும் துல்லியமாக வைத்திருங்கள்.",
          },
          {
            title: "அனுமதி அடிப்படையிலான பதிவு",
            description:
              "மருத்துவமனை விவரங்களைப் புதுப்பித்த நிலையில் வைத்திருக்கும்போது ஒவ்வொரு அணுகலும் பதிவு செய்யப்படும்.",
          },
        ],
        howItWorksTitle: "மருத்துவமனைப் பதிவு முறை",
        howItWorksSubtitle: "மூன்று படிகளில் உங்கள் மருத்துவமனையை UniCase-இல் இணைக்கவும்.",
        steps: [
          {
            number: "1",
            title: "மருத்துவமனையைப் பதிவு செய்க",
            description: "மருத்துவமனைப் பதிவுப் பக்கத்தில் அதிகாரப்பூர்வ நிர்வாக உள்நுழைவை உருவாக்கவும்.",
          },
          {
            number: "2",
            title: "அதிகாரப்பூர்வ ஆவணங்களைப் பதிவேற்றவும்",
            description: "பட்டியலிடப்பட்ட மருத்துவமனையைத் தேர்வு செய்து அல்லது புதியதைச் சேர்த்து ஆவணங்களை வழங்கவும்.",
          },
          {
            number: "3",
            title: "பணியாளர் பட்டியலை நிர்வகிக்கவும்",
            description: "ஒப்புதல் மற்றும் MFA முடிந்ததும் மருத்துவர் மற்றும் செவிலியர் கோரிக்கைகளை நிர்வகிக்கலாம்.",
          },
        ],
        readyTitle: "பதிவு செய்யப்பட்ட மருத்துவமனையை நிர்வகிக்கிறீர்களா?",
        readyBody: "காத்திருக்கும் பணியாளர் கோரிக்கைகளைப் பார்க்க உள்நுழைக அல்லது புதிய மருத்துவமனையைப் பதிவு செய்க.",
        primaryCta: "உள்நுழைக",
        secondaryCta: "மருத்துவமனையைப் பதிவு செய்க",
      },
    },
    directoryPicker: {
      searchLabel: "மருத்துவமனை, பகுதி அல்லது மருத்துவரைத் தேடுங்கள்",
      searchPlaceholder: "மருத்துவமனை, பகுதி, மருத்துவர் அல்லது பிரிவு பெயரைத் தட்டச்சு செய்யவும்",
      clearSearch: "தேடலை அழி",
      coimbatoreHeading: "கோயம்புத்தூர் மற்றும் சுற்றுவட்டார மருத்துவமனைகள்",
      allCitiesHeading: "செயலில் உள்ள அனைத்து மருத்துவமனைகள்",
      showOtherCities: "மற்ற நகரங்களைக் காட்டு",
      showCoimbatoreOnly: "கோயம்புத்தூர் & அருகிலுள்ளவை மட்டும்",
      doctorsAtHospitalTitle: "இந்த மருத்துவமனையில் உள்ள மருத்துவர்கள்",
      noHospitalsFound: "பொருந்தும் மருத்துவமனைகள் இல்லை. தேடலை அழிக்கவும் அல்லது மற்ற நகரங்களைப் பார்க்கவும்.",
      noDoctorsAtHospital: "இந்த மருத்துவமனையில் சரிபார்க்கப்பட்ட மருத்துவர்கள் இன்னும் பட்டியலிடப்படவில்லை.",
      loadingDirectory: "மருத்துவமனைகளும் மருத்துவர்களும் ஏற்றப்படுகின்றன...",
      skipForNow: "இப்போது தவிர்",
      selectedBadge: "தேர்ந்தெடுக்கப்பட்டது",
      changeHospital: "வேறு மருத்துவமனையைத் தேர்ந்தெடு",
      demoTestingNote: "இங்கே காட்டப்படும் மருத்துவமனைகளும் மருத்துவர்களும் சோதனைக்கான மாதிரித் தரவுகளாகும்.",
      demoDirectoryOnlyBadge: "மாதிரிப் பட்டியல் (நேரடி பகிர்விற்கு செயலில் உள்ள மருத்துவர் கணக்கு தேவை)",
    },
    register: {
      title: "என் உடல்நல அட்டை பெறுக",
      subtitle: "உங்கள் தனிப்பட்ட அட்டையை உருவாக்க சில எளிய கேள்விகளுக்குப் பதிலளிக்கவும்.",
      step1Title: "உங்கள் கணக்கை உருவாக்கவும்",
      step1Help: "யார் பதிவு செய்கிறார்கள் மற்றும் எப்படி உள்நுழைவது என்பதைத் தெரிவிக்கவும்.",
      whoIsThisFor: "இந்தக் கணக்கு யாருக்காக உருவாக்கப்படுகிறது?",
      rolePatientLabel: "எனக்காக (நோயாளி)",
      rolePatientDesc: "என் உடல்நல அட்டையையும் பதிவுகளையும் நானே நிர்வகிக்கிறேன்.",
      roleGuardianLabel: "குடும்ப உறுப்பினருக்காக (உதவியாளர்)",
      roleGuardianDesc: "பெற்றோர், குழந்தை அல்லது உறவினருக்கு உதவுகிறேன்.",
      emailLabel: "மின்னஞ்சல் முகவரி",
      emailPlaceholder: "you@example.com",
      passwordLabel: "கடவுச்சொல்",
      passwordPlaceholder: "குறைந்தது 8 எழுத்துகள்",
      passwordHint: "நினைவில் கொள்ளக்கூடிய குறைந்தது 8 எழுத்துகள் அல்லது எண்களைப் பயன்படுத்தவும்.",
      yourNameLabel: "உங்கள் முழுப் பெயர்",
      yourNamePlaceholder: "உங்கள் முழுப் பெயரை உள்ளிடவும்",
      phoneLabel: "கைபேசி எண்",
      phonePlaceholder: "10 இலக்க கைபேசி எண் (6–9 இல் தொடங்க வேண்டும்)",
      phoneHint: "கட்டாயம். இது +91 உடன் 10 இலக்கங்களாக சேமிக்கப்படும்.",
      patientPhoneLabel: "நோயாளியின் கைபேசி எண்",
      patientPhoneHint:
        "வயதுவந்தோர் உடல்நல அட்டைக்குக் கட்டாயம் (6–9 இல் தொடங்கும் 10 இலக்க எண்).",
      dependentNoPhoneNote:
        "குழந்தைகள் மற்றும் 18 வயதுக்குட்பட்டோருக்குத் தனி கைபேசி எண் தேவையில்லை.",
      birthTimeLabel: "பிறந்த நேரம்",
      birthTimeHint: "விருப்பத்தேர்வு — ஒரே பாதுகாவலரின் இரட்டைக் குழந்தைகளை வேறுபடுத்த உதவும்.",
      createAccountButton: "கணக்கு தொடங்கித் தொடர்க",
      creatingAccount: "உங்கள் கணக்கு உருவாக்கப்படுகிறது...",
      confirmEmailTitle: "முடிக்க உங்கள் மின்னஞ்சலைச் சரிபார்க்கவும்",
      confirmEmailBody:
        "உங்கள் மின்னஞ்சலுக்கு உறுதிப்படுத்தல் இணைப்பை அனுப்பியுள்ளோம். அந்த இணைப்பைத் தட்டிய பிறகு உள்நுழைந்து உங்கள் உடல்நல அட்டையை உருவாக்கவும்.",
      goToSignIn: "உள்நுழைவுப் பக்கத்திற்குச் செல்லவும்",
      step2Title: "நோயாளி விவரங்கள்",
      step2Help: "மருத்துவமனையில் உங்களைப் பாதுகாப்பாக அடையாளம் காண இவை அட்டையில் இடம்பெறும்.",
      patientNameLabel: "நோயாளியின் முழுப் பெயர்",
      patientNamePlaceholder: "மருத்துவமனைப் பதிவுகளில் உள்ள பெயர்",
      dobLabel: "பிறந்த தேதி",
      genderLabel: "பாலினம்",
      genderOptions: {
        female: "பெண்",
        male: "ஆண்",
        other: "மற்றவை",
        preferNotToSay: "குறிப்பிட விரும்பவில்லை",
      },
      isMinorLabel: "இந்த அட்டை கைக்குழந்தை அல்லது 18 வயதுக்குட்பட்ட குழந்தைக்குரியது",
      step3Title: "அடிப்படை உடல்நல விவரங்கள்",
      step3Help: "இப்போது தெரிந்தவற்றை மட்டும் சேர்க்கலாம். பின்னர் எப்போது வேண்டுமானாலும் மாற்றலாம்.",
      bloodGroupLabel: "இரத்த வகை",
      bloodGroupUnsure: "இன்னும் தெரியவில்லை",
      heightLabel: "உயரம் (செ.மீ)",
      heightPlaceholder: "எ.கா. 165",
      weightLabel: "எடை (கி.கி)",
      weightPlaceholder: "எ.கா. 62",
      addressLabel: "வீட்டு முகவரி",
      addressPlaceholder: "வீடு / தெரு, பகுதி, நகரம்",
      step4Title: "வழக்கமான மருத்துவமனை & மருத்துவர்",
      step4Help: "விருப்பத்தேர்வு — நீங்கள் வழக்கமாகச் செல்லும் மருத்துவமனையைத் தேர்ந்தெடுக்கலாம் அல்லது தவிர்க்கலாம்.",
      primaryHospitalLabel: "வழக்கமான மருத்துவமனை அல்லது கிளினிக்",
      primaryHospitalNone: "இன்னும் தேர்ந்தெடுக்கவில்லை",
      primaryDoctorLabel: "வழக்கமான மருத்துவர்",
      primaryDoctorNone: "இன்னும் தேர்ந்தெடுக்கவில்லை",
      submitCardButton: "என் உடல்நல அட்டையை உருவாக்கு",
      creatingCard: "உங்கள் உடல்நல அட்டை தயாராகிறது...",
      alreadyHaveAccount: "ஏற்கனவே உடல்நல அட்டை உள்ளதா? உள்நுழைக",
      errors: {
        fixBeforeContinuing: "தொடர்வதற்கு முன் கீழே உள்ள விவரங்களைச் சரிபார்க்கவும்",
        invalidEmail: "சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்.",
        invalidPhone: "தயவுசெய்து 10 இலக்க கைபேசி எண்ணை உள்ளிடவும்.",
        phoneExists: "இந்தத் தொலைபேசி எண் ஏற்கனவே மற்றொரு கணக்கில் பயன்படுத்தப்படுகிறது.",
        duplicateAdult:
          "இந்தப் பெயர், பிறந்த தேதி மற்றும் கைபேசி எண்ணுடன் ஏற்கனவே வயதுவந்தோர் அட்டை உள்ளது.",
        duplicateDependent:
          "இந்தப் பெயர் மற்றும் பிறந்த தேதியுடன் குழந்தை அட்டை ஏற்கனவே உங்கள் கணக்கில் உள்ளது.",
        passwordTooShort: "கடவுச்சொல் குறைந்தது 8 எழுத்துகள் இருக்க வேண்டும்.",
        nameRequired: "முழுப் பெயரை உள்ளிடவும்.",
        dobRequired: "பிறந்த தேதியை உள்ளிடவும்.",
        dobFuture: "பிறந்த தேதி எதிர்காலத் தேதியாக இருக்க முடியாது.",
        invalidMeasurements: "சரியான உயரம் மற்றும் எடை எண்களை உள்ளிடவும்.",
        accountExists: "இந்த மின்னஞ்சலில் ஏற்கனவே கணக்கு உள்ளது. உள்நுழைந்து பார்க்கவும்.",
        genericSignup:
          "இப்போது கணக்கை உருவாக்க முடியவில்லை. விவரங்களைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.",
        genericCreateCard:
          "உங்கள் உடல்நல அட்டையை இப்போது சேமிக்க முடியவில்லை. சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்.",
      },
    },
    login: {
      title: "UniCase-இல் உள்நுழைக",
      subtitle: "உங்கள் UniCase பணியிடத்தைத் திறக்க மின்னஞ்சல் மற்றும் கடவுச்சொல்லுடன் உள்நுழைக.",
      emailLabel: "மின்னஞ்சல் முகவரி",
      emailPlaceholder: "you@example.com",
      passwordLabel: "கடவுச்சொல்",
      passwordPlaceholder: "உங்கள் கடவுச்சொல்லை உள்ளிடவும்",
      submitButton: "உள்நுழைக",
      signingIn: "உள்நுழைகிறது...",
      noAccountYet: "UniCase-இல் புதியவரா?",
      createCardLink: "புதிய கணக்கை உருவாக்கவும்",
      errors: {
        missingFields: "உங்கள் மின்னஞ்சலையும் கடவுச்சொல்லையும் உள்ளிடவும்.",
        invalidCredentials:
          "மின்னஞ்சல் அல்லது கடவுச்சொல் பொருந்தவில்லை. சரிபார்த்து மீண்டும் முயற்சிக்கவும்.",
        emailNotConfirmed:
          "உள்நுழைவதற்கு முன் உங்கள் மின்னஞ்சலுக்கு அனுப்பிய இணைப்பை உறுதிப்படுத்தவும்.",
        rateLimited:
          "அதிக முறை தவறான முயற்சிகள் செய்யப்பட்டுள்ளன. தயவுசெய்து சில நிமிடங்கள் காத்திருந்து மீண்டும் முயற்சிக்கவும்.",
        profileLoadFailed:
          "நீங்கள் உள்நுழைந்துவிட்டீர்கள், ஆனால் உங்கள் கணக்குப் பங்கை இப்போது ஏற்ற முடியவில்லை. மீண்டும் முயற்சிக்கவும் அல்லது வெளியேறவும்.",
        generic:
          "இப்போது உள்நுழைய முடியவில்லை. சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்.",
      },
      roleHints: {
        patient: "நோயாளி அல்லது குடும்பப் பாதுகாவலராக உள்நுழைகிறீர்களா? உள்நுழைந்ததும் உங்கள் உடல்நல அட்டை திறக்கப்படும்.",
        doctor: "மருத்துவராக உள்நுழைகிறீர்களா? உங்கள் கணக்கு நிலையைச் சரிபார்த்து மருத்துவர் பக்கம் திறக்கப்படும்.",
        nurse: "செவிலியராக உள்நுழைகிறீர்களா? உங்கள் அணுகலைச் சரிபார்த்து செவிலியர் பக்கம் திறக்கப்படும்.",
        hospital: "மருத்துவமனை நிர்வாகியாக உள்நுழைகிறீர்களா? உங்கள் பங்கிற்கான நிர்வாகப் பக்கம் திறக்கப்படும்.",
      },
    },
    authGates: {
      doctorApply: {
        eyebrow: "மருத்துவர் இணைப்பு",
        title: "மருத்துவர் கணக்கு விண்ணப்பம்",
        body: "உங்கள் மருத்துவப் பதிவு எண், அடையாள ஆவணம் மற்றும் சான்றிதழைச் சரிபார்ப்பதற்காகச் சமர்ப்பிக்க உள்நுழைக அல்லது மருத்துவர் உள்நுழைவை உருவாக்கவும். சான்றிதழ் சரிபார்க்கப்பட்ட பிறகே மருத்துவர் அணுகல் திறக்கப்படும்.",
        secondaryCta: "மருத்துவராக விண்ணப்பிக்கவும்",
        stepsTitle: "அடுத்து என்ன நடக்கும்",
        steps: [
          {
            number: "1",
            title: "உள்நுழைக அல்லது கணக்கு தொடங்குக",
            description: "மருத்துவர் விண்ணப்பத்தைத் தொடங்க உங்கள் மின்னஞ்சல் மற்றும் கைபேசி எண்ணை உள்ளிடவும்.",
          },
          {
            number: "2",
            title: "சான்றிதழ்கள் & அடையாள ஆவணம்",
            description: "பதிவு எண், மருத்துவமனை, அடையாள ஆவணம் மற்றும் சான்றிதழைப் பதிவேற்றவும்.",
          },
          {
            number: "3",
            title: "சரிபார்ப்பு காத்திருப்பு",
            description: "சரிபார்ப்பு முடிந்து MFA உள்நுழைவு செய்த பிறகே மருத்துவர் அணுகல் திறக்கும்.",
          },
        ],
        backToGate: "பின் செல்க",
        signupTitle: "மருத்துவர் விண்ணப்ப உள்நுழைவை உருவாக்கவும்",
        signupSubtitle: "இது உங்கள் மருத்துவர் சரிபார்ப்பு விண்ணப்பத்திற்காக மட்டுமே உருவாக்கப்படுகிறது.",
        signupButton: "உள்நுழைவை உருவாக்கித் தொடர்க",
        creatingAccount: "உள்நுழைவு உருவாக்கப்படுகிறது...",
        emailConfirmTitle: "தொடர உங்கள் மின்னஞ்சலைச் சரிபார்க்கவும்",
        emailConfirmBody:
          "உங்கள் மின்னஞ்சலுக்கு உறுதிப்படுத்தல் இணைப்பை அனுப்பியுள்ளோம். உறுதிப்படுத்திய பின் உள்நுழைந்து ஆவணங்களைப் பதிவேற்றவும்.",
        goToSignIn: "மருத்துவர் உள்நுழைவுக்குச் செல்க",
      },
      nurseApply: {
        eyebrow: "செவிலியர் இணைப்பு",
        title: "செவிலியர் கணக்கு விண்ணப்பம்",
        body: "உங்கள் மருத்துவமனை இணைப்பு மற்றும் சான்றிதழ்களைச் சரிபார்ப்பதற்காகச் சமர்ப்பிக்க உள்நுழைக அல்லது செவிலியர் உள்நுழைவை உருவாக்கவும். சரிபார்க்கப்பட்ட செவிலியர்களுக்கு வருகை மற்றும் உயிர் அளவீடுகள் மட்டுமே திறக்கப்படும்.",
        secondaryCta: "செவிலியராக விண்ணப்பிக்கவும்",
        stepsTitle: "அடுத்து என்ன நடக்கும்",
        steps: [
          {
            number: "1",
            title: "உள்நுழைக அல்லது கணக்கு தொடங்குக",
            description: "செவிலியர் விண்ணப்பத்தைத் தொடங்க மின்னஞ்சல் மற்றும் கைபேசி எண்ணைப் பயன்படுத்தவும்.",
          },
          {
            number: "2",
            title: "மருத்துவமனை & சான்றிதழ்",
            description: "உங்கள் மருத்துவமனையைத் தேர்ந்தெடுத்து அடையாள ஆவணத்தையும் சான்றிதழையும் பதிவேற்றவும்.",
          },
          {
            number: "3",
            title: "வரையறுக்கப்பட்ட அணுகல்",
            description: "ஒப்புதல் மற்றும் MFA முடிந்ததும் வருகை மற்றும் அளவுப் பதிவு மட்டும் திறக்கும்.",
          },
        ],
        backToGate: "பின் செல்க",
        signupTitle: "செவிலியர் விண்ணப்ப உள்நுழைவை உருவாக்கவும்",
        signupSubtitle: "இது உங்கள் செவிலியர் சரிபார்ப்பு விண்ணப்பத்திற்காக மட்டுமே உருவாக்கப்படுகிறது.",
        signupButton: "உள்நுழைவை உருவாக்கித் தொடர்க",
        creatingAccount: "உள்நுழைவு உருவாக்கப்படுகிறது...",
        emailConfirmTitle: "தொடர உங்கள் மின்னஞ்சலைச் சரிபார்க்கவும்",
        emailConfirmBody:
          "உங்கள் மின்னஞ்சலுக்கு உறுதிப்படுத்தல் இணைப்பை அனுப்பியுள்ளோம். உறுதிப்படுத்திய பின் உள்நுழைந்து சான்றிதழ்களைப் பதிவேற்றவும்.",
        goToSignIn: "செவிலியர் உள்நுழைவுக்குச் செல்க",
      },
      hospitalRegister: {
        eyebrow: "மருத்துவமனை இணைப்பு",
        title: "மருத்துவமனைப் பதிவு",
        body: "உங்கள் மருத்துவமனையைப் பதிவு செய்யவும், அதிகாரப்பூர்வ ஆவணங்களைப் பதிவேற்றவும், மருத்துவர் மற்றும் செவிலியர் பட்டியலை நிர்வகிக்கவும் உள்நுழைக அல்லது மருத்துவமனை உள்நுழைவை உருவாக்கவும்.",
        secondaryCta: "மருத்துவமனையைப் பதிவு செய்க",
        stepsTitle: "அடுத்து என்ன நடக்கும்",
        steps: [
          {
            number: "1",
            title: "உள்நுழைக அல்லது கணக்கு தொடங்குக",
            description: "அங்கீகரிக்கப்பட்ட மருத்துவமனைப் பிரதிநிதி மின்னஞ்சல் மற்றும் கைபேசி எண்ணுடன் தொடங்கவும்.",
          },
          {
            number: "2",
            title: "மருத்துவமனை விவரம் & ஆவணம்",
            description: "மருத்துவமனை விவரங்களைத் தேர்ந்தெடுத்து அல்லது சேர்த்துப் பதிவு ஆவணத்தைப் பதிவேற்றவும்.",
          },
          {
            number: "3",
            title: "மருத்துவர் பட்டியல் அமைப்பு",
            description: "ஒப்புதல் மற்றும் MFA முடிந்ததும் மருத்துவர் மற்றும் செவிலியர் பட்டியலை நிர்வகிக்கவும்.",
          },
        ],
        backToGate: "பின் செல்க",
        signupTitle: "மருத்துவமனை நிர்வாக உள்நுழைவை உருவாக்கவும்",
        signupSubtitle: "இது உங்கள் மருத்துவமனைப் பதிவைச் சமர்ப்பிப்பதற்காக மட்டுமே உருவாக்கப்படுகிறது.",
        signupButton: "உள்நுழைவை உருவாக்கித் தொடர்க",
        creatingAccount: "உள்நுழைவு உருவாக்கப்படுகிறது...",
        emailConfirmTitle: "தொடர உங்கள் மின்னஞ்சலைச் சரிபார்க்கவும்",
        emailConfirmBody:
          "உங்கள் மின்னஞ்சலுக்கு உறுதிப்படுத்தல் இணைப்பை அனுப்பியுள்ளோம். உறுதிப்படுத்திய பின் உள்நுழைந்து மருத்துவமனைப் பதிவை முடிக்கவும்.",
        goToSignIn: "மருத்துவமனை உள்நுழைவுக்குச் செல்க",
      },
    },
    healthCard: {
      pageTitle: "என் உடல்நல அட்டை",
      pageSubtitle: "மருத்துவமனையில் இந்த அட்டையைக் காட்டுங்கள் அல்லது அச்சிட்டு எடுத்துச் செல்லுங்கள்.",
      cardHeading: "UniCase உடல்நல அட்டை",
      cardNumberLabel: "உடல்நல அட்டை எண்",
      dobLabel: "பிறந்த தேதி",
      bloodGroupLabel: "இரத்த வகை",
      genderLabel: "பாலினம்",
      clinicLabel: "வழக்கமான மருத்துவமனை",
      doctorLabel: "வழக்கமான மருத்துவர்",
      minorLabel: "18 வயதுக்குட்பட்ட குழந்தை",
      notSet: "இன்னும் சேர்க்கப்படவில்லை",
      qrCaption: "மருத்துவருடன் பகிரும்போது இந்த QR குறியீட்டைக் காட்டுங்கள்",
      printCard: "அட்டையை அச்சிடுக",
      copyNumber: "அட்டை எண்ணை நகலெடு",
      copiedNumber: "அட்டை எண் நகலெடுக்கப்பட்டது",
      updateDetails: "விவரங்களை மாற்று",
      addAnotherCard: "குடும்ப அட்டை சேர்",
      selectCardLabel: "பார்க்கும் அட்டை",
      noCardTitle: "உங்களிடம் இன்னும் உடல்நல அட்டை இல்லை",
      noCardBody:
        "உங்கள் அதிகாரப்பூர்வ உடல்நல அட்டை எண்ணையும் QR குறியீட்டையும் பெற சில எளிய கேள்விகளுக்குப் பதிலளிக்கவும்.",
      createCardAction: "என் உடல்நல அட்டையை உருவாக்கு",
      editTitle: "உடல்நல அட்டை விவரங்களை மாற்று",
      editSuccess: "உங்கள் உடல்நல அட்டை விவரங்கள் புதுப்பிக்கப்பட்டன.",
      recordsTabTitle: "என் பதிவுகள்",
      recordsTabBody:
        "உங்கள் மருந்துச் சீட்டுகள், அறிக்கைகள், குடும்ப வரலாறு மற்றும் உயிர் அளவீடுகளை ஒரே இடத்தில் வைத்திருங்கள்.",
      shareTabTitle: "மருத்துவருடன் பகிர்",
      shareTabBody:
        "மருத்துவர் அனுமதி கோரிக்கைகளும் உங்கள் \"ஆம், அனுமதி\" / \"இல்லை, அனுமதிக்காதே\" விருப்பங்களும் அடுத்த கட்டத்தில் இங்கே இணைக்கப்படும்.",
      helpTabTitle: "உதவி & தனியுரிமை",
      helpTabBody: "UniCase உங்கள் உடல்நல விவரங்களைப் பாதுகாக்கும் எளிய முறை.",
      helpHowCardWorksTitle: "என் உடல்நல அட்டை எப்படி செயல்படுகிறது",
      helpHowCardWorksBody:
        "உங்கள் உடல்நல அட்டை எண் சர்வரால் பாதுகாப்பாக உருவாக்கப்படுகிறது. இந்தப் பக்கத்தை அச்சிடலாம் அல்லது கைபேசியில் QR குறியீட்டைக் காட்டலாம்.",
      helpConsentTitle: "யார் பார்க்கலாம் என்பதை நீங்களே முடிவு செய்கிறீர்கள்",
      helpConsentBody:
        "நீங்கள் \"ஆம், அனுமதி\" என்று தேர்ந்தெடுத்தால் மட்டுமே மருத்துவர்கள் பார்க்க முடியும். UniCase தகவல்களை ஒழுங்குபடுத்துகிறது; மருத்துவ முடிவுகள் அனைத்தும் மருத்துவரின் கையில்.",
      goToMyCard: "என் உடல்நல அட்டையைப் பார்",
      primaryDoctorSectionTitle: "வழக்கமான மருத்துவமனை மற்றும் மருத்துவர்",
      primaryDoctorChangeNote:
        "உங்கள் வழக்கமான மருத்துவரை மாற்றினாலோ நீக்கினாலோ, பழைய மருத்துவரின் பட்டியலிலிருந்து உடனடியாக நீக்கப்படுவீர்கள். ஏற்கனவே வழங்கிய பகிர்வு அனுமதி, நீங்கள் \"பகிர்வதை நிறுத்து\" என்று பகிர் பக்கத்தில் தட்டும் வரை தொடரும்.",
      primaryDoctorManageShareLink: "பகிர்வு அமைப்புகளுக்குச் செல்",
      removeDoctorButton: "வழக்கமான மருத்துவரை நீக்கு",
    },
    records: {
      pageTitle: "என் பதிவுகள்",
      pageSubtitle: "உங்கள் மருந்துச் சீட்டுகள், ஆய்வக அறிக்கைகள் மற்றும் ஸ்கேன்கள் — தனிப்பட்ட முறையில் சேமிக்கப்படுகின்றன.",
      addReportButton: "அறிக்கை சேர்",
      familyHistoryButton: "குடும்ப வரலாறு",
      vitalsButton: "உயிர் அளவீடுகள்",
      searchPlaceholder: "அறிக்கை பெயர், மருத்துவர் அல்லது குறிப்பு மூலம் தேடுக",
      filterTypeLabel: "வகை",
      filterAllTypes: "எல்லா வகைகளும்",
      filterDateLabel: "தேதி",
      filterHospitalLabel: "மருத்துவமனை",
      filterAllHospitals: "எல்லா மருத்துவமனைகளும்",
      clearFilters: "வடிகட்டிகளை நீக்கு",
      addedByYou: "நீங்கள் சேர்த்தது",
      addedByDoctor: "மருத்துவர் {name} சேர்த்தது",
      addedByFamily: "குடும்ப உதவியாளர் சேர்த்தது",
      addedByClinic: "மருத்துவக் குழு சேர்த்தது",
      viewFile: "திற",
      zoomIn: "பெரிதாக்கு",
      zoomOut: "சிறிதாக்கு",
      zoomReset: "இயல்பு",
      downloadFile: "கோப்பைப் பதிவிறக்கு",
      openInNewTab: "முழுப் பார்வையில் திற",
      signedUrlNote: "தனிப்பட்ட இணைப்பு {seconds} வினாடிகளில் தானாக முடியும்",
      signedUrlExpired: "உங்கள் தனியுரிமையைப் பாதுகாக்க இணைப்பு நேரம் முடிந்தது.",
      refreshLink: "இணைப்பைப் புதுப்பி",
      loadingFile: "தனிப்பட்ட முன்னோட்டம் திறக்கப்படுகிறது...",
      fileLoadError:
        "இந்தக் கோப்பை இப்போது திறக்க முடியவில்லை. இணைப்பைப் புதுப்பி தட்டவும்.",
      noRecordsTitle: "இன்னும் அறிக்கைகள் சேர்க்கப்படவில்லை",
      noRecordsBody:
        "புகைப்படம் சேர்ப்பது போல எளிமையானது. உங்கள் முதல் மருந்துச் சீட்டு அல்லது அறிக்கையைச் சேர்க்க \"அறிக்கை சேர்\" தட்டவும்.",
      noFilterMatchTitle: "பொருந்தும் அறிக்கைகள் இல்லை",
      noFilterMatchBody:
        "வடிகட்டிகளை நீக்கிவிட்டு வேறொரு சொல்லால் தேடிப் பாருங்கள்.",
      categories: {
        prescription: "மருந்துச் சீட்டு",
        lab_report: "ஆய்வக அறிக்கை",
        scan_xray: "எக்ஸ்-ரே / ஸ்கேன்",
        discharge_summary: "மருத்துவமனை வெளியேற்றம்",
        vaccination: "தடுப்பூசி",
        surgery_record: "அறுவை சிகிச்சை",
        allergy_record: "ஒவ்வாமை குறிப்பு",
        insurance: "காப்பீடு",
        other: "மற்றவை",
      },
      upload: {
        title: "அறிக்கை சேர்",
        subtitle: "புகைப்படம் சேர்ப்பது போல — வகையைத் தேர்ந்தெடுத்து கோப்பைச் சேமிக்கவும்.",
        step1Title: "இது எந்த வகை அறிக்கை?",
        step1Help: "பொருத்தமான கட்டத்தைத் தேர்ந்தெடுக்கவும்.",
        step2Title: "புகைப்படம் எடுக்கவும் அல்லது கோப்புகளைத் தேர்ந்தெடுக்கவும்",
        step2Help: "ஒன்று அல்லது பல புகைப்படங்கள், PDF அல்லது ஸ்கேன்களைச் சேர்க்கலாம்.",
        takePhotoButton: "புகைப்படம் எடு",
        chooseFilesButton: "கோப்புகளைத் தேர்ந்தெடு",
        dropHereText: "அல்லது கணினியில் கோப்புகளை இங்கே இழுத்து விடவும்",
        supportedFormatsHint:
          "JPG, PNG, HEIC, PDF, DOC/DOCX, DICOM (.dcm), மற்றும் ஆடியோ (அதிகபட்சம் 50 MB).",
        selectedFilesTitle: "சேமிக்கத் தயாராக உள்ள கோப்புகள்",
        step3Title: "அறிக்கைக்குப் பெயரும் தேதியும் கொடுக்கவும்",
        step3Help: "எளிமையான பெயர் பின்னர் விரைவில் தேட உதவும்.",
        reportTitleLabel: "அறிக்கை தலைப்பு",
        reportTitlePlaceholder: "எ.கா. சர்க்கரை பரிசோதனை அல்லது காய்ச்சல் மருந்துச் சீட்டு",
        reportDateLabel: "அறிக்கை தேதி",
        moreDetailsToggle: "கூடுதல் விவரங்கள் (மருத்துவமனை, மருத்துவர், குறிப்புகள்)",
        hospitalLabel: "மருத்துவமனை அல்லது கிளினிக்",
        hospitalNone: "பட்டியலில் இல்லை / தவிர்",
        doctorLabel: "மருத்துவர் பெயர்",
        doctorPlaceholder: "எ.கா. மரு. பிரியா நாயர்",
        tagsLabel: "குறிச்சொற்கள் (காற்புள்ளியால் பிரிக்கவும்)",
        tagsPlaceholder: "எ.கா. இரத்தப் பரிசோதனை, பரிசோதனை",
        notesLabel: "உங்களுக்கான குறிப்புகள்",
        notesPlaceholder: "இந்த வருகையைப் பற்றி நினைவில் கொள்ள வேண்டியவை",
        uploadButton: "அறிக்கையைச் சேமி",
        uploadingLabel: "சேமிக்கப்படுகிறது...",
        progressWaiting: "காத்திருக்கிறது",
        progressUploading: "பதிவேற்றப்படுகிறது...",
        progressDone: "சேமிக்கப்பட்டது",
        progressError: "சேமிக்க முடியவில்லை",
        successTitle: "உங்கள் அறிக்கை பாதுகாப்பாகச் சேமிக்கப்பட்டது",
        successBody: "நீங்களும் நீங்கள் அனுமதிக்கும் நபர்களும் மட்டுமே இதைத் திறக்க முடியும்.",
        viewMyRecords: "என் பதிவுகளைப் பார்",
        addAnotherReport: "மற்றொரு அறிக்கை சேர்",
        errors: {
          tooLarge:
            "\"{name}\" {size} MB அளவுள்ளது; இது 50 MB வரம்பை விடப் பெரியது. சிறிய கோப்பைத் தேர்ந்தெடுக்கவும்.",
          unsupportedType:
            "\"{name}\" கோப்பு வகையைப் பாதுகாப்பாகத் திறக்க முடியாது. JPG, PNG, HEIC, PDF, DOC/DOCX, DICOM (.dcm) அல்லது ஆடியோ தேர்ந்தெடுக்கவும்.",
          emptyFile: "\"{name}\" காலியாக உள்ளது. வேறொரு கோப்பைத் தேர்ந்தெடுக்கவும்.",
          noFilesSelected: "முதலில் குறைந்தது ஒரு புகைப்படம் அல்லது கோப்பைத் தேர்ந்தெடுக்கவும்.",
          titleRequired: "இந்த அறிக்கைக்கு ஒரு சிறிய தலைப்பை உள்ளிடவும்.",
          uploadFailed:
            "\"{name}\" இப்போது சேமிக்க முடியவில்லை. இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.",
        },
      },
    },
    familyHistory: {
      pageTitle: "குடும்ப உடல்நல வரலாறு",
      pageSubtitle: "தேவைப்படும்போது மருத்துவருடன் பகிர உதவும் குடும்ப விவரங்கள்.",
      promptHeading: "உங்கள் குடும்பத்தில் யாருக்கெல்லாம் இது இருந்துள்ளது...?",
      quickChipsLabel: "தொடங்க ஒரு பொதுவான நிலையைத் தட்டவும்",
      chips: {
        diabetes: "சர்க்கரை நோய்",
        heartDisease: "இதய நோய்",
        bloodPressure: "இரத்த அழுத்தம்",
        cancer: "புற்றுநோய்",
        asthma: "ஆஸ்துமா",
        other: "மற்றவை",
      },
      conditionLabel: "உடல்நல நிலை",
      conditionPlaceholder: "உடல்நல நிலையின் பெயரை உள்ளிடவும்",
      relationLabel: "குடும்ப உறுப்பினர்",
      relations: {
        mother: "அம்மா",
        father: "அப்பா",
        sister: "சகோதரி",
        brother: "சகோதரர்",
        grandmother: "பாட்டி",
        grandfather: "தாத்தா",
        auntUncle: "அத்தை / மாமா",
        other: "மற்ற உறவினர்",
      },
      onsetAgeLabel: "கண்டறியப்பட்ட வயது",
      onsetAgePlaceholder: "எ.கா. 52",
      notesLabel: "குறிப்புகள்",
      notesPlaceholder: "நினைவில் உள்ள விவரங்கள்",
      addButton: "குடும்ப வரலாற்றில் சேர்",
      savingButton: "சேமிக்கப்படுகிறது...",
      hereditaryLabel: "பரம்பரை",
      hereditaryHint: "குடும்பத்தில் ஒன்றுக்கு மேற்பட்டவர்களுக்கு உள்ளது",
      ageYears: "சுமார் {age} வயதில் கண்டறியப்பட்டது",
      emptyTitle: "குடும்ப வரலாறு இன்னும் சேர்க்கப்படவில்லை",
      emptyBody:
        "உங்கள் குடும்பத்தில் உள்ள உடல்நல நிலைகளைக் குறிக்க மேலே உள்ள ஒன்றைத் தட்டவும்.",
      errorRequired: "குடும்ப உறுப்பினரைத் தேர்ந்தெடுத்து நிலையை உள்ளிடவும்.",
      errorInvalidAge: "0 முதல் 120 வரை சரியான வயதை உள்ளிடவும்.",
      errorSave: "இப்போது இதைச் சேமிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.",
      backToRecords: "என் பதிவுகளுக்குத் திரும்பு",
    },
    vitals: {
      pageTitle: "உயிர் அளவீடுகள்",
      pageSubtitle: "இரத்த அழுத்தம், நாடித்துடிப்பு, வெப்பநிலை அல்லது எடையை எப்போது வேண்டுமானாலும் பதிவு செய்யுங்கள்.",
      formTitle: "இன்றைய அளவீட்டைச் சேர்",
      dateLabel: "தேதி",
      bpSystolicLabel: "மேல் இரத்த அழுத்தம்",
      bpDiastolicLabel: "கீழ் இரத்த அழுத்தம்",
      pulseLabel: "நாடித்துடிப்பு (bpm)",
      temperatureLabel: "வெப்பநிலை (°C)",
      heightLabel: "உயரம் (செ.மீ)",
      weightLabel: "எடை (கி.கி)",
      saveButton: "அளவீட்டைச் சேமி",
      savingButton: "சேமிக்கப்படுகிறது...",
      chartTitle: "சமீபத்திய போக்கு",
      chartSubtitle: "உங்கள் சமீபத்திய இரத்த அழுத்தம் மற்றும் நாடித்துடிப்பு",
      chartEmpty: "போக்கு வரைபடத்தைப் பார்க்க குறைந்தது ஒரு அளவீட்டைச் சேர்க்கவும்.",
      bpLabel: "இரத்த அழுத்தம்",
      pulseUnit: "bpm",
      tempUnit: "°C",
      heightUnit: "செ.மீ",
      weightUnit: "கி.கி",
      historyTitle: "சேமிக்கப்பட்ட அளவீடுகள்",
      emptyTitle: "இன்னும் அளவீடுகள் இல்லை",
      emptyBody:
        "காலப்போக்கில் கண்காணிக்க மேலே இரத்த அழுத்தம், நாடித்துடிப்பு அல்லது எடையைச் சேர்க்கவும்.",
      errorAtLeastOne: "சேமிப்பதற்கு முன் குறைந்தது ஒரு அளவீட்டை உள்ளிடவும்.",
      errorOutOfRange: "எண்கள் இயல்பான மருத்துவ வரம்பிற்குள் உள்ளதா எனச் சரிபார்க்கவும்.",
      errorSave: "இந்த அளவீட்டை இப்போது சேமிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.",
      backToRecords: "என் பதிவுகளுக்குத் திரும்பு",
    },
    share: {
      pageTitle: "மருத்துவருடன் பகிர்",
      pageSubtitle:
        "நீங்கள் \"ஆம், அனுமதி\" என்று தட்டினால் மட்டுமே மருத்துவர்களும் செவிலியர்களும் என் பதிவுகளைப் பார்க்க முடியும்.",
      pendingTitle: "உங்கள் பதிலுக்காகக் காத்திருக்கிறது",
      pendingEmpty: "தற்போது எந்த மருத்துவரும் அனுமதி கேட்கவில்லை.",
      requestPrompt: "{hospital} மருத்துவமனையைச் சேர்ந்த {name} உங்கள் பதிவுகளைப் பார்க்க அனுமதி கேட்கிறார்.",
      clinicRequestPrompt: "{hospital} செவிலியர் குழு உங்கள் அட்டை மற்றும் உயிர் அளவீடுகளைப் பார்க்க அனுமதி கேட்கிறது.",
      reasonLabel: "காரணம்",
      durationLabel: "எவ்வளவு நேரம் பகிர வேண்டும்",
      durationToday: "1 நாள் (24 மணி நேரம்)",
      durationWeek: "7 நாட்களுக்கு",
      durationMonth: "30 நாட்களுக்கு",
      durationUntilStop: "நான் நிறுத்தும் வரை",
      scopeLabel: "எதைப் பகிர வேண்டும்",
      scopeAll: "எல்லாம் (அனைத்துப் பதிவுகள், குடும்ப வரலாறு & அளவீடுகள்)",
      scopePick: "தேவைப்படும் வகைகளை மட்டும் தேர்வு செய்",
      scopeNurseLimited: "வரையறுக்கப்பட்ட வருகை & உயிர் அளவீடுகள் மட்டும்",
      scopeSummaryAll: "எல்லாம்",
      scopeSummaryLimited: "வருகை & உயிர் அளவீடுகள் மட்டும்",
      passwordLabel: "உங்கள் கடவுச்சொல்லால் உறுதிப்படுத்தவும்",
      passwordPlaceholder: "உங்கள் கணக்கு கடவுச்சொல்லை உள்ளிடவும்",
      passwordHint: "உங்கள் கைபேசியில் வேறொருவர் அனுமதி வழங்காமல் தடுக்க கடவுச்சொல் கேட்கப்படுகிறது.",
      passwordWrong: "கடவுச்சொல் தவறாக உள்ளது. எதுவும் பகிரப்படவில்லை.",
      activeTitle: "தற்போது பகிரப்பட்டுள்ளவர்கள்",
      activeEmptyTitle: "உங்கள் பதிவுகள் உங்களிடம் மட்டுமே உள்ளன",
      activeEmptyBody:
        "தற்போது குடும்பத்திற்கு வெளியே யாருக்கும் அனுமதி இல்லை. கீழே மருத்துவருடன் பகிரலாம்.",
      stopSharing: "பகிர்வதை நிறுத்து",
      sharedSince: "பகிரப்பட்ட தேதி: {date}",
      expiresOn: "முடியும் தேதி: {date}",
      noExpiry: "நீங்கள் நிறுத்தும் வரை செயல்பாட்டில் இருக்கும்",
      proactiveTitle: "மருத்துவருடன் பகிர்",
      proactiveHelp:
        "வருகைக்கு முன் அல்லது மருத்துவமனையில் சரிபார்க்கப்பட்ட மருத்துவரைத் தேர்ந்தெடுக்கவும்.",
      selectDoctorLabel: "சரிபார்க்கப்பட்ட மருத்துவரைத் தேர்ந்தெடு",
      selectDoctorPlaceholder: "மருத்துவரைத் தேர்ந்தெடுக்கவும்...",
      shareNowButton: "ஆம், அனுமதி",
      sharingSaved: "இந்த மருத்துவருக்குப் பகிர்வு தொடங்கப்பட்டது.",
      sharingStopped: "பகிர்வு நிறுத்தப்பட்டது. இனி இந்த மருத்துவர் பார்க்க முடியாது.",
      sharingDenied: "கோரிக்கை மறுக்கப்பட்டது. எதுவும் பகிரப்படவில்லை.",
      errorLoad: "பகிர்வு விவரங்களை இப்போது ஏற்ற முடியவில்லை.",
      errorAction: "பகிர்வை இப்போது மாற்ற முடியவில்லை. மீண்டும் முயற்சிக்கவும்.",
      extraCategories: {
        allergies: "ஒவ்வாமைகள்",
        conditions: "நீண்டகால நோய்கள்",
        medicines: "மருந்துகள்",
        surgeries: "அறுவை சிகிச்சைகள்",
        vaccinations: "தடுப்பூசிகள்",
        visits: "மருத்துவர் வருகைகள்",
        clinical_notes: "மருத்துவக் குறிப்புகள்",
      },
      noNotNow: "இல்லை, இப்போது வேண்டாம்",
      primaryDoctorYesAllow: "ஆம், {doctor} என் பதிவுகளைப் பார்க்க அனுமதிக்கிறேன்",
      primaryDoctorConsentTitle: "{doctor} உங்கள் பதிவுகளைப் பார்க்க அனுமதிக்கலாமா?",
      primaryDoctorConsentBody:
        "{doctor} அவர்களைத் தேர்ந்தெடுத்தால் பெயர், வயது மற்றும் உடல்நல அட்டை எண் மட்டுமே அவர்களின் பட்டியலில் தோன்றும். நீங்கள் \"ஆம், அனுமதி\" தட்டும் வரை மருத்துவப் பதிவுகள் தனிப்பட்டதாகவே இருக்கும்.",
      primaryDoctorNoNote:
        "உங்கள் பதிவுகள் தனிப்பட்டதாகவே இருக்கும். \"நீங்கள் {doctor} அவர்களை உங்கள் மருத்துவராகத் தேர்ந்தெடுத்தீர்கள்\" என்ற காத்திருக்கும் கோரிக்கையை பகிர் பக்கத்தில் சேர்ப்போம்.",
      primaryDoctorDemoNote:
        "இந்த மருத்துவர் தற்போது பட்டியல் பதிவாக மட்டுமே உள்ளார். இப்போது வழக்கமான மருத்துவராகச் சேமித்து, அவர்கள் சரிபார்க்கப்பட்ட கணக்குப் பெற்றதும் பதிவுகளைப் பகிரலாம்.",
      primaryDoctorPickCategoryError: "பகிர குறைந்தது ஒரு பதிவு வகையைத் தேர்ந்தெடுக்கவும்.",
      primaryDoctorGrantFailedAfterCard:
        "உங்கள் உடல்நல அட்டை சேமிக்கப்பட்டது, ஆனால் பகிர்வை இப்போது தொடங்க முடியவில்லை. பகிர் பக்கத்திலிருந்து தொடங்கலாம்.",
    },
    doctor: {
      title: "மருத்துவர் பக்கம்",
      subtitle: "நோயாளியின் உடல்நல அட்டை எண்ணை உள்ளிடவும் அல்லது QR ஸ்கேன் செய்யவும்.",
      searchLabel: "நோயாளியின் உடல்நல அட்டை எண்ணை உள்ளிடவும்",
      searchPlaceholder: "நோயாளியின் உடல்நல அட்டை எண் (UCN-XXXX-XXXX-C)",
      searchButton: "அட்டையைத் தேடு",
      scanQrButton: "QR ஸ்கேன்",
      onboardingTitle: "மருத்துவர் கணக்கிற்கு விண்ணப்பிக்கவும்",
      onboardingSubtitle:
        "நிர்வாகி உங்கள் தகுதிகளைச் சரிபார்க்க மருத்துவப் பதிவு எண் மற்றும் சான்றிதழ்களைச் சமர்ப்பிக்கவும்.",
      applyTitle: "மருத்துவர் கணக்கு விண்ணப்பம்",
      applySubtitle:
        "சரிபார்ப்பிற்காக உங்கள் அடையாள அட்டை மற்றும் பயிற்சி சான்றிதழைப் பதிவேற்றவும்.",
      applyActionLink: "மருத்துவராக விண்ணப்பி",
      nurseApplyTitle: "செவிலியர் கணக்கு விண்ணப்பம்",
      nurseApplySubtitle:
        "மருத்துவமனை நிர்வாகி ஒப்புதலுக்கு உங்கள் அடையாள அட்டை மற்றும் சான்றிதழைப் பதிவேற்றவும்.",
      displayNameLabel: "முழுப் பெயர்",
      displayNamePlaceholder: "மரு. பிரியா நாயர்",
      regNoLabel: "மருத்துவப் பதிவு எண்",
      regNoPlaceholder: "எ.கா. TNMC-12345",
      councilLabel: "மருத்துவ / செவிலியர் கவுன்சில்",
      councilPlaceholder: "எ.கா. தமிழ்நாடு மருத்துவக் கவுன்சில்",
      specialtyLabel: "சிறப்புப் பிரிவு",
      hospitalLabel: "மருத்துவமனை அல்லது கிளினிக்",
      selectHospitalPlaceholder: "மருத்துவமனையைத் தேர்ந்தெடுக்கவும்...",
      officialEmailLabel: "அதிகாரப்பூர்வ மின்னஞ்சல்",
      officialEmailPlaceholder: "doctor@hospital.org",
      phoneLabel: "தொலைபேசி எண்",
      phonePlaceholder: "10 இலக்க எண்",
      idDocLabel: "அடையாள அட்டை (PDF, JPG, PNG)",
      certDocLabel: "பயிற்சி / பதிவு சான்றிதழ் (PDF, JPG, PNG)",
      docHelpHint: "உங்களுக்கும் சரிபார்ப்பாளருக்கும் மட்டுமே தெரியும் பாதுகாப்பான பெட்டகத்தில் சேமிக்கப்படும்.",
      missingDocsError: "அடையாள அட்டை மற்றும் சான்றிதழ் இரண்டையும் தேர்ந்தெடுக்கவும்.",
      submitCredentialsButton: "விண்ணப்பத்தைச் சமர்ப்பி",
      submittingCredentials: "அனுப்பப்படுகிறது...",
      pendingTitle: "உங்கள் சான்றிதழ்களைச் சரிபார்க்கிறோம்.",
      pendingBody:
        "உங்கள் சான்றிதழ்களைச் சரிபார்க்கிறோம். ஒப்புதல் கிடைத்ததும் மின்னஞ்சல் வரும்.",
      rejectedTitle: "விண்ணப்பம் ஏற்கப்படவில்லை",
      rejectedReasonLabel: "காரணம்",
      suspendedTitle: "கணக்கு இடைநிறுத்தப்பட்டது",
      suspendedBody:
        "உங்கள் மருத்துவர் அணுகல் தற்போது நிறுத்தப்பட்டுள்ளது. நிர்வாகியைத் தொடர்பு கொள்ளவும்.",
      notDoctorTitle: "மருத்துவர் பக்கம்",
      notDoctorBody:
        "இந்தப் பக்கம் சரிபார்க்கப்பட்ட மருத்துவர்களுக்கானது. மருத்துவர் கணக்கில் உள்நுழையவும் அல்லது விண்ணப்பிக்கவும்.",
      sharedPatientsTitle: "உங்களுடன் பகிர்ந்த நோயாளிகள்",
      sharedPatientsEmptyTitle: "பகிரப்பட்ட நோயாளிகள் இன்னும் இல்லை",
      sharedPatientsEmptyBody:
        "நோயாளி \"ஆம், அனுமதி\" என்று தட்டியதும் அவர்கள் விவரம் இங்கே தோன்றும்.",
      pendingRequestsTitle: "நோயாளி பதிலுக்காகக் காத்திருப்பவை",
      pendingRequestItem: "நோயாளி பதிலுக்காகக் காத்திருக்கிறது",
      openPatientButton: "பகிரப்பட்ட பதிவுகளைத் திற",
      backToList: "நோயாளி பட்டியலுக்குத் திரும்பு",
      myPatientsTab: "என் நோயாளிகள்",
      findByCardTab: "அட்டை மூலம் தேடு",
      myPatientsTitle: "என் நோயாளிகள்",
      myPatientsPrivacyNote:
        "உங்களை வழக்கமான மருத்துவராகத் தேர்ந்தெடுத்த நோயாளிகள் இங்கே தோன்றுவார்கள். அவர்கள் அனுமதி வழங்கும் முன் பெயர், வயது மற்றும் உடல்நல அட்டை எண் மட்டுமே தெரியும்.",
      myPatientsEmptyTitle: "இன்னும் நோயாளிகள் இல்லை",
      myPatientsEmptyBody:
        "இன்னும் நோயாளிகள் இல்லை. யாராவது உங்களைத் தங்கள் மருத்துவராகத் தேர்ந்தெடுத்தால் அவர்கள் இங்கே தோன்றுவார்கள்.",
      myPatientsErrorLoad:
        "உங்கள் நோயாளி பட்டியலை இப்போது ஏற்ற முடியவில்லை. இரு-படி சரிபார்ப்பு செயல்பாட்டில் உள்ளதை உறுதி செய்து மீண்டும் முயற்சிக்கவும்.",
      myPatientsSearchLabel: "நோயாளிகளை வடிகட்டு",
      myPatientsSearchPlaceholder: "பெயர் அல்லது உடல்நல அட்டை எண் மூலம் தேடு",
      filterAll: "அனைத்தும்",
      filterShared: "பகிரப்பட்டவை",
      filterWaiting: "காத்திருப்பவை",
      noFilterMatches: "இந்தத் தேடலுக்குப் பொருந்தும் நோயாளிகள் இல்லை.",
      clearFilterButton: "வடிகட்டலை நீக்கு",
      tapToRequestLabel: "கோரிக்கை",
      hideRequestLabel: "மூடு",
      colPatientName: "பெயர்",
      colAge: "வயது",
      colCardNumber: "உடல்நல அட்டை எண்",
      colStatus: "நிலை",
      colAction: "செயல்",
      ageYears: "{age} வயது",
      ageUnknown: "—",
      statusWaiting: "அனுமதிக்காகக் காத்திருக்கிறது",
      statusShared: "உங்களுடன் பகிரப்பட்டது",
      statusSharedUntil: "உங்களுடன் பகிரப்பட்டது ({date} வரை)",
      statusExpired: "காலாவதியானது",
      requestSentWaiting: "கோரிக்கை அனுப்பப்பட்டது",
      requestAccessTitle: "சரியான உடல்நல அட்டை கிடைத்தது",
      cardExistsNoPiiNote:
        "தனியுரிமைக்காக நோயாளி \"ஆம், அனுமதி\" தட்டும் வரை பெயரும் பதிவுகளும் மறைந்திருக்கும்.",
      askPermissionButton: "அனுமதி கோரு",
      requestReasonLabel: "வருகையின் சுருக்கமான காரணம்",
      requestReasonPlaceholder: "எ.கா. இன்றைய மருத்துவ ஆலோசனை",
      sendRequestButton: "பகிர்வு கோரிக்கை அனுப்பு",
      requestSentMessage:
        "கோரிக்கை அனுப்பப்பட்டது. நோயாளி தனது கைபேசியில் \"ஆம், அனுமதி\" தட்டச் சொல்லவும்.",
      rateLimitedMessage:
        "குறுகிய நேரத்தில் அதிக அட்டைத் தேடல்கள் செய்யப்பட்டுள்ளன. சில நிமிடங்கள் கழித்து முயற்சிக்கவும்.",
      noCardMatchTitle: "பொருந்தும் உடல்நல அட்டை இல்லை",
      noCardMatchBody:
        "முழு அட்டை எண்ணையும் (UCN-XXXX-XXXX-C) சரிபார்க்கவும் அல்லது QR ஸ்கேன் செய்யவும்.",
      allergySectionTitle: "ஒவ்வாமை எச்சரிக்கைகள்",
      noAllergiesNoted: "நோயாளி இன்னும் ஒவ்வாமை எதுவும் சேர்க்கவில்லை.",
      recordsSectionTitle: "பகிரப்பட்ட அறிக்கைகள் (என் பதிவுகள்)",
      familySectionTitle: "குடும்ப உடல்நல வரலாறு",
      vitalsSectionTitle: "சமீபத்திய உயிர் அளவீடுகள்",
      viewReportButton: "அறிக்கையைத் திற",
      clinicalNoteDisclaimer:
        "UniCase பகிரப்பட்ட பதிவுகளை ஒழுங்குபடுத்துகிறது. மருத்துவ முடிவுகள் அனைத்தும் உங்கள் கையில்.",
    },
    nurse: {
      title: "செவிலியர் மேசை",
      subtitle: "அனுமதி அளித்த நோயாளிகளுக்கான வழிகாட்டப்பட்ட வருகை மற்றும் உயிர் அளவீடுகள் மட்டுமே.",
      notNurseTitle: "செவிலியர் மேசை",
      notNurseBody:
        "இந்தப் பக்கம் மருத்துவமனை நிர்வாகி ஒப்புதல் அளித்த செவிலியர்களுக்கானது.",
      applyActionLink: "செவிலியராக விண்ணப்பி",
      pendingBody:
        "உங்கள் சான்றிதழ்களைச் சரிபார்க்கிறோம். ஒப்புதல் கிடைத்ததும் மின்னஞ்சல் வரும்.",
      limitedScopeNote:
        "செவிலியர் அணுகல் அனுமதி பெற்ற நோயாளிகளின் வருகை விவரம், ஒவ்வாமை எச்சரிக்கை மற்றும் உயிர் அளவீடுகளுக்கு மட்டுமே.",
      noPrescribeRule:
        "செவிலியர்கள் மருந்துகளைப் பரிந்துரைக்கவோ மருந்துச் சீட்டு வழங்கவோ முடியாது.",
      workspaceBadge: "வழிகாட்டப்பட்ட வருகை & உயிர் அளவீடுகள் மட்டும் · மருந்துப் பரிந்துரை இல்லை",
      backToDesk: "செவிலியர் மேசைக்குத் திரும்பு",
      searchLabel: "உடல்நல அட்டை எண்ணால் நோயாளியைத் தேடுங்கள்",
      searchPlaceholder: "UCN-XXXX-XXXX-C",
      searchButton: "அட்டை தேடு",
      requestAccessTitle: "சரியான அட்டை கிடைத்தது — வருகை & உயிர் அளவீடு அனுமதி கோருங்கள்",
      askPermissionButton: "வருகை & உயிர் அளவீடு அனுமதி கோரு",
      requestSentMessage:
        "வருகை & உயிர் அளவீடு கோரிக்கை அனுப்பப்பட்டது. நோயாளி பகிர் பக்கத்தில் \"ஆம், அனுமதி\" தட்டச் சொல்லவும்.",
      sharedQueueTitle: "அனுமதி அளித்த நோயாளிகள்",
      sharedQueueEmptyTitle: "பகிரப்பட்ட நோயாளிகள் யாரும் இல்லை",
      sharedQueueEmptyBody:
        "நோயாளி வரும்போது QR ஸ்கேன் அல்லது அட்டை எண் மூலம் \"ஆம், அனுமதி\" பெறவும்.",
      waitingLabel: "செயலில் உள்ள வருகை & உயிர் அளவீடு அனுமதி",
      scanQrButton: "QR ஸ்கேன்",
      openPatientButton: "வருகை & அளவீடுகளைத் திற",
      tabs: {
        intake: "வழிகாட்டப்பட்ட வருகை",
        vitals: "உயிர் அளவீடுகள்",
      },
      intakeSection: {
        title: "வழிகாட்டப்பட்ட வருகை சரிபார்ப்பு",
        subtitle:
          "மருத்துவர் சந்திப்பதற்கு முன் நோயாளி அட்டை விவரங்கள் மற்றும் ஒவ்வாமை எச்சரிக்கைகளைச் சரிபார்க்கவும்.",
        cardSummaryTitle: "நோயாளி அட்டை விவரங்கள்",
        allergyAlertsTitle: "ஒவ்வாமை பாதுகாப்பு எச்சரிக்கைகள்",
        latestVitalsTitle: "சமீபத்திய உயிர் அளவீடுகள்",
        noVitalsYet: "இந்த நோயாளிக்கு உயிர் அளவீடுகள் இன்னும் பதிவு செய்யப்படவில்லை.",
        recordVitalsNow: "இப்போது உயிர் அளவீடு பதிவு செய்",
        checklistTitle: "வருகை முன் சரிபார்ப்புப் பகுதிகள்",
        checklistSubtitle:
          "கீழே ஒவ்வாமையைச் சரிபார்த்து உயிர் அளவீடுகளைப் பதிவு செய்யவும். மருந்துப் பரிந்துரையை மருத்துவர் செய்வார்.",
        readinessNote:
          "நோயாளிகள் முன்பே நிரப்பும் வழிகாட்டப்பட்ட வருகைப் படிவம் இந்தச் செவிலியர் சரிபார்ப்பு மேசையுடன் இணையும்.",
        checklistItems: {
          complaint: "இன்றைய முக்கியப் புகார் & வருகை காரணம்",
          treatments: "முந்தைய சிகிச்சைகள்",
          surgeries: "அறுவை சிகிச்சைகள்",
          allergies: "ஒவ்வாமைகள் & எதிர்வினைகள்",
          accidents: "கடந்த ஆண்டில் ஏற்பட்ட விபத்துகள்",
          communicable: "தொற்று நோய்கள்",
          medicines: "தற்போது எடுக்கும் மருந்துகள்",
        },
      },
      vitalsSection: {
        title: "உயிர் அளவீடு பதிவு & போக்கு",
        subtitle:
          "அனுமதி அளித்த நோயாளிகளுக்கு இரத்த அழுத்தம், நாடித் துடிப்பு, வெப்பநிலை மற்றும் எடையைப் பதிவு செய்யவும்.",
        historyTitle: "பதிவு செய்யப்பட்ட உயிர் அளவீடுகள்",
      },
    },
    admin: {
      title: "மருத்துவமனை & சரிபார்ப்பு நிர்வாகம்",
      subtitle: "விண்ணப்பங்களைச் சரிபார்த்து மருத்துவர்களையும் செவிலியர்களையும் ஒப்புதல் அளிக்கவும்.",
      notAdminTitle: "நிர்வாகப் பக்கம்",
      notAdminBody:
        "இந்தப் பக்கம் மருத்துவமனை மற்றும் முதன்மை நிர்வாகிகளுக்கானது.",
      doctorQueueLink: "மருத்துவர் சரிபார்ப்பு வரிசை",
      pendingDoctorsTitle: "சரிபார்ப்புக்காகக் காத்திருக்கும் மருத்துவர்கள்",
      pendingDoctorsEmpty: "காத்திருக்கும் மருத்துவர் விண்ணப்பங்கள் இல்லை.",
      pendingNursesTitle: "ஒப்புதலுக்காகக் காத்திருக்கும் செவிலியர்கள்",
      pendingNursesEmpty: "காத்திருக்கும் செவிலியர் விண்ணப்பங்கள் இல்லை.",
      verifiedDoctorsTitle: "சரிபார்க்கப்பட்ட மருத்துவர்கள்",
      viewIdDoc: "அடையாள அட்டை பார் (60s)",
      viewCertificate: "சான்றிதழ் பார் (60s)",
      approveButton: "ஒப்புதல் அளி",
      rejectButton: "நிராகரி",
      rejectReasonLabel: "நிராகரிப்புக் காரணம் (கட்டாயம்)",
      rejectReasonPlaceholder: "எந்த ஆவணம் அல்லது விவரம் திருத்தப்பட வேண்டும் என எழுதுங்கள்",
      rejectReasonRequired: "நிராகரிப்பதற்கு முன் காரணத்தை உள்ளிடவும்.",
      verifyButton: "மருத்துவரைச் சரிபார்",
      suspendButton: "அணுகலை நிறுத்து",
      rolesSectionTitle: "பயனர் பங்கு & மருத்துவமனை ஒதுக்கீடு",
      rolesHelp: "முதன்மை நிர்வாகி மட்டுமே மருத்துவர், செவிலியர் பங்குகளை வழங்க முடியும்.",
      roleLabel: "பங்கு",
      hospitalLabel: "மருத்துவமனை",
      noHospital: "இல்லை",
      saveRoleButton: "பங்கைச் சேமி",
      roleUpdatedMessage: "பயனர் பங்கு புதுப்பிக்கப்பட்டது.",
      linkDoctorTitle: "மருத்துவரை மருத்துவமனையுடன் இணை",
      selectDoctorLabel: "மருத்துவர்",
      linkHospitalButton: "மருத்துவமனையுடன் இணை",
      linkedMessage: "மருத்துவர் மருத்துவமனையுடன் இணைக்கப்பட்டார்.",
      errorLoadDoctors:
        "மருத்துவர் விண்ணப்பங்களை இப்போது ஏற்ற முடியவில்லை. சிறிது நேரத்தில் மீண்டும் முயற்சிக்கவும்.",
      errorLoadData:
        "நிர்வாக விவரங்களை இப்போது ஏற்ற முடியவில்லை. சிறிது நேரத்தில் மீண்டும் முயற்சிக்கவும்.",
      errorAction:
        "அந்த மாற்றத்தை இப்போது சேமிக்க முடியவில்லை. சிறிது நேரத்தில் மீண்டும் முயற்சிக்கவும்.",
    },
    scan: {
      title: "மருந்துச் சீட்டு அல்லது உடல்நல அட்டை ஸ்கேன்",
      subtitle:
        "மருந்துச் சீட்டைத் திறக்க (/rx/...) கேமரா அல்லது USB பார்கோடு ஸ்கேனரைப் பயன்படுத்தவும்; அல்லது உடல்நல அட்டையைத் தேட மருத்துவக் குழு உள்நுழையவும்.",
      publicBadge: "பொது மருந்துச் சீட்டு ஸ்கேனர் (உள்நுழைவு தேவையில்லை)",
      cameraButton: "கேமரா ஸ்கேன் தொடங்கு",
      stopCameraButton: "கேமராவை நிறுத்து",
      cameraNotSupported:
        "கேமரா ஸ்கேன் இப்போது கிடைக்கவில்லை. USB ஸ்கேனர் அல்லது கீழே உள்ள உள்ளீட்டைப் பயன்படுத்தவும்.",
      cameraPermissionHint:
        "கேமரா அனுமதி கிடைக்கவில்லை. USB பார்கோடு ஸ்கேனர் அல்லது கீழே உள்ள உள்ளீட்டைப் பயன்படுத்தலாம்.",
      usbScannerLabel: "USB பார்கோடு ஸ்கேனர் அல்லது குறியீடு",
      usbScannerHint:
        "USB ஸ்கேனர் பயன்படுத்த இந்தப் பெட்டியைத் திறந்து வைக்கவும் — ஸ்கேன் செய்ததும் தானாகத் திறக்கும்.",
      usbScannerPlaceholder: "/rx/... பார்கோடை ஸ்கேன் செய்யவும் அல்லது UCN-XXXX-XXXX-C",
      manualLabel: "மருந்துச் சீட்டு இணைப்பு அல்லது உடல்நல அட்டை எண்",
      manualPlaceholder: "/rx/rx_... அல்லது UCN-XXXX-XXXX-C",
      findCardButton: "திற / கண்டுபிடி",
      openingPrescription: "மருந்துச் சீட்டு திறக்கப்படுகிறது...",
      staffCardLoginRequired:
        "உடல்நல அட்டைத் தேடலுக்கு மருத்துவர் அல்லது செவிலியர் உள்நுழைவு தேவை. மருந்துச் சீட்டு பார்கோடுகள் (/rx/...) உள்நுழைவின்றி திறக்கும்.",
      invalidCodeError:
        "இந்த பார்கோடு அல்லது அட்டை எண்ணை அடையாளம் காண முடியவில்லை. மருந்துச் சீட்டு (/rx/...) அல்லது அட்டை எண்ணை (UCN-XXXX-XXXX-C) சரிபார்க்கவும்.",
      notFoundError:
        "இந்த எண்ணில் செயலில் உள்ள உடல்நல அட்டை கிடைக்கவில்லை.",
      foundPatientTitle: "சரியான உடல்நல அட்டை கிடைத்தது",
      requestReasonLabel: "வருகையின் காரணம்",
      requestReasonPlaceholder: "எ.கா. மருத்துவமனை பதிவு",
      sendRequestButton: "அனுமதி கோரு",
      requestSentTitle: "கோரிக்கை அனுப்பப்பட்டது",
      requestSentBody:
        "நோயாளி தனது UniCase செயலியில் பகிர் திறந்து \"ஆம், அனுமதி\" தட்டச் சொல்லவும்.",
      notAuthorizedTitle: "மருத்துவக் குழு 2-படி சரிபார்ப்பு தேவை",
      notAuthorizedBody:
        "2-படி சரிபார்ப்பு (TOTP) முடித்த சரிபார்க்கப்பட்ட மருத்துவர்களும் செவிலியர்களும் மட்டுமே அனுமதி கோர முடியும்.",
      backToDoctor: "மருத்துவர் பக்கத்திற்குத் திரும்பு",
    },
    mfa: {
      setupTitle: "2-படி பாதுகாப்பு செயலியை அமைக்கவும்",
      setupSubtitle:
        "நோயாளி பதிவுகளைப் பாதுகாக்க மருத்துவர்களும் செவிலியர்களும் TOTP செயலியை அமைக்க வேண்டும்.",
      step1Qr: "Google Authenticator அல்லது Authy செயலியில் இந்த QR குறியீட்டை ஸ்கேன் செய்யவும்:",
      manualSecretLabel: "அல்லது இந்த ரகசியக் குறியீட்டை உள்ளிடவும்:",
      codeLabel: "உங்கள் செயலியில் உள்ள 6 இலக்க எண்",
      codePlaceholder: "123456",
      verifyButton: "சரிபார்த்துத் தொடர்க",
      verifyingButton: "சரிபார்க்கப்படுகிறது...",
      challengeTitle: "2-படி சரிபார்ப்பு எண்ணை உள்ளிடவும்",
      challengeSubtitle:
        "உங்கள் பணியிடத்தைத் திறக்க அங்கீகார செயலியில் உள்ள 6 இலக்க எண்ணை உள்ளிடவும்.",
      invalidCode: "அந்த 6 இலக்க எண் பொருந்தவில்லை. மீண்டும் சரிபார்த்து உள்ளிடவும்.",
      loadError: "2-படி சரிபார்ப்பைத் தொடங்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.",
      verifiedSuccess: "2-படி சரிபார்ப்பு முடிந்தது.",
    },
    inactivity: {
      title: "நீங்கள் இன்னும் இருக்கிறீர்களா?",
      body: "15 நிமிடங்களாக செயல்பாடு இல்லாததால் பாதுகாப்பிற்காக {seconds} வினாடிகளில் தானாக வெளியேற்றப்படுவீர்கள்.",
      staySignedIn: "தொடர்ந்து உள்நுழைந்திரு",
      signOutNow: "இப்போது வெளியேறு",
    },
    clinicalChart: {
      noPermissionTitle: "உங்களுக்கு இன்னும் அனுமதி இல்லை",
      noPermissionBody:
        "இந்த நோயாளி இன்னும் தனது பதிவுகளைப் பகிரவில்லை அல்லது பகிர்வு நேரம் முடிந்துவிட்டது.",
      askPermissionButton: "அனுமதி கோரு",
      requestSentNotice:
        "அனுமதி கோரிக்கை அனுப்பப்பட்டது. நோயாளி தனது கைபேசியில் \"ஆம், அனுமதி\" தட்டச் சொல்லவும்.",
      quickSummaryTitle: "விரைவுச் சுருக்கம்",
      quickSummarySubtitle: "முக்கிய எச்சரிக்கைகள், நோய்கள் மற்றும் சமீபத்திய வருகைகள்",
      coralStripTitle: "பாதுகாப்பு & முக்கியச் சுருக்கம்",
      noAllergiesLabel: "ஒவ்வாமை எதுவும் இல்லை",
      noConditionsLabel: "நீண்டகால நோய்கள் இல்லை",
      noCurrentMedicinesLabel: "தற்போதைய மருந்துகள் இல்லை",
      familyFlagsTitle: "குடும்ப வரலாறு குறிப்புகள்",
      recentVisitsTitle: "கடைசி 3 வருகைகள்",
      recentReportsTitle: "சமீபத்திய அறிக்கைகள்",
      noVisitsYet: "மருத்துவமனை வருகைகள் இன்னும் இல்லை.",
      noReportsYet: "அறிக்கைகள் இன்னும் இல்லை.",
      nurseRestrictedBanner:
        "செவிலியர் அணுகல்: உடல்நல அட்டை விவரங்கள், ஒவ்வாமை எச்சரிக்கைகள் மற்றும் உயிர் அளவீடுகளுக்கு மட்டுமே.",
      tabs: {
        timeline: "காலவரிசை",
        familyHistory: "குடும்ப வரலாறு",
        files: "கோப்புகள்",
        medicines: "மருந்துகள்",
        vitals: "உயிர் அளவீடுகள்",
        longTermCare: "நீண்டகாலப் பராமரிப்பு",
        notes: "குறிப்புகள்",
      },
      actions: {
        addVisitNote: "வருகைக் குறிப்பு சேர்",
        addVitals: "உயிர் அளவீடு சேர்",
        uploadFile: "கோப்பு பதிவேற்று",
        addMedicine: "மருந்து சேர்",
        addCondition: "நோய் நிலை சேர்",
        addAllergy: "ஒவ்வாமை சேர்",
      },
      timelineFilterAll: "அனைத்தும்",
      timelineFilterVisits: "வருகைகள்",
      timelineFilterTreatments: "சிகிச்சைகள்",
      timelineFilterTests: "பரிசோதனைகள்",
      timelineFilterPrescriptions: "மருந்துச் சீட்டுகள்",
      timelineFilterNotes: "குறிப்புகள்",
      timelineEmpty: "காலவரிசை பதிவுகள் இன்னும் இல்லை.",
      visitForm: {
        title: "வருகைக் குறிப்பு சேர்",
        visitDate: "வருகை தேதி",
        complaint: "வருகைக்கான முக்கியக் காரணம்",
        complaintPlaceholder: "எ.கா. சர்க்கரை அளவு மற்றும் சோர்வு பரிசோதனை",
        diagnosis: "மருத்துவர் மதிப்பீடு",
        diagnosisPlaceholder: "மருத்துவரின் கண்டறிதல்",
        treatment: "சிகிச்சைத் திட்டம்",
        treatmentPlaceholder: "பராமரிப்பு வழிமுறைகள்",
        followUpDate: "அடுத்த வருகை தேதி",
        linkedCondition: "நீண்டகால நோயுடன் இணைக்கவும்",
        noConditionLink: "குறிப்பிட்ட நோயுடன் இணைக்கவில்லை",
        initialNote: "பகிரப்பட்ட மருத்துவக் குறிப்பு (விருப்பம்)",
        initialNotePlaceholder: "எழுதியவர் பெயருடன் சேமிக்கப்படும் குறிப்பு",
        saveVisit: "வருகைக் குறிப்பைச் சேமி",
        savedSuccess: "வருகைக் குறிப்பு சேமிக்கப்பட்டது.",
      },
      vitalsForm: {
        title: "உயிர் அளவீடு சேர்",
        savedSuccess: "உயிர் அளவீடு சேமிக்கப்பட்டது.",
      },
      uploadForm: {
        title: "மருத்துவக் கோப்பு பதிவேற்று",
        cannotDeleteNotice:
          "நோயாளியின் பதிவில் சேர்க்கப்பட்ட கோப்புகள் நோயாளிக்கு மட்டுமே சொந்தம்; மருத்துவரால் நீக்க முடியாது.",
        savedSuccess: "கோப்பு பாதுகாப்பாகச் சேமிக்கப்பட்டது.",
      },
      medicineForm: {
        title: "மருந்து சேர்",
        nameLabel: "மருந்து பெயர்",
        namePlaceholder: "எ.கா. Metformin",
        dosageLabel: "அளவு",
        dosagePlaceholder: "எ.கா. 500 mg",
        frequencyLabel: "எத்தனை முறை",
        frequencyPlaceholder: "எ.கா. உணவுக்குப் பின் தினமும் இருமுறை",
        startedDateLabel: "தொடங்கிய தேதி",
        conditionLabel: "தொடர்புடைய நோய்",
        isCurrentLabel: "நோயாளி தற்போது இந்த மருந்தை எடுத்துக்கொள்கிறார்",
        saveButton: "மருந்தைச் சேமி",
        savedSuccess: "மருந்து சேர்க்கப்பட்டது.",
        currentBadge: "தற்போதையது",
        pastBadge: "முந்தையது",
        emptyTitle: "மருந்துகள் இன்னும் சேர்க்கப்படவில்லை",
      },
      longTermCare: {
        title: "நீண்டகாலப் பராமரிப்பு",
        chooseCondition: "ஒரு நோயைத் தேர்ந்தெடு",
        addConditionTitle: "நீண்டகால நோய் சேர்",
        conditionNameLabel: "நோயின் பெயர்",
        conditionNamePlaceholder: "எ.கா. சர்க்கரை நோய்",
        conditionStatusLabel: "நிலை",
        statusActive: "செயலில்",
        statusControlled: "கட்டுப்பாட்டில்",
        statusResolved: "குணமானது",
        saveCondition: "நோயைச் சேமி",
        emptyTitle: "நீண்டகால நோய்கள் இன்னும் இல்லை",
        emptyBody: "காலப்போக்கில் சிகிச்சை மற்றும் மருந்துகளைக் கண்காணிக்க ஒரு நோயைச் சேர்க்கவும்.",
        visitsHeading: "இந்த நோய்க்கான வருகைகள்",
        medicinesHeading: "மருந்து வரலாறு",
        notesHeading: "மருத்துவக் குறிப்புகள்",
      },
      notesSection: {
        title: "பகிரப்பட்ட மருத்துவக் குறிப்புகள்",
        subtitle: "ஒரே பகிரப்பட்ட பதிவு. யார் எழுதினார்கள் என்பது தெரியும். திருத்தங்கள் புதிய பதிப்பாகச் சேமிக்கப்படும்.",
        newNoteLabel: "மருத்துவக் குறிப்பு எழுதுக",
        newNotePlaceholder: "ஆலோசனை விவரங்கள் அல்லது வழிகாட்டுதல்கள்...",
        saveNote: "குறிப்பைச் சேமி",
        editVersionButton: "திருத்து (புதிய பதிப்பு)",
        saveNewVersionButton: "புதிய பதிப்பைச் சேமி",
        versionLabel: "பதிப்பு {version}",
        previousVersionsToggle: "முந்தைய பதிப்புகளைக் காட்டு ({count})",
        otherAuthorReadOnly: "{author} எழுதியது — எழுதியவர் மட்டுமே புதிய பதிப்பைச் சேர்க்க முடியும்.",
        emptyTitle: "மருத்துவக் குறிப்புகள் இன்னும் இல்லை",
        savedSuccess: "மருத்துவக் குறிப்பு சேமிக்கப்பட்டது.",
      },
      allergiesSection: {
        title: "ஒவ்வாமைகள்",
        addTitle: "ஒவ்வாமை எச்சரிக்கை சேர்",
        allergenLabel: "ஒவ்வாமை காரணி",
        allergenPlaceholder: "எ.கா. பெனிசிலின்",
        reactionLabel: "எதிர்வினை",
        reactionPlaceholder: "எ.கா. தோல் அரிப்பு",
        severityLabel: "தீவிரம்",
        severityMild: "லேசானது",
        severityModerate: "மிதமானது",
        severitySevere: "கடுமையானது",
        saveAllergy: "ஒவ்வாமையைச் சேமி",
      },
      cannotDeletePatientItemsNotice:
        "நோயாளி பதிவுகளை மருத்துவரால் நீக்க முடியாது.",
    },
    audit: {
      pageTitle: "என் பதிவுகளை யார் பார்த்தார்கள்",
      pageSubtitle:
        "மருத்துவர் அல்லது செவிலியர் உங்கள் பதிவைத் திறக்கும்போதும் கோப்பைப் பார்க்கும்போதும் இங்கே பதிவாகும்.",
      viewAuditLink: "என் பதிவுகளை யார் பார்த்தார்கள்",
      stopSharingShortcut: "பகிர்வதை நிறுத்து",
      emptyTitle: "இதுவரை பதிவுகள் திறக்கப்படவில்லை",
      emptyBody:
        "நீங்கள் பதிவுகளைப் பகிரும்போது அல்லது மருத்துவர் பார்க்கும்போது ஒவ்வொரு நிகழ்வும் இங்கே எளிய தமிழில் தோன்றும்.",
      ipLabel: "இணைய IP",
      actions: {
        opened_patient_chart: "{actor}{hospital} {time} அன்று உங்கள் பதிவுகளைத் திறந்தார்",
        viewed_file: "{actor}{hospital} {time} அன்று {file} கோப்பைப் பார்த்தார்",
        downloaded_file: "{actor}{hospital} {time} அன்று {file} கோப்பைப் பதிவிறக்கினார்",
        added_visit_note: "{actor}{hospital} {time} அன்று வருகைக் குறிப்பு சேர்த்தார்",
        added_clinical_note: "{actor}{hospital} {time} அன்று மருத்துவக் குறிப்பு எழுதினார்",
        edited_clinical_note: "{actor}{hospital} {time} அன்று புதிய குறிப்பு பதிப்பைச் சேர்த்தார்",
        added_vitals: "{actor}{hospital} {time} அன்று உயிர் அளவீடு சேர்த்தார்",
        uploaded_clinical_file: "{actor}{hospital} {time} அன்று {file} கோப்பைப் பதிவேற்றினார்",
        added_medicine: "{actor}{hospital} {time} அன்று {file} மருந்தைச் சேர்த்தார்",
        added_condition: "{actor}{hospital} {time} அன்று {file} நோயைச் சேர்த்தார்",
        added_allergy: "{actor}{hospital} {time} அன்று {file} ஒவ்வாமையைச் சேர்த்தார்",
        card_lookup: "{actor}{hospital} {time} அன்று உங்கள் அட்டை எண்ணைச் சரிபார்த்தார்",
        access_requested_by_doctor: "{actor}{hospital} {time} அன்று உங்கள் பதிவுகளைப் பார்க்க அனுமதி கேட்டார்",
        access_requested_by_doctor_scan: "{actor}{hospital} {time} அன்று உங்கள் QR அட்டையை ஸ்கேன் செய்து அனுமதி கேட்டார்",
        access_requested_by_nurse_scan: "{actor}{hospital} {time} அன்று உங்கள் QR அட்டையை ஸ்கேன் செய்தார்",
        access_grant_approved: "{time} அன்று {actor} உடன் பகிர அனுமதித்தீர்கள்",
        access_grant_proactive: "{time} அன்று {actor} உடன் உங்கள் பதிவுகளைப் பகிர்ந்தீர்கள்",
        access_request_denied: "{time} அன்று பகிர்வு கோரிக்கையை மறுத்தீர்கள்",
        access_grant_revoked: "{time} அன்று {actor} உடனான பகிர்வை நிறுத்தினீர்கள்",
        consent_password_failed: "{time} அன்று பகிர்வு பக்கத்தில் தவறான கடவுச்சொல் உள்ளிடப்பட்டது",
        transfer_requested: "{actor}{hospital} {time} அன்று மருத்துவமனை இடமாற்றக் கோரிக்கை அனுப்பினார்",
        transfer_summary_added: "{actor}{hospital} {time} அன்று விருப்ப இடமாற்றச் சுருக்கம் சேர்த்தார் (உங்கள் அனுமதிக்காகக் காத்திருக்கிறது)",
        transfer_request_approved: "{time} அன்று {actor} உடன் இடமாற்றப் பகிர்வை அனுமதித்தீர்கள்",
        transfer_request_denied: "{time} அன்று இடமாற்றக் கோரிக்கையை மறுத்தீர்கள்",
        emergency_helper_enabled: "{time} அன்று {file} க்கு அவசர உதவியாளர் அனுமதியை இயக்கினீர்கள்",
        emergency_helper_disabled: "{time} அன்று அவசர உதவியாளர் அனுமதியை நிறுத்தினீர்கள்",
        emergency_helper_approved_access: "அவசர உதவியாளர் {actor} {time} அன்று உங்கள் சார்பாக {file} உடன் பகிர அனுமதித்தார்",
        emergency_helper_approved_transfer: "அவசர உதவியாளர் {actor} {time} அன்று உங்கள் சார்பாக {file} இடமாற்றத்தை அனுமதித்தார்",
        emergency_helper_denied_access: "அவசர உதவியாளர் {actor} {time} அன்று {file} பகிர்வு கோரிக்கையை மறுத்தார்",
        emergency_helper_denied_transfer: "அவசர உதவியாளர் {actor} {time} அன்று {file} இடமாற்றக் கோரிக்கையை மறுத்தார்",
        prescription_created: "{actor}{hospital} {time} அன்று மருந்துச் சீட்டு வழங்கினார்",
        prescription_disabled: "{actor} {time} அன்று மருந்துச் சீட்டை முடக்கினார்",
        prescription_public_lookup: "{time} அன்று உங்கள் மருந்துச் சீட்டு பார்கோடு ஸ்கேன் செய்யப்பட்டது",
        my_patients_list_viewed: "{actor}{hospital} {time} அன்று என் நோயாளிகள் பட்டியலைப் பார்த்தார்",
        primary_doctor_access_requested: "{time} அன்று நீங்கள் தேர்ந்தெடுத்த மருத்துவருக்கான காத்திருக்கும் கோரிக்கையைச் சேமித்தீர்கள்",
        defaultAction: "{actor}{hospital} {time} அன்று \"{raw}\" பதிவு செய்தது",
      },
      emergencyHelperTag: "அவசர உதவியாளர் அனுமதித்தது",
    },
    transfers: {
      pageTitle: "மருத்துவமனை இடமாற்றங்கள்",
      pageSubtitle:
        "வேறொரு மருத்துவமனையிலிருந்து பதிவுகளைக் கோருங்கள் அல்லது விருப்பச் சுருக்கத்தைச் சேர்க்கவும். நோயாளி \"ஆம், அனுமதி\" என்று தட்டும் வரை எதுவும் பகிரப்படாது.",
      requestTransferButton: "பதிவுகளைக் கோரு (இடமாற்றம்)",
      requestModalTitle: "மருத்துவமனை இடமாற்றம் கோரு",
      requestModalHint:
        "நோயாளியின் முந்தைய மருத்துவமனையையும் மருத்துவரையும் தேர்ந்தெடுக்கவும். நோயாளி \"ஆம், அனுமதி\" தட்டும் வரை எதுவும் பகிரப்படாது.",
      previousHospitalLabel: "முந்தைய மருத்துவமனை அல்லது கிளினிக்",
      previousHospitalPlaceholder: "முந்தைய மருத்துவமனையைத் தேர்ந்தெடு...",
      previousDoctorLabel: "முந்தைய மருத்துவர்",
      previousDoctorPlaceholder: "முந்தைய மருத்துவரைத் தேர்ந்தெடு...",
      reasonLabel: "இடமாற்றக் காரணம்",
      reasonPlaceholder: "எ.கா. நகரம் மாறியதால் இதய சிகிச்சை தொடர்கிறது",
      sendTransferButton: "இடமாற்றக் கோரிக்கை அனுப்பு",
      sendingTransfer: "கோரிக்கை அனுப்பப்படுகிறது...",
      transferSentMessage:
        "இடமாற்றக் கோரிக்கை அனுப்பப்பட்டது. முந்தைய மருத்துவருக்கும் நோயாளிக்கும் அறிவிக்கப்பட்டுள்ளது. நோயாளி \"ஆம், அனுமதி\" தட்டினால் மட்டுமே திறக்கும்.",
      viewTransfersLink: "இடமாற்றங்களைத் திற",
      filterAll: "அனைத்தும்",
      filterPending: "காத்திருப்பு",
      filterApproved: "அனுமதிக்கப்பட்டது",
      filterDenied: "மறுக்கப்பட்டது",
      filterExpired: "காலாவதியானது",
      directionOutgoing: "நீங்கள் கோரியது",
      directionIncoming: "உங்கள் சிகிச்சையிலிருந்து இடமாற்றம்",
      cardNumberLabel: "உடல்நல அட்டை",
      fromHospitalLabel: "முந்தைய மருத்துவமனை",
      fromDoctorLabel: "முந்தைய மருத்துவர்",
      toHospitalLabel: "பெறும் மருத்துவமனை",
      requestingDoctorLabel: "கோரும் மருத்துவர்",
      expiresLabel: "காலாவதி: {date}",
      noSummaryNote: "இடமாற்றச் சுருக்கம் இன்னும் சேர்க்கப்படவில்லை.",
      summaryLockedNotice:
        "இடமாற்றச் சுருக்கம் நோயாளியின் அனுமதிக்காகக் காத்திருக்கிறது — நோயாளி \"ஆம், அனுமதி\" தட்டும் வரை மறைக்கப்பட்டிருக்கும்.",
      summaryUnlockedTitle: "முந்தைய மருத்துவரின் இடமாற்றச் சுருக்கம்",
      addSummaryTitle: "விருப்ப இடமாற்றச் சுருக்கம் சேர்",
      addSummaryHint:
        "நோய் கண்டறிதல், சிகிச்சை, தற்போதைய மருந்துகள் மற்றும் ஒவ்வாமைகளை எழுதுங்கள். நோயாளி அனுமதிக்கும் வரை இது எதையும் திறக்காது.",
      summaryPlaceholder:
        "நோய் கண்டறிதல்:\nஅளிக்கப்பட்ட சிகிச்சை:\nதற்போதைய மருந்துகள்:\nஒவ்வாமைகள்:",
      saveSummaryButton: "இடமாற்றச் சுருக்கத்தைச் சேமி",
      savingSummary: "சேமிக்கப்படுகிறது...",
      summarySavedMessage:
        "இடமாற்றச் சுருக்கம் சேமிக்கப்பட்டது. நோயாளி \"ஆம், அனுமதி\" தட்டும் வரை இது பூட்டப்பட்டிருக்கும்.",
      emptyTitle: "மருத்துவமனை இடமாற்றக் கோரிக்கைகள் இன்னும் இல்லை",
      emptyBody:
        "மருத்துவர் பக்கத்தில் உடல்நல அட்டை எண்ணைத் தேடி \"பதிவுகளைக் கோரு (இடமாற்றம்)\" தட்டவும்.",
      statusLabels: {
        pending: "காத்திருப்பு",
        approved: "அனுமதிக்கப்பட்டது",
        denied: "மறுக்கப்பட்டது",
        expired: "காலாவதியானது (7 நாட்கள்)",
      },
      disclaimer:
        "UniCase இடமாற்றக் கோரிக்கைகளை ஒழுங்குபடுத்துகிறது. நோயாளி மட்டுமே அணுகலைத் திறக்க முடியும்.",
      validationError: "முந்தைய மருத்துவமனை, மருத்துவர் மற்றும் காரணத்தை உள்ளிடவும்.",
      loadError: "மருத்துவமனை இடமாற்றங்களை இப்போது ஏற்ற முடியவில்லை. மீண்டும் முயற்சிக்கவும்.",
    },
    notifications: {
      bellLabel: "அறிவிப்புகள்",
      pageTitle: "அறிவிப்புகள்",
      pageSubtitle:
        "உங்கள் பதிவுகளை யார் கேட்டார்கள், மருத்துவமனை இடமாற்றங்கள் மற்றும் குடும்ப அனுமதிகள் பற்றிய எளிய தகவல்கள்.",
      markAllRead: "அனைத்தையும் படித்ததாகக் குறி",
      markRead: "படித்ததாகக் குறி",
      unreadLabel: "புதியது",
      pendingDecisionsTitle: "உங்கள் பதில் தேவை",
      pendingDecisionsSubtitle:
        "நீங்கள் \"ஆம், அனுமதி\" தட்டும் வரை எதுவும் பகிரப்படாது. கோரிக்கைகள் 7 நாட்களில் காலாவதியாகும்.",
      noPendingDecisions: "தற்போது உங்கள் பதிலுக்காக எந்த மருத்துவரும் காத்திருக்கவில்லை.",
      transferPrompt:
        "{toHospital} மருத்துவமனையைச் சேர்ந்த {doctor} மருத்துவமனை இடமாற்றத்திற்காக உங்கள் பதிவுகளைப் பார்க்கக் கேட்கிறார்.",
      transferFromLine: "இங்கிருந்து மாற்றப்படுகிறது: {fromHospital} ({fromDoctor})",
      whatTheySeeLabel: "அவர்கள் பார்ப்பவை",
      whatTheySeeValue: "உங்கள் உடல்நல அட்டை, ஒவ்வாமை எச்சரிக்கைகள், வருகைகள், அறிக்கைகள் மற்றும் இடமாற்றச் சுருக்கம்",
      durationQuestion: "எவ்வளவு நேரம் பார்க்க அனுமதிக்க வேண்டும்",
      summaryReadyNote: "முந்தைய மருத்துவர் விருப்ப இடமாற்றச் சுருக்கத்தைத் தயாரித்துள்ளார் (நீங்கள் அனுமதித்தால் மட்டுமே திறக்கும்).",
      expiresNote: "கோரிக்கை முடியும் தேதி: {date}",
      delegateBannerTitle: "அவசர உதவியாளர் கோரிக்கை",
      delegateBannerBody:
        "{patient} உங்களுக்காக அவசர உதவியாளர் விருப்பத்தை இயக்கியுள்ளதால் நீங்கள் பதிலளிக்கிறீர்கள். இந்த அனுமதி தணிக்கைப் பதிவில் தெளிவாகக் குறிக்கப்படும்.",
      recentAlertsTitle: "சமீபத்திய அறிவிப்புகள்",
      emptyTitle: "புதிய அறிவிப்புகள் இல்லை",
      emptyBody:
        "மருத்துவர் அனுமதி கேட்கும்போதோ இடமாற்றம் கோரும்போதோ இங்கே தோன்றும்.",
      openLink: "திற",
      approvedNotice: "பகிர அனுமதித்தீர்கள். இப்போது மருத்துவர் பார்க்க முடியும்.",
      deniedNotice: "கோரிக்கை மறுக்கப்பட்டது. எதுவும் பகிரப்படவில்லை.",
      expiredError: "இந்தக் கோரிக்கை 7 நாட்களுக்கு மேல் ஆகி காலாவதியாகிவிட்டது.",
    },
    emergencyHelper: {
      sectionTitle: "என்னால் முடியாதபோது எனக்காக யார் ஆம் சொல்லலாம்?",
      sectionSubtitle:
        "விருப்ப அவசர உதவியாளர் (இயல்பாக நிறுத்தப்பட்டுள்ளது). உங்களால் பதிலளிக்க முடியாத நிலையில் மருத்துவர் அல்லது இடமாற்றக் கோரிக்கைகளுக்கு உதவ நம்பகமான குடும்ப உறுப்பினரைத் தேர்ந்தெடுக்கலாம்.",
      statusOff: "தற்போது நிறுத்தப்பட்டுள்ளது — நீங்கள் மட்டுமே அனுமதிக்க முடியும்",
      statusOn: "தற்போது {name} க்கு இயக்கப்பட்டுள்ளது",
      offDefaultNote:
        "கோரிக்கை வரும்போது அவர்கள் \"ஆம், அனுமதி\" அல்லது \"இல்லை\" என்று மட்டுமே பதிலளிக்க முடியும். உங்கள் தனிப்பட்ட கோப்புகளை அவர்களால் திறக்க முடியாது; ஒவ்வொரு முடிவும் பதிவில் தெளிவாகக் குறிக்கப்படும்.",
      emailLabel: "நம்பகமான நபரின் UniCase மின்னஞ்சல்",
      emailPlaceholder: "family.member@example.com",
      findPersonButton: "கணக்கைத் தேடு",
      findingPerson: "தேடுகிறது...",
      notFoundError:
        "இந்த மின்னஞ்சலில் UniCase நோயாளி அல்லது குடும்பக் கணக்கு இல்லை. முதலில் இலவச கணக்கு உருவாக்கச் சொல்லவும்.",
      foundCandidateLabel: "கணக்கு கிடைத்தது",
      relationLabel: "உறவுமுறை",
      relationPlaceholder: "எ.கா. மனைவி, கணவர், மகள், மகன்",
      optInCheckbox:
        "என்னால் முடியாதபோது மருத்துவர் அல்லது மருத்துவமனை இடமாற்றக் கோரிக்கைகளுக்குப் பதிலளிக்க இவரை என் அவசர உதவியாளராகத் தேர்ந்தெடுக்கிறேன்.",
      enableButton: "அவசர உதவியாளரை இயக்கு",
      enabling: "சேமிக்கப்படுகிறது...",
      disableButton: "ஒரே தட்டில் நிறுத்து",
      disabling: "நிறுத்தப்படுகிறது...",
      enabledSuccess: "{name} க்கு அவசர உதவியாளர் இயக்கப்பட்டது. எப்போது வேண்டுமானாலும் நிறுத்தலாம்.",
      disabledSuccess: "அவசர உதவியாளர் நிறுத்தப்பட்டது.",
      activeHelperLabel: "நம்பகமான அவசர உதவியாளர்",
      lastUpdatedLabel: "{date} அன்று இயக்கப்பட்டது",
    },
    prescriptions: {
      sectionTitle: "மருந்துச் சீட்டுகள்",
      sectionSubtitle:
        "மருந்தகங்களுக்கான Code128 பார்கோடுடன் கூடிய மருந்துச் சீட்டை உருவாக்குங்கள். நோயாளி அல்லது மருத்துவர் எப்போது வேண்டுமானாலும் இதை நிறுத்தலாம்.",
      createTitle: "புதிய மருந்துச் சீட்டு எழுதுக",
      diagnosisLabel: "நோய் கண்டறிதல் / காரணம்",
      diagnosisPlaceholder: "எ.கா. காய்ச்சல் மற்றும் தொண்டை வலி",
      expiryLabel: "செல்லுபடியாகும் தேதி (விருப்பம்)",
      notesLabel: "பொதுவான ஆலோசனை / குறிப்புகள்",
      notesPlaceholder: "எ.கா. வெந்நீர் அருந்தவும்; 3 நாட்களுக்கு மேல் காய்ச்சல் இருந்தால் வரவும்",
      medicinesHeading: "மருந்துகள்",
      medicineNameLabel: "மருந்து",
      medicineNamePlaceholder: "எ.கா. Paracetamol",
      strengthLabel: "அளவு",
      strengthPlaceholder: "எ.கா. 500 mg",
      doseLabel: "வேளை அளவு",
      dosePlaceholder: "எ.கா. 1 மாத்திரை",
      frequencyLabel: "எத்தனை முறை",
      frequencyPlaceholder: "எ.கா. தினமும் இருமுறை",
      durationLabel: "கால அளவு",
      durationPlaceholder: "எ.கா. 5 நாட்கள்",
      instructionsLabel: "வழிமுறைகள்",
      instructionsPlaceholder: "எ.கா. உணவுக்குப் பின்",
      addRowButton: "மற்றொரு மருந்து சேர்",
      removeRowButton: "நீக்கு",
      issueButton: "மருந்துச் சீட்டு & பார்கோடு உருவாக்கு",
      issuingButton: "உருவாக்கப்படுகிறது...",
      issuedSuccess: "பாதுகாப்பான பார்கோடுடன் மருந்துச் சீட்டு உருவாக்கப்பட்டது.",
      printButton: "மருந்துச் சீட்டை அச்சிடு",
      openPublicLink: "பொதுப் பார்வை திற",
      disableButton: "மருந்துச் சீட்டை நிறுத்து",
      disablingButton: "நிறுத்தப்படுகிறது...",
      disabledSuccess: "மருந்துச் சீட்டு நிறுத்தப்பட்டது. இனி பொது இணைப்பும் பார்கோடும் திறக்காது.",
      statusActive: "செயலில்",
      statusDisabled: "நிறுத்தப்பட்டது",
      statusExpired: "காலாவதியானது",
      regNoLabel: "பதிவு எண்",
      issuedOnLabel: "வழங்கிய தேதி",
      validUntilLabel: "செல்லுபடியாகும் தேதி",
      barcodeCaption: "மருந்தகத்தில் ஸ்கேன் செய்யவும் (Code128)",
      emptyTitle: "மருந்துச் சீட்டுகள் இன்னும் வழங்கப்படவில்லை",
      validationError: "குறைந்தது ஒரு மருந்தின் பெயரை உள்ளிடவும்.",
      saveError: "இப்போது மருந்துச் சீட்டை உருவாக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.",
      patientListTitle: "என் டிஜிட்டல் மருந்துச் சீட்டுகள்",
      patientListSubtitle:
        "உங்கள் மருத்துவர் வழங்கிய மருந்துச் சீட்டுகள். அச்சிடலாம் அல்லது எப்போது வேண்டுமானாலும் பார்கோடு இணைப்பை நிறுத்தலாம்.",
    },
    publicRx: {
      badge: "சரிபார்க்கப்பட்ட UniCase மருந்துச் சீட்டு",
      patientHeading: "நோயாளி",
      yearsOld: "{age} வயது",
      privacyBanner:
        "தனியுரிமை பாதுகாப்பு: முதல் பெயர், வயது, மருத்துவர் மற்றும் மருந்துகள் மட்டுமே இங்கே காட்டப்படும். அடையாள எண், முகவரி, தொலைபேசி எதுவும் காட்டப்படாது.",
      hospitalLabel: "மருத்துவமனை / கிளினிக்",
      doctorLabel: "வழங்கிய மருத்துவர்",
      regNoLabel: "பதிவு எண்",
      issuedLabel: "வழங்கிய தேதி",
      expiresLabel: "செல்லுபடியாகும் தேதி",
      diagnosisLabel: "நோய் கண்டறிதல்",
      notesLabel: "வழிமுறைகள் / ஆலோசனை",
      medicinesTitle: "பரிந்துரைக்கப்பட்ட மருந்துகள்",
      colMedicine: "மருந்து",
      colStrength: "அளவு",
      colDose: "வேளை",
      colFrequency: "முறை",
      colDuration: "நாட்கள்",
      colInstructions: "குறிப்பு",
      printButton: "மருந்துச் சீட்டை அச்சிடு",
      scanAnotherButton: "மற்றொரு மருந்துச் சீட்டை ஸ்கேன் செய்",
      notFoundTitle: "மருந்துச் சீட்டு கிடைக்கவில்லை",
      notFoundBody:
        "இந்த மருந்துச் சீட்டு இணைப்பு தவறாக இருக்கலாம், காலாவதியாகியிருக்கலாம் அல்லது நோயாளி/மருத்துவரால் நிறுத்தப்பட்டிருக்கலாம்.",
      disabledBody:
        "இந்த மருந்துச் சீட்டு நோயாளி அல்லது மருத்துவரால் நிறுத்தப்பட்டது; இனி பார்க்க முடியாது.",
      expiredBody:
        "இந்த மருந்துச் சீட்டின் செல்லுபடியாகும் காலம் முடிந்துவிட்டது.",
      rateLimitedTitle: "இந்த இணைப்பிலிருந்து அதிக சோதனைகள்",
      rateLimitedBody:
        "சில நிமிடங்கள் கழித்து மீண்டும் முயற்சிக்கவும்.",
      disclaimer:
        "மருந்து வழங்குவதற்காக பகிரப்பட்ட சீட்டை UniCase காட்டுகிறது. சந்தேகம் இருந்தால் மருத்துவர் அல்லது மருந்தாளரிடம் சரிபார்க்கவும்.",
    },
    pages: {
      doctor: {
        title: "மருத்துவர் பக்கம்",
        description: "அட்டையைப் பகிர்ந்த நோயாளியைத் தேடுங்கள் அல்லது QR குறியீட்டை ஸ்கேன் செய்யுங்கள்.",
        searchPlaceholder: "நோயாளி பெயர், தொலைபேசி அல்லது அட்டை எண்",
        searchAction: "தேடு",
        scanAction: "QR ஸ்கேன்",
        emptyTitle: "நோயாளி யாரும் இன்னும் திறக்கப்படவில்லை",
        emptyBody:
          "இணைக்கப்பட்டதும் நோயாளியின் பகிரப்பட்ட பதிவைப் பார்க்க மேலே உள்ள தேடல் அல்லது QR ஸ்கேன் தட்டவும்.",
        errorTitle: "தேடல் அடுத்த கட்டத்தில் இணையும்",
        errorBody:
          "அடுத்த கட்டத்தில் மருத்துவர் தேடல் செயல்படும். முகப்புக்குத் திரும்பலாம் அல்லது QR ஸ்கேன் பக்கத்தைப் பார்க்கலாம்.",
      },
      nurse: {
        title: "செவிலியர் மேசை",
        description: "நோயாளிகளைப் பதிவு செய்து காத்திருப்புப் பட்டியலை அமைதியாக நிர்வகிக்கவும்.",
        waitingPreview: "காத்திருப்பு நிலை உதாரணம் — மருத்துவர் மீனாட்சி வரிசை",
        emptyTitle: "நோயாளிகள் இன்னும் பதிவு செய்யப்படவில்லை",
        emptyBody:
          "மருத்துவமனை தரவுத்தளம் இணைக்கப்பட்டதும் நோயாளி வருகைகளும் குறிப்புகளும் இங்கே தோன்றும்.",
        actionLabel: "QR ஸ்கேன்",
      },
      admin: {
        title: "மருத்துவமனை நிர்வாகம்",
        description: "மருத்துவர்கள், செவிலியர்கள் மற்றும் மருத்துவமனை அமைப்புகளை நிர்வகிக்கவும்.",
        emptyTitle: "மருத்துவமனை அமைப்பு தயாராக உள்ளது",
        emptyBody: "அடுத்த கட்டத்தில் பணியாளர் பட்டியலும் விவரங்களும் இங்கே வரும்.",
        actionLabel: "முகப்புக்குச் செல்லவும்",
      },
      scan: {
        title: "QR ஸ்கேன்",
        description: "அனுமதி கோர நோயாளியின் உடல்நல அட்டைக்கு நேராகக் கேமராவைக் காட்டுங்கள்.",
        emptyTitle: "கேமரா ஸ்கேனர் அடுத்து வரும்",
        emptyBody:
          "பகிர்வுக் கட்டத்தில் QR ஸ்கேன் நோயாளி அனுமதியுடன் இணைக்கப்படும். மருத்துவர் பக்கத்திற்குத் திரும்பலாம்.",
        actionLabel: "மருத்துவர் பக்கத்திற்குச் செல்லவும்",
      },
      notFound: {
        title: "இந்தப் பக்கத்தைக் காணவில்லை",
        body: "இணைப்பு மாறியிருக்கலாம் அல்லது தவறாகத் தட்டச்சு செய்யப்பட்டிருக்கலாம். முகப்புப் பக்கத்திற்குத் திரும்புவோம்.",
        actionLabel: "முகப்புக்குச் செல்லவும்",
      },
      hospitalRegister: {
        title: "உங்கள் மருத்துவமனையைப் பதிவு செய்யுங்கள்",
        subtitle: "3 எளிய படிகளில் மருத்துவமனை நிர்வாகி கணக்கிற்கு விண்ணப்பிக்கவும்.",
        body: "முதலில் உள்நுழைந்து உங்கள் மருத்துவமனையைத் தேர்ந்தெடுத்து பதிவு ஆவணத்தைப் பதிவேற்றுங்கள்.",
        primaryCta: "உள்நுழைக",
        secondaryCta: "மருத்துவமனை பக்கத்திற்குத் திரும்புக",
        signInPrompt: "முதலில் உங்கள் கணக்கில் உள்நுழைக. நிர்வாகி ஒப்புதல் அளிக்கும் வரை உங்கள் தற்போதைய பங்கு மாறாது.",
        pendingBanner: "உங்கள் மருத்துவமனை விண்ணப்பத்தைச் சரிபார்க்கிறோம். மீண்டும் உள்நுழையும்போது முடிவை இங்கே பார்க்கலாம்.",
        approvedTitle: "உங்கள் மருத்துவமனை கணக்கு அங்கீகரிக்கப்பட்டது",
        approvedBody: "இரு-படி சரிபார்ப்பை முடித்த பிறகு மருத்துவமனை நிர்வாகப் பக்கத்தைத் திறக்கலாம்.",
        openAdminCta: "மருத்துவமனை நிர்வாகப் பக்கத்தைத் திற",
        rejectedTitle: "உங்கள் மருத்துவமனை விண்ணப்பம் ஏற்கப்படவில்லை",
        rejectedReasonLabel: "காரணம்",
        reapplyHint: "கீழே உள்ள விவரங்களைத் திருத்தி புதிய விண்ணப்பத்தை அனுப்பலாம்.",
        step1Title: "உங்கள் மருத்துவமனையைத் தேர்ந்தெடுக்கவும்",
        step2Title: "தொடர்பாளர் மற்றும் அலுவலக விவரங்கள்",
        step3Title: "மருத்துவமனை பதிவு ஆவணத்தைப் பதிவேற்றவும்",
        hospitalChoiceLabel: "மருத்துவமனையைத் தேர்ந்தெடுக்கவும்",
        hospitalChoicePlaceholder: "பட்டியலில் இருந்து மருத்துவமனையைத் தேர்வுசெய்க",
        notListedOption: "என் மருத்துவமனை பட்டியலில் இல்லை",
        newHospitalNameLabel: "மருத்துவமனை பெயர்",
        newHospitalNamePlaceholder: "மருத்துவமனையின் முழுப் பெயரை உள்ளிடவும்",
        cityLabel: "நகரம் அல்லது ஊர்",
        cityPlaceholder: "எ.கா. கோயம்புத்தூர், பொள்ளாச்சி, திருப்பூர்",
        registrationNoLabel: "மருத்துவமனை பதிவு எண்",
        registrationNoPlaceholder: "அதிகாரப்பூர்வ மருத்துவமனை பதிவு எண்",
        contactPersonLabel: "தொடர்பாளர் பெயர்",
        contactPersonPlaceholder: "மருத்துவமனை ஒருங்கிணைப்பாளர் பெயர்",
        contactPhoneLabel: "தொலைபேசி எண்",
        contactPhonePlaceholder: "+91 98765 43210",
        contactEmailLabel: "அலுவலக மின்னஞ்சல்",
        contactEmailPlaceholder: "admin@hospital.org",
        documentLabel: "மருத்துவமனை பதிவுச் சான்றிதழ் (PDF, JPG, PNG)",
        documentHint: "மருத்துவமனை பதிவுச் சான்றிதழின் தெளிவான நகலைப் பதிவேற்றவும் (அதிகபட்சம் 20 MB).",
        documentSelected: "தேர்ந்தெடுத்த கோப்பு",
        submitButton: "விண்ணப்பத்தைச் சமர்ப்பி",
        submittingButton: "சமர்ப்பிக்கிறது...",
        errors: {
          chooseHospital: "பட்டியலில் இருந்து மருத்துவமனையைத் தேர்ந்தெடுக்கவும் அல்லது 'என் மருத்துவமனை பட்டியலில் இல்லை' என்பதைத் தேர்வுசெய்யவும்.",
          newHospitalRequired: "மருத்துவமனையின் பெயரை உள்ளிடவும்.",
          cityRequired: "நகரம் அல்லது ஊரின் பெயரை உள்ளிடவும்.",
          regNoRequired: "மருத்துவமனை பதிவு எண்ணை உள்ளிடவும்.",
          contactPersonRequired: "தொடர்பாளர் பெயரை உள்ளிடவும்.",
          contactPhoneRequired: "சரியான தொலைபேசி எண்ணை உள்ளிடவும்.",
          contactEmailRequired: "சரியான அலுவலக மின்னஞ்சலை உள்ளிடவும்.",
          documentRequired: "மருத்துவமனை பதிவு ஆவணத்தைப் பதிவேற்றவும்.",
          submitFailed: "விண்ணப்பத்தைச் சமர்ப்பிக்க முடியவில்லை. விவரங்களைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.",
        },
      },
      privacy: {
        title: "தனியுரிமை மற்றும் அனுமதி",
        subtitle: "உங்கள் உடல்நலப் பதிவுகளின் முழுக் கட்டுப்பாடும் உங்களிடம் உள்ளது.",
        points: [
          "நீங்கள் ஆம் என்று சொல்லும் வரை மருத்துவர், செவிலியர் அல்லது மருத்துவமனையுடன் எதுவும் பகிரப்படாது.",
          "பகிர் பக்கத்தில் இருந்து எப்போது வேண்டுமானாலும் அனுமதியை நிறுத்தலாம்.",
          "உங்கள் பதிவுகளை யார் பார்த்தார்கள் மற்றும் பதிவிறக்கினார்கள் என்பதை நீங்கள் எப்போதும் பார்க்கலாம்.",
        ],
        actionLabel: "முகப்புக்குச் செல்லவும்",
      },
      publicHelp: {
        title: "உதவி மற்றும் வழிகாட்டுதல்",
        subtitle: "UniCase-ஐத் தொடங்க எளிய வழிகள்.",
        points: [
          "நோயாளிகளும் குடும்ப உதவியாளர்களும் நோயாளி பக்கத்தில் இருந்து உடல்நல அட்டையைத் தொடங்கலாம்.",
          "மருத்துவர்கள், செவிலியர்கள் மற்றும் மருத்துவமனைகள் தங்கள் பக்கத்தில் உள்நுழையலாம் அல்லது விண்ணப்பிக்கலாம்.",
          "மருந்தாளர்கள் கணக்கு இல்லாமலேயே மருந்துச் சீட்டு ஸ்கேன் மூலம் மருந்துச் சீட்டைச் சரிபார்க்கலாம்.",
        ],
        primaryCta: "முகப்புக்குச் செல்லவும்",
        secondaryCta: "மருந்துச் சீட்டு ஸ்கேன்",
      },
      medicines: {
        title: "என் மருந்துகள்",
        subtitle: "உங்கள் மருத்துவர்கள் வழங்கிய மருந்துச் சீட்டுகளைப் பார்க்கவும் அல்லது அச்சிடவும்.",
        noCardTitle: "உடல்நல அட்டை இன்னும் தேர்ந்தெடுக்கப்படவில்லை",
        noCardBody:
          "உங்கள் மருந்துகளையும் மருந்துச் சீட்டுகளையும் பார்க்க முதலில் உங்கள் உடல்நல அட்டையை உருவாக்கவும் அல்லது திறக்கவும்.",
        createCardAction: "என் உடல்நல அட்டை பெறுக",
        viewRecordsAction: "என் பதிவுகளைத் திற",
      },
      doctorPatients: {
        title: "என் நோயாளிகள்",
        body: "உங்களுடன் பதிவுகளைப் பகிர்ந்த நோயாளிகளைத் தேட அல்லது பார்க்க நோயாளியைத் தேடு பக்கத்தைத் திறக்கவும்.",
        primaryCta: "நோயாளியைத் தேடு",
        secondaryCta: "மருந்துச் சீட்டு ஸ்கேன்",
      },
      doctorPrescribe: {
        title: "மருந்து எழுது",
        body: "முதலில் நோயாளியைத் தேடு பக்கத்தில் அனுமதி அளித்த நோயாளியைத் தேர்ந்தெடுத்து, அவர்களின் பதிவில் மருந்துச் சீட்டைச் சேர்க்கவும்.",
        primaryCta: "நோயாளியைத் தேடு",
        secondaryCta: "இடமாற்றங்கள்",
      },
      doctorHospitals: {
        title: "என் மருத்துவமனைகள்",
        body: "உங்கள் மருத்துவமனை இணைப்புகளும் விண்ணப்ப நிலையும் மருத்துவர் பக்கத்தில் காட்டப்படும்.",
        primaryCta: "நோயாளியைத் தேடு",
        secondaryCta: "மருத்துவராக இணைய விண்ணப்பிக்கவும்",
      },
      nurseIntake: {
        title: "நோயாளி முதல் பதிவு",
        body: "நோயாளியைப் பதிவு செய்து உடல்நல அளவுகளைக் குறிக்க நோயாளிகள் பட்டியலில் இருந்து ஒருவரைத் தேர்ந்தெடுக்கவும்.",
        primaryCta: "நோயாளிகள் பட்டியலைத் திற",
        secondaryCta: "QR ஸ்கேன்",
      },
      adminDoctorRequests: {
        title: "மருத்துவர் கோரிக்கைகள்",
        body: "உங்கள் மருத்துவமனை முகப்புப் பலகையில் காத்திருக்கும் மருத்துவர் மற்றும் செவிலியர் கோரிக்கைகளைப் பார்க்கவும்.",
        primaryCta: "முகப்புப் பலகையைத் திற",
      },
      adminOurDoctors: {
        title: "எங்கள் மருத்துவர்கள்",
        body: "உங்கள் மருத்துவமனையில் உள்ள மருத்துவர்களையும் அவர்களின் நிலையையும் முகப்புப் பலகையில் நிர்வகிக்கவும்.",
        primaryCta: "முகப்புப் பலகையைத் திற",
      },
      adminNurses: {
        title: "செவிலியர்கள்",
        body: "உங்கள் மருத்துவமனையில் உள்ள செவிலியர் கோரிக்கைகளையும் பணியாளர்களையும் முகப்புப் பலகையில் நிர்வகிக்கவும்.",
        primaryCta: "முகப்புப் பலகையைத் திற",
      },
      adminHospital: {
        title: "மருத்துவமனை விவரம்",
        body: "உங்கள் மருத்துவமனையின் பெயர், நகரம் மற்றும் குழு அமைப்பை முகப்புப் பலகையில் பார்க்கவும்.",
        primaryCta: "முகப்புப் பலகையைத் திற",
      },
      superAdminHospitals: {
        title: "மருத்துவமனை விண்ணப்பங்கள்",
        subtitle: "மருத்துவமனை பதிவு விண்ணப்பங்களைச் சரிபார்த்து மருத்துவமனை நிர்வாகி அனுமதியை வழங்கவும்.",
        body: "மருத்துவர் சரிபார்ப்புடன் காத்திருக்கும் மருத்துவமனை விண்ணப்பங்களைப் பார்க்கவும்.",
        primaryCta: "மருத்துவர் சரிபார்ப்பைத் திற",
        pendingTitle: "நிலுவையில் உள்ள மருத்துவமனை விண்ணப்பங்கள்",
        pendingEmpty: "தற்போது நிலுவையில் உள்ள மருத்துவமனை விண்ணப்பங்கள் இல்லை.",
        reviewedTitle: "பரிசீலிக்கப்பட்ட மருத்துவமனை விண்ணப்பங்கள்",
        reviewedEmpty: "இதுவரை பரிசீலிக்கப்பட்ட மருத்துவமனை விண்ணப்பங்கள் இல்லை.",
        listedHospitalBadge: "பட்டியலில் உள்ள மருத்துவமனை",
        newHospitalBadge: "புதிய மருத்துவமனை",
        regNoLabel: "பதிவு எண்",
        cityLabel: "நகரம் / ஊர்",
        contactPersonLabel: "தொடர்பாளர்",
        contactPhoneLabel: "தொலைபேசி",
        contactEmailLabel: "அலுவலக மின்னஞ்சல்",
        viewDocumentButton: "பதிவு ஆவணத்தைப் பார்",
        approveButton: "அனுமதி",
        rejectButton: "நிராகரி",
        confirmRejectButton: "நிராகரிப்பை உறுதிசெய்",
        rejectReasonLabel: "நிராகரிப்பதற்கான காரணம் (கட்டாயம்)",
        rejectReasonPlaceholder: "என்ன தகவல் இல்லை அல்லது தவறு என்பதைத் தெளிவாகக் குறிப்பிடவும்",
        rejectReasonRequired: "நிராகரிப்பதற்கு முன் தெளிவான காரணத்தை உள்ளிடவும்.",
        statusPending: "நிலுவையில்",
        statusApproved: "அங்கீகரிக்கப்பட்டது",
        statusRejected: "நிராகரிக்கப்பட்டது",
        approvedToast: "மருத்துவமனை அங்கீகரிக்கப்பட்டு மருத்துவமனை நிர்வாகி பங்கு வழங்கப்பட்டது.",
        rejectedToast: "மருத்துவமனை விண்ணப்பம் நிராகரிக்கப்பட்டது.",
        confirmRejectTitle: "இந்த மருத்துவமனை விண்ணப்பத்தை நிராகரிக்கவா?",
        confirmRejectBody: "{name} விண்ணப்பத்தை நிராகரிக்க விரும்புகிறீர்களா? விண்ணப்பதாரரின் தற்போதைய பங்கு மாறாது.",
      },
      hospitalPortal: {
        notAdminTitle: "மருத்துவமனை நிர்வாகி அனுமதி தேவை",
        notAdminBody: "இந்த மருத்துவமனை நிர்வாகப் பக்கத்தைத் திறக்க அங்கீகரிக்கப்பட்ட மருத்துவமனை நிர்வாகி கணக்கில் உள்நுழையவும்.",
        noHospitalTitle: "மருத்துவமனை இன்னும் இணைக்கப்படவில்லை",
        noHospitalBody: "உங்கள் கணக்குடன் எந்த மருத்துவமனையும் இன்னும் இணைக்கப்படவில்லை.",
        dashboardTitle: "மருத்துவமனை முகப்புப் பலகை",
        dashboardSubtitle: "காத்திருக்கும் கோரிக்கைகளைச் சரிபார்த்து, உங்கள் குழுவையும் மருத்துவமனை விவரங்களையும் நிர்வகிக்கவும்.",
        waitingDoctorsStat: "காத்திருக்கும் மருத்துவர் கோரிக்கைகள்",
        waitingNursesStat: "காத்திருக்கும் செவிலியர் கோரிக்கைகள்",
        doctorsHereStat: "இங்குள்ள மருத்துவர்கள்",
        openRequestsButton: "மருத்துவர் கோரிக்கைகளைப் பார்",
        openDoctorsButton: "எங்கள் மருத்துவர்கள்",
        openNursesButton: "செவிலியர்களை நிர்வகி",
        openDetailsButton: "மருத்துவமனை விவரம்",
        requestsTitle: "மருத்துவர் இணைப்புக் கோரிக்கைகள்",
        requestsSubtitle: "இங்கே உள்ள மருத்துவர்கள் ஏற்கனவே UniCase சான்றிதழ் சரிபார்ப்பை முடித்து உங்கள் மருத்துவமனையின் ஒப்புதலுக்காகக் காத்திருக்கின்றனர்.",
        requestsEmptyTitle: "காத்திருக்கும் மருத்துவர் கோரிக்கைகள் இல்லை",
        requestsEmptyBody: "சரிபார்க்கப்பட்ட மருத்துவர்கள் உங்கள் மருத்துவமனையில் இணையக் கோரும்போது அவர்களின் அட்டைகள் இங்கே தோன்றும்.",
        specialtyLabel: "சிறப்புப் பிரிவு",
        regNoLabel: "பதிவு எண்",
        messageLabel: "மருத்துவரின் செய்தி",
        approveButton: "அனுமதி",
        rejectButton: "நிராகரி",
        confirmRejectButton: "நிராகரிப்பை உறுதிசெய்",
        rejectReasonLabel: "காரணம் (கட்டாயம்)",
        rejectReasonPlaceholder: "ஏன் இந்தக் கோரிக்கை ஏற்கப்படவில்லை என்பதைத் தெளிவாகக் குறிப்பிடவும்",
        rejectReasonRequired: "தெளிவான காரணத்தை உள்ளிடவும் (குறைந்தது 3 எழுத்துகள்).",
        confirmRejectTitle: "இந்தக் கோரிக்கையை நிராகரிக்கவா?",
        confirmRejectDoctorBody: "{name} உங்கள் மருத்துவமனையில் இணைவதை நிராகரிக்க விரும்புகிறீர்களா?",
        doctorApprovedToast: "மருத்துவர் உங்கள் மருத்துவமனைப் பட்டியலில் சேர்க்கப்பட்டார்.",
        doctorRejectedToast: "மருத்துவர் கோரிக்கை ஏற்கப்படவில்லை.",
        doctorsTitle: "எங்கள் மருத்துவர்கள்",
        doctorsSubtitle: "உங்கள் மருத்துவமனையில் தற்போது அங்கீகரிக்கப்பட்ட மருத்துவர்கள். நீக்கினால் உடனடியாகப் பட்டியலிலிருந்து மறைந்துவிடுவார்.",
        doctorsEmptyTitle: "இந்த மருத்துவமனையில் இன்னும் மருத்துவர்கள் இல்லை",
        doctorsEmptyBody: "காத்திருக்கும் மருத்துவர் கோரிக்கைகளை அங்கீகரிக்கவும்.",
        removeButton: "நீக்கு",
        removeReasonLabel: "நீக்குவதற்கான காரணம் (கட்டாயம்)",
        removeReasonPlaceholder: "நீக்குவதற்கான காரணத்தைத் தெளிவாக உள்ளிடவும்",
        removeReasonRequired: "நீக்குவதற்கு முன் தெளிவான காரணத்தை உள்ளிடவும்.",
        confirmRemoveTitle: "மருத்துவமனையிலிருந்து நீக்கவா?",
        confirmRemoveDoctorBody: "{name} அவர்களை மருத்துவமனையிலிருந்து நீக்க விரும்புகிறீர்களா? பட்டியலிலிருந்து உடனே நீக்கப்படுவார்; ஆனால் தனிப்பட்ட நோயாளி அனுமதி உள்ளவர்களை மட்டுமே பார்க்க முடியும்.",
        doctorRemovedToast: "மருத்துவர் உங்கள் மருத்துவமனையிலிருந்து நீக்கப்பட்டார்.",
        nursesTitle: "மருத்துவமனை செவிலியர்கள்",
        nursesSubtitle: "காத்திருக்கும் செவிலியர் கோரிக்கைகளைச் சரிபார்க்கவும் அல்லது பணியில் உள்ள செவிலியர்களை நிர்வகிக்கவும்.",
        pendingNursesHeading: "காத்திருக்கும் செவிலியர் கோரிக்கைகள்",
        pendingNursesEmpty: "தற்போது காத்திருக்கும் செவிலியர் கோரிக்கைகள் இல்லை.",
        activeNursesHeading: "இந்த மருத்துவமனை செவிலியர்கள்",
        activeNursesEmpty: "இன்னும் அங்கீகரிக்கப்பட்ட செவிலியர்கள் இல்லை.",
        viewIdButton: "அடையாள ஆவணத்தைப் பார்",
        viewCertButton: "சான்றிதழைப் பார்",
        confirmRejectNurseBody: "{name} அவர்களின் செவிலியர் கோரிக்கையை நிராகரிக்கவா?",
        confirmRemoveNurseBody: "{name} அவர்களை உங்கள் மருத்துவமனை செவிலியர் குழுவிலிருந்து நீக்கவா?",
        nurseApprovedToast: "செவிலியர் அங்கீகரிக்கப்பட்டு சேர்க்கப்பட்டார்.",
        nurseRejectedToast: "செவிலியர் கோரிக்கை நிராகரிக்கப்பட்டது.",
        nurseRemovedToast: "செவிலியர் மருத்துவமனையிலிருந்து நீக்கப்பட்டார்.",
        detailsTitle: "மருத்துவமனை விவரம்",
        detailsSubtitle: "நோயாளிகளுக்குத் தெரியும் மருத்துவமனை பெயர், பகுதி, தொலைபேசி மற்றும் முகவரியைப் புதுப்பிக்கவும்.",
        nameLabel: "மருத்துவமனை பெயர்",
        areaLabel: "பகுதி",
        phoneLabel: "தொடர்பு தொலைபேசி",
        addressLabel: "முகவரி",
        cityLabel: "நகரம்",
        regNoReadonlyLabel: "பதிவு எண்",
        saveDetailsButton: "விவரங்களைச் சேமி",
        savingDetailsButton: "சேமிக்கிறது...",
        detailsSavedToast: "மருத்துவமனை விவரங்கள் புதுப்பிக்கப்பட்டன.",
        nameRequired: "மருத்துவமனை பெயரை உள்ளிடவும் (குறைந்தது 2 எழுத்துகள்).",
        backToDashboard: "முகப்புப் பலகைக்குத் திரும்பு",
      },
      doctorHospitalsPage: {
        title: "என் மருத்துவமனைகள்",
        subtitle: "உங்கள் மருத்துவமனை இணைப்புகளும் கோரிக்கைகளும். அங்கீகரிக்கப்பட்ட ஒவ்வொரு மருத்துவமனையிலும் நோயாளிகள் உங்களைத் தேர்வு செய்யலாம்.",
        notDoctorTitle: "மருத்துவர் கணக்கு தேவை",
        notDoctorBody: "உங்கள் மருத்துவமனை இணைப்புகளை நிர்வகிக்க மருத்துவர் கணக்கில் உள்நுழையவும் அல்லது சான்றிதழ்களைச் சமர்ப்பிக்கவும்.",
        pendingVerificationTitle: "UniCase சான்றிதழ் சரிபார்ப்பு நிலுவையில் உள்ளது",
        pendingVerificationBody: "உங்கள் மருத்துவப் பதிவு UniCase குழுவால் சரிபார்க்கப்பட்டதும் இங்கிருந்து மருத்துவமனைகளில் இணையக் கோரலாம்.",
        joinAnotherButton: "மற்றொரு மருத்துவமனையில் இணை",
        chooseHospitalLabel: "இணைய வேண்டிய மருத்துவமனையைத் தேர்ந்தெடுக்கவும்",
        messageLabel: "மருத்துவமனைக்கான குறுஞ்செய்தி (விருப்பம்)",
        messagePlaceholder: "எ.கா. திங்கள் மற்றும் வியாழன் காலை ஆலோசனை மருத்துவர்",
        submitRequestButton: "இணைப்புக் கோரிக்கை அனுப்பு",
        submittingRequestButton: "அனுப்புகிறது...",
        cancelFormButton: "ரத்து செய்",
        requestSentToast: "மருத்துவமனை இணைப்புக் கோரிக்கை அனுப்பப்பட்டது.",
        emptyTitle: "மருத்துவமனை இணைப்புகள் இன்னும் இல்லை",
        emptyBody: "மருத்துவமனையில் இணைய \"மற்றொரு மருத்துவமனையில் இணை\" என்பதைத் தட்டவும்.",
        statusWaiting: "மருத்துவமனைக்காகக் காத்திருக்கிறது",
        statusApproved: "அங்கீகரிக்கப்பட்டது",
        statusNotApproved: "அங்கீகரிக்கப்படவில்லை",
        statusRemoved: "வெளியேறியது / நீக்கப்பட்டது",
        reasonLabel: "காரணம்",
        leaveButton: "மருத்துவமனையிலிருந்து வெளியேறு",
        confirmLeaveTitle: "இந்த மருத்துவமனையிலிருந்து வெளியேறவா?",
        confirmLeaveBody: "{name} மருத்துவமனையிலிருந்து வெளியேற விரும்புகிறீர்களா? இனி இந்த மருத்துவமனைப் பட்டியலில் நீங்கள் காட்டப்பட மாட்டீர்கள்.",
        leftHospitalToast: "{name} மருத்துவமனையிலிருந்து வெளியேறினீர்கள்.",
        chooseHospitalError: "முதலில் பட்டியலிலிருந்து ஒரு மருத்துவமனையைத் தேர்ந்தெடுக்கவும்.",
      },
    },
  },
};

export function formatStepLabel(
  template: string,
  current: number,
  total: number
): string {
  return template
    .replace("{current}", String(current))
    .replace("{total}", String(total));
}
