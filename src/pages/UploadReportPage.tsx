import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  FilePlus2,
  FileText,
  FlaskConical,
  FolderOpen,
  Hospital,
  LogIn,
  Pill,
  Scan,
  Syringe,
  Trash2,
  UploadCloud,
  UserPlus,
} from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent } from "@/src/components/ui/card";
import { InfoCard } from "@/src/components/ui/info-card";
import { PageContainer } from "@/src/components/ui/page-container";
import { FormField } from "@/src/components/ui/form-field";
import { Input } from "@/src/components/ui/input";
import { StepProgress } from "@/src/components/ui/step-progress";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { useToast } from "@/src/components/ui/toast";
import { useActivePatient } from "@/src/hooks/useActivePatient";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";
import {
  ACCEPTED_FILE_INPUT,
  buildMedicalFilePath,
  uploadMetadataSchema,
  validateUploadFile,
} from "@/src/lib/file-validation";
import type { FileCategory, HospitalRow } from "@/src/types/database";
import { cn } from "@/src/lib/utils";

interface QueuedFile {
  id: string;
  file: File;
  safeName: string;
  resolvedMime: string;
  sizeBytes: number;
  progress: number;
  status: "waiting" | "uploading" | "done" | "error";
  errorText?: string;
}

const selectClasses =
  "flex min-h-[56px] w-full min-w-0 rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-3 text-[1rem] text-[#0B2E22] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2";

export function UploadReportPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { profile } = useAuth();
  const {
    isConfigured,
    user,
    authLoading,
    loading: loadingPatients,
    patients,
    activePatient,
    setSelectedPatientId,
  } = useActivePatient();

  const [step, setStep] = useState<number>(1);
  const [category, setCategory] = useState<FileCategory>("prescription");
  const [queuedFiles, setQueuedFiles] = useState<QueuedFile[]>([]);
  const [confirmRemoveFile, setConfirmRemoveFile] = useState<QueuedFile | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [title, setTitle] = useState("");
  const [titleError, setTitleError] = useState<string | null>(null);
  const [reportDate, setReportDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [hospitals, setHospitals] = useState<HospitalRow[]>([]);
  const [hospitalId, setHospitalId] = useState("");
  const [doctorName, setDoctorName] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");
  const [notes, setNotes] = useState("");

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!supabase || !user) return;
    let mounted = true;
    supabase
      .from("hospitals")
      .select("id, name, city, state, address, phone, registration_no, is_demo")
      .order("name")
      .then(({ data }) => {
        if (mounted && data) setHospitals(data as HospitalRow[]);
      });
    return () => {
      mounted = false;
    };
  }, [user]);

  const categoryTiles: {
    value: FileCategory;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      value: "prescription",
      label: t.records.categories.prescription,
      icon: <Pill className="size-7 text-[#17724B]" aria-hidden="true" />,
    },
    {
      value: "lab_report",
      label: t.records.categories.lab_report,
      icon: <FlaskConical className="size-7 text-[#17724B]" aria-hidden="true" />,
    },
    {
      value: "scan_xray",
      label: t.records.categories.scan_xray,
      icon: <Scan className="size-7 text-[#17724B]" aria-hidden="true" />,
    },
    {
      value: "discharge_summary",
      label: t.records.categories.discharge_summary,
      icon: <Hospital className="size-7 text-[#17724B]" aria-hidden="true" />,
    },
    {
      value: "vaccination",
      label: t.records.categories.vaccination,
      icon: <Syringe className="size-7 text-[#17724B]" aria-hidden="true" />,
    },
    {
      value: "other",
      label: t.records.categories.other,
      icon: <FileText className="size-7 text-[#17724B]" aria-hidden="true" />,
    },
  ];

  const addSelectedFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMessage(null);

    const nextItems: QueuedFile[] = [];
    for (const file of Array.from(fileList)) {
      const result = validateUploadFile(file);
      if (!result.ok) {
        if (result.reason === "too_large") {
          setErrorMessage(
            t.records.upload.errors.tooLarge
              .replace("{name}", file.name)
              .replace("{size}", result.sizeMb)
          );
        } else if (result.reason === "empty_file") {
          setErrorMessage(
            t.records.upload.errors.emptyFile.replace("{name}", file.name)
          );
        } else {
          setErrorMessage(
            t.records.upload.errors.unsupportedType.replace("{name}", file.name)
          );
        }
        continue;
      }

      nextItems.push({
        id: crypto.randomUUID(),
        file,
        safeName: result.safeName,
        resolvedMime: result.resolvedMime,
        sizeBytes: result.sizeBytes,
        progress: 0,
        status: "waiting",
      });
    }

    if (nextItems.length > 0) {
      setQueuedFiles((prev) => [...prev, ...nextItems]);
      if (!title.trim()) {
        setTitle(t.records.categories[category]);
      }
    }
  };

  const handleRemoveConfirmed = () => {
    if (!confirmRemoveFile) return;
    setQueuedFiles((prev) => prev.filter((item) => item.id !== confirmRemoveFile.id));
    setConfirmRemoveFile(null);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    addSelectedFiles(e.dataTransfer.files);
  };

  const handleSaveReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setTitleError(null);

    if (queuedFiles.length === 0) {
      setErrorMessage(t.records.upload.errors.noFilesSelected);
      return;
    }

    const parsedMeta = uploadMetadataSchema.safeParse({
      category,
      title,
      reportDate,
      hospitalId,
      doctorName,
      tagsRaw,
      notes,
    });

    if (!parsedMeta.success) {
      setTitleError(t.records.upload.errors.titleRequired);
      setErrorMessage(t.records.upload.errors.titleRequired);
      return;
    }

    if (!supabase || !user || !activePatient) return;

    setUploading(true);
    let anyFailed = false;

    const tags = parsedMeta.data.tagsRaw
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    try {
      for (const item of queuedFiles) {
        if (item.status === "done") continue;

        setQueuedFiles((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: "uploading", progress: 35 } : q
          )
        );

        const storagePath = buildMedicalFilePath(activePatient.id, item.safeName);

        const { error: uploadError } = await supabase.storage
          .from("medical-files")
          .upload(storagePath, item.file, {
            contentType: item.resolvedMime,
            upsert: false,
          });

        if (uploadError) {
          anyFailed = true;
          setQueuedFiles((prev) =>
            prev.map((q) =>
              q.id === item.id
                ? {
                    ...q,
                    status: "error",
                    progress: 0,
                    errorText: t.records.upload.errors.uploadFailed.replace(
                      "{name}",
                      item.file.name
                    ),
                  }
                : q
            )
          );
          continue;
        }

        setQueuedFiles((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, progress: 80 } : q))
        );

        const itemTitle =
          queuedFiles.length > 1
            ? `${parsedMeta.data.title} (${item.safeName})`
            : parsedMeta.data.title;

        const { data: insertedRow, error: dbError } = await supabase
          .from("medical_files")
          .insert({
            patient_id: activePatient.id,
            uploaded_by: user.id,
            uploaded_by_role: profile?.role ?? "patient",
            category: parsedMeta.data.category,
            title: itemTitle.slice(0, 200),
            report_date: parsedMeta.data.reportDate || null,
            hospital_id: parsedMeta.data.hospitalId || null,
            doctor_name: parsedMeta.data.doctorName || null,
            tags,
            notes: parsedMeta.data.notes || null,
            file_path: storagePath,
            mime_type: item.resolvedMime,
            size_bytes: item.sizeBytes,
          })
          .select("id")
          .single();

        if (dbError || !insertedRow) {
          anyFailed = true;
          setQueuedFiles((prev) =>
            prev.map((q) =>
              q.id === item.id
                ? {
                    ...q,
                    status: "error",
                    progress: 0,
                    errorText: t.records.upload.errors.uploadFailed.replace(
                      "{name}",
                      item.file.name
                    ),
                  }
                : q
            )
          );
          continue;
        }

        await supabase.from("audit_logs").insert({
          user_id: user.id,
          patient_id: activePatient.id,
          action: "medical_file_uploaded",
          details: {
            medical_file_id: insertedRow.id,
            category: parsedMeta.data.category,
          },
        });

        setQueuedFiles((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: "done", progress: 100 } : q
          )
        );
      }

      if (!anyFailed) {
        setUploadSuccess(true);
        showToast(t.records.upload.successTitle, "success");
      } else {
        setErrorMessage(
          t.records.upload.errors.uploadFailed.replace("{name}", "")
        );
      }
    } finally {
      setUploading(false);
    }
  };

  const resetForAnother = () => {
    setUploadSuccess(false);
    setStep(1);
    setQueuedFiles([]);
    setTitle("");
    setTitleError(null);
    setDoctorName("");
    setTagsRaw("");
    setNotes("");
    setHospitalId("");
    setErrorMessage(null);
  };

  if (!isConfigured) {
    return (
      <PageContainer maxWidth="narrow">
        <div className="space-y-2">
          <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
            {t.records.upload.title}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">
            {t.records.upload.subtitle}
          </p>
        </div>
        <DatabaseNotConnected />
      </PageContainer>
    );
  }

  if (authLoading || loadingPatients) {
    return (
      <PageContainer maxWidth="narrow">
        <Card>
          <CardContent className="p-8 text-center text-[1rem] text-[#1B4838]">
            {t.common.loading}
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  if (!user) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<FilePlus2 className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.common.signInToContinueTitle}
          description={t.common.signInToContinueBody}
          action={
            <BigButton asChild>
              <Link to="/login">
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </BigButton>
          }
          secondaryAction={
            <BigButton asChild variant="outline">
              <Link to="/register">
                <UserPlus aria-hidden="true" />
                <span>{t.nav.register}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  if (!activePatient) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<CreditCard className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.healthCard.noCardTitle}
          description={t.healthCard.noCardBody}
          action={
            <BigButton asChild>
              <Link to="/register">
                <UserPlus aria-hidden="true" />
                <span>{t.healthCard.createCardAction}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  if (uploadSuccess) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={
            <CheckCircle2 className="size-9 text-[#17724B]" aria-hidden="true" />
          }
          title={t.records.upload.successTitle}
          description={t.records.upload.successBody}
          action={
            <BigButton asChild>
              <Link to="/app/records">
                <FolderOpen aria-hidden="true" />
                <span>{t.records.upload.viewMyRecords}</span>
              </Link>
            </BigButton>
          }
          secondaryAction={
            <BigButton
              type="button"
              variant="outline"
              onClick={resetForAnother}
            >
              <FilePlus2 aria-hidden="true" />
              <span>{t.records.upload.addAnotherReport}</span>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer maxWidth="narrow">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
        <div className="space-y-2 min-w-0 flex-1">
          <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
            {t.records.upload.title}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">
            {t.records.upload.subtitle}
          </p>
        </div>
        <BigButton asChild variant="outline">
          <Link to="/app/records">
            <ArrowLeft aria-hidden="true" />
            <span>{t.records.upload.viewMyRecords}</span>
          </Link>
        </BigButton>
      </div>

      {patients.length > 1 && (
        <FormField id="upload-patient-select" label={t.healthCard.selectCardLabel}>
          <select
            id="upload-patient-select"
            value={activePatient.id}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            className={selectClasses}
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name} ({p.universal_id})
              </option>
            ))}
          </select>
        </FormField>
      )}

      <Card>
        <CardContent className="p-5 sm:p-6">
          <StepProgress currentStep={step} totalSteps={3} />
        </CardContent>
      </Card>

      {errorMessage && (
        <KindError title={t.common.needHelp} description={errorMessage} />
      )}

      {/* Step 1: Large icon tiles */}
      {step === 1 && (
        <InfoCard
          title={t.records.upload.step1Title}
          description={t.records.upload.step1Help}
        >
          <div className="space-y-6">
            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-3.5">
              {categoryTiles.map((tile) => {
                const selected = category === tile.value;
                return (
                  <button
                    key={tile.value}
                    type="button"
                    onClick={() => setCategory(tile.value)}
                    aria-pressed={selected}
                    className={cn(
                      "flex min-h-[112px] min-w-0 flex-col items-center justify-center gap-2.5 rounded-2xl border-2 p-4 text-center transition-colors cursor-pointer",
                      selected
                        ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                        : "border-[#75B293] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
                    )}
                  >
                    {tile.icon}
                    <span className="text-[1rem] font-bold leading-snug break-words max-w-full">
                      {tile.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t-2 border-[#D5EDE0] pt-4">
              <p className="text-[0.95rem] font-bold text-[#1B4838]">
                {t.common.stepOf
                  .replace("{current}", "1")
                  .replace("{total}", "3")}
              </p>
              <BigButton type="button" onClick={() => setStep(2)}>
                <span>{t.common.next}</span>
                <ArrowRight aria-hidden="true" />
              </BigButton>
            </div>
          </div>
        </InfoCard>
      )}

      {/* Step 2: Take photo or choose files + drag and drop */}
      {step === 2 && (
        <InfoCard
          title={t.records.upload.step2Title}
          description={t.records.upload.step2Help}
        >
          <div className="space-y-6">
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => {
                addSelectedFiles(e.target.files);
                e.target.value = "";
              }}
              className="sr-only"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_FILE_INPUT}
              multiple
              onChange={(e) => {
                addSelectedFiles(e.target.files);
                e.target.value = "";
              }}
              className="sr-only"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <BigButton
                type="button"
                variant="outline"
                onClick={() => cameraInputRef.current?.click()}
              >
                <Camera aria-hidden="true" />
                <span>{t.records.upload.takePhotoButton}</span>
              </BigButton>
              <BigButton
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
              >
                <UploadCloud aria-hidden="true" />
                <span>{t.records.upload.chooseFilesButton}</span>
              </BigButton>
            </div>

            {/* Desktop drag-and-drop zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={cn(
                "rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors",
                isDragging
                  ? "border-[#17724B] bg-[#D5EDE0]"
                  : "border-[#75B293] bg-[#E3F2EA]"
              )}
            >
              <UploadCloud
                className="mx-auto mb-3 size-9 text-[#17724B]"
                aria-hidden="true"
              />
              <p className="text-[1rem] font-bold text-[#0B2E22] break-words">
                {t.records.upload.dropHereText}
              </p>
              <p className="mt-1.5 text-[0.95rem] text-[#1B4838] break-words">
                {t.records.upload.supportedFormatsHint}
              </p>
            </div>

            {queuedFiles.length > 0 && (
              <div className="space-y-3">
                <p className="text-[1rem] font-bold text-[#0B2E22]">
                  {t.records.upload.selectedFilesTitle} ({queuedFiles.length})
                </p>
                <ul className="space-y-2.5">
                  {queuedFiles.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border-2 border-[#75B293] bg-white px-4 py-3 min-w-0"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="break-all text-[1rem] font-bold text-[#0B2E22]">
                          {item.safeName}
                        </p>
                        <p className="text-[0.9rem] text-[#1B4838] tabular-nums">
                          {(item.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                        </p>
                      </div>
                      <BigButton
                        type="button"
                        variant="outline"
                        onClick={() => setConfirmRemoveFile(item)}
                      >
                        <Trash2 aria-hidden="true" />
                        <span>{t.common.remove}</span>
                      </BigButton>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-3 border-t-2 border-[#D5EDE0] pt-4">
              <BigButton
                type="button"
                variant="outline"
                onClick={() => setStep(1)}
              >
                <ArrowLeft aria-hidden="true" />
                <span>{t.common.back}</span>
              </BigButton>
              <p className="text-[0.95rem] font-bold text-[#1B4838] text-center">
                {t.common.stepOf
                  .replace("{current}", "2")
                  .replace("{total}", "3")}
              </p>
              <BigButton
                type="button"
                onClick={() => {
                  if (queuedFiles.length === 0) {
                    setErrorMessage(t.records.upload.errors.noFilesSelected);
                    return;
                  }
                  setErrorMessage(null);
                  setStep(3);
                }}
              >
                <span>{t.common.next}</span>
                <ArrowRight aria-hidden="true" />
              </BigButton>
            </div>
          </div>
        </InfoCard>
      )}

      {/* Step 3: 1-column Title & Date + More details + Upload progress */}
      {step === 3 && (
        <InfoCard
          title={t.records.upload.step3Title}
          description={t.records.upload.step3Help}
        >
          <form onSubmit={handleSaveReport} className="space-y-5" noValidate>
            <FormField
              id="upload-title"
              label={t.records.upload.reportTitleLabel}
              required
              error={titleError}
            >
              <Input
                id="upload-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setTitleError(null);
                }}
                placeholder={t.records.upload.reportTitlePlaceholder}
                required
              />
            </FormField>

            <FormField id="upload-date" label={t.records.upload.reportDateLabel}>
              <Input
                id="upload-date"
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
              />
            </FormField>

            <div className="space-y-4">
              <BigButton
                type="button"
                variant="outline"
                onClick={() => setShowMoreDetails((prev) => !prev)}
                aria-expanded={showMoreDetails}
              >
                {showMoreDetails ? (
                  <ChevronUp aria-hidden="true" />
                ) : (
                  <ChevronDown aria-hidden="true" />
                )}
                <span>{t.records.upload.moreDetailsToggle}</span>
              </BigButton>

              {showMoreDetails && (
                <div className="space-y-5 rounded-xl border-2 border-[#75B293] bg-[#E3F2EA] p-5">
                  <FormField
                    id="upload-hospital"
                    label={t.records.upload.hospitalLabel}
                  >
                    <select
                      id="upload-hospital"
                      value={hospitalId}
                      onChange={(e) => setHospitalId(e.target.value)}
                      className={selectClasses}
                    >
                      <option value="">{t.records.upload.hospitalNone}</option>
                      {hospitals.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} — {h.city}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField
                    id="upload-doctor"
                    label={t.records.upload.doctorLabel}
                  >
                    <Input
                      id="upload-doctor"
                      type="text"
                      value={doctorName}
                      onChange={(e) => setDoctorName(e.target.value)}
                      placeholder={t.records.upload.doctorPlaceholder}
                    />
                  </FormField>

                  <FormField id="upload-tags" label={t.records.upload.tagsLabel}>
                    <Input
                      id="upload-tags"
                      type="text"
                      value={tagsRaw}
                      onChange={(e) => setTagsRaw(e.target.value)}
                      placeholder={t.records.upload.tagsPlaceholder}
                    />
                  </FormField>

                  <FormField id="upload-notes" label={t.records.upload.notesLabel}>
                    <textarea
                      id="upload-notes"
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={t.records.upload.notesPlaceholder}
                      className="w-full min-w-0 rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-3 text-[1rem] text-[#0B2E22] placeholder:text-[#1B4838]/75 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2"
                    />
                  </FormField>
                </div>
              )}
            </div>

            {/* Per-file progress bars */}
            <div className="space-y-3">
              {queuedFiles.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border-2 border-[#75B293] bg-white p-4 space-y-2 min-w-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                    <span className="min-w-0 flex-1 break-all text-[1rem] font-bold text-[#0B2E22]">
                      {item.safeName}
                    </span>
                    <span className="shrink-0 text-[0.9rem] font-bold text-[#1B4838] tabular-nums">
                      {item.status === "done"
                        ? t.records.upload.progressDone
                        : item.status === "uploading"
                          ? t.records.upload.progressUploading
                          : item.status === "error"
                            ? t.records.upload.progressError
                            : t.records.upload.progressWaiting}
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-[#D5EDE0]">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-200",
                        item.status === "error"
                          ? "bg-[#B5301B]"
                          : "bg-[#17724B]"
                      )}
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                  {item.errorText && (
                    <p className="text-[0.95rem] font-semibold text-[#B5301B] break-words">
                      {item.errorText}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-3 border-t-2 border-[#D5EDE0] pt-4">
              <BigButton
                type="button"
                variant="outline"
                onClick={() => setStep(2)}
                disabled={uploading}
              >
                <ArrowLeft aria-hidden="true" />
                <span>{t.common.back}</span>
              </BigButton>
              <p className="text-[0.95rem] font-bold text-[#1B4838] text-center">
                {t.common.stepOf
                  .replace("{current}", "3")
                  .replace("{total}", "3")}
              </p>
              <BigButton type="submit" disabled={uploading}>
                <FilePlus2 aria-hidden="true" />
                <span>
                  {uploading
                    ? t.records.upload.uploadingLabel
                    : t.records.upload.uploadButton}
                </span>
              </BigButton>
            </div>
          </form>
        </InfoCard>
      )}

      <ConfirmDialog
        open={Boolean(confirmRemoveFile)}
        description={t.confirmDialog.removeRowBody}
        confirmLabel={t.common.remove}
        cancelLabel={t.common.cancel}
        onConfirm={handleRemoveConfirmed}
        onCancel={() => setConfirmRemoveFile(null)}
      />
    </PageContainer>
  );
}
