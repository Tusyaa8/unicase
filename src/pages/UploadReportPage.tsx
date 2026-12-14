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
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { StepProgress } from "@/src/components/ui/step-progress";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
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

export function UploadReportPage() {
  const { t } = useTranslation();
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
  const [isDragging, setIsDragging] = useState(false);

  const [title, setTitle] = useState("");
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
      icon: <Pill className="size-7 text-[#1F8A5B]" aria-hidden="true" />,
    },
    {
      value: "lab_report",
      label: t.records.categories.lab_report,
      icon: <FlaskConical className="size-7 text-[#1F8A5B]" aria-hidden="true" />,
    },
    {
      value: "scan_xray",
      label: t.records.categories.scan_xray,
      icon: <Scan className="size-7 text-[#1F8A5B]" aria-hidden="true" />,
    },
    {
      value: "discharge_summary",
      label: t.records.categories.discharge_summary,
      icon: <Hospital className="size-7 text-[#1F8A5B]" aria-hidden="true" />,
    },
    {
      value: "vaccination",
      label: t.records.categories.vaccination,
      icon: <Syringe className="size-7 text-[#1F8A5B]" aria-hidden="true" />,
    },
    {
      value: "other",
      label: t.records.categories.other,
      icon: <FileText className="size-7 text-[#1F8A5B]" aria-hidden="true" />,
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

  const removeQueuedFile = (id: string) => {
    setQueuedFiles((prev) => prev.filter((item) => item.id !== id));
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    addSelectedFiles(e.dataTransfer.files);
  };

  const handleSaveReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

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
    setDoctorName("");
    setTagsRaw("");
    setNotes("");
    setHospitalId("");
    setErrorMessage(null);
  };

  if (!isConfigured) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">
            {t.records.upload.title}
          </h1>
          <p className="text-lg text-[#2A5C4A]">{t.records.upload.subtitle}</p>
        </div>
        <DatabaseNotConnected />
      </div>
    );
  }

  if (authLoading || loadingPatients) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <Card>
          <CardContent className="p-8 text-center text-lg font-medium text-[#2A5C4A]">
            {t.common.loading}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <EmptyState
          icon={<FilePlus2 className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.common.signInToContinueTitle}
          description={t.common.signInToContinueBody}
          action={
            <Button asChild size="lg">
              <Link to="/login">
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </Button>
          }
          secondaryAction={
            <Button asChild size="lg" variant="secondary">
              <Link to="/register">
                <UserPlus aria-hidden="true" />
                <span>{t.nav.register}</span>
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (!activePatient) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <EmptyState
          icon={<CreditCard className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.healthCard.noCardTitle}
          description={t.healthCard.noCardBody}
          action={
            <Button asChild size="lg">
              <Link to="/register">
                <UserPlus aria-hidden="true" />
                <span>{t.healthCard.createCardAction}</span>
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (uploadSuccess) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <EmptyState
          icon={
            <CheckCircle2 className="size-9 text-[#1F8A5B]" aria-hidden="true" />
          }
          title={t.records.upload.successTitle}
          description={t.records.upload.successBody}
          action={
            <Button asChild size="lg">
              <Link to="/app/records">
                <FolderOpen aria-hidden="true" />
                <span>{t.records.upload.viewMyRecords}</span>
              </Link>
            </Button>
          }
          secondaryAction={
            <Button
              type="button"
              size="lg"
              variant="secondary"
              onClick={resetForAnother}
            >
              <FilePlus2 aria-hidden="true" />
              <span>{t.records.upload.addAnotherReport}</span>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">
            {t.records.upload.title}
          </h1>
          <p className="text-lg text-[#2A5C4A]">{t.records.upload.subtitle}</p>
        </div>
        <Button asChild variant="outline">
          <Link to="/app/records">
            <ArrowLeft aria-hidden="true" />
            <span>{t.records.upload.viewMyRecords}</span>
          </Link>
        </Button>
      </div>

      {patients.length > 1 && (
        <div className="flex flex-wrap items-center gap-3">
          <Label htmlFor="upload-patient-select" className="mb-0">
            {t.healthCard.selectCardLabel}:
          </Label>
          <select
            id="upload-patient-select"
            value={activePatient.id}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            className="min-h-[48px] rounded-xl border border-[#B8DEC9] bg-white px-4 py-2 text-base font-semibold text-[#0F3D2E]"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name} ({p.universal_id})
              </option>
            ))}
          </select>
        </div>
      )}

      <Card>
        <CardContent className="p-6 sm:p-8">
          <StepProgress currentStep={step} totalSteps={3} />
        </CardContent>
      </Card>

      {errorMessage && (
        <KindError title={t.common.needHelp} description={errorMessage} />
      )}

      {/* Step 1: Large icon tiles */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>{t.records.upload.step1Title}</CardTitle>
            <p className="text-base text-[#2A5C4A]">
              {t.records.upload.step1Help}
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {categoryTiles.map((tile) => {
                const selected = category === tile.value;
                return (
                  <button
                    key={tile.value}
                    type="button"
                    onClick={() => setCategory(tile.value)}
                    aria-pressed={selected}
                    className={cn(
                      "flex min-h-[108px] flex-col items-center justify-center gap-2.5 rounded-2xl border p-4 text-center transition-colors cursor-pointer",
                      selected
                        ? "border-[#1F8A5B] bg-[#CFEBDD] text-[#0F3D2E]"
                        : "border-[#B8DEC9] bg-white text-[#0F3D2E] hover:bg-[#EAF6EF]"
                    )}
                  >
                    {tile.icon}
                    <span className="text-base font-bold leading-snug">
                      {tile.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end">
              <Button type="button" size="lg" onClick={() => setStep(2)}>
                <span>{t.common.next}</span>
                <ArrowRight aria-hidden="true" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Take photo or choose files + drag and drop */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>{t.records.upload.step2Title}</CardTitle>
            <p className="text-base text-[#2A5C4A]">
              {t.records.upload.step2Help}
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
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
              <Button
                type="button"
                size="lg"
                onClick={() => cameraInputRef.current?.click()}
              >
                <Camera aria-hidden="true" />
                <span>{t.records.upload.takePhotoButton}</span>
              </Button>
              <Button
                type="button"
                size="lg"
                variant="secondary"
                onClick={() => fileInputRef.current?.click()}
              >
                <UploadCloud aria-hidden="true" />
                <span>{t.records.upload.chooseFilesButton}</span>
              </Button>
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
                  ? "border-[#1F8A5B] bg-[#CFEBDD]"
                  : "border-[#B8DEC9] bg-[#EAF6EF]"
              )}
            >
              <UploadCloud
                className="mx-auto mb-3 size-9 text-[#1F8A5B]"
                aria-hidden="true"
              />
              <p className="text-base font-semibold text-[#0F3D2E]">
                {t.records.upload.dropHereText}
              </p>
              <p className="mt-1.5 text-sm text-[#2A5C4A]">
                {t.records.upload.supportedFormatsHint}
              </p>
            </div>

            {queuedFiles.length > 0 && (
              <div className="space-y-3">
                <p className="text-base font-bold text-[#0F3D2E]">
                  {t.records.upload.selectedFilesTitle} ({queuedFiles.length})
                </p>
                <ul className="space-y-2.5">
                  {queuedFiles.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#B8DEC9] bg-white px-4 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-semibold text-[#0F3D2E]">
                          {item.safeName}
                        </p>
                        <p className="text-sm text-[#2A5C4A] tabular-nums">
                          {(item.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeQueuedFile(item.id)}
                      >
                        <Trash2 aria-hidden="true" />
                        <span>{t.common.remove}</span>
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(1)}
              >
                <ArrowLeft aria-hidden="true" />
                <span>{t.common.back}</span>
              </Button>
              <Button
                type="button"
                size="lg"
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
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Title & Date + More details + Upload progress */}
      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>{t.records.upload.step3Title}</CardTitle>
            <p className="text-base text-[#2A5C4A]">
              {t.records.upload.step3Help}
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveReport} className="space-y-6" noValidate>
              <div className="space-y-2">
                <Label htmlFor="upload-title">
                  {t.records.upload.reportTitleLabel}
                </Label>
                <Input
                  id="upload-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.records.upload.reportTitlePlaceholder}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="upload-date">
                  {t.records.upload.reportDateLabel}
                </Label>
                <Input
                  id="upload-date"
                  type="date"
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                />
              </div>

              <div>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowMoreDetails((prev) => !prev)}
                  aria-expanded={showMoreDetails}
                  className="px-2"
                >
                  {showMoreDetails ? (
                    <ChevronUp aria-hidden="true" />
                  ) : (
                    <ChevronDown aria-hidden="true" />
                  )}
                  <span>{t.records.upload.moreDetailsToggle}</span>
                </Button>

                {showMoreDetails && (
                  <div className="mt-4 space-y-4 rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-5">
                    <div className="space-y-2">
                      <Label htmlFor="upload-hospital">
                        {t.records.upload.hospitalLabel}
                      </Label>
                      <select
                        id="upload-hospital"
                        value={hospitalId}
                        onChange={(e) => setHospitalId(e.target.value)}
                        className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E]"
                      >
                        <option value="">{t.records.upload.hospitalNone}</option>
                        {hospitals.map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.name} — {h.city}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="upload-doctor">
                        {t.records.upload.doctorLabel}
                      </Label>
                      <Input
                        id="upload-doctor"
                        type="text"
                        value={doctorName}
                        onChange={(e) => setDoctorName(e.target.value)}
                        placeholder={t.records.upload.doctorPlaceholder}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="upload-tags">
                        {t.records.upload.tagsLabel}
                      </Label>
                      <Input
                        id="upload-tags"
                        type="text"
                        value={tagsRaw}
                        onChange={(e) => setTagsRaw(e.target.value)}
                        placeholder={t.records.upload.tagsPlaceholder}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="upload-notes">
                        {t.records.upload.notesLabel}
                      </Label>
                      <textarea
                        id="upload-notes"
                        rows={3}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={t.records.upload.notesPlaceholder}
                        className="w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E] placeholder:text-[#2A5C4A]/70 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#1F8A5B]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Per-file progress bars */}
              <div className="space-y-3">
                {queuedFiles.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#B8DEC9] bg-white p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="truncate text-base font-semibold text-[#0F3D2E]">
                        {item.safeName}
                      </span>
                      <span className="shrink-0 text-sm font-semibold text-[#2A5C4A] tabular-nums">
                        {item.status === "done"
                          ? t.records.upload.progressDone
                          : item.status === "uploading"
                            ? t.records.upload.progressUploading
                            : item.status === "error"
                              ? t.records.upload.progressError
                              : t.records.upload.progressWaiting}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#CFEBDD]">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-200",
                          item.status === "error"
                            ? "bg-[#C23B22]"
                            : "bg-[#1F8A5B]"
                        )}
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                    {item.errorText && (
                      <p className="text-sm font-medium text-[#C23B22]">
                        {item.errorText}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep(2)}
                  disabled={uploading}
                >
                  <ArrowLeft aria-hidden="true" />
                  <span>{t.common.back}</span>
                </Button>
                <Button type="submit" size="lg" disabled={uploading}>
                  <FilePlus2 aria-hidden="true" />
                  <span>
                    {uploading
                      ? t.records.upload.uploadingLabel
                      : t.records.upload.uploadButton}
                  </span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
