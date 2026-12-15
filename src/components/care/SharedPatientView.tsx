import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  ClipboardList,
  Download,
  Edit3,
  ExternalLink,
  FilePlus2,
  FileText,
  FlaskConical,
  HeartPulse,
  History,
  Hospital,
  Pill,
  Plus,
  RefreshCw,
  RotateCcw,
  Scan,
  ShieldCheck,
  Stethoscope,
  Syringe,
  Upload,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { InfoCard } from "@/src/components/ui/info-card";
import { FormField } from "@/src/components/ui/form-field";
import { Input } from "@/src/components/ui/input";
import { KindError } from "@/src/components/ui/kind-error";
import { AllergyWarning } from "@/src/components/ui/status-banner";
import { useToast } from "@/src/components/ui/toast";
import { VitalsRechartsChart } from "@/src/components/vitals/VitalsRechartsChart";
import { PrescriptionManager } from "@/src/components/prescriptions/PrescriptionManager";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";
import {
  ACCEPTED_FILE_INPUT,
  buildMedicalFilePath,
  validateUploadFile,
  vitalsSchema,
} from "@/src/lib/file-validation";
import type {
  AllergyRow,
  AllergySeverity,
  ClinicalNoteRow,
  ConditionRow,
  ConditionStatus,
  FamilyHistoryRow,
  FileCategory,
  MedicalFileRow,
  MedicineRow,
  PatientRow,
  TimelineItemRow,
  VisitRow,
  VitalRow,
} from "@/src/types/database";

type ChartTab =
  | "timeline"
  | "family"
  | "files"
  | "medicines"
  | "vitals"
  | "longterm"
  | "notes";

type ActionDrawer = "none" | "visit" | "vitals" | "upload" | "allergy";

const CATEGORY_ORDER: FileCategory[] = [
  "prescription",
  "lab_report",
  "scan_xray",
  "discharge_summary",
  "vaccination",
  "surgery_record",
  "allergy_record",
  "insurance",
  "other",
];

function CategoryIcon({ category }: { category: FileCategory }) {
  switch (category) {
    case "prescription":
      return <Pill className="size-5 shrink-0 text-[#17724B]" aria-hidden="true" />;
    case "lab_report":
      return <FlaskConical className="size-5 shrink-0 text-[#17724B]" aria-hidden="true" />;
    case "scan_xray":
      return <Scan className="size-5 shrink-0 text-[#17724B]" aria-hidden="true" />;
    case "discharge_summary":
      return <Hospital className="size-5 shrink-0 text-[#17724B]" aria-hidden="true" />;
    case "vaccination":
      return <Syringe className="size-5 shrink-0 text-[#17724B]" aria-hidden="true" />;
    default:
      return <FileText className="size-5 shrink-0 text-[#17724B]" aria-hidden="true" />;
  }
}

interface SharedPatientViewProps {
  patient: PatientRow;
  isNurse?: boolean;
  doctorDisplayName?: string;
  hospitalId?: string | null;
  onBack: () => void;
  backLabel: string;
}

export function SharedPatientView({
  patient,
  isNurse = false,
  doctorDisplayName,
  hospitalId,
  onBack,
  backLabel,
}: SharedPatientViewProps) {
  const { t, language } = useTranslation();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<ChartTab>(
    isNurse ? "vitals" : "timeline"
  );
  const [activeDrawer, setActiveDrawer] = useState<ActionDrawer>("none");

  const [files, setFiles] = useState<MedicalFileRow[]>([]);
  const [familyHistory, setFamilyHistory] = useState<FamilyHistoryRow[]>([]);
  const [vitals, setVitals] = useState<VitalRow[]>([]);
  const [allergies, setAllergies] = useState<AllergyRow[]>([]);
  const [conditions, setConditions] = useState<ConditionRow[]>([]);
  const [visits, setVisits] = useState<VisitRow[]>([]);
  const [medicines, setMedicines] = useState<MedicineRow[]>([]);
  const [notes, setNotes] = useState<ClinicalNoteRow[]>([]);
  const [timeline, setTimeline] = useState<TimelineItemRow[]>([]);

  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  // Filters
  const [timelineFilter, setTimelineFilter] = useState<string>("all");
  const [timelineSearch, setTimelineSearch] = useState("");
  const [fileSearch, setFileSearch] = useState("");
  const [fileCatFilter, setFileCatFilter] = useState<string>("all");
  const [selectedConditionId, setSelectedConditionId] = useState<string>("");

  // 60-second signed URL viewer modal
  const [viewerFile, setViewerFile] = useState<MedicalFileRow | null>(null);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [viewerLoading, setViewerLoading] = useState(false);
  const [viewerError, setViewerError] = useState<string | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState(60);
  const [zoom, setZoom] = useState(1);

  // Visit note form
  const [visitDate, setVisitDate] = useState(() =>
    new Date().toISOString().split("T")[0]
  );
  const [complaint, setComplaint] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [treatment, setTreatment] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [visitConditionId, setVisitConditionId] = useState("");
  const [visitInitialNote, setVisitInitialNote] = useState("");
  const [savingVisit, setSavingVisit] = useState(false);

  // Vitals form
  const [vDate, setVDate] = useState(() =>
    new Date().toISOString().split("T")[0]
  );
  const [vBpSys, setVBpSys] = useState("");
  const [vBpDia, setVBpDia] = useState("");
  const [vPulse, setVPulse] = useState("");
  const [vTemp, setVTemp] = useState("");
  const [vWeight, setVWeight] = useState("");
  const [savingVitals, setSavingVitals] = useState(false);

  // File upload form
  const [uploadCategory, setUploadCategory] =
    useState<FileCategory>("prescription");
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadDate, setUploadDate] = useState(() =>
    new Date().toISOString().split("T")[0]
  );
  const [uploadNotes, setUploadNotes] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [savingUpload, setSavingUpload] = useState(false);

  // Medicine form
  const [medName, setMedName] = useState("");
  const [medDosage, setMedDosage] = useState("");
  const [medFrequency, setMedFrequency] = useState("");
  const [medStart, setMedStart] = useState(() =>
    new Date().toISOString().split("T")[0]
  );
  const [medConditionId, setMedConditionId] = useState("");
  const [medCurrent, setMedCurrent] = useState(true);
  const [savingMed, setSavingMed] = useState(false);

  // Condition form
  const [condName, setCondName] = useState("");
  const [condStatus, setCondStatus] = useState<ConditionStatus>("active");
  const [condNotes, setCondNotes] = useState("");
  const [savingCond, setSavingCond] = useState(false);

  // Allergy form
  const [allergen, setAllergen] = useState("");
  const [allergyReaction, setAllergyReaction] = useState("");
  const [allergySeverity, setAllergySeverity] =
    useState<AllergySeverity>("moderate");
  const [savingAllergy, setSavingAllergy] = useState(false);

  // Notes form & versioned edit
  const [newNoteBody, setNewNoteBody] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editVersionBody, setEditVersionBody] = useState("");
  const [expandedHistoryRoots, setExpandedHistoryRoots] = useState<string[]>(
    []
  );

  const openedLoggedForRef = useRef<string | null>(null);

  const logAccess = useCallback(
    async (
      eventAction: string,
      eventDetails: Record<string, unknown> = {}
    ) => {
      if (!supabase || !user) return;
      await supabase.rpc("log_record_access", {
        target_patient_id: patient.id,
        event_action: eventAction,
        event_details: eventDetails,
      });
    },
    [user, patient.id]
  );

  const fetchChartData = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true);
    try {
      if (isNurse) {
        const [allergiesRes, allergyFilesRes, vitalsRes] = await Promise.all([
          supabase
            .from("allergies")
            .select("*")
            .eq("patient_id", patient.id)
            .eq("is_active", true)
            .order("created_at", { ascending: false }),
          supabase
            .from("medical_files")
            .select("*, hospitals:hospital_id(name, city)")
            .eq("patient_id", patient.id)
            .eq("category", "allergy_record")
            .eq("is_active", true)
            .order("created_at", { ascending: false }),
          supabase
            .from("vitals")
            .select("*")
            .eq("patient_id", patient.id)
            .order("date", { ascending: false })
            .order("created_at", { ascending: false })
            .limit(30),
        ]);

        setAllergies((allergiesRes.data as AllergyRow[]) ?? []);
        setFiles((allergyFilesRes.data as MedicalFileRow[]) ?? []);
        setVitals((vitalsRes.data as VitalRow[]) ?? []);
        return;
      }

      const [
        filesRes,
        familyRes,
        vitalsRes,
        allergiesRes,
        conditionsRes,
        visitsRes,
        medicinesRes,
        notesRes,
        timelineRes,
      ] = await Promise.all([
        supabase
          .from("medical_files")
          .select("*, hospitals:hospital_id(name, city)")
          .eq("patient_id", patient.id)
          .eq("is_active", true)
          .order("report_date", { ascending: false, nullsFirst: false })
          .order("created_at", { ascending: false }),
        supabase
          .from("family_history")
          .select("*")
          .eq("patient_id", patient.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("vitals")
          .select("*")
          .eq("patient_id", patient.id)
          .order("date", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(30),
        supabase
          .from("allergies")
          .select("*")
          .eq("patient_id", patient.id)
          .eq("is_active", true)
          .order("created_at", { ascending: false }),
        supabase
          .from("conditions")
          .select("*")
          .eq("patient_id", patient.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("visits")
          .select("*")
          .eq("patient_id", patient.id)
          .order("visit_date", { ascending: false })
          .order("created_at", { ascending: false }),
        supabase
          .from("medicines")
          .select("*")
          .eq("patient_id", patient.id)
          .order("is_current", { ascending: false })
          .order("started_date", { ascending: false, nullsFirst: false })
          .order("created_at", { ascending: false }),
        supabase
          .from("clinical_notes")
          .select("*")
          .eq("patient_id", patient.id)
          .order("created_at", { ascending: false }),
        supabase.rpc("get_patient_timeline", {
          target_patient_id: patient.id,
        }),
      ]);

      setFiles((filesRes.data as MedicalFileRow[]) ?? []);
      setFamilyHistory((familyRes.data as FamilyHistoryRow[]) ?? []);
      setVitals((vitalsRes.data as VitalRow[]) ?? []);
      setAllergies((allergiesRes.data as AllergyRow[]) ?? []);

      const loadedConditions = (conditionsRes.data as ConditionRow[]) ?? [];
      setConditions(loadedConditions);
      if (loadedConditions.length > 0) {
        setSelectedConditionId((prev) =>
          loadedConditions.some((c) => c.id === prev)
            ? prev
            : loadedConditions[0].id
        );
      }

      setVisits((visitsRes.data as VisitRow[]) ?? []);
      setMedicines((medicinesRes.data as MedicineRow[]) ?? []);
      setNotes((notesRes.data as ClinicalNoteRow[]) ?? []);
      setTimeline((timelineRes.data as TimelineItemRow[]) ?? []);
    } finally {
      setLoading(false);
    }
  }, [user, patient.id, isNurse]);

  useEffect(() => {
    void fetchChartData();
  }, [fetchChartData]);

  useEffect(() => {
    if (!user || openedLoggedForRef.current === patient.id) return;
    openedLoggedForRef.current = patient.id;
    void logAccess("opened_patient_chart", {
      role: isNurse ? "nurse" : "doctor",
    });
  }, [user, patient.id, isNurse, logAccess]);

  useEffect(() => {
    if (!viewerFile || !signedUrl) return;
    if (secondsRemaining <= 0) {
      setSignedUrl(null);
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          setSignedUrl(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [viewerFile, signedUrl, secondsRemaining]);

  const openFileViewer = async (file: MedicalFileRow) => {
    if (!supabase || isNurse) return;
    setViewerFile(file);
    setSignedUrl(null);
    setViewerError(null);
    setZoom(1);
    setViewerLoading(true);
    try {
      const { data, error } = await supabase.storage
        .from("medical-files")
        .createSignedUrl(file.file_path, 60);

      if (error || !data?.signedUrl) {
        setViewerError(t.records.fileLoadError);
        return;
      }
      setSignedUrl(data.signedUrl);
      setSecondsRemaining(60);

      await logAccess("viewed_file", {
        file_id: file.id,
        file_title: file.title,
        category: file.category,
      });
    } finally {
      setViewerLoading(false);
    }
  };

  const handleOpenTimelineFile = (fileId: string) => {
    const found = files.find((f) => f.id === fileId);
    if (found) {
      void openFileViewer(found);
    }
  };

  const handleDownloadAudit = (file: MedicalFileRow) => {
    void logAccess("downloaded_file", {
      file_id: file.id,
      file_title: file.title,
      category: file.category,
    });
  };

  const closeViewer = () => {
    setViewerFile(null);
    setSignedUrl(null);
    setViewerError(null);
    setZoom(1);
  };

  // --- Doctor & Nurse Action Handlers ---

  const handleSaveVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || isNurse) return;
    if (!complaint.trim()) {
      setActionError(t.register.errors.fixBeforeContinuing);
      return;
    }

    setSavingVisit(true);
    setActionError(null);
    try {
      const { data: visitData, error: visitErr } = await supabase
        .from("visits")
        .insert({
          patient_id: patient.id,
          author_user_id: user.id,
          hospital_id: hospitalId ?? null,
          condition_id: visitConditionId || null,
          visit_date: visitDate,
          complaint: complaint.trim(),
          diagnosis: diagnosis.trim() || null,
          treatment: treatment.trim() || null,
          follow_up_date: followUpDate || null,
        })
        .select("*")
        .single();

      if (visitErr || !visitData) {
        setActionError(t.share.errorAction);
        return;
      }

      if (visitInitialNote.trim()) {
        await supabase.from("clinical_notes").insert({
          patient_id: patient.id,
          author_id: user.id,
          author_role: "doctor",
          visit_id: (visitData as VisitRow).id,
          condition_id: visitConditionId || null,
          body: visitInitialNote.trim(),
        });
      }

      await logAccess("added_visit_note", {
        visit_id: (visitData as VisitRow).id,
      });

      setComplaint("");
      setDiagnosis("");
      setTreatment("");
      setFollowUpDate("");
      setVisitInitialNote("");
      setActiveDrawer("none");
      showToast(t.clinicalChart.visitForm.savedSuccess, "success");
      await fetchChartData();
    } finally {
      setSavingVisit(false);
    }
  };

  const handleSaveVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;
    setActionError(null);

    const parsed = {
      date: vDate,
      bpSystolic: vBpSys.trim() ? Number(vBpSys) : null,
      bpDiastolic: vBpDia.trim() ? Number(vBpDia) : null,
      pulse: vPulse.trim() ? Number(vPulse) : null,
      temperature: vTemp.trim() ? Number(vTemp) : null,
      heightCm: null,
      weightKg: vWeight.trim() ? Number(vWeight) : null,
    };

    if (
      parsed.bpSystolic === null &&
      parsed.bpDiastolic === null &&
      parsed.pulse === null &&
      parsed.temperature === null &&
      parsed.weightKg === null
    ) {
      setActionError(t.vitals.errorAtLeastOne);
      return;
    }

    const valid = vitalsSchema.safeParse(parsed);
    if (!valid.success) {
      setActionError(t.vitals.errorOutOfRange);
      return;
    }

    setSavingVitals(true);
    try {
      const { error } = await supabase.from("vitals").insert({
        patient_id: patient.id,
        date: valid.data.date,
        bp_systolic: valid.data.bpSystolic,
        bp_diastolic: valid.data.bpDiastolic,
        pulse: valid.data.pulse,
        temperature: valid.data.temperature,
        weight_kg: valid.data.weightKg,
        recorded_by: user.id,
      });

      if (error) {
        setActionError(t.vitals.errorSave);
        return;
      }

      await logAccess("added_vitals", { date: valid.data.date });
      setVBpSys("");
      setVBpDia("");
      setVPulse("");
      setVTemp("");
      setVWeight("");
      setActiveDrawer("none");
      showToast(t.clinicalChart.vitalsForm.savedSuccess, "success");
      await fetchChartData();
    } finally {
      setSavingVitals(false);
    }
  };

  const handleSaveClinicalUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || isNurse) return;
    setActionError(null);

    if (!uploadFile) {
      setActionError(t.records.upload.errors.noFilesSelected);
      return;
    }
    if (!uploadTitle.trim()) {
      setActionError(t.records.upload.errors.titleRequired);
      return;
    }

    const validated = validateUploadFile(uploadFile);
    if (!validated.ok) {
      setActionError(
        t.records.upload.errors.unsupportedType.replace(
          "{name}",
          uploadFile.name
        )
      );
      return;
    }

    setSavingUpload(true);
    try {
      const filePath = buildMedicalFilePath(patient.id, validated.safeName);
      const { error: storageErr } = await supabase.storage
        .from("medical-files")
        .upload(filePath, uploadFile, {
          contentType: validated.resolvedMime,
          upsert: false,
        });

      if (storageErr) {
        setActionError(
          t.records.upload.errors.uploadFailed.replace("{name}", uploadFile.name)
        );
        return;
      }

      const { error: insertErr } = await supabase.from("medical_files").insert({
        patient_id: patient.id,
        uploaded_by: user.id,
        uploaded_by_role: "doctor",
        category: uploadCategory,
        title: uploadTitle.trim(),
        report_date: uploadDate || null,
        hospital_id: hospitalId ?? null,
        doctor_name: doctorDisplayName ?? null,
        notes: uploadNotes.trim() || null,
        file_path: filePath,
        mime_type: validated.resolvedMime,
        size_bytes: validated.sizeBytes,
      });

      if (insertErr) {
        await supabase.storage.from("medical-files").remove([filePath]);
        setActionError(t.share.errorAction);
        return;
      }

      await logAccess("uploaded_clinical_file", {
        file_title: uploadTitle.trim(),
        category: uploadCategory,
      });

      setUploadFile(null);
      setUploadTitle("");
      setUploadNotes("");
      setActiveDrawer("none");
      showToast(t.clinicalChart.uploadForm.savedSuccess, "success");
      await fetchChartData();
    } finally {
      setSavingUpload(false);
    }
  };

  const handleAddMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || isNurse || !medName.trim()) return;
    setSavingMed(true);
    setActionError(null);
    try {
      const { error } = await supabase.from("medicines").insert({
        patient_id: patient.id,
        condition_id: medConditionId || null,
        name: medName.trim(),
        dosage: medDosage.trim() || null,
        frequency: medFrequency.trim() || null,
        started_date: medStart || null,
        prescribed_by_name: doctorDisplayName ?? null,
        is_current: medCurrent,
        recorded_by: user.id,
      });

      if (error) {
        setActionError(t.share.errorAction);
        return;
      }

      await logAccess("added_medicine", { name: medName.trim() });
      setMedName("");
      setMedDosage("");
      setMedFrequency("");
      showToast(t.clinicalChart.medicineForm.savedSuccess, "success");
      await fetchChartData();
    } finally {
      setSavingMed(false);
    }
  };

  const handleAddCondition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || isNurse || !condName.trim()) return;
    setSavingCond(true);
    setActionError(null);
    try {
      const { data, error } = await supabase
        .from("conditions")
        .insert({
          patient_id: patient.id,
          name: condName.trim(),
          status: condStatus,
          notes: condNotes.trim() || null,
          recorded_by: user.id,
        })
        .select("*")
        .single();

      if (error) {
        setActionError(t.share.errorAction);
        return;
      }

      await logAccess("added_condition", { name: condName.trim() });
      setCondName("");
      setCondNotes("");
      if (data) setSelectedConditionId((data as ConditionRow).id);
      showToast(t.clinicalChart.longTermCare.saveCondition, "success");
      await fetchChartData();
    } finally {
      setSavingCond(false);
    }
  };

  const handleAddAllergy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || isNurse || !allergen.trim()) return;
    setSavingAllergy(true);
    setActionError(null);
    try {
      const { error } = await supabase.from("allergies").insert({
        patient_id: patient.id,
        allergen: allergen.trim(),
        reaction: allergyReaction.trim() || null,
        severity: allergySeverity,
        noted_by: user.id,
      });

      if (error) {
        setActionError(t.share.errorAction);
        return;
      }

      await logAccess("added_allergy", { allergen: allergen.trim() });
      setAllergen("");
      setAllergyReaction("");
      setActiveDrawer("none");
      showToast(t.clinicalChart.allergiesSection.saveAllergy, "success");
      await fetchChartData();
    } finally {
      setSavingAllergy(false);
    }
  };

  const handleSaveNewNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || isNurse || !newNoteBody.trim()) return;
    setSavingNote(true);
    setActionError(null);
    try {
      const { error } = await supabase.from("clinical_notes").insert({
        patient_id: patient.id,
        author_id: user.id,
        author_role: "doctor",
        body: newNoteBody.trim(),
      });

      if (error) {
        setActionError(t.share.errorAction);
        return;
      }

      await logAccess("added_clinical_note", {});
      setNewNoteBody("");
      showToast(t.clinicalChart.notesSection.savedSuccess, "success");
      await fetchChartData();
    } finally {
      setSavingNote(false);
    }
  };

  const handleSaveNoteEditVersion = async (parentNote: ClinicalNoteRow) => {
    if (!supabase || !user || isNurse || !editVersionBody.trim()) return;
    setSavingNote(true);
    setActionError(null);
    try {
      const { error } = await supabase.from("clinical_notes").insert({
        patient_id: patient.id,
        author_id: user.id,
        author_role: "doctor",
        visit_id: parentNote.visit_id,
        condition_id: parentNote.condition_id,
        parent_note_id: parentNote.id,
        body: editVersionBody.trim(),
      });

      if (error) {
        setActionError(t.share.errorAction);
        return;
      }

      await logAccess("edited_clinical_note", {
        parent_note_id: parentNote.id,
        next_version: parentNote.version + 1,
      });

      setEditingNoteId(null);
      setEditVersionBody("");
      showToast(t.clinicalChart.notesSection.savedSuccess, "success");
      await fetchChartData();
    } finally {
      setSavingNote(false);
    }
  };

  // --- Computed views ---

  const allergyFiles = useMemo(
    () => files.filter((f) => f.category === "allergy_record"),
    [files]
  );

  const activeConditions = useMemo(
    () => conditions.filter((c) => c.status !== "resolved"),
    [conditions]
  );

  const currentMedicines = useMemo(
    () => medicines.filter((m) => m.is_current),
    [medicines]
  );

  const conditionCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of familyHistory) {
      const key = row.condition.trim().toLowerCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [familyHistory]);

  const filteredTimeline = useMemo(() => {
    const q = timelineSearch.trim().toLowerCase();
    return timeline.filter((item) => {
      if (timelineFilter !== "all" && item.item_type !== timelineFilter) {
        return false;
      }
      if (q) {
        const hay =
          `${item.title} ${item.subtitle ?? ""} ${item.actor_name ?? ""} ${item.hospital_name ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [timeline, timelineFilter, timelineSearch]);

  const filteredFiles = useMemo(() => {
    const q = fileSearch.trim().toLowerCase();
    return files.filter((file) => {
      if (fileCatFilter !== "all" && file.category !== fileCatFilter) {
        return false;
      }
      if (q) {
        const hay =
          `${file.title} ${file.doctor_name ?? ""} ${file.notes ?? ""} ${file.hospitals?.name ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [files, fileSearch, fileCatFilter]);

  const groupedFiles = useMemo(() => {
    const groups = new Map<FileCategory, MedicalFileRow[]>();
    for (const cat of CATEGORY_ORDER) {
      const matching = filteredFiles.filter((f) => f.category === cat);
      if (matching.length > 0) groups.set(cat, matching);
    }
    return groups;
  }, [filteredFiles]);

  const noteThreads = useMemo(() => {
    const map = new Map<string, ClinicalNoteRow[]>();
    for (const n of notes) {
      const rootKey = n.root_note_id ?? n.id;
      const list = map.get(rootKey) ?? [];
      list.push(n);
      map.set(rootKey, list);
    }
    return Array.from(map.entries())
      .map(([rootId, thread]) => {
        const sorted = [...thread].sort((a, b) => b.version - a.version);
        return {
          rootId,
          latest: sorted[0],
          older: sorted.slice(1),
        };
      })
      .sort(
        (a, b) =>
          new Date(b.latest.created_at).getTime() -
          new Date(a.latest.created_at).getTime()
      );
  }, [notes]);

  const formatDateTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(
        language === "ta" ? "ta-IN" : "en-IN",
        {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }
      );
    } catch {
      return iso.slice(0, 16);
    }
  };

  const selectedCondition =
    conditions.find((c) => c.id === selectedConditionId) ?? null;
  const conditionVisits = visits.filter(
    (v) => v.condition_id === selectedConditionId
  );
  const conditionMedicines = medicines.filter(
    (m) => m.condition_id === selectedConditionId
  );
  const conditionNotes = noteThreads.filter(
    (tItem) => tItem.latest.condition_id === selectedConditionId
  );

  const tabItems: { id: ChartTab; label: string; icon: React.ReactNode }[] = [
    {
      id: "timeline",
      label: t.clinicalChart.tabs.timeline,
      icon: <Calendar className="size-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: "family",
      label: t.clinicalChart.tabs.familyHistory,
      icon: <Users className="size-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: "files",
      label: t.clinicalChart.tabs.files,
      icon: <FileText className="size-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: "medicines",
      label: t.clinicalChart.tabs.medicines,
      icon: <Pill className="size-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: "vitals",
      label: t.clinicalChart.tabs.vitals,
      icon: <Activity className="size-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: "longterm",
      label: t.clinicalChart.tabs.longTermCare,
      icon: <HeartPulse className="size-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: "notes",
      label: t.clinicalChart.tabs.notes,
      icon: <ClipboardList className="size-4 shrink-0" aria-hidden="true" />,
    },
  ];

  const hasDrawerOpen = activeDrawer !== "none";

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
        <BigButton type="button" variant="outline" onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
          <span>{backLabel}</span>
        </BigButton>

        <div className="inline-flex items-center gap-2 rounded-xl border border-[#17724B] bg-[#D5EDE0] px-4 py-2 text-[0.9rem] font-bold text-[#0B2E22] min-w-0">
          <ShieldCheck className="size-5 shrink-0 text-[#17724B]" aria-hidden="true" />
          <span className="break-words">{t.doctor.clinicalNoteDisclaimer}</span>
        </div>
      </div>

      {isNurse && (
        <div className="rounded-xl border-2 border-[#17724B] bg-[#D5EDE0] px-5 py-4 text-[1rem] font-bold text-[#0B2E22] break-words">
          {t.clinicalChart.nurseRestrictedBanner}
        </div>
      )}

      {/* Patient Identity + Doctor/Nurse Action Bar */}
      <InfoCard contentClassName="space-y-5">
        <div className="flex flex-col gap-4 min-w-0">
          <div className="min-w-0 space-y-1.5">
            <p className="text-[0.9rem] font-bold uppercase tracking-wide text-[#17724B] tabular-nums break-all">
              {t.healthCard.cardNumberLabel}: {patient.universal_id}
            </p>
            <h1 className="text-[1.5rem] sm:text-[1.75rem] font-bold text-[#0B2E22] break-words">
              {patient.full_name}
            </h1>
            <p className="text-[1rem] text-[#1B4838] tabular-nums break-words">
              {[
                `${t.healthCard.dobLabel}: ${patient.dob}`,
                patient.gender
                  ? `${t.healthCard.genderLabel}: ${patient.gender}`
                  : null,
                patient.hospitals?.name ? patient.hospitals.name : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap gap-3">
            {!isNurse && (
              <BigButton
                type="button"
                variant={hasDrawerOpen ? "outline" : "default"}
                onClick={() =>
                  setActiveDrawer((d) => (d === "visit" ? "none" : "visit"))
                }
              >
                <Stethoscope aria-hidden="true" />
                <span>{t.clinicalChart.actions.addVisitNote}</span>
              </BigButton>
            )}
            <BigButton
              type="button"
              variant={isNurse && !hasDrawerOpen ? "default" : "outline"}
              onClick={() =>
                setActiveDrawer((d) => (d === "vitals" ? "none" : "vitals"))
              }
            >
              <Activity aria-hidden="true" />
              <span>{t.clinicalChart.actions.addVitals}</span>
            </BigButton>
            {!isNurse && (
              <BigButton
                type="button"
                variant="outline"
                onClick={() =>
                  setActiveDrawer((d) => (d === "upload" ? "none" : "upload"))
                }
              >
                <Upload aria-hidden="true" />
                <span>{t.clinicalChart.actions.uploadFile}</span>
              </BigButton>
            )}
          </div>
        </div>

        {/* CORAL WARNING STRIP */}
        <div
          className="rounded-xl border-2 border-[#B5301B] bg-[#FDF1EE] p-4 sm:p-5 space-y-4 min-w-0"
          aria-label={t.clinicalChart.coralStripTitle}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
            <div className="flex items-center gap-2 text-[#B5301B] min-w-0">
              <AlertTriangle className="size-6 shrink-0" aria-hidden="true" />
              <h2 className="text-[1.15rem] font-bold break-words">
                {t.clinicalChart.coralStripTitle}
              </h2>
            </div>
            {!isNurse && (
              <BigButton
                type="button"
                variant="outline"
                onClick={() =>
                  setActiveDrawer((d) => (d === "allergy" ? "none" : "allergy"))
                }
              >
                <Plus aria-hidden="true" />
                <span>{t.clinicalChart.actions.addAllergy}</span>
              </BigButton>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-white border-2 border-[#D98A7C] p-3.5 space-y-1 min-w-0">
              <p className="text-[0.85rem] font-bold uppercase tracking-wide text-[#B5301B]">
                {t.clinicalChart.allergiesSection.title}
              </p>
              {allergies.length === 0 && allergyFiles.length === 0 ? (
                <p className="text-[0.95rem] text-[#0B2E22]">
                  {t.clinicalChart.noAllergiesLabel}
                </p>
              ) : (
                <ul className="space-y-1 text-[0.95rem] font-bold text-[#9B2915]">
                  {allergies.map((a) => (
                    <li key={a.id} className="break-words">
                      {a.allergen}
                      {a.reaction ? ` (${a.reaction})` : ""}
                    </li>
                  ))}
                  {allergyFiles.map((f) => (
                    <li key={f.id} className="break-words">
                      {f.title}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl bg-white border-2 border-[#D98A7C] p-3.5 space-y-1 min-w-0">
              <p className="text-[0.85rem] font-bold uppercase tracking-wide text-[#B5301B]">
                {t.healthCard.bloodGroupLabel}
              </p>
              <p className="text-[1.25rem] font-bold text-[#0B2E22]">
                {patient.blood_group || t.healthCard.notSet}
              </p>
            </div>

            {!isNurse && (
              <div className="rounded-xl bg-white border-2 border-[#D98A7C] p-3.5 space-y-1 min-w-0">
                <p className="text-[0.85rem] font-bold uppercase tracking-wide text-[#B5301B]">
                  {t.clinicalChart.tabs.longTermCare}
                </p>
                {activeConditions.length === 0 ? (
                  <p className="text-[0.95rem] text-[#0B2E22]">
                    {t.clinicalChart.noConditionsLabel}
                  </p>
                ) : (
                  <ul className="space-y-1 text-[0.95rem] font-semibold text-[#0B2E22]">
                    {activeConditions.slice(0, 4).map((c) => (
                      <li key={c.id} className="break-words">
                        {c.name}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {!isNurse && (
              <div className="rounded-xl bg-white border-2 border-[#D98A7C] p-3.5 space-y-1 min-w-0">
                <p className="text-[0.85rem] font-bold uppercase tracking-wide text-[#B5301B]">
                  {t.clinicalChart.tabs.medicines}
                </p>
                {currentMedicines.length === 0 ? (
                  <p className="text-[0.95rem] text-[#0B2E22]">
                    {t.clinicalChart.noCurrentMedicinesLabel}
                  </p>
                ) : (
                  <ul className="space-y-1 text-[0.95rem] font-semibold text-[#0B2E22]">
                    {currentMedicines.slice(0, 4).map((m) => (
                      <li key={m.id} className="break-words">
                        {m.name} {m.dosage ?? ""}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Quick Summary Sub-grid */}
        {!isNurse && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border-2 border-[#75B090] bg-[#EAF6EF] p-4 space-y-2 min-w-0">
              <p className="text-[0.95rem] font-bold text-[#0B2E22]">
                {t.clinicalChart.familyFlagsTitle}
              </p>
              {familyHistory.length === 0 ? (
                <p className="text-[0.9rem] text-[#1B4838]">
                  {t.familyHistory.emptyTitle}
                </p>
              ) : (
                <ul className="space-y-1 text-[0.9rem] text-[#0B2E22]">
                  {familyHistory.slice(0, 4).map((fh) => (
                    <li key={fh.id} className="font-semibold break-words">
                      {fh.condition}: {fh.relation}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border-2 border-[#75B090] bg-[#EAF6EF] p-4 space-y-2 min-w-0">
              <p className="text-[0.95rem] font-bold text-[#0B2E22]">
                {t.clinicalChart.recentVisitsTitle}
              </p>
              {visits.length === 0 ? (
                <p className="text-[0.9rem] text-[#1B4838]">
                  {t.clinicalChart.noVisitsYet}
                </p>
              ) : (
                <ul className="space-y-1.5 text-[0.9rem] text-[#0B2E22]">
                  {visits.slice(0, 3).map((v) => (
                    <li key={v.id} className="break-words">
                      <span className="font-bold tabular-nums">
                        {v.visit_date}:
                      </span>{" "}
                      {v.complaint}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border-2 border-[#75B090] bg-[#EAF6EF] p-4 space-y-2 min-w-0">
              <p className="text-[0.95rem] font-bold text-[#0B2E22]">
                {t.clinicalChart.recentReportsTitle}
              </p>
              {files.length === 0 ? (
                <p className="text-[0.9rem] text-[#1B4838]">
                  {t.clinicalChart.noReportsYet}
                </p>
              ) : (
                <ul className="space-y-2 text-[0.9rem] text-[#0B2E22]">
                  {files.slice(0, 3).map((f) => (
                    <li
                      key={f.id}
                      className="flex flex-wrap items-center justify-between gap-2 min-w-0"
                    >
                      <span className="font-semibold break-words min-w-0 flex-1">
                        {f.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => void openFileViewer(f)}
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border-2 border-[#17724B] bg-white px-3 py-1.5 text-[0.85rem] font-bold text-[#0B2E22] hover:bg-[#D5EDE0] cursor-pointer"
                      >
                        <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
                        <span>{t.records.viewFile}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </InfoCard>

      {actionError && (
        <KindError title={t.common.needHelp} description={actionError} />
      )}

      {/* Action Drawers (strictly ONE column) */}
      {activeDrawer === "visit" && !isNurse && (
        <InfoCard
          highlighted
          title={t.clinicalChart.visitForm.title}
          headerAction={
            <BigButton
              type="button"
              variant="outline"
              onClick={() => setActiveDrawer("none")}
            >
              <X aria-hidden="true" />
              <span>{t.common.close}</span>
            </BigButton>
          }
        >
          <form onSubmit={handleSaveVisit} className="space-y-4">
            <FormField
              id="visit-date"
              label={t.clinicalChart.visitForm.visitDate}
              required
            >
              <Input
                id="visit-date"
                type="date"
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                required
              />
            </FormField>

            <FormField
              id="visit-condition"
              label={t.clinicalChart.visitForm.linkedCondition}
              optionalText={t.common.optional}
            >
              <select
                id="visit-condition"
                value={visitConditionId}
                onChange={(e) => setVisitConditionId(e.target.value)}
                className="flex min-h-[56px] w-full rounded-xl border-2 border-[#75B090] bg-white px-4 py-2 text-[1rem] text-[#0B2E22]"
              >
                <option value="">
                  {t.clinicalChart.visitForm.noConditionLink}
                </option>
                {conditions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="visit-complaint"
              label={t.clinicalChart.visitForm.complaint}
              required
            >
              <Input
                id="visit-complaint"
                value={complaint}
                onChange={(e) => setComplaint(e.target.value)}
                placeholder={t.clinicalChart.visitForm.complaintPlaceholder}
                required
              />
            </FormField>

            <FormField
              id="visit-diagnosis"
              label={t.clinicalChart.visitForm.diagnosis}
              optionalText={t.common.optional}
            >
              <Input
                id="visit-diagnosis"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder={t.clinicalChart.visitForm.diagnosisPlaceholder}
              />
            </FormField>

            <FormField
              id="visit-follow-up"
              label={t.clinicalChart.visitForm.followUpDate}
              optionalText={t.common.optional}
            >
              <Input
                id="visit-follow-up"
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
              />
            </FormField>

            <FormField
              id="visit-treatment"
              label={t.clinicalChart.visitForm.treatment}
              optionalText={t.common.optional}
            >
              <Input
                id="visit-treatment"
                value={treatment}
                onChange={(e) => setTreatment(e.target.value)}
                placeholder={t.clinicalChart.visitForm.treatmentPlaceholder}
              />
            </FormField>

            <FormField
              id="visit-initial-note"
              label={t.clinicalChart.visitForm.initialNote}
              optionalText={t.common.optional}
            >
              <textarea
                id="visit-initial-note"
                rows={3}
                value={visitInitialNote}
                onChange={(e) => setVisitInitialNote(e.target.value)}
                placeholder={t.clinicalChart.visitForm.initialNotePlaceholder}
                className="w-full min-h-[96px] rounded-xl border-2 border-[#75B090] bg-white px-4 py-3 text-[1rem] text-[#0B2E22] placeholder:text-[#3A6856]"
              />
            </FormField>

            <BigButton type="submit" disabled={savingVisit}>
              <Stethoscope aria-hidden="true" />
              <span>{t.clinicalChart.visitForm.saveVisit}</span>
            </BigButton>
          </form>
        </InfoCard>
      )}

      {activeDrawer === "vitals" && (
        <InfoCard
          highlighted
          title={t.clinicalChart.vitalsForm.title}
          headerAction={
            <BigButton
              type="button"
              variant="outline"
              onClick={() => setActiveDrawer("none")}
            >
              <X aria-hidden="true" />
              <span>{t.common.close}</span>
            </BigButton>
          }
        >
          <form onSubmit={handleSaveVitals} className="space-y-4">
            <FormField id="doc-v-date" label={t.vitals.dateLabel} required>
              <Input
                id="doc-v-date"
                type="date"
                value={vDate}
                onChange={(e) => setVDate(e.target.value)}
                required
              />
            </FormField>

            <FormField id="doc-v-sys" label={t.vitals.bpSystolicLabel}>
              <Input
                id="doc-v-sys"
                type="number"
                value={vBpSys}
                onChange={(e) => setVBpSys(e.target.value)}
                placeholder="120"
              />
            </FormField>

            <FormField id="doc-v-dia" label={t.vitals.bpDiastolicLabel}>
              <Input
                id="doc-v-dia"
                type="number"
                value={vBpDia}
                onChange={(e) => setVBpDia(e.target.value)}
                placeholder="80"
              />
            </FormField>

            <FormField id="doc-v-pulse" label={t.vitals.pulseLabel}>
              <Input
                id="doc-v-pulse"
                type="number"
                value={vPulse}
                onChange={(e) => setVPulse(e.target.value)}
                placeholder="72"
              />
            </FormField>

            <FormField id="doc-v-temp" label={t.vitals.temperatureLabel}>
              <Input
                id="doc-v-temp"
                type="number"
                step="0.1"
                value={vTemp}
                onChange={(e) => setVTemp(e.target.value)}
                placeholder="36.8"
              />
            </FormField>

            <FormField id="doc-v-weight" label={t.vitals.weightLabel}>
              <Input
                id="doc-v-weight"
                type="number"
                step="0.1"
                value={vWeight}
                onChange={(e) => setVWeight(e.target.value)}
                placeholder="64"
              />
            </FormField>

            <BigButton type="submit" disabled={savingVitals}>
              <Activity aria-hidden="true" />
              <span>{t.vitals.saveButton}</span>
            </BigButton>
          </form>
        </InfoCard>
      )}

      {activeDrawer === "upload" && !isNurse && (
        <InfoCard
          highlighted
          title={t.clinicalChart.uploadForm.title}
          headerAction={
            <BigButton
              type="button"
              variant="outline"
              onClick={() => setActiveDrawer("none")}
            >
              <X aria-hidden="true" />
              <span>{t.common.close}</span>
            </BigButton>
          }
        >
          <form onSubmit={handleSaveClinicalUpload} className="space-y-4">
            <p className="rounded-xl border border-[#75B090] bg-[#EAF6EF] px-4 py-3 text-[0.95rem] font-semibold text-[#0B2E22] break-words">
              {t.clinicalChart.uploadForm.cannotDeleteNotice}
            </p>

            <FormField id="doc-up-cat" label={t.records.filterTypeLabel} required>
              <select
                id="doc-up-cat"
                value={uploadCategory}
                onChange={(e) =>
                  setUploadCategory(e.target.value as FileCategory)
                }
                className="flex min-h-[56px] w-full rounded-xl border-2 border-[#75B090] bg-white px-4 py-2 text-[1rem] text-[#0B2E22]"
              >
                {CATEGORY_ORDER.map((cat) => (
                  <option key={cat} value={cat}>
                    {t.records.categories[cat]}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="doc-up-date"
              label={t.records.upload.reportDateLabel}
              optionalText={t.common.optional}
            >
              <Input
                id="doc-up-date"
                type="date"
                value={uploadDate}
                onChange={(e) => setUploadDate(e.target.value)}
              />
            </FormField>

            <FormField
              id="doc-up-title"
              label={t.records.upload.reportTitleLabel}
              required
            >
              <Input
                id="doc-up-title"
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder={t.records.upload.reportTitlePlaceholder}
                required
              />
            </FormField>

            <FormField
              id="doc-up-file"
              label={t.records.upload.chooseFilesButton}
              required
            >
              <Input
                id="doc-up-file"
                type="file"
                accept={ACCEPTED_FILE_INPUT}
                onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                required
              />
            </FormField>

            <FormField
              id="doc-up-notes"
              label={t.records.upload.notesLabel}
              optionalText={t.common.optional}
            >
              <Input
                id="doc-up-notes"
                value={uploadNotes}
                onChange={(e) => setUploadNotes(e.target.value)}
              />
            </FormField>

            <BigButton type="submit" disabled={savingUpload}>
              <Upload aria-hidden="true" />
              <span>{t.records.upload.uploadButton}</span>
            </BigButton>
          </form>
        </InfoCard>
      )}

      {activeDrawer === "allergy" && !isNurse && (
        <InfoCard
          className="border-2 border-[#B5301B]"
          title={t.clinicalChart.allergiesSection.addTitle}
          headerAction={
            <BigButton
              type="button"
              variant="outline"
              onClick={() => setActiveDrawer("none")}
            >
              <X aria-hidden="true" />
              <span>{t.common.close}</span>
            </BigButton>
          }
        >
          <form onSubmit={handleAddAllergy} className="space-y-4">
            <FormField
              id="allergy-name"
              label={t.clinicalChart.allergiesSection.allergenLabel}
              required
            >
              <Input
                id="allergy-name"
                value={allergen}
                onChange={(e) => setAllergen(e.target.value)}
                placeholder={
                  t.clinicalChart.allergiesSection.allergenPlaceholder
                }
                required
              />
            </FormField>

            <FormField
              id="allergy-react"
              label={t.clinicalChart.allergiesSection.reactionLabel}
              optionalText={t.common.optional}
            >
              <Input
                id="allergy-react"
                value={allergyReaction}
                onChange={(e) => setAllergyReaction(e.target.value)}
                placeholder={
                  t.clinicalChart.allergiesSection.reactionPlaceholder
                }
              />
            </FormField>

            <FormField
              id="allergy-sev"
              label={t.clinicalChart.allergiesSection.severityLabel}
            >
              <select
                id="allergy-sev"
                value={allergySeverity}
                onChange={(e) =>
                  setAllergySeverity(e.target.value as AllergySeverity)
                }
                className="flex min-h-[56px] w-full rounded-xl border-2 border-[#75B090] bg-white px-4 py-2 text-[1rem] text-[#0B2E22]"
              >
                <option value="mild">
                  {t.clinicalChart.allergiesSection.severityMild}
                </option>
                <option value="moderate">
                  {t.clinicalChart.allergiesSection.severityModerate}
                </option>
                <option value="severe">
                  {t.clinicalChart.allergiesSection.severitySevere}
                </option>
              </select>
            </FormField>

            <BigButton type="submit" variant="coral" disabled={savingAllergy}>
              <AlertTriangle aria-hidden="true" />
              <span>{t.clinicalChart.allergiesSection.saveAllergy}</span>
            </BigButton>
          </form>
        </InfoCard>
      )}

      {/* TABS BAR */}
      {!isNurse && (
        <div
          role="tablist"
          aria-label="Patient record sections"
          className="flex flex-wrap gap-2 rounded-2xl border-2 border-[#75B090] bg-white p-2 min-w-0"
        >
          {tabItems.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[52px] items-center gap-2 rounded-xl px-4 py-2.5 text-[0.95rem] font-bold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#17724B] text-white"
                    : "border border-transparent text-[#0B2E22] hover:bg-[#EAF6EF]"
                }`}
              >
                {tab.icon}
                <span className="break-words">{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <InfoCard>
          <p className="py-4 text-center text-[1rem] text-[#1B4838]">
            {t.common.loading}
          </p>
        </InfoCard>
      ) : isNurse ? (
        <div className="space-y-6">
          <InfoCard title={t.vitals.chartTitle}>
            <VitalsRechartsChart
              rows={vitals}
              emptyLabel={t.vitals.chartEmpty}
              bpLabel={t.vitals.bpLabel}
              pulseLabel={t.vitals.pulseLabel}
            />
          </InfoCard>

          <InfoCard title={t.doctor.vitalsSectionTitle} contentClassName="space-y-3">
            {vitals.length === 0 ? (
              <p className="text-[1rem] text-[#1B4838]">{t.vitals.emptyTitle}</p>
            ) : (
              vitals.map((v) => (
                <div
                  key={v.id}
                  className="rounded-xl border-2 border-[#75B090] bg-[#EAF6EF] p-4 space-y-1 min-w-0"
                >
                  <p className="text-[0.9rem] font-bold text-[#0B2E22] tabular-nums">
                    {v.date}
                  </p>
                  <p className="text-[1rem] text-[#0B2E22] tabular-nums break-words">
                    {[
                      v.bp_systolic && v.bp_diastolic
                        ? `${t.vitals.bpLabel}: ${v.bp_systolic}/${v.bp_diastolic}`
                        : null,
                      v.pulse !== null
                        ? `${v.pulse} ${t.vitals.pulseUnit}`
                        : null,
                      v.temperature !== null
                        ? `${v.temperature} ${t.vitals.tempUnit}`
                        : null,
                      v.weight_kg !== null
                        ? `${v.weight_kg} ${t.vitals.weightUnit}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              ))
            )}
          </InfoCard>
        </div>
      ) : (
        <>
          {/* 1. TIMELINE */}
          {activeTab === "timeline" && (
            <div className="space-y-4">
              <InfoCard contentClassName="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "all", label: t.clinicalChart.timelineFilterAll },
                    { id: "visit", label: t.clinicalChart.timelineFilterVisits },
                    {
                      id: "treatment",
                      label: t.clinicalChart.timelineFilterTreatments,
                    },
                    { id: "test", label: t.clinicalChart.timelineFilterTests },
                    {
                      id: "prescription",
                      label: t.clinicalChart.timelineFilterPrescriptions,
                    },
                    { id: "note", label: t.clinicalChart.timelineFilterNotes },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setTimelineFilter(f.id)}
                      className={`min-h-[48px] rounded-xl border-2 px-3.5 py-2 text-[0.9rem] font-bold cursor-pointer ${
                        timelineFilter === f.id
                          ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                          : "border-[#75B090] bg-white text-[#0B2E22]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <FormField
                  id="timeline-search-input"
                  label={t.records.searchPlaceholder}
                >
                  <Input
                    id="timeline-search-input"
                    value={timelineSearch}
                    onChange={(e) => setTimelineSearch(e.target.value)}
                    placeholder={t.records.searchPlaceholder}
                  />
                </FormField>
              </InfoCard>

              {filteredTimeline.length === 0 ? (
                <InfoCard>
                  <p className="py-4 text-center text-[1rem] text-[#1B4838]">
                    {t.clinicalChart.timelineEmpty}
                  </p>
                </InfoCard>
              ) : (
                <div className="space-y-3">
                  {filteredTimeline.map((item) => (
                    <InfoCard key={`${item.item_type}-${item.item_id}`}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="text-[0.85rem] font-bold text-[#17724B] tabular-nums">
                            {item.event_date} · {item.item_type.toUpperCase()}
                          </p>
                          <h3 className="text-[1.15rem] font-bold text-[#0B2E22] break-words">
                            {item.title}
                          </h3>
                          {item.subtitle && (
                            <p className="text-[1rem] text-[#0B2E22] break-words">
                              {item.subtitle}
                            </p>
                          )}
                          {(item.actor_name || item.hospital_name) && (
                            <p className="text-[0.9rem] text-[#1B4838] break-words">
                              {[item.actor_name, item.hospital_name]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          )}
                        </div>
                        {item.file_id && (
                          <BigButton
                            type="button"
                            variant="outline"
                            onClick={() => handleOpenTimelineFile(item.file_id!)}
                          >
                            <ExternalLink aria-hidden="true" />
                            <span>{t.records.viewFile}</span>
                          </BigButton>
                        )}
                      </div>
                    </InfoCard>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 2. FAMILY HISTORY */}
          {activeTab === "family" && (
            <InfoCard
              title={t.doctor.familySectionTitle}
              contentClassName="space-y-3"
            >
              {familyHistory.length === 0 ? (
                <p className="text-[1rem] text-[#1B4838]">
                  {t.familyHistory.emptyTitle}
                </p>
              ) : (
                familyHistory.map((item) => {
                  const isHereditary =
                    (conditionCounts.get(
                      item.condition.trim().toLowerCase()
                    ) ?? 0) > 1;
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border-2 border-[#75B090] bg-[#EAF6EF] p-4 space-y-1 min-w-0"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[1rem] font-bold text-[#0B2E22] break-words">
                          {item.condition} — {item.relation}
                        </p>
                        {isHereditary && (
                          <span className="rounded-xl border border-[#17724B] bg-[#D5EDE0] px-3 py-1 text-[0.85rem] font-bold text-[#0B2E22]">
                            {t.familyHistory.hereditaryLabel}
                          </span>
                        )}
                      </div>
                      {item.onset_age !== null && (
                        <p className="text-[0.9rem] text-[#1B4838]">
                          {t.familyHistory.ageYears.replace(
                            "{age}",
                            String(item.onset_age)
                          )}
                        </p>
                      )}
                      {item.notes && (
                        <p className="text-[0.95rem] text-[#0B2E22] break-words">
                          {item.notes}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </InfoCard>
          )}

          {/* 3. FILES */}
          {activeTab === "files" && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border-2 border-[#75B090] bg-white p-4 min-w-0">
                <p className="text-[0.95rem] font-semibold text-[#1B4838] break-words">
                  {t.clinicalChart.cannotDeletePatientItemsNotice}
                </p>
                <BigButton
                  type="button"
                  variant="outline"
                  onClick={() => setActiveDrawer("upload")}
                >
                  <FilePlus2 aria-hidden="true" />
                  <span>{t.clinicalChart.actions.uploadFile}</span>
                </BigButton>
              </div>

              <InfoCard contentClassName="space-y-4">
                <FormField
                  id="doc-file-search"
                  label={t.records.searchPlaceholder}
                >
                  <Input
                    id="doc-file-search"
                    value={fileSearch}
                    onChange={(e) => setFileSearch(e.target.value)}
                    placeholder={t.records.searchPlaceholder}
                  />
                </FormField>

                <FormField
                  id="doc-file-cat-filter"
                  label={t.records.filterTypeLabel}
                >
                  <select
                    id="doc-file-cat-filter"
                    value={fileCatFilter}
                    onChange={(e) => setFileCatFilter(e.target.value)}
                    className="flex min-h-[56px] w-full rounded-xl border-2 border-[#75B090] bg-white px-4 py-2 text-[1rem] text-[#0B2E22]"
                  >
                    <option value="all">{t.records.filterAllTypes}</option>
                    {CATEGORY_ORDER.map((cat) => (
                      <option key={cat} value={cat}>
                        {t.records.categories[cat]}
                      </option>
                    ))}
                  </select>
                </FormField>
              </InfoCard>

              {groupedFiles.size === 0 ? (
                <InfoCard>
                  <p className="py-4 text-center text-[1rem] text-[#1B4838]">
                    {t.records.noRecordsTitle}
                  </p>
                </InfoCard>
              ) : (
                Array.from(groupedFiles.entries()).map(([cat, list]) => (
                  <section key={cat} className="space-y-3 min-w-0">
                    <div className="flex items-center gap-2.5">
                      <CategoryIcon category={cat} />
                      <h3 className="text-[1.25rem] font-bold text-[#0B2E22] break-words">
                        {t.records.categories[cat]} ({list.length})
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {list.map((file) => (
                        <InfoCard
                          key={file.id}
                          contentClassName="flex flex-col justify-between gap-4 h-full"
                        >
                          <div className="space-y-1.5 min-w-0">
                            {file.category === "allergy_record" && (
                              <AllergyWarning message={file.title} />
                            )}
                            <h4 className="text-[1.1rem] font-bold text-[#0B2E22] break-words">
                              {file.title}
                            </h4>
                            <p className="text-[0.9rem] text-[#1B4838] break-words">
                              {[
                                file.report_date,
                                file.hospitals?.name,
                                file.doctor_name,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                            {file.notes && (
                              <p className="text-[0.95rem] text-[#0B2E22] break-words">
                                {file.notes}
                              </p>
                            )}
                          </div>

                          <BigButton
                            type="button"
                            variant="outline"
                            onClick={() => void openFileViewer(file)}
                          >
                            <ExternalLink aria-hidden="true" />
                            <span>{t.doctor.viewReportButton}</span>
                          </BigButton>
                        </InfoCard>
                      ))}
                    </div>
                  </section>
                ))
              )}
            </div>
          )}

          {/* 4. MEDICINES & STRUCTURED PRESCRIPTIONS */}
          {activeTab === "medicines" && (
            <div className="space-y-6">
              <PrescriptionManager
                patientId={patient.id}
                patientName={patient.full_name}
                mode="doctor"
                onChanged={() => {
                  void fetchChartData();
                }}
              />

              <InfoCard
                className="no-print"
                title={t.clinicalChart.medicineForm.title}
              >
                <form onSubmit={handleAddMedicine} className="space-y-4">
                  <FormField
                    id="med-name"
                    label={t.clinicalChart.medicineForm.nameLabel}
                    required
                  >
                    <Input
                      id="med-name"
                      value={medName}
                      onChange={(e) => setMedName(e.target.value)}
                      placeholder={t.clinicalChart.medicineForm.namePlaceholder}
                      required
                    />
                  </FormField>

                  <FormField
                    id="med-dosage"
                    label={t.clinicalChart.medicineForm.dosageLabel}
                    optionalText={t.common.optional}
                  >
                    <Input
                      id="med-dosage"
                      value={medDosage}
                      onChange={(e) => setMedDosage(e.target.value)}
                      placeholder={t.clinicalChart.medicineForm.dosagePlaceholder}
                    />
                  </FormField>

                  <FormField
                    id="med-freq"
                    label={t.clinicalChart.medicineForm.frequencyLabel}
                    optionalText={t.common.optional}
                  >
                    <Input
                      id="med-freq"
                      value={medFrequency}
                      onChange={(e) => setMedFrequency(e.target.value)}
                      placeholder={
                        t.clinicalChart.medicineForm.frequencyPlaceholder
                      }
                    />
                  </FormField>

                  <FormField
                    id="med-cond"
                    label={t.clinicalChart.medicineForm.conditionLabel}
                    optionalText={t.common.optional}
                  >
                    <select
                      id="med-cond"
                      value={medConditionId}
                      onChange={(e) => setMedConditionId(e.target.value)}
                      className="flex min-h-[56px] w-full rounded-xl border-2 border-[#75B090] bg-white px-4 py-2 text-[1rem] text-[#0B2E22]"
                    >
                      <option value="">
                        {t.clinicalChart.visitForm.noConditionLink}
                      </option>
                      {conditions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField
                    id="med-start"
                    label={t.clinicalChart.medicineForm.startedDateLabel}
                    optionalText={t.common.optional}
                  >
                    <Input
                      id="med-start"
                      type="date"
                      value={medStart}
                      onChange={(e) => setMedStart(e.target.value)}
                    />
                  </FormField>

                  <label className="flex min-h-[48px] items-center gap-3 text-[1rem] font-semibold text-[#0B2E22] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={medCurrent}
                      onChange={(e) => setMedCurrent(e.target.checked)}
                      className="size-6 shrink-0 accent-[#17724B]"
                    />
                    <span className="break-words">
                      {t.clinicalChart.medicineForm.isCurrentLabel}
                    </span>
                  </label>

                  <BigButton type="submit" variant="outline" disabled={savingMed}>
                    <Pill aria-hidden="true" />
                    <span>{t.clinicalChart.medicineForm.saveButton}</span>
                  </BigButton>
                </form>
              </InfoCard>

              {medicines.length === 0 ? (
                <InfoCard>
                  <p className="py-4 text-center text-[1rem] text-[#1B4838]">
                    {t.clinicalChart.medicineForm.emptyTitle}
                  </p>
                </InfoCard>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {medicines.map((m) => (
                    <InfoCard key={m.id} contentClassName="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-[1.1rem] font-bold text-[#0B2E22] break-words">
                          {m.name} {m.dosage ?? ""}
                        </h4>
                        <span
                          className={`rounded-xl border px-3 py-1 text-[0.85rem] font-bold ${
                            m.is_current
                              ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                              : "border-[#75B090] bg-[#EAF6EF] text-[#1B4838]"
                          }`}
                        >
                          {m.is_current
                            ? t.clinicalChart.medicineForm.currentBadge
                            : t.clinicalChart.medicineForm.pastBadge}
                        </span>
                      </div>
                      {m.frequency && (
                        <p className="text-[1rem] text-[#0B2E22] break-words">
                          {m.frequency}
                        </p>
                      )}
                      <p className="text-[0.9rem] text-[#1B4838] break-words">
                        {[m.started_date, m.prescribed_by_name]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </InfoCard>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. VITALS (Recharts) */}
          {activeTab === "vitals" && (
            <div className="space-y-6">
              <InfoCard
                title={t.vitals.chartTitle}
                description={t.vitals.chartSubtitle}
                headerAction={
                  <BigButton
                    type="button"
                    variant="outline"
                    onClick={() => setActiveDrawer("vitals")}
                  >
                    <Plus aria-hidden="true" />
                    <span>{t.clinicalChart.actions.addVitals}</span>
                  </BigButton>
                }
              >
                <VitalsRechartsChart
                  rows={vitals}
                  emptyLabel={t.vitals.chartEmpty}
                  bpLabel={t.vitals.bpLabel}
                  pulseLabel={t.vitals.pulseLabel}
                />
              </InfoCard>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {vitals.map((v) => (
                  <InfoCard key={v.id} contentClassName="space-y-1">
                    <p className="text-[0.9rem] font-bold text-[#17724B] tabular-nums">
                      {v.date}
                    </p>
                    <p className="text-[1rem] font-semibold text-[#0B2E22] tabular-nums break-words">
                      {[
                        v.bp_systolic && v.bp_diastolic
                          ? `${t.vitals.bpLabel}: ${v.bp_systolic}/${v.bp_diastolic}`
                          : null,
                        v.pulse !== null
                          ? `${v.pulse} ${t.vitals.pulseUnit}`
                          : null,
                        v.temperature !== null
                          ? `${v.temperature} ${t.vitals.tempUnit}`
                          : null,
                        v.weight_kg !== null
                          ? `${v.weight_kg} ${t.vitals.weightUnit}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </InfoCard>
                ))}
              </div>
            </div>
          )}

          {/* 6. LONG-TERM CARE */}
          {activeTab === "longterm" && (
            <div className="space-y-6">
              <InfoCard title={t.clinicalChart.longTermCare.addConditionTitle}>
                <form onSubmit={handleAddCondition} className="space-y-4">
                  <FormField
                    id="cond-name"
                    label={t.clinicalChart.longTermCare.conditionNameLabel}
                    required
                  >
                    <Input
                      id="cond-name"
                      value={condName}
                      onChange={(e) => setCondName(e.target.value)}
                      placeholder={
                        t.clinicalChart.longTermCare.conditionNamePlaceholder
                      }
                      required
                    />
                  </FormField>

                  <FormField
                    id="cond-status"
                    label={t.clinicalChart.longTermCare.conditionStatusLabel}
                  >
                    <select
                      id="cond-status"
                      value={condStatus}
                      onChange={(e) =>
                        setCondStatus(e.target.value as ConditionStatus)
                      }
                      className="flex min-h-[56px] w-full rounded-xl border-2 border-[#75B090] bg-white px-4 py-2 text-[1rem] text-[#0B2E22]"
                    >
                      <option value="active">
                        {t.clinicalChart.longTermCare.statusActive}
                      </option>
                      <option value="controlled">
                        {t.clinicalChart.longTermCare.statusControlled}
                      </option>
                      <option value="resolved">
                        {t.clinicalChart.longTermCare.statusResolved}
                      </option>
                    </select>
                  </FormField>

                  <BigButton type="submit" disabled={savingCond}>
                    <Plus aria-hidden="true" />
                    <span>{t.clinicalChart.longTermCare.saveCondition}</span>
                  </BigButton>
                </form>
              </InfoCard>

              {conditions.length === 0 ? (
                <InfoCard contentClassName="text-center space-y-2 py-4">
                  <h3 className="text-[1.25rem] font-bold text-[#0B2E22]">
                    {t.clinicalChart.longTermCare.emptyTitle}
                  </h3>
                  <p className="text-[1rem] text-[#1B4838]">
                    {t.clinicalChart.longTermCare.emptyBody}
                  </p>
                </InfoCard>
              ) : (
                <div className="space-y-6">
                  <FormField
                    id="choose-longterm-cond"
                    label={t.clinicalChart.longTermCare.chooseCondition}
                  >
                    <select
                      id="choose-longterm-cond"
                      value={selectedConditionId}
                      onChange={(e) => setSelectedConditionId(e.target.value)}
                      className="flex min-h-[56px] w-full rounded-xl border-2 border-[#75B090] bg-white px-4 py-2 text-[1rem] font-bold text-[#0B2E22]"
                    >
                      {conditions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.status})
                        </option>
                      ))}
                    </select>
                  </FormField>

                  {selectedCondition && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <InfoCard
                        title={t.clinicalChart.longTermCare.visitsHeading}
                        contentClassName="space-y-3"
                      >
                        {conditionVisits.length === 0 ? (
                          <p className="text-[1rem] text-[#1B4838]">
                            {t.clinicalChart.noVisitsYet}
                          </p>
                        ) : (
                          conditionVisits.map((v) => (
                            <div
                              key={v.id}
                              className="rounded-xl border-2 border-[#75B090] bg-[#EAF6EF] p-4 space-y-1 min-w-0"
                            >
                              <p className="text-[0.9rem] font-bold text-[#17724B] tabular-nums">
                                {v.visit_date} · {v.doctor_name ?? "Doctor"}
                              </p>
                              <p className="text-[1rem] font-semibold text-[#0B2E22] break-words">
                                {v.complaint}
                              </p>
                              {v.treatment && (
                                <p className="text-[0.95rem] text-[#0B2E22] break-words">
                                  {v.treatment}
                                </p>
                              )}
                            </div>
                          ))
                        )}
                      </InfoCard>

                      <InfoCard
                        title={t.clinicalChart.longTermCare.medicinesHeading}
                        contentClassName="space-y-3"
                      >
                        {conditionMedicines.length === 0 ? (
                          <p className="text-[1rem] text-[#1B4838]">
                            {t.clinicalChart.medicineForm.emptyTitle}
                          </p>
                        ) : (
                          conditionMedicines.map((m) => (
                            <div
                              key={m.id}
                              className="rounded-xl border-2 border-[#75B090] bg-[#EAF6EF] p-4 space-y-1 min-w-0"
                            >
                              <p className="text-[1rem] font-bold text-[#0B2E22] break-words">
                                {m.name} {m.dosage ?? ""}
                              </p>
                              <p className="text-[0.9rem] text-[#1B4838] break-words">
                                {[m.frequency, m.started_date]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </p>
                            </div>
                          ))
                        )}

                        {conditionNotes.length > 0 && (
                          <div className="pt-3 border-t-2 border-[#D5EDE0] space-y-2">
                            <p className="text-[0.95rem] font-bold text-[#0B2E22]">
                              {t.clinicalChart.longTermCare.notesHeading}
                            </p>
                            {conditionNotes.map((cn) => (
                              <p
                                key={cn.rootId}
                                className="text-[0.95rem] text-[#0B2E22] break-words"
                              >
                                {cn.latest.author_name}: {cn.latest.body}
                              </p>
                            ))}
                          </div>
                        )}
                      </InfoCard>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 7. NOTES */}
          {activeTab === "notes" && (
            <div className="space-y-6">
              <InfoCard
                title={t.clinicalChart.notesSection.title}
                description={t.clinicalChart.notesSection.subtitle}
              >
                <form onSubmit={handleSaveNewNote} className="space-y-4">
                  <FormField
                    id="new-clinical-note"
                    label={t.clinicalChart.notesSection.newNoteLabel}
                    required
                  >
                    <textarea
                      id="new-clinical-note"
                      rows={3}
                      value={newNoteBody}
                      onChange={(e) => setNewNoteBody(e.target.value)}
                      placeholder={
                        t.clinicalChart.notesSection.newNotePlaceholder
                      }
                      className="w-full min-h-[104px] rounded-xl border-2 border-[#75B090] bg-white px-4 py-3 text-[1rem] text-[#0B2E22] placeholder:text-[#3A6856]"
                      required
                    />
                  </FormField>

                  <BigButton type="submit" disabled={savingNote}>
                    <ClipboardList aria-hidden="true" />
                    <span>{t.clinicalChart.notesSection.saveNote}</span>
                  </BigButton>
                </form>
              </InfoCard>

              {noteThreads.length === 0 ? (
                <InfoCard>
                  <p className="py-4 text-center text-[1rem] text-[#1B4838]">
                    {t.clinicalChart.notesSection.emptyTitle}
                  </p>
                </InfoCard>
              ) : (
                <div className="space-y-4">
                  {noteThreads.map(({ rootId, latest, older }) => {
                    const isAuthor = Boolean(user && latest.author_id === user.id);
                    const isEditingThis = editingNoteId === latest.id;
                    const showOlder = expandedHistoryRoots.includes(rootId);

                    return (
                      <InfoCard key={rootId} contentClassName="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                          <div className="min-w-0">
                            <p className="text-[1rem] font-bold text-[#0B2E22] break-words">
                              {latest.author_name}
                            </p>
                            <p className="text-[0.9rem] text-[#1B4838] tabular-nums">
                              {formatDateTime(latest.created_at)}
                            </p>
                          </div>
                          <span className="rounded-xl border border-[#17724B] bg-[#D5EDE0] px-3 py-1 text-[0.9rem] font-bold text-[#0B2E22]">
                            {t.clinicalChart.notesSection.versionLabel.replace(
                              "{version}",
                              String(latest.version)
                            )}
                          </span>
                        </div>

                        {!isEditingThis ? (
                          <p className="whitespace-pre-wrap text-[1rem] text-[#0B2E22] leading-relaxed break-words">
                            {latest.body}
                          </p>
                        ) : (
                          <div className="space-y-4 rounded-xl border-2 border-[#75B090] bg-[#EAF6EF] p-4">
                            <FormField
                              id={`edit-note-${latest.id}`}
                              label={
                                t.clinicalChart.notesSection.editVersionButton
                              }
                            >
                              <textarea
                                id={`edit-note-${latest.id}`}
                                rows={3}
                                value={editVersionBody}
                                onChange={(e) =>
                                  setEditVersionBody(e.target.value)
                                }
                                className="w-full min-h-[104px] rounded-xl border-2 border-[#75B090] bg-white px-4 py-3 text-[1rem] text-[#0B2E22]"
                              />
                            </FormField>

                            <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                              <BigButton
                                type="button"
                                disabled={savingNote || !editVersionBody.trim()}
                                onClick={() =>
                                  void handleSaveNoteEditVersion(latest)
                                }
                              >
                                <span>
                                  {
                                    t.clinicalChart.notesSection
                                      .saveNewVersionButton
                                  }
                                </span>
                              </BigButton>
                              <BigButton
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  setEditingNoteId(null);
                                  setEditVersionBody("");
                                }}
                              >
                                <span>{t.common.cancel}</span>
                              </BigButton>
                            </div>
                          </div>
                        )}

                        <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center justify-between gap-3 pt-3 border-t-2 border-[#D5EDE0]">
                          {isAuthor ? (
                            !isEditingThis && (
                              <BigButton
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  setEditingNoteId(latest.id);
                                  setEditVersionBody(latest.body);
                                }}
                              >
                                <Edit3 aria-hidden="true" />
                                <span>
                                  {
                                    t.clinicalChart.notesSection
                                      .editVersionButton
                                  }
                                </span>
                              </BigButton>
                            )
                          ) : (
                            <p className="text-[0.9rem] text-[#1B4838] break-words">
                              {t.clinicalChart.notesSection.otherAuthorReadOnly.replace(
                                "{author}",
                                latest.author_name
                              )}
                            </p>
                          )}

                          {older.length > 0 && (
                            <BigButton
                              type="button"
                              variant="outline"
                              onClick={() =>
                                setExpandedHistoryRoots((prev) =>
                                  prev.includes(rootId)
                                    ? prev.filter((id) => id !== rootId)
                                    : [...prev, rootId]
                                )
                              }
                            >
                              <History aria-hidden="true" />
                              <span>
                                {t.clinicalChart.notesSection.previousVersionsToggle.replace(
                                  "{count}",
                                  String(older.length)
                                )}
                              </span>
                            </BigButton>
                          )}
                        </div>

                        {showOlder && older.length > 0 && (
                          <div className="space-y-3 rounded-xl border-2 border-[#75B090] bg-[#EAF6EF] p-4">
                            {older.map((prevVer) => (
                              <div
                                key={prevVer.id}
                                className="border-b last:border-b-0 border-[#B5DEC8] pb-2 last:pb-0 space-y-1 min-w-0"
                              >
                                <p className="text-[0.85rem] font-bold text-[#1B4838] tabular-nums">
                                  {t.clinicalChart.notesSection.versionLabel.replace(
                                    "{version}",
                                    String(prevVer.version)
                                  )}{" "}
                                  · {formatDateTime(prevVer.created_at)}
                                </p>
                                <p className="whitespace-pre-wrap text-[0.95rem] text-[#0B2E22] break-words">
                                  {prevVer.body}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </InfoCard>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* 60-Second Signed URL File Viewer Modal */}
      {viewerFile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="shared-viewer-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2E22]/70 p-3 sm:p-4"
        >
          <div className="flex max-h-[90vh] w-full max-w-4xl min-w-0 flex-col overflow-hidden rounded-2xl border-2 border-[#75B090] bg-white shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#75B090] bg-[#EAF6EF] px-4 sm:px-5 py-4 min-w-0">
              <div className="min-w-0 flex-1">
                <h2
                  id="shared-viewer-modal-title"
                  className="truncate text-[1.15rem] font-bold text-[#0B2E22]"
                >
                  {viewerFile.title}
                </h2>
                <p className="text-[0.9rem] text-[#1B4838] tabular-nums">
                  {signedUrl
                    ? t.records.signedUrlNote.replace(
                        "{seconds}",
                        String(secondsRemaining)
                      )
                    : viewerLoading
                      ? t.records.loadingFile
                      : t.records.signedUrlExpired}
                </p>
              </div>
              <BigButton type="button" variant="outline" onClick={closeViewer}>
                <X aria-hidden="true" />
                <span>{t.common.close}</span>
              </BigButton>
            </div>

            <div className="flex-1 overflow-auto p-4 sm:p-5 bg-white min-w-0">
              {viewerLoading ? (
                <div className="py-16 text-center text-[1rem] text-[#1B4838]">
                  {t.records.loadingFile}
                </div>
              ) : viewerError ? (
                <KindError
                  title={t.common.needHelp}
                  description={viewerError}
                  action={
                    <BigButton
                      type="button"
                      onClick={() => void openFileViewer(viewerFile)}
                    >
                      <RefreshCw aria-hidden="true" />
                      <span>{t.records.refreshLink}</span>
                    </BigButton>
                  }
                />
              ) : !signedUrl ? (
                <div className="py-12 text-center space-y-4">
                  <p className="text-[1rem] font-medium text-[#0B2E22]">
                    {t.records.signedUrlExpired}
                  </p>
                  <BigButton
                    type="button"
                    onClick={() => void openFileViewer(viewerFile)}
                  >
                    <RefreshCw aria-hidden="true" />
                    <span>{t.records.refreshLink}</span>
                  </BigButton>
                </div>
              ) : viewerFile.mime_type.startsWith("image/") ? (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-2.5">
                    <BigButton
                      type="button"
                      variant="outline"
                      onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                    >
                      <ZoomOut aria-hidden="true" />
                      <span>{t.records.zoomOut}</span>
                    </BigButton>
                    <BigButton
                      type="button"
                      variant="outline"
                      onClick={() => setZoom(1)}
                    >
                      <RotateCcw aria-hidden="true" />
                      <span>{t.records.zoomReset}</span>
                    </BigButton>
                    <BigButton
                      type="button"
                      variant="outline"
                      onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
                    >
                      <ZoomIn aria-hidden="true" />
                      <span>{t.records.zoomIn}</span>
                    </BigButton>
                  </div>
                  <div className="overflow-auto rounded-xl border-2 border-[#75B090] bg-[#EAF6EF] p-4 text-center">
                    <img
                      src={signedUrl}
                      alt={viewerFile.title}
                      referrerPolicy="no-referrer"
                      style={{
                        transform: `scale(${zoom})`,
                        transformOrigin: "top center",
                      }}
                      className="mx-auto max-h-[60vh] max-w-full w-auto object-contain transition-transform duration-150"
                    />
                  </div>
                </div>
              ) : viewerFile.mime_type === "application/pdf" ? (
                <iframe
                  src={signedUrl}
                  title={viewerFile.title}
                  className="h-[60vh] w-full rounded-xl border-2 border-[#75B090]"
                />
              ) : viewerFile.mime_type.startsWith("audio/") ? (
                <div className="py-10 flex flex-col items-center gap-4">
                  <audio controls src={signedUrl} className="w-full max-w-md" />
                </div>
              ) : (
                <div className="py-10 text-center space-y-4">
                  <FileText
                    className="mx-auto size-12 text-[#17724B]"
                    aria-hidden="true"
                  />
                  <p className="text-[1rem] text-[#1B4838]">
                    {viewerFile.mime_type}
                  </p>
                </div>
              )}
            </div>

            {signedUrl && (
              <div className="flex flex-wrap items-center justify-end gap-3 border-t-2 border-[#75B090] bg-[#EAF6EF] px-4 sm:px-5 py-3.5">
                <BigButton asChild variant="outline">
                  <a
                    href={signedUrl}
                    download={viewerFile.title}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleDownloadAudit(viewerFile)}
                  >
                    <Download aria-hidden="true" />
                    <span>{t.records.downloadFile}</span>
                  </a>
                </BigButton>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
