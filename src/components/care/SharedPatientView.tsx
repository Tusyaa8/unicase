import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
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
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { KindError } from "@/src/components/ui/kind-error";
import { AllergyWarning } from "@/src/components/ui/status-banner";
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
      return <Pill className="size-5 text-[#1F8A5B]" aria-hidden="true" />;
    case "lab_report":
      return <FlaskConical className="size-5 text-[#1F8A5B]" aria-hidden="true" />;
    case "scan_xray":
      return <Scan className="size-5 text-[#1F8A5B]" aria-hidden="true" />;
    case "discharge_summary":
      return <Hospital className="size-5 text-[#1F8A5B]" aria-hidden="true" />;
    case "vaccination":
      return <Syringe className="size-5 text-[#1F8A5B]" aria-hidden="true" />;
    default:
      return <FileText className="size-5 text-[#1F8A5B]" aria-hidden="true" />;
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
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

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
        // Nurses strictly query only intake allergies + vitals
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

  // Audit log every time a patient chart is opened
  useEffect(() => {
    if (!user || openedLoggedForRef.current === patient.id) return;
    openedLoggedForRef.current = patient.id;
    void logAccess("opened_patient_chart", {
      role: isNurse ? "nurse" : "doctor",
    });
  }, [user, patient.id, isNurse, logAccess]);

  // Countdown for 60s private signed URL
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
    setActionSuccess(null);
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
      setActionSuccess(t.clinicalChart.visitForm.savedSuccess);
      await fetchChartData();
    } finally {
      setSavingVisit(false);
    }
  };

  const handleSaveVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;
    setActionError(null);
    setActionSuccess(null);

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
      setActionSuccess(t.clinicalChart.vitalsForm.savedSuccess);
      await fetchChartData();
    } finally {
      setSavingVitals(false);
    }
  };

  const handleSaveClinicalUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || isNurse) return;
    setActionError(null);
    setActionSuccess(null);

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
      setActionSuccess(t.clinicalChart.uploadForm.savedSuccess);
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
      setActionSuccess(t.clinicalChart.medicineForm.savedSuccess);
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
      setActionSuccess(t.clinicalChart.notesSection.savedSuccess);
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
      setActionSuccess(t.clinicalChart.notesSection.savedSuccess);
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
        const hay = `${item.title} ${item.subtitle ?? ""} ${item.actor_name ?? ""} ${item.hospital_name ?? ""}`.toLowerCase();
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
        const hay = `${file.title} ${file.doctor_name ?? ""} ${file.notes ?? ""} ${file.hospitals?.name ?? ""}`.toLowerCase();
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

  // Group clinical_notes by root_note_id so edits preserve and display previous versions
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
        { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }
      );
    } catch {
      return iso.slice(0, 16);
    }
  };

  const selectedCondition = conditions.find((c) => c.id === selectedConditionId) ?? null;
  const conditionVisits = visits.filter((v) => v.condition_id === selectedConditionId);
  const conditionMedicines = medicines.filter((m) => m.condition_id === selectedConditionId);
  const conditionNotes = noteThreads.filter(
    (tItem) => tItem.latest.condition_id === selectedConditionId
  );

  const tabItems: { id: ChartTab; label: string; icon: React.ReactNode }[] = [
    { id: "timeline", label: t.clinicalChart.tabs.timeline, icon: <Calendar className="size-4" aria-hidden="true" /> },
    { id: "family", label: t.clinicalChart.tabs.familyHistory, icon: <Users className="size-4" aria-hidden="true" /> },
    { id: "files", label: t.clinicalChart.tabs.files, icon: <FileText className="size-4" aria-hidden="true" /> },
    { id: "medicines", label: t.clinicalChart.tabs.medicines, icon: <Pill className="size-4" aria-hidden="true" /> },
    { id: "vitals", label: t.clinicalChart.tabs.vitals, icon: <Activity className="size-4" aria-hidden="true" /> },
    { id: "longterm", label: t.clinicalChart.tabs.longTermCare, icon: <HeartPulse className="size-4" aria-hidden="true" /> },
    { id: "notes", label: t.clinicalChart.tabs.notes, icon: <ClipboardList className="size-4" aria-hidden="true" /> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="outline" onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
          <span>{backLabel}</span>
        </Button>

        <div className="inline-flex items-center gap-2 rounded-xl bg-[#CFEBDD] px-4 py-2 text-sm font-semibold text-[#0F3D2E]">
          <ShieldCheck className="size-4 text-[#1F8A5B]" aria-hidden="true" />
          <span>{t.doctor.clinicalNoteDisclaimer}</span>
        </div>
      </div>

      {isNurse && (
        <div className="rounded-xl border border-[#1F8A5B] bg-[#CFEBDD] px-5 py-3.5 text-base font-semibold text-[#0F3D2E]">
          {t.clinicalChart.nurseRestrictedBanner}
        </div>
      )}

      {/* Patient Identity + Doctor/Nurse Action Bar */}
      <Card>
        <CardContent className="p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold uppercase tracking-wide text-[#1F8A5B] tabular-nums">
                {t.healthCard.cardNumberLabel}: {patient.universal_id}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0F3D2E]">
                {patient.full_name}
              </h1>
              <p className="text-base text-[#2A5C4A] tabular-nums">
                {[
                  `${t.healthCard.dobLabel}: ${patient.dob}`,
                  patient.gender ? `${t.healthCard.genderLabel}: ${patient.gender}` : null,
                  patient.hospitals?.name ? patient.hospitals.name : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              {!isNurse && (
                <Button
                  type="button"
                  size="lg"
                  onClick={() =>
                    setActiveDrawer((d) => (d === "visit" ? "none" : "visit"))
                  }
                >
                  <Stethoscope aria-hidden="true" />
                  <span>{t.clinicalChart.actions.addVisitNote}</span>
                </Button>
              )}
              <Button
                type="button"
                size="lg"
                variant="secondary"
                onClick={() =>
                  setActiveDrawer((d) => (d === "vitals" ? "none" : "vitals"))
                }
              >
                <Activity aria-hidden="true" />
                <span>{t.clinicalChart.actions.addVitals}</span>
              </Button>
              {!isNurse && (
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  onClick={() =>
                    setActiveDrawer((d) => (d === "upload" ? "none" : "upload"))
                  }
                >
                  <Upload aria-hidden="true" />
                  <span>{t.clinicalChart.actions.uploadFile}</span>
                </Button>
              )}
            </div>
          </div>

          {/* CORAL WARNING STRIP: Allergies, Long-term conditions, Current medicines, Blood group */}
          <div
            className="rounded-xl border-2 border-[#C23B22] bg-[#FDECE8] p-5 space-y-4"
            aria-label={t.clinicalChart.coralStripTitle}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#C23B22]">
                <AlertTriangle className="size-6 shrink-0" aria-hidden="true" />
                <h2 className="text-lg font-bold">
                  {t.clinicalChart.coralStripTitle}
                </h2>
              </div>
              {!isNurse && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setActiveDrawer((d) =>
                      d === "allergy" ? "none" : "allergy"
                    )
                  }
                >
                  <Plus aria-hidden="true" />
                  <span>{t.clinicalChart.actions.addAllergy}</span>
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Allergies */}
              <div className="rounded-xl bg-white/90 border border-[#EAB6AC] p-3.5 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wide text-[#C23B22]">
                  {t.clinicalChart.allergiesSection.title}
                </p>
                {allergies.length === 0 && allergyFiles.length === 0 ? (
                  <p className="text-sm text-[#0F3D2E]">
                    {t.clinicalChart.noAllergiesLabel}
                  </p>
                ) : (
                  <ul className="space-y-1 text-sm font-bold text-[#9B2915]">
                    {allergies.map((a) => (
                      <li key={a.id}>
                        {a.allergen}
                        {a.reaction ? ` (${a.reaction})` : ""}
                      </li>
                    ))}
                    {allergyFiles.map((f) => (
                      <li key={f.id}>{f.title}</li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Blood group */}
              <div className="rounded-xl bg-white/90 border border-[#EAB6AC] p-3.5 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wide text-[#C23B22]">
                  {t.healthCard.bloodGroupLabel}
                </p>
                <p className="text-xl font-bold text-[#0F3D2E]">
                  {patient.blood_group || t.healthCard.notSet}
                </p>
              </div>

              {/* Long-term conditions */}
              {!isNurse && (
                <div className="rounded-xl bg-white/90 border border-[#EAB6AC] p-3.5 space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#C23B22]">
                    {t.clinicalChart.tabs.longTermCare}
                  </p>
                  {activeConditions.length === 0 ? (
                    <p className="text-sm text-[#0F3D2E]">
                      {t.clinicalChart.noConditionsLabel}
                    </p>
                  ) : (
                    <ul className="space-y-1 text-sm font-semibold text-[#0F3D2E]">
                      {activeConditions.slice(0, 4).map((c) => (
                        <li key={c.id}>{c.name}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Current medicines */}
              {!isNurse && (
                <div className="rounded-xl bg-white/90 border border-[#EAB6AC] p-3.5 space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#C23B22]">
                    {t.clinicalChart.tabs.medicines}
                  </p>
                  {currentMedicines.length === 0 ? (
                    <p className="text-sm text-[#0F3D2E]">
                      {t.clinicalChart.noCurrentMedicinesLabel}
                    </p>
                  ) : (
                    <ul className="space-y-1 text-sm font-semibold text-[#0F3D2E]">
                      {currentMedicines.slice(0, 4).map((m) => (
                        <li key={m.id}>
                          {m.name} {m.dosage ?? ""}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Quick Summary Sub-grid (Family flags, Last 3 visits, Recent reports) */}
          {!isNurse && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Family history flags */}
              <div className="rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4 space-y-2">
                <p className="text-sm font-bold text-[#0F3D2E]">
                  {t.clinicalChart.familyFlagsTitle}
                </p>
                {familyHistory.length === 0 ? (
                  <p className="text-sm text-[#2A5C4A]">
                    {t.familyHistory.emptyTitle}
                  </p>
                ) : (
                  <ul className="space-y-1 text-sm text-[#0F3D2E]">
                    {familyHistory.slice(0, 4).map((fh) => (
                      <li key={fh.id} className="font-medium">
                        {fh.condition}: {fh.relation}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Last 3 visits */}
              <div className="rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4 space-y-2">
                <p className="text-sm font-bold text-[#0F3D2E]">
                  {t.clinicalChart.recentVisitsTitle}
                </p>
                {visits.length === 0 ? (
                  <p className="text-sm text-[#2A5C4A]">
                    {t.clinicalChart.noVisitsYet}
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-sm text-[#0F3D2E]">
                    {visits.slice(0, 3).map((v) => (
                      <li key={v.id}>
                        <span className="font-semibold tabular-nums">
                          {v.visit_date}:
                        </span>{" "}
                        {v.complaint}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Most recent reports */}
              <div className="rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4 space-y-2">
                <p className="text-sm font-bold text-[#0F3D2E]">
                  {t.clinicalChart.recentReportsTitle}
                </p>
                {files.length === 0 ? (
                  <p className="text-sm text-[#2A5C4A]">
                    {t.clinicalChart.noReportsYet}
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-sm text-[#0F3D2E]">
                    {files.slice(0, 3).map((f) => (
                      <li
                        key={f.id}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="truncate font-medium">{f.title}</span>
                        <button
                          type="button"
                          onClick={() => void openFileViewer(f)}
                          className="shrink-0 font-semibold text-[#1F8A5B] hover:underline cursor-pointer"
                        >
                          {t.records.viewFile}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {actionError && (
        <KindError title={t.common.needHelp} description={actionError} />
      )}

      {actionSuccess && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-[#1F8A5B] bg-[#CFEBDD] px-5 py-4 text-base font-semibold text-[#0F3D2E]"
        >
          <CheckCircle2 className="size-5 shrink-0 text-[#1F8A5B]" aria-hidden="true" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Action Drawers */}
      {activeDrawer === "visit" && !isNurse && (
        <Card className="border-2 border-[#1F8A5B]">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{t.clinicalChart.visitForm.title}</CardTitle>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setActiveDrawer("none")}
            >
              <X aria-hidden="true" />
              <span>{t.common.close}</span>
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveVisit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="visit-date">
                    {t.clinicalChart.visitForm.visitDate}
                  </Label>
                  <Input
                    id="visit-date"
                    type="date"
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="visit-condition">
                    {t.clinicalChart.visitForm.linkedCondition}
                  </Label>
                  <select
                    id="visit-condition"
                    value={visitConditionId}
                    onChange={(e) => setVisitConditionId(e.target.value)}
                    className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-2 text-base text-[#0F3D2E]"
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
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="visit-complaint">
                  {t.clinicalChart.visitForm.complaint}
                </Label>
                <Input
                  id="visit-complaint"
                  value={complaint}
                  onChange={(e) => setComplaint(e.target.value)}
                  placeholder={t.clinicalChart.visitForm.complaintPlaceholder}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="visit-diagnosis">
                    {t.clinicalChart.visitForm.diagnosis}
                  </Label>
                  <Input
                    id="visit-diagnosis"
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder={t.clinicalChart.visitForm.diagnosisPlaceholder}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="visit-follow-up">
                    {t.clinicalChart.visitForm.followUpDate}
                  </Label>
                  <Input
                    id="visit-follow-up"
                    type="date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="visit-treatment">
                  {t.clinicalChart.visitForm.treatment}
                </Label>
                <Input
                  id="visit-treatment"
                  value={treatment}
                  onChange={(e) => setTreatment(e.target.value)}
                  placeholder={t.clinicalChart.visitForm.treatmentPlaceholder}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="visit-initial-note">
                  {t.clinicalChart.visitForm.initialNote}
                </Label>
                <textarea
                  id="visit-initial-note"
                  rows={3}
                  value={visitInitialNote}
                  onChange={(e) => setVisitInitialNote(e.target.value)}
                  placeholder={t.clinicalChart.visitForm.initialNotePlaceholder}
                  className="w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#1F8A5B]"
                />
              </div>

              <Button type="submit" size="lg" disabled={savingVisit}>
                <Stethoscope aria-hidden="true" />
                <span>{t.clinicalChart.visitForm.saveVisit}</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {activeDrawer === "vitals" && (
        <Card className="border-2 border-[#1F8A5B]">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{t.clinicalChart.vitalsForm.title}</CardTitle>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setActiveDrawer("none")}
            >
              <X aria-hidden="true" />
              <span>{t.common.close}</span>
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveVitals} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="doc-v-date">{t.vitals.dateLabel}</Label>
                  <Input
                    id="doc-v-date"
                    type="date"
                    value={vDate}
                    onChange={(e) => setVDate(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="doc-v-sys">{t.vitals.bpSystolicLabel}</Label>
                  <Input
                    id="doc-v-sys"
                    type="number"
                    value={vBpSys}
                    onChange={(e) => setVBpSys(e.target.value)}
                    placeholder="120"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="doc-v-dia">{t.vitals.bpDiastolicLabel}</Label>
                  <Input
                    id="doc-v-dia"
                    type="number"
                    value={vBpDia}
                    onChange={(e) => setVBpDia(e.target.value)}
                    placeholder="80"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="doc-v-pulse">{t.vitals.pulseLabel}</Label>
                  <Input
                    id="doc-v-pulse"
                    type="number"
                    value={vPulse}
                    onChange={(e) => setVPulse(e.target.value)}
                    placeholder="72"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="doc-v-temp">
                    {t.vitals.temperatureLabel}
                  </Label>
                  <Input
                    id="doc-v-temp"
                    type="number"
                    step="0.1"
                    value={vTemp}
                    onChange={(e) => setVTemp(e.target.value)}
                    placeholder="36.8"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="doc-v-weight">{t.vitals.weightLabel}</Label>
                  <Input
                    id="doc-v-weight"
                    type="number"
                    step="0.1"
                    value={vWeight}
                    onChange={(e) => setVWeight(e.target.value)}
                    placeholder="64"
                  />
                </div>
              </div>
              <Button type="submit" size="lg" disabled={savingVitals}>
                <Activity aria-hidden="true" />
                <span>{t.vitals.saveButton}</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {activeDrawer === "upload" && !isNurse && (
        <Card className="border-2 border-[#1F8A5B]">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{t.clinicalChart.uploadForm.title}</CardTitle>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setActiveDrawer("none")}
            >
              <X aria-hidden="true" />
              <span>{t.common.close}</span>
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveClinicalUpload} className="space-y-4">
              <p className="rounded-xl bg-[#EAF6EF] px-4 py-3 text-sm font-medium text-[#0F3D2E]">
                {t.clinicalChart.uploadForm.cannotDeleteNotice}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="doc-up-cat">{t.records.filterTypeLabel}</Label>
                  <select
                    id="doc-up-cat"
                    value={uploadCategory}
                    onChange={(e) =>
                      setUploadCategory(e.target.value as FileCategory)
                    }
                    className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-2 text-base text-[#0F3D2E]"
                  >
                    {CATEGORY_ORDER.map((cat) => (
                      <option key={cat} value={cat}>
                        {t.records.categories[cat]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="doc-up-date">
                    {t.records.upload.reportDateLabel}
                  </Label>
                  <Input
                    id="doc-up-date"
                    type="date"
                    value={uploadDate}
                    onChange={(e) => setUploadDate(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="doc-up-title">
                  {t.records.upload.reportTitleLabel}
                </Label>
                <Input
                  id="doc-up-title"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder={t.records.upload.reportTitlePlaceholder}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="doc-up-file">
                  {t.records.upload.chooseFilesButton}
                </Label>
                <Input
                  id="doc-up-file"
                  type="file"
                  accept={ACCEPTED_FILE_INPUT}
                  onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="doc-up-notes">
                  {t.records.upload.notesLabel}
                </Label>
                <Input
                  id="doc-up-notes"
                  value={uploadNotes}
                  onChange={(e) => setUploadNotes(e.target.value)}
                />
              </div>
              <Button type="submit" size="lg" disabled={savingUpload}>
                <Upload aria-hidden="true" />
                <span>{t.records.upload.uploadButton}</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {activeDrawer === "allergy" && !isNurse && (
        <Card className="border-2 border-[#C23B22]">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{t.clinicalChart.allergiesSection.addTitle}</CardTitle>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setActiveDrawer("none")}
            >
              <X aria-hidden="true" />
              <span>{t.common.close}</span>
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddAllergy} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="allergy-name">
                    {t.clinicalChart.allergiesSection.allergenLabel}
                  </Label>
                  <Input
                    id="allergy-name"
                    value={allergen}
                    onChange={(e) => setAllergen(e.target.value)}
                    placeholder={
                      t.clinicalChart.allergiesSection.allergenPlaceholder
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="allergy-react">
                    {t.clinicalChart.allergiesSection.reactionLabel}
                  </Label>
                  <Input
                    id="allergy-react"
                    value={allergyReaction}
                    onChange={(e) => setAllergyReaction(e.target.value)}
                    placeholder={
                      t.clinicalChart.allergiesSection.reactionPlaceholder
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="allergy-sev">
                    {t.clinicalChart.allergiesSection.severityLabel}
                  </Label>
                  <select
                    id="allergy-sev"
                    value={allergySeverity}
                    onChange={(e) =>
                      setAllergySeverity(e.target.value as AllergySeverity)
                    }
                    className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-2 text-base text-[#0F3D2E]"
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
                </div>
              </div>
              <Button
                type="submit"
                size="lg"
                variant="coral"
                disabled={savingAllergy}
              >
                <AlertTriangle aria-hidden="true" />
                <span>{t.clinicalChart.allergiesSection.saveAllergy}</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* TABS BAR (Doctors see all 7 tabs; Nurses stay strictly in Vitals & Intake) */}
      {!isNurse && (
        <div
          role="tablist"
          aria-label="Patient record sections"
          className="flex flex-wrap gap-2 rounded-2xl border border-[#B8DEC9] bg-white p-2"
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
                className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-4 py-2.5 text-base font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#1F8A5B] text-white"
                    : "text-[#0F3D2E] hover:bg-[#EAF6EF]"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <Card>
          <CardContent className="p-8 text-center text-lg text-[#2A5C4A]">
            {t.common.loading}
          </CardContent>
        </Card>
      ) : isNurse ? (
        /* NURSE VIEW: Vitals & Intake only */
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t.vitals.chartTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <VitalsRechartsChart
                rows={vitals}
                emptyLabel={t.vitals.chartEmpty}
                bpLabel={t.vitals.bpLabel}
                pulseLabel={t.vitals.pulseLabel}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.doctor.vitalsSectionTitle}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {vitals.length === 0 ? (
                <p className="text-base text-[#2A5C4A]">{t.vitals.emptyTitle}</p>
              ) : (
                vitals.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4 space-y-1"
                  >
                    <p className="text-sm font-bold text-[#0F3D2E] tabular-nums">
                      {v.date}
                    </p>
                    <p className="text-base text-[#0F3D2E] tabular-nums">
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
            </CardContent>
          </Card>
        </div>
      ) : (
        /* DOCTOR TAB PANELS */
        <>
          {/* 1. TIMELINE */}
          {activeTab === "timeline" && (
            <div className="space-y-4">
              <Card>
                <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: "all", label: t.clinicalChart.timelineFilterAll },
                      { id: "visit", label: t.clinicalChart.timelineFilterVisits },
                      { id: "treatment", label: t.clinicalChart.timelineFilterTreatments },
                      { id: "test", label: t.clinicalChart.timelineFilterTests },
                      { id: "prescription", label: t.clinicalChart.timelineFilterPrescriptions },
                      { id: "note", label: t.clinicalChart.timelineFilterNotes },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setTimelineFilter(f.id)}
                        className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-sm font-semibold cursor-pointer ${
                          timelineFilter === f.id
                            ? "border-[#1F8A5B] bg-[#CFEBDD] text-[#0F3D2E]"
                            : "border-[#B8DEC9] bg-white text-[#2A5C4A]"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <Input
                    value={timelineSearch}
                    onChange={(e) => setTimelineSearch(e.target.value)}
                    placeholder={t.records.searchPlaceholder}
                    className="sm:max-w-xs"
                  />
                </CardContent>
              </Card>

              {filteredTimeline.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center text-base text-[#2A5C4A]">
                    {t.clinicalChart.timelineEmpty}
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {filteredTimeline.map((item) => (
                    <Card key={`${item.item_type}-${item.item_id}`}>
                      <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <p className="text-sm font-bold text-[#1F8A5B] tabular-nums">
                            {item.event_date} · {item.item_type.toUpperCase()}
                          </p>
                          <h3 className="text-lg font-bold text-[#0F3D2E]">
                            {item.title}
                          </h3>
                          {item.subtitle && (
                            <p className="text-base text-[#0F3D2E]">
                              {item.subtitle}
                            </p>
                          )}
                          {(item.actor_name || item.hospital_name) && (
                            <p className="text-sm text-[#2A5C4A]">
                              {[item.actor_name, item.hospital_name]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          )}
                        </div>
                        {item.file_id && (
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => handleOpenTimelineFile(item.file_id!)}
                          >
                            <ExternalLink aria-hidden="true" />
                            <span>{t.records.viewFile}</span>
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 2. FAMILY HISTORY */}
          {activeTab === "family" && (
            <Card>
              <CardHeader>
                <CardTitle>{t.doctor.familySectionTitle}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {familyHistory.length === 0 ? (
                  <p className="text-base text-[#2A5C4A]">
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
                        className="rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4 space-y-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-base font-bold text-[#0F3D2E]">
                            {item.condition} — {item.relation}
                          </p>
                          {isHereditary && (
                            <span className="rounded-lg bg-[#CFEBDD] px-2.5 py-1 text-xs font-semibold text-[#0F3D2E]">
                              {t.familyHistory.hereditaryLabel}
                            </span>
                          )}
                        </div>
                        {item.onset_age !== null && (
                          <p className="text-sm text-[#2A5C4A]">
                            {t.familyHistory.ageYears.replace(
                              "{age}",
                              String(item.onset_age)
                            )}
                          </p>
                        )}
                        {item.notes && (
                          <p className="text-sm text-[#0F3D2E]">{item.notes}</p>
                        )}
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          )}

          {/* 3. FILES (Same grouping & 60s signed-URL viewer, NO delete for doctors) */}
          {activeTab === "files" && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#B8DEC9] bg-white p-4">
                <p className="text-sm font-medium text-[#2A5C4A]">
                  {t.clinicalChart.cannotDeletePatientItemsNotice}
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setActiveDrawer("upload")}
                >
                  <FilePlus2 aria-hidden="true" />
                  <span>{t.clinicalChart.actions.uploadFile}</span>
                </Button>
              </div>

              <Card>
                <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    value={fileSearch}
                    onChange={(e) => setFileSearch(e.target.value)}
                    placeholder={t.records.searchPlaceholder}
                  />
                  <select
                    value={fileCatFilter}
                    onChange={(e) => setFileCatFilter(e.target.value)}
                    className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-2 text-base text-[#0F3D2E]"
                  >
                    <option value="all">{t.records.filterAllTypes}</option>
                    {CATEGORY_ORDER.map((cat) => (
                      <option key={cat} value={cat}>
                        {t.records.categories[cat]}
                      </option>
                    ))}
                  </select>
                </CardContent>
              </Card>

              {groupedFiles.size === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center text-base text-[#2A5C4A]">
                    {t.records.noRecordsTitle}
                  </CardContent>
                </Card>
              ) : (
                Array.from(groupedFiles.entries()).map(([cat, list]) => (
                  <section key={cat} className="space-y-3">
                    <div className="flex items-center gap-2.5">
                      <CategoryIcon category={cat} />
                      <h3 className="text-xl font-bold text-[#0F3D2E]">
                        {t.records.categories[cat]} ({list.length})
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {list.map((file) => (
                        <Card key={file.id}>
                          <CardContent className="p-5 flex flex-col justify-between gap-4 h-full">
                            <div className="space-y-1.5">
                              {file.category === "allergy_record" && (
                                <AllergyWarning message={file.title} />
                              )}
                              <h4 className="text-lg font-bold text-[#0F3D2E]">
                                {file.title}
                              </h4>
                              <p className="text-sm text-[#2A5C4A]">
                                {[
                                  file.report_date,
                                  file.hospitals?.name,
                                  file.doctor_name,
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </p>
                              {file.notes && (
                                <p className="text-base text-[#0F3D2E]">
                                  {file.notes}
                                </p>
                              )}
                            </div>

                            <Button
                              type="button"
                              variant="secondary"
                              onClick={() => void openFileViewer(file)}
                            >
                              <ExternalLink aria-hidden="true" />
                              <span>{t.doctor.viewReportButton}</span>
                            </Button>
                          </CardContent>
                        </Card>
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

              <Card className="no-print">
                <CardHeader>
                  <CardTitle>{t.clinicalChart.medicineForm.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddMedicine} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="med-name">
                          {t.clinicalChart.medicineForm.nameLabel}
                        </Label>
                        <Input
                          id="med-name"
                          value={medName}
                          onChange={(e) => setMedName(e.target.value)}
                          placeholder={t.clinicalChart.medicineForm.namePlaceholder}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="med-dosage">
                          {t.clinicalChart.medicineForm.dosageLabel}
                        </Label>
                        <Input
                          id="med-dosage"
                          value={medDosage}
                          onChange={(e) => setMedDosage(e.target.value)}
                          placeholder={t.clinicalChart.medicineForm.dosagePlaceholder}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="med-freq">
                          {t.clinicalChart.medicineForm.frequencyLabel}
                        </Label>
                        <Input
                          id="med-freq"
                          value={medFrequency}
                          onChange={(e) => setMedFrequency(e.target.value)}
                          placeholder={
                            t.clinicalChart.medicineForm.frequencyPlaceholder
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="med-cond">
                          {t.clinicalChart.medicineForm.conditionLabel}
                        </Label>
                        <select
                          id="med-cond"
                          value={medConditionId}
                          onChange={(e) => setMedConditionId(e.target.value)}
                          className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-2 text-base text-[#0F3D2E]"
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
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="med-start">
                          {t.clinicalChart.medicineForm.startedDateLabel}
                        </Label>
                        <Input
                          id="med-start"
                          type="date"
                          value={medStart}
                          onChange={(e) => setMedStart(e.target.value)}
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-3 text-base font-semibold text-[#0F3D2E] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={medCurrent}
                        onChange={(e) => setMedCurrent(e.target.checked)}
                        className="size-5 accent-[#1F8A5B]"
                      />
                      <span>{t.clinicalChart.medicineForm.isCurrentLabel}</span>
                    </label>

                    <Button type="submit" size="lg" disabled={savingMed}>
                      <Pill aria-hidden="true" />
                      <span>{t.clinicalChart.medicineForm.saveButton}</span>
                    </Button>
                  </form>
                </CardContent>
              </Card>

              {medicines.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center text-base text-[#2A5C4A]">
                    {t.clinicalChart.medicineForm.emptyTitle}
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {medicines.map((m) => (
                    <Card key={m.id}>
                      <CardContent className="p-5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-lg font-bold text-[#0F3D2E]">
                            {m.name} {m.dosage ?? ""}
                          </h4>
                          <span
                            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                              m.is_current
                                ? "bg-[#CFEBDD] text-[#0F3D2E]"
                                : "bg-[#EAF6EF] text-[#2A5C4A]"
                            }`}
                          >
                            {m.is_current
                              ? t.clinicalChart.medicineForm.currentBadge
                              : t.clinicalChart.medicineForm.pastBadge}
                          </span>
                        </div>
                        {m.frequency && (
                          <p className="text-base text-[#0F3D2E]">
                            {m.frequency}
                          </p>
                        )}
                        <p className="text-sm text-[#2A5C4A]">
                          {[m.started_date, m.prescribed_by_name]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. VITALS (Recharts) */}
          {activeTab === "vitals" && (
            <div className="space-y-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>{t.vitals.chartTitle}</CardTitle>
                    <p className="text-base text-[#2A5C4A]">
                      {t.vitals.chartSubtitle}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setActiveDrawer("vitals")}
                  >
                    <Plus aria-hidden="true" />
                    <span>{t.clinicalChart.actions.addVitals}</span>
                  </Button>
                </CardHeader>
                <CardContent>
                  <VitalsRechartsChart
                    rows={vitals}
                    emptyLabel={t.vitals.chartEmpty}
                    bpLabel={t.vitals.bpLabel}
                    pulseLabel={t.vitals.pulseLabel}
                  />
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {vitals.map((v) => (
                  <Card key={v.id}>
                    <CardContent className="p-5 space-y-1">
                      <p className="text-sm font-bold text-[#1F8A5B] tabular-nums">
                        {v.date}
                      </p>
                      <p className="text-base font-semibold text-[#0F3D2E] tabular-nums">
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
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* 6. LONG-TERM CARE */}
          {activeTab === "longterm" && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>
                    {t.clinicalChart.longTermCare.addConditionTitle}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form
                    onSubmit={handleAddCondition}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
                  >
                    <div className="space-y-2">
                      <Label htmlFor="cond-name">
                        {t.clinicalChart.longTermCare.conditionNameLabel}
                      </Label>
                      <Input
                        id="cond-name"
                        value={condName}
                        onChange={(e) => setCondName(e.target.value)}
                        placeholder={
                          t.clinicalChart.longTermCare.conditionNamePlaceholder
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="cond-status">
                        {t.clinicalChart.longTermCare.conditionStatusLabel}
                      </Label>
                      <select
                        id="cond-status"
                        value={condStatus}
                        onChange={(e) =>
                          setCondStatus(e.target.value as ConditionStatus)
                        }
                        className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-2 text-base text-[#0F3D2E]"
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
                    </div>
                    <Button type="submit" size="lg" disabled={savingCond}>
                      <Plus aria-hidden="true" />
                      <span>{t.clinicalChart.longTermCare.saveCondition}</span>
                    </Button>
                  </form>
                </CardContent>
              </Card>

              {conditions.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center space-y-2">
                    <h3 className="text-xl font-bold text-[#0F3D2E]">
                      {t.clinicalChart.longTermCare.emptyTitle}
                    </h3>
                    <p className="text-base text-[#2A5C4A]">
                      {t.clinicalChart.longTermCare.emptyBody}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="choose-longterm-cond">
                      {t.clinicalChart.longTermCare.chooseCondition}
                    </Label>
                    <select
                      id="choose-longterm-cond"
                      value={selectedConditionId}
                      onChange={(e) => setSelectedConditionId(e.target.value)}
                      className="flex min-h-[52px] w-full max-w-md rounded-xl border border-[#B8DEC9] bg-white px-4 py-2 text-base font-semibold text-[#0F3D2E]"
                    >
                      {conditions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.status})
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedCondition && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <Card>
                        <CardHeader>
                          <CardTitle>
                            {t.clinicalChart.longTermCare.visitsHeading}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {conditionVisits.length === 0 ? (
                            <p className="text-base text-[#2A5C4A]">
                              {t.clinicalChart.noVisitsYet}
                            </p>
                          ) : (
                            conditionVisits.map((v) => (
                              <div
                                key={v.id}
                                className="rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4 space-y-1"
                              >
                                <p className="text-sm font-bold text-[#1F8A5B] tabular-nums">
                                  {v.visit_date} · {v.doctor_name ?? "Doctor"}
                                </p>
                                <p className="text-base font-semibold text-[#0F3D2E]">
                                  {v.complaint}
                                </p>
                                {v.treatment && (
                                  <p className="text-sm text-[#0F3D2E]">
                                    {v.treatment}
                                  </p>
                                )}
                              </div>
                            ))
                          )}
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader>
                          <CardTitle>
                            {t.clinicalChart.longTermCare.medicinesHeading}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {conditionMedicines.length === 0 ? (
                            <p className="text-base text-[#2A5C4A]">
                              {t.clinicalChart.medicineForm.emptyTitle}
                            </p>
                          ) : (
                            conditionMedicines.map((m) => (
                              <div
                                key={m.id}
                                className="rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4 space-y-1"
                              >
                                <p className="text-base font-bold text-[#0F3D2E]">
                                  {m.name} {m.dosage ?? ""}
                                </p>
                                <p className="text-sm text-[#2A5C4A]">
                                  {[m.frequency, m.started_date]
                                    .filter(Boolean)
                                    .join(" · ")}
                                </p>
                              </div>
                            ))
                          )}

                          {conditionNotes.length > 0 && (
                            <div className="pt-3 border-t border-[#CFEBDD] space-y-2">
                              <p className="text-sm font-bold text-[#0F3D2E]">
                                {t.clinicalChart.longTermCare.notesHeading}
                              </p>
                              {conditionNotes.map((cn) => (
                                <p
                                  key={cn.rootId}
                                  className="text-sm text-[#0F3D2E]"
                                >
                                  {cn.latest.author_name}: {cn.latest.body}
                                </p>
                              ))}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 7. NOTES (One shared record, author attribution, versioned edits only) */}
          {activeTab === "notes" && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>{t.clinicalChart.notesSection.title}</CardTitle>
                  <p className="text-base text-[#2A5C4A]">
                    {t.clinicalChart.notesSection.subtitle}
                  </p>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSaveNewNote} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="new-clinical-note">
                        {t.clinicalChart.notesSection.newNoteLabel}
                      </Label>
                      <textarea
                        id="new-clinical-note"
                        rows={3}
                        value={newNoteBody}
                        onChange={(e) => setNewNoteBody(e.target.value)}
                        placeholder={
                          t.clinicalChart.notesSection.newNotePlaceholder
                        }
                        className="w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#1F8A5B]"
                        required
                      />
                    </div>
                    <Button type="submit" size="lg" disabled={savingNote}>
                      <ClipboardList aria-hidden="true" />
                      <span>{t.clinicalChart.notesSection.saveNote}</span>
                    </Button>
                  </form>
                </CardContent>
              </Card>

              {noteThreads.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center text-base text-[#2A5C4A]">
                    {t.clinicalChart.notesSection.emptyTitle}
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {noteThreads.map(({ rootId, latest, older }) => {
                    const isAuthor = Boolean(user && latest.author_id === user.id);
                    const isEditingThis = editingNoteId === latest.id;
                    const showOlder = expandedHistoryRoots.includes(rootId);

                    return (
                      <Card key={rootId}>
                        <CardContent className="p-6 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-base font-bold text-[#0F3D2E]">
                                {latest.author_name}
                              </p>
                              <p className="text-sm text-[#2A5C4A] tabular-nums">
                                {formatDateTime(latest.created_at)}
                              </p>
                            </div>
                            <span className="rounded-lg bg-[#CFEBDD] px-3 py-1 text-sm font-semibold text-[#0F3D2E]">
                              {t.clinicalChart.notesSection.versionLabel.replace(
                                "{version}",
                                String(latest.version)
                              )}
                            </span>
                          </div>

                          {!isEditingThis ? (
                            <p className="whitespace-pre-wrap text-base text-[#0F3D2E] leading-relaxed">
                              {latest.body}
                            </p>
                          ) : (
                            <div className="space-y-3 rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4">
                              <textarea
                                rows={3}
                                value={editVersionBody}
                                onChange={(e) =>
                                  setEditVersionBody(e.target.value)
                                }
                                className="w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E]"
                              />
                              <div className="flex flex-wrap gap-3">
                                <Button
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
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() => {
                                    setEditingNoteId(null);
                                    setEditVersionBody("");
                                  }}
                                >
                                  <span>{t.common.cancel}</span>
                                </Button>
                              </div>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#CFEBDD]">
                            {isAuthor ? (
                              !isEditingThis && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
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
                                </Button>
                              )
                            ) : (
                              <p className="text-sm text-[#2A5C4A]">
                                {t.clinicalChart.notesSection.otherAuthorReadOnly.replace(
                                  "{author}",
                                  latest.author_name
                                )}
                              </p>
                            )}

                            {older.length > 0 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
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
                              </Button>
                            )}
                          </div>

                          {showOlder && older.length > 0 && (
                            <div className="space-y-2 rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4">
                              {older.map((prevVer) => (
                                <div
                                  key={prevVer.id}
                                  className="border-b last:border-b-0 border-[#CFEBDD] pb-2 last:pb-0 space-y-1"
                                >
                                  <p className="text-xs font-bold text-[#2A5C4A] tabular-nums">
                                    {t.clinicalChart.notesSection.versionLabel.replace(
                                      "{version}",
                                      String(prevVer.version)
                                    )}{" "}
                                    · {formatDateTime(prevVer.created_at)}
                                  </p>
                                  <p className="whitespace-pre-wrap text-sm text-[#0F3D2E]">
                                    {prevVer.body}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </CardContent>
                      </Card>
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F3D2E]/65 p-4"
        >
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#B8DEC9] bg-white shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#B8DEC9] bg-[#EAF6EF] px-5 py-4">
              <div className="min-w-0 flex-1">
                <h2
                  id="shared-viewer-modal-title"
                  className="truncate text-xl font-bold text-[#0F3D2E]"
                >
                  {viewerFile.title}
                </h2>
                <p className="text-sm text-[#2A5C4A] tabular-nums">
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
              <Button type="button" variant="outline" onClick={closeViewer}>
                <X aria-hidden="true" />
                <span>{t.common.close}</span>
              </Button>
            </div>

            <div className="flex-1 overflow-auto p-5 bg-white">
              {viewerLoading ? (
                <div className="py-16 text-center text-lg text-[#2A5C4A]">
                  {t.records.loadingFile}
                </div>
              ) : viewerError ? (
                <KindError
                  title={t.common.needHelp}
                  description={viewerError}
                  action={
                    <Button
                      type="button"
                      onClick={() => void openFileViewer(viewerFile)}
                    >
                      <RefreshCw aria-hidden="true" />
                      <span>{t.records.refreshLink}</span>
                    </Button>
                  }
                />
              ) : !signedUrl ? (
                <div className="py-12 text-center space-y-4">
                  <p className="text-lg font-medium text-[#0F3D2E]">
                    {t.records.signedUrlExpired}
                  </p>
                  <Button
                    type="button"
                    size="lg"
                    onClick={() => void openFileViewer(viewerFile)}
                  >
                    <RefreshCw aria-hidden="true" />
                    <span>{t.records.refreshLink}</span>
                  </Button>
                </div>
              ) : viewerFile.mime_type.startsWith("image/") ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                    >
                      <ZoomOut aria-hidden="true" />
                      <span>{t.records.zoomOut}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setZoom(1)}
                    >
                      <RotateCcw aria-hidden="true" />
                      <span>{t.records.zoomReset}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
                    >
                      <ZoomIn aria-hidden="true" />
                      <span>{t.records.zoomIn}</span>
                    </Button>
                  </div>
                  <div className="overflow-auto rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4 text-center">
                    <img
                      src={signedUrl}
                      alt={viewerFile.title}
                      referrerPolicy="no-referrer"
                      style={{
                        transform: `scale(${zoom})`,
                        transformOrigin: "top center",
                      }}
                      className="mx-auto max-h-[60vh] w-auto object-contain transition-transform duration-150"
                    />
                  </div>
                </div>
              ) : viewerFile.mime_type === "application/pdf" ? (
                <iframe
                  src={signedUrl}
                  title={viewerFile.title}
                  className="h-[60vh] w-full rounded-xl border border-[#B8DEC9]"
                />
              ) : viewerFile.mime_type.startsWith("audio/") ? (
                <div className="py-10 flex flex-col items-center gap-4">
                  <audio controls src={signedUrl} className="w-full max-w-md" />
                </div>
              ) : (
                <div className="py-10 text-center space-y-4">
                  <FileText
                    className="mx-auto size-12 text-[#1F8A5B]"
                    aria-hidden="true"
                  />
                  <p className="text-base text-[#2A5C4A]">
                    {viewerFile.mime_type}
                  </p>
                </div>
              )}
            </div>

            {signedUrl && (
              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#B8DEC9] bg-[#EAF6EF] px-5 py-3.5">
                <Button asChild variant="secondary">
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
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
