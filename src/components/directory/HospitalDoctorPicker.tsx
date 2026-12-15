import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Check,
  MapPin,
  Search,
  SkipForward,
  Stethoscope,
  X,
} from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { FormField } from "@/src/components/ui/form-field";
import { Input } from "@/src/components/ui/input";
import { fetchDirectory } from "@/src/lib/directory";
import { useTranslation } from "@/src/i18n/LanguageContext";
import type { HospitalRow, VerifiedDoctorViewRow } from "@/src/types/database";
import { cn } from "@/src/lib/utils";

interface HospitalDoctorPickerProps {
  idPrefix: string;
  selectedHospitalId: string;
  selectedDoctorId: string;
  onSelectHospital: (hospital: HospitalRow | null) => void;
  onSelectDoctor: (doctor: VerifiedDoctorViewRow | null) => void;
  /**
   * When true (e.g. live proactive sharing where access_grants.grantee_user_id is required),
   * demo-only doctor rows without doctor_user_id cannot be selected as live recipients
   * and display a clear explanation badge.
   */
  requireDoctorUserId?: boolean;
  /**
   * Optional callback rendered as a big "Skip for now" button (e.g. Registration step 4).
   */
  onSkip?: () => void;
  hospitalError?: string;
  doctorError?: string;
}

export function HospitalDoctorPicker({
  idPrefix,
  selectedHospitalId,
  selectedDoctorId,
  onSelectHospital,
  onSelectDoctor,
  requireDoctorUserId = false,
  onSkip,
  hospitalError,
  doctorError,
}: HospitalDoctorPickerProps) {
  const { t } = useTranslation();

  const [showAllCities, setShowAllCities] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [hospitals, setHospitals] = useState<HospitalRow[]>([]);
  const [doctors, setDoctors] = useState<VerifiedDoctorViewRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const result = await fetchDirectory({
          city: showAllCities ? null : "coimbatore_region",
          q: searchQuery.trim() || null,
        });
        if (!cancelled) {
          setHospitals(result.hospitals);
          setDoctors(result.doctors);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 150);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [showAllCities, searchQuery]);

  const selectedHospital = useMemo(
    () => hospitals.find((h) => h.id === selectedHospitalId) ?? null,
    [hospitals, selectedHospitalId]
  );

  const doctorsAtSelectedHospital = useMemo(() => {
    if (!selectedHospitalId) return [];
    const seen = new Set<string>();
    return doctors.filter((doc) => {
      if (doc.hospital_id !== selectedHospitalId) return false;
      if (seen.has(doc.doctor_id)) return false;
      seen.add(doc.doctor_id);
      return true;
    });
  }, [doctors, selectedHospitalId]);

  const handleChooseHospital = (hospital: HospitalRow) => {
    if (hospital.id === selectedHospitalId) {
      onSelectHospital(null);
      onSelectDoctor(null);
      return;
    }
    onSelectHospital(hospital);
    onSelectDoctor(null);
  };

  return (
    <div className="space-y-6 min-w-0">
      {/* Search box */}
      <div className="space-y-2 min-w-0">
        <FormField
          id={`${idPrefix}-directory-search`}
          label={t.directoryPicker.searchLabel}
        >
          <div className="relative flex items-center gap-2 min-w-0">
            <Search
              className="pointer-events-none absolute left-4 size-5 text-[#17724B]"
              aria-hidden="true"
            />
            <Input
              id={`${idPrefix}-directory-search`}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.directoryPicker.searchPlaceholder}
              className="pl-12"
            />
          </div>
        </FormField>

        {searchQuery.trim() && (
          <div>
            <BigButton
              type="button"
              variant="outline"
              fullWidthMobile={false}
              onClick={() => setSearchQuery("")}
            >
              <X aria-hidden="true" />
              <span>{t.directoryPicker.clearSearch}</span>
            </BigButton>
          </div>
        )}
      </div>

      {/* First list: Hospitals (Coimbatore by default + Show other cities link) */}
      <div className="space-y-3 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <h3 className="text-[1.1rem] font-bold text-[#0B2E22] break-words">
            {showAllCities
              ? t.directoryPicker.allCitiesHeading
              : t.directoryPicker.coimbatoreHeading}
          </h3>
          <button
            type="button"
            onClick={() => setShowAllCities((prev) => !prev)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 py-1 text-[0.95rem] font-bold text-[#17724B] underline underline-offset-4 hover:bg-[#E3F2EA] cursor-pointer"
          >
            <MapPin className="size-4 shrink-0" aria-hidden="true" />
            <span>
              {showAllCities
                ? t.directoryPicker.showCoimbatoreOnly
                : t.directoryPicker.showOtherCities}
            </span>
          </button>
        </div>

        {hospitalError && (
          <p role="alert" className="text-[0.95rem] font-bold text-[#B5301B]">
            {hospitalError}
          </p>
        )}

        {loading ? (
          <div className="rounded-xl border-2 border-[#76B292] bg-[#F1F8F4] px-4 py-5 text-[1rem] text-[#1B4838]">
            {t.directoryPicker.loadingDirectory}
          </div>
        ) : hospitals.length === 0 ? (
          <div className="rounded-xl border-2 border-[#76B292] bg-[#F1F8F4] px-4 py-5 text-[1rem] text-[#1B4838]">
            {t.directoryPicker.noHospitalsFound}
          </div>
        ) : (
          <div
            role="list"
            aria-label={
              showAllCities
                ? t.directoryPicker.allCitiesHeading
                : t.directoryPicker.coimbatoreHeading
            }
            className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0"
          >
            {hospitals.map((hospital) => {
              const selected = hospital.id === selectedHospitalId;
              const isSurroundingTown =
                hospital.city.trim().toLowerCase() !== "coimbatore";
              const areaText = hospital.area
                ? showAllCities || isSurroundingTown
                  ? `${hospital.area} · ${hospital.city}`
                  : hospital.area
                : hospital.city;
              return (
                <button
                  key={hospital.id}
                  type="button"
                  role="listitem"
                  aria-pressed={selected}
                  onClick={() => handleChooseHospital(hospital)}
                  className={cn(
                    "flex min-h-[68px] w-full min-w-0 items-center justify-between gap-3 rounded-xl border-2 px-4 py-3.5 text-left transition-colors cursor-pointer",
                    selected
                      ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                      : "border-[#76B292] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
                  )}
                >
                  <span className="flex items-start gap-3 min-w-0 flex-1">
                    <Building2
                      className="mt-1 size-5 shrink-0 text-[#17724B]"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 space-y-0.5">
                      <span className="block text-[1rem] font-bold text-[#0B2E22] break-words">
                        {hospital.name}
                      </span>
                      <span className="block text-[0.9rem] text-[#1B4838] break-words">
                        {areaText}
                      </span>
                    </span>
                  </span>

                  {selected && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#17724B] px-2.5 py-1 text-[0.8rem] font-bold text-white">
                      <Check className="size-4 shrink-0" aria-hidden="true" />
                      <span>{t.directoryPicker.selectedBadge}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Second list: Doctors at this hospital */}
      {selectedHospitalId && (
        <div className="space-y-3 rounded-2xl border-2 border-[#76B292] bg-[#F1F8F4] p-4 sm:p-5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <h3 className="text-[1.1rem] font-bold text-[#0B2E22] break-words">
              {t.directoryPicker.doctorsAtHospitalTitle}
              {selectedHospital ? ` — ${selectedHospital.name}` : ""}
            </h3>
            <button
              type="button"
              onClick={() => {
                onSelectHospital(null);
                onSelectDoctor(null);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 py-1 text-[0.9rem] font-bold text-[#17724B] underline underline-offset-4 hover:bg-white cursor-pointer"
            >
              <X className="size-4 shrink-0" aria-hidden="true" />
              <span>{t.directoryPicker.changeHospital}</span>
            </button>
          </div>

          {doctorError && (
            <p role="alert" className="text-[0.95rem] font-bold text-[#B5301B]">
              {doctorError}
            </p>
          )}

          {doctorsAtSelectedHospital.length === 0 ? (
            <p className="text-[0.95rem] text-[#1B4838]">
              {t.directoryPicker.noDoctorsAtHospital}
            </p>
          ) : (
            <div
              role="list"
              aria-label={t.directoryPicker.doctorsAtHospitalTitle}
              className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0"
            >
              {doctorsAtSelectedHospital.map((doc) => {
                const matchValue = requireDoctorUserId
                  ? doc.doctor_user_id ?? ""
                  : doc.doctor_id;
                const disabledForLiveShare =
                  requireDoctorUserId && !doc.doctor_user_id;
                const selected =
                  Boolean(selectedDoctorId) && selectedDoctorId === matchValue;

                return (
                  <button
                    key={doc.doctor_id}
                    type="button"
                    role="listitem"
                    disabled={disabledForLiveShare}
                    aria-pressed={selected}
                    onClick={() => {
                      if (disabledForLiveShare) return;
                      onSelectDoctor(selected ? null : doc);
                    }}
                    className={cn(
                      "flex min-h-[68px] w-full min-w-0 items-center justify-between gap-3 rounded-xl border-2 px-4 py-3.5 text-left transition-colors",
                      disabledForLiveShare
                        ? "border-[#76B292]/60 bg-white/75 text-[#1B4838] opacity-80 cursor-not-allowed"
                        : selected
                          ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22] cursor-pointer"
                          : "border-[#76B292] bg-white text-[#0B2E22] hover:bg-[#E3F2EA] cursor-pointer"
                    )}
                  >
                    <span className="flex items-start gap-3 min-w-0 flex-1">
                      <Stethoscope
                        className="mt-1 size-5 shrink-0 text-[#17724B]"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 space-y-0.5">
                        <span className="block text-[1rem] font-bold text-[#0B2E22] break-words">
                          {doc.display_name}
                        </span>
                        <span className="block text-[0.9rem] text-[#1B4838] break-words">
                          {doc.specialty}
                        </span>
                        {disabledForLiveShare && (
                          <span className="block text-[0.8rem] font-semibold text-[#1B4838] break-words">
                            {t.directoryPicker.demoDirectoryOnlyBadge}
                          </span>
                        )}
                      </span>
                    </span>

                    {selected && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#17724B] px-2.5 py-1 text-[0.8rem] font-bold text-white">
                        <Check className="size-4 shrink-0" aria-hidden="true" />
                        <span>{t.directoryPicker.selectedBadge}</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Optional big Skip for now button + Demo testing note */}
      <div className="space-y-3 min-w-0">
        {onSkip && (
          <div>
            <BigButton
              type="button"
              variant="outline"
              onClick={onSkip}
            >
              <SkipForward aria-hidden="true" />
              <span>{t.directoryPicker.skipForNow}</span>
            </BigButton>
          </div>
        )}

        <p className="text-[0.9rem] text-[#1B4838] break-words">
          {t.directoryPicker.demoTestingNote}
        </p>
      </div>
    </div>
  );
}
