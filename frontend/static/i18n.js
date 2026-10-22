// SIH26122 Multilingual Localization Engine (English & Hindi)
const I18N = {
  currentLang: localStorage.getItem("sih_lang") || "en",

  translations: {
    en: {
      // Header & System
      portal_title: "National Infrastructure Progress Tracking Portal",
      portal_subtitle: "SIH26122 Intelligent Schedule-Linking & Data Capture Layer",
      project_label: "Active Project",
      role_label: "Active Role",
      language_label: "Language",
      reset_btn: "Reset DB",
      tour_1: "Tour 1: AI Field -> PR",
      tour_2: "Tour 2: Safety Stop",
      tour_3: "Tour 3: Labour Muster",

      // Persona Bar
      dept_label: "Department",
      scope_label: "Assigned Scope",
      granted_caps: "Granted Capabilities",

      // Progress Ribbon
      master_progress: "Master Physical Progress",
      section_breakdown: "Section Progress Breakdown",

      // Navigation Tabs
      tab_schedule: "1. Schedule & Git Baseline",
      tab_field: "2. Field Ingestion & AI",
      tab_materials: "3. Materials & Thresholds",
      tab_labour: "4. Labour Muster & Wages",
      tab_safety: "5. Safety & Hindrance",
      tab_authority: "6. Capability Authority",

      // Today's Work Banner
      todays_work_title: "Today's Work & Action Queue",
      todays_work_subtitle: "Actionable tasks prioritized for your operational role today",

      // Roles
      role_EXECUTIVE_CLIENT: "Executive / Client Auditor",
      role_PROJECT_MANAGER: "Project Manager",
      role_PLANNING_ENGINEER: "Planning & Controls Engineer",
      role_DESIGN_ENGINEER: "Structural / Design Engineer",
      role_SAFETY_OFFICER: "Safety / HSE Officer",
      role_SITE_SUPERVISOR: "Site Supervisor / Field Engineer",
      role_GANG_LEADER: "Gang Leader / Mate (Thekedar)",

      // Schedule & Baseline Tab
      wbs_heading: "Hierarchical Work Breakdown Structure (WBS)",
      wbs_subheading: "L1-L6 activities with verified actual physical progress",
      git_commits_heading: "Git Schedule Commits",
      git_commits_subheading: "Immutable schedule baseline change audit ledger",
      btn_import_schedule: "Import Schedule (XER / CSV)",
      btn_create_commit: "Create Schedule Revision (Commit)",
      baseline_frozen: "Baseline V1.0 Frozen",

      // Field & AI Tab
      ai_ingestion_heading: "Field Data Capture & Semantic Schedule-Linking",
      ai_ingestion_subheading: "Site supervisors report ground reality in messy vernacular voice notes or Hinglish WhatsApp text.",
      field_input_label: "Field Report Input (Voice Transcription or Text)",
      field_input_placeholder: "e.g. Pier 14 ka shuttering 4 baje complete ho gaya, rain ki wajah se concrete nahi hua.",
      quick_presets_label: "Quick Field Presets",
      btn_process_ai: "Process & Match AI",
      top_candidate_heading: "Top AI Schedule Match Candidate",
      awaiting_submission: "Awaiting Supervisor Submission",
      btn_verify_match: "Accept & Verify Match (1-Click)",
      btn_reject_match: "Reject Match",
      field_logs_heading: "Field Execution Logs & Planner Inbox",

      // Materials Tab
      inventory_heading: "Project Materials Inventory & Threshold Watch",
      inventory_subheading: "Current stock is strictly calculated from immutable transaction ledger.",
      auto_pr_notice: "Auto-PR on Stock <= Min Threshold",
      mat_consumption_title: "1. Log Daily Material Consumption",
      mat_restock_title: "2. Record Incoming Restock (Challan)",
      btn_record_consumption: "Record Consumption",
      btn_record_restock: "Record Restock & Receipt",
      pr_heading: "Purchase Requests Queue (PM Financial Authorization)",
      pr_subheading: "Automated threshold triggers generate requests requiring PM sign-off before supplier dispatch.",
      btn_approve_pm: "Approve (PM)",

      // Labour Tab
      muster_form_title: "Gang Leader Daily Muster Form",
      gang_name_label: "Gang / Subcontractor Name",
      unskilled_label: "Unskilled (Mazdoor)",
      semi_skilled_label: "Semi-Skilled (Helper)",
      skilled_label: "Skilled (Bar-bender / Mason)",
      headcount_summary: "Total Headcount",
      wage_payout_summary: "Calculated Wage Payout",
      btn_submit_muster: "Submit Daily Muster Request",
      muster_queue_heading: "Muster Verification & Wage Sign-Off Queue",
      muster_queue_subheading: "Planning Engineer verifies physical output before granting payment sign-off.",
      btn_signoff_payment: "Sign-off Payment",

      // Safety Tab
      safety_hazard_title: "Safety Officer Hazard Notice",
      hazard_location_label: "Affected Location / Pier",
      hazard_severity_label: "Hazard Severity",
      hazard_desc_label: "Description of Hazard / Defect",
      btn_dispatch_stop_work: "Dispatch Stop-Work Notice",
      supervisor_alerts_title: "Supervisor Alert Inbox & Escalation",
      hindrance_register_title: "Statutory Hindrance Register",
      hindrance_register_sub: "Contractual delay records linked to schedule activities.",
      btn_resolve_locally: "Resolve Locally",
      btn_escalate_planner: "Escalate to Planner",

      // Authority Tab
      authority_title: "Capability-Based Authority & Project Membership Matrix",
      authority_subtitle: "Dynamic authority: Role -> Permissions -> Project / Department / Work Package Scope.",

      // Statuses & Enums
      status_approved: "Approved & Verified",
      status_pending: "Pending Review",
      status_rejected: "Rejected",
      status_critical_stop: "Immediate Work Stoppage",
      status_adequate: "Adequate Stock",
      status_below_threshold: "Below Threshold (Reorder Needed)",
      status_completed: "Completed",
      status_delayed: "Delayed",
      status_in_progress: "In Progress",
      status_not_started: "Scheduled",

      // 360 Traceability Modal
      trace_title: "Activity 360° Central Traceability",
      trace_subtitle: "Section 33: Multi-domain audit connection",
      trace_planned_box: "1. What Was Planned?",
      trace_actual_box: "2. What Actually Happened?",
      trace_exec_logs: "Linked Field Execution Logs",
      trace_materials: "Materials Consumed for Activity",
      trace_hindrances: "Stoppages, Delays & Hindrances",
      trace_commits: "Schedule Git Revision History",
      btn_close: "Close"
    },

    hi: {
      // Header & System
      portal_title: "राष्ट्रीय अवसंरचना प्रगति ट्रैकिंग पोर्टल",
      portal_subtitle: "SIH26122 बुद्धिमान शेड्यूल-लिंकिंग एवं फील्ड डेटा कैप्चर लेयर",
      project_label: "सक्रिय परियोजना",
      role_label: "सक्रिय भूमिका (Role)",
      language_label: "भाषा",
      reset_btn: "रीसेट डेटा",
      tour_1: "टूर 1: फील्ड रिपोर्ट -> खरीद अनुरोध",
      tour_2: "टूर 2: सुरक्षा कार्य-रोक",
      tour_3: "टूर 3: श्रमिक मस्टर एवं मजदूरी",

      // Persona Bar
      dept_label: "विभाग",
      scope_label: "आवंटित कार्यक्षेत्र",
      granted_caps: "प्राधिकृत अनुमतियाँ",

      // Progress Ribbon
      master_progress: "कुल वास्तविक भौतिक प्रगति",
      section_breakdown: "सेक्शन-वार भौतिक प्रगति",

      // Navigation Tabs
      tab_schedule: "1. शेड्यूल एवं गिट बेसलाइन",
      tab_field: "2. फील्ड डेटा एवं AI लिंकिंग",
      tab_materials: "3. सामग्री भंडार एवं री-ऑर्डर",
      tab_labour: "4. श्रमिक मस्टर एवं मजदूरी",
      tab_safety: "5. सुरक्षा एवं वैधानिक बाधा",
      tab_authority: "6. अधिकार एवं भूमिका मैट्रिक्स",

      // Today's Work Banner
      todays_work_title: "आज का कार्य एवं प्राथमिकता सूची",
      todays_work_subtitle: "आपकी भूमिका के अनुसार आज आवश्यक प्राथमिक कार्य",

      // Roles
      role_EXECUTIVE_CLIENT: "कार्यकारी / मुख्य लेखा परीक्षक (Client Auditor)",
      role_PROJECT_MANAGER: "परियोजना प्रबंधक (Project Manager)",
      role_PLANNING_ENGINEER: "नियोजन एवं नियंत्रण अभियंता (Planning Engineer)",
      role_DESIGN_ENGINEER: "संरचनात्मक / डिजाइन अभियंता (Design Engineer)",
      role_SAFETY_OFFICER: "सुरक्षा अधिकारी (Safety / HSE Officer)",
      role_SITE_SUPERVISOR: "साइट सुपरवाइजर / फील्ड इंजीनियर (Site Supervisor)",
      role_GANG_LEADER: "गैंग लीडर / मेट (ठेकेदार)",

      // Schedule & Baseline Tab
      wbs_heading: "पदानुक्रमित कार्य-विभाजन संरचना (WBS)",
      wbs_subheading: "L1-L6 गतिविधियाँ एवं सत्यापित वास्तविक प्रगति",
      git_commits_heading: "गिट शेड्यूल संशोधन (Commits)",
      git_commits_subheading: "अपरिवर्तनीय शेड्यूल बेसलाइन परिवर्तन ऑडिट खाता",
      btn_import_schedule: "शेड्यूल आयात करें (XER / CSV)",
      btn_create_commit: "शेड्यूल संशोधन दर्ज करें (Commit)",
      baseline_frozen: "बेसलाइन V1.0 फ्रीज्ड (स्थिर)",

      // Field & AI Tab
      ai_ingestion_heading: "बुद्धिमान फील्ड डेटा कैप्चर एवं शेड्यूल लिंकिंग",
      ai_ingestion_subheading: "साइट सुपरवाइजर बोलकर या हिंग्लिश व्हाट्सएप टेक्स्ट में जमीनी रिपोर्ट भेजते हैं।",
      field_input_label: "फील्ड रिपोर्ट इनपुट (आवाज ट्रांसक्रिप्शन या टेक्स्ट)",
      field_input_placeholder: "उदा. पियर 14 की शटरिंग 4 बजे पूरी हो गई, बारिश के कारण कंक्रीट नहीं हुआ।",
      quick_presets_label: "त्वरित फील्ड उदाहरण",
      btn_process_ai: "AI द्वारा प्रोसेस एवं मैच करें",
      top_candidate_heading: "शीर्ष AI शेड्यूल मिलान उम्मीदवार",
      awaiting_submission: "सुपरवाइजर रिपोर्ट की प्रतीक्षा...",
      btn_verify_match: "स्वीकार एवं सत्यापित करें (1-क्लिक)",
      btn_reject_match: "अस्वीकार करें",
      field_logs_heading: "फील्ड कार्य लॉग एवं सत्यापन इनबॉक्स",

      // Materials Tab
      inventory_heading: "परियोजना सामग्री इन्वेंटरी एवं थ्रेशोल्ड निगरानी",
      inventory_subheading: "वर्तमान स्टॉक केवल अपरिवर्तनीय ट्रांजेक्शन लेजर से गणना किया जाता है।",
      auto_pr_notice: "थ्रेशोल्ड से कम होने पर ऑटो खरीद अनुरोध (PR)",
      mat_consumption_title: "1. दैनिक सामग्री खपत दर्ज करें",
      mat_restock_title: "2. आवक डिलीवरी (चालान) दर्ज करें",
      btn_record_consumption: "खपत दर्ज करें",
      btn_record_restock: "आवक डिलीवरी दर्ज करें",
      pr_heading: "सामग्री खरीद अनुरोध कतार (PM वित्तीय अनुमोदन)",
      pr_subheading: "थ्रेशोल्ड ट्रिगर से उत्पन्न अनुरोध, आपूर्तिकर्ता प्रेषण से पूर्व PM अनुमोदन आवश्यक।",
      btn_approve_pm: "अनुमोदन दें (PM)",

      // Labour Tab
      muster_form_title: "गैंग लीडर दैनिक मस्टर प्रपत्र",
      gang_name_label: "गैंग / उपठेकेदार का नाम",
      unskilled_label: "अकुशल श्रमिक (मजदूर / बेलदार)",
      semi_skilled_label: "अर्ध-कुशल (कारीगर सहायक / हेल्पर)",
      skilled_label: "कुशल (मिस्त्री / बार-बेंडर / बढ़ई)",
      headcount_summary: "कुल श्रमिक संख्या",
      wage_payout_summary: "गणना की गई कुल देय मजदूरी",
      btn_submit_muster: "दैनिक मस्टर अनुरोध सबमिट करें",
      muster_queue_heading: "मस्टर सत्यापन एवं भुगतान अनुमोदन कतार",
      muster_queue_subheading: "नियोजन अभियंता भौतिक कार्य की जांच के बाद भुगतान की स्वीकृति देते हैं।",
      btn_signoff_payment: "भुगतान स्वीकृत करें",

      // Safety Tab
      safety_hazard_title: "सुरक्षा अधिकारी खतरा चेतावनी",
      hazard_location_label: "प्रभावित स्थान / पियर",
      hazard_severity_label: "खतरे की गंभीरता",
      hazard_desc_label: "खतरे / दोष का विवरण",
      btn_dispatch_stop_work: "कार्य-रोक (Stop-Work) नोटिस जारी करें",
      supervisor_alerts_title: "सुपरवाइजर अलर्ट इनबॉक्स एवं समाधान/वृद्धि",
      hindrance_register_title: "वैधानिक बाधा रजिस्टर (Hindrance Register)",
      hindrance_register_sub: "शेड्यूल गतिविधियों से जुड़ी संविदात्मक देरी का कानूनी रिकॉर्ड।",
      btn_resolve_locally: "साइट पर हल करें",
      btn_escalate_planner: "प्लानर को अग्रेषित करें",

      // Authority Tab
      authority_title: "क्षमता-आधारित अधिकार एवं सदस्यता मैट्रिक्स",
      authority_subtitle: "गतिशील अधिकार: भूमिका -> अनुमतियाँ -> परियोजना / विभाग / कार्यक्षेत्र।",

      // Statuses & Enums
      status_approved: "स्वीकृत एवं सत्यापित",
      status_pending: "समीक्षाधीन (लंबित)",
      status_rejected: "अस्वीकृत",
      status_critical_stop: "तत्काल कार्य-रोक (गंभीर खतरा)",
      status_adequate: "पर्याप्त स्टॉक",
      status_below_threshold: "थ्रेशोल्ड से कम (री-ऑर्डर आवश्यक)",
      status_completed: "पूर्ण",
      status_delayed: "विलंबित (बाधा प्रभावित)",
      status_in_progress: "प्रगति में",
      status_not_started: "निर्धारित (शुरू नहीं)",

      // 360 Traceability Modal
      trace_title: "गतिविधि 360° केंद्रीय ट्रैसेबिलिटी",
      trace_subtitle: "अनुभाग 33: बहु-डोमेन संपूर्ण ऑडिट संबंध",
      trace_planned_box: "1. क्या योजनाबद्ध था?",
      trace_actual_box: "2. वास्तव में क्या हुआ?",
      trace_exec_logs: "संबद्ध फील्ड कार्य लॉग",
      trace_materials: "इस गतिविधि हेतु उपभोग की गई सामग्री",
      trace_hindrances: "रुकावटें, देरी एवं वैधानिक बाधाएं",
      trace_commits: "शेड्यूल गिट संशोधन इतिहास",
      btn_close: "बंद करें"
    }
  },

  t(key, defaultVal) {
    const lang = I18N.translations[I18N.currentLang] || I18N.translations.en;
    return lang[key] || I18N.translations.en[key] || defaultVal || key;
  },

  setLanguage(lang) {
    if (I18N.translations[lang]) {
      I18N.currentLang = lang;
      localStorage.setItem("sih_lang", lang);
      I18N.applyTranslations();
    }
  },

  applyTranslations() {
    document.querySelectorAll("[data-i18n]").forEach(el => {
      const key = el.getAttribute("data-i18n");
      const translation = I18N.t(key);
      if (translation) {
        if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
          el.placeholder = translation;
        } else {
          el.textContent = translation;
        }
      }
    });

    // Update active language selector if present
    const langSel = document.getElementById("languageSelector");
    if (langSel) langSel.value = I18N.currentLang;

    // Trigger role dashboard re-render if function exists
    if (typeof renderRoleDashboard === "function") {
      renderRoleDashboard();
    }
  }
};
