import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  CreditCard,
  Download,
  ExternalLink,
  FilePlus2,
  FileText,
  FlaskConical,
  Hospital,
  LogIn,
  Pill,
  RefreshCw,
  RotateCcw,
  Scan,
  Search,
  Syringe,
  UserPlus,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { PrescriptionManager } from "@/src/components/prescriptions/PrescriptionManager";
import { useActivePatient } from "@/src/hooks/useActivePatient";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";
import type {
  FileCategory,
  HospitalRow,
  MedicalFileRow,
} from "@/src/types/database";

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

export function RecordsPage() {
  const { t } = useTranslation();
  const {
    isConfigured,
    user,
    authLoading,
    loading: loadingPatients,
    patients,
    activePatient,
    setSelectedPatientId,
  } = useActivePatient();

  const [files, setFiles] = useState<MedicalFileRow[]>([]);
  const [hospitals, setHospitals] = useState<HospitalRow[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState("");
  const [hospitalFilter, setHospitalFilter] = useState("all");

  // Viewer modal with 60-second signed URL
  const [viewerFile, setViewerFile] = useState<MedicalFileRow | null>(null);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [viewerLoading, setViewerLoading] = useState(false);
  const [viewerError, setViewerError] = useState<string | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(60);
  const [zoom, setZoom] = useState<number>(1);

  const fetchRecords = useCallback(async () => {
    if (!supabase || !user || !activePatient) return;
    setLoadingFiles(true);
    setLoadError(null);
    try {
      const [filesRes, hospitalsRes] = await Promise.all([
        supabase
          .from("medical_files")
          .select("*, hospitals:hospital_id(name, city)")
          .eq("patient_id", activePatient.id)
          .eq("is_active", true)
          .order("report_date", { ascending: false, nullsFirst: false })
          .order("created_at", { ascending: false }),
        supabase
          .from("hospitals")
          .select("id, name, city, state, address, phone, registration_no, is_demo")
          .order("name"),
      ]);

      if (filesRes.error) {
        setLoadError(t.records.fileLoadError);
        return;
      }

      setFiles((filesRes.data as MedicalFileRow[]) ?? []);
      if (hospitalsRes.data) {
        setHospitals(hospitalsRes.data as HospitalRow[]);
      }
    } finally {
      setLoadingFiles(false);
    }
  }, [user, activePatient, t.records.fileLoadError]);

  useEffect(() => {
    if (isConfigured && user && activePatient) {
      void fetchRecords();
    } else {
      setFiles([]);
    }
  }, [isConfigured, user, activePatient, fetchRecords]);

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
    if (!supabase) return;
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
    } finally {
      setViewerLoading(false);
    }
  };

  const closeViewer = () => {
    setViewerFile(null);
    setSignedUrl(null);
    setViewerError(null);
    setZoom(1);
  };

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return files.filter((file) => {
      if (categoryFilter !== "all" && file.category !== categoryFilter) {
        return false;
      }
      if (dateFilter && file.report_date !== dateFilter) {
        return false;
      }
      if (hospitalFilter !== "all" && file.hospital_id !== hospitalFilter) {
        return false;
      }
      if (q) {
        const haystack = [
          file.title,
          file.doctor_name ?? "",
          file.notes ?? "",
          file.hospitals?.name ?? "",
          ...(file.tags ?? []),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [files, searchQuery, categoryFilter, dateFilter, hospitalFilter]);

  const groupedFiles = useMemo(() => {
    const groups = new Map<FileCategory, MedicalFileRow[]>();
    for (const cat of CATEGORY_ORDER) {
      const matching = filteredFiles.filter((f) => f.category === cat);
      if (matching.length > 0) {
        groups.set(cat, matching);
      }
    }
    return groups;
  }, [filteredFiles]);

  const getAddedByText = (file: MedicalFileRow): string => {
    if (user && file.uploaded_by === user.id) {
      return t.records.addedByYou;
    }
    if (file.uploaded_by_role === "doctor") {
      return t.records.addedByDoctor.replace(
        "{name}",
        file.doctor_name?.trim() || "Doctor"
      );
    }
    if (file.uploaded_by_role === "guardian") {
      return t.records.addedByFamily;
    }
    return t.records.addedByClinic;
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    categoryFilter !== "all" ||
    Boolean(dateFilter) ||
    hospitalFilter !== "all";

  if (!isConfigured) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">
            {t.records.pageTitle}
          </h1>
          <p className="text-lg text-[#2A5C4A]">{t.records.pageSubtitle}</p>
        </div>
        <DatabaseNotConnected />
      </div>
    );
  }

  if (authLoading || loadingPatients) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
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
          icon={<FileText className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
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

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-8">
      {/* Header + 3 main actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">
            {t.records.pageTitle}
          </h1>
          <p className="text-lg text-[#2A5C4A]">{t.records.pageSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button asChild size="lg">
            <Link to="/app/upload">
              <FilePlus2 aria-hidden="true" />
              <span>{t.records.addReportButton}</span>
            </Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link to="/app/family-history">
              <Users aria-hidden="true" />
              <span>{t.records.familyHistoryButton}</span>
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/app/vitals">
              <Activity aria-hidden="true" />
              <span>{t.records.vitalsButton}</span>
            </Link>
          </Button>
        </div>
      </div>

      {patients.length > 1 && (
        <div className="flex flex-wrap items-center gap-3">
          <Label htmlFor="records-patient-select" className="mb-0">
            {t.healthCard.selectCardLabel}:
          </Label>
          <select
            id="records-patient-select"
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

      {/* Search & Filters */}
      {files.length > 0 && (
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-[#2A5C4A]"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.records.searchPlaceholder}
                aria-label={t.records.searchPlaceholder}
                className="pl-12"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <Label htmlFor="filter-type">{t.records.filterTypeLabel}</Label>
                <select
                  id="filter-type"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="flex min-h-[48px] w-full rounded-xl border border-[#B8DEC9] bg-white px-3.5 py-2 text-base text-[#0F3D2E]"
                >
                  <option value="all">{t.records.filterAllTypes}</option>
                  {CATEGORY_ORDER.map((cat) => (
                    <option key={cat} value={cat}>
                      {t.records.categories[cat]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="filter-date">{t.records.filterDateLabel}</Label>
                <Input
                  id="filter-date"
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="min-h-[48px]"
                />
              </div>

              <div>
                <Label htmlFor="filter-hospital">
                  {t.records.filterHospitalLabel}
                </Label>
                <select
                  id="filter-hospital"
                  value={hospitalFilter}
                  onChange={(e) => setHospitalFilter(e.target.value)}
                  className="flex min-h-[48px] w-full rounded-xl border border-[#B8DEC9] bg-white px-3.5 py-2 text-base text-[#0F3D2E]"
                >
                  <option value="all">{t.records.filterAllHospitals}</option>
                  {hospitals.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {hasActiveFilters && (
              <div>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setSearchQuery("");
                    setCategoryFilter("all");
                    setDateFilter("");
                    setHospitalFilter("all");
                  }}
                >
                  <span>{t.records.clearFilters}</span>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {loadError && (
        <KindError title={t.common.needHelp} description={loadError} />
      )}

      {/* Structured Digital Prescriptions (Print or Disable anytime) */}
      <PrescriptionManager
        patientId={activePatient.id}
        patientName={activePatient.full_name}
        mode="patient"
      />

      {/* Records content */}
      {loadingFiles ? (
        <Card>
          <CardContent className="p-8 text-center text-lg text-[#2A5C4A]">
            {t.common.loading}
          </CardContent>
        </Card>
      ) : files.length === 0 ? (
        <EmptyState
          icon={<FilePlus2 className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.records.noRecordsTitle}
          description={t.records.noRecordsBody}
          action={
            <Button asChild size="lg">
              <Link to="/app/upload">
                <FilePlus2 aria-hidden="true" />
                <span>{t.records.addReportButton}</span>
              </Link>
            </Button>
          }
        />
      ) : filteredFiles.length === 0 ? (
        <EmptyState
          icon={<Search className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.records.noFilterMatchTitle}
          description={t.records.noFilterMatchBody}
          action={
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setSearchQuery("");
                setCategoryFilter("all");
                setDateFilter("");
                setHospitalFilter("all");
              }}
            >
              <span>{t.records.clearFilters}</span>
            </Button>
          }
        />
      ) : (
        <div className="space-y-8">
          {Array.from(groupedFiles.entries()).map(([cat, items]) => (
            <section key={cat} className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-[#CFEBDD]">
                  <CategoryIcon category={cat} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#0F3D2E]">
                  {t.records.categories[cat]}{" "}
                  <span className="font-normal text-[#2A5C4A] tabular-nums">
                    ({items.length})
                  </span>
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {items.map((file) => (
                  <Card key={file.id}>
                    <CardContent className="p-6 flex flex-col justify-between gap-4 h-full">
                      <div className="space-y-2">
                        <h3 className="text-lg font-bold text-[#0F3D2E]">
                          {file.title}
                        </h3>
                        <p className="text-sm text-[#2A5C4A] leading-relaxed">
                          {[
                            file.report_date,
                            file.hospitals?.name,
                            getAddedByText(file),
                            `${(file.size_bytes / (1024 * 1024)).toFixed(1)} MB`,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        {file.notes && (
                          <p className="text-base text-[#0F3D2E] pt-1">
                            {file.notes}
                          </p>
                        )}
                      </div>

                      <div>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => void openFileViewer(file)}
                        >
                          <ExternalLink aria-hidden="true" />
                          <span>{t.records.viewFile}</span>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Private 60-Second Signed URL File Viewer Modal */}
      {viewerFile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="viewer-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F3D2E]/65 p-4"
        >
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#B8DEC9] bg-white shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#B8DEC9] bg-[#EAF6EF] px-5 py-4">
              <div className="min-w-0 flex-1">
                <h2
                  id="viewer-modal-title"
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
              <Button
                type="button"
                variant="outline"
                onClick={closeViewer}
              >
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
                <div className="space-y-4">
                  <iframe
                    src={signedUrl}
                    title={viewerFile.title}
                    className="h-[60vh] w-full rounded-xl border border-[#B8DEC9]"
                  />
                </div>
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
