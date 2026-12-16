import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  ClipboardPlus,
  Stethoscope,
  UserCheck,
} from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent } from "@/src/components/ui/card";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { PageContainer } from "@/src/components/ui/page-container";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { fetchHospitalAdminDashboard } from "@/src/lib/hospital-memberships";
import type { HospitalAdminDashboardData } from "@/src/types/database";
import { HospitalAdminShell } from "./HospitalAdminShell";

function DashboardContent() {
  const { t } = useTranslation();
  const { user, profile } = useAuth();
  const hp = t.pages.hospitalPortal;

  const [data, setData] = useState<HospitalAdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!user || profile?.role !== "hospital_admin") return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchHospitalAdminDashboard();
      setData(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.share.errorLoad);
    } finally {
      setLoading(false);
    }
  }, [user, profile?.role, t.share.errorLoad]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <PageContainer>
        <Card>
          <CardContent className="p-8 text-center text-[1rem] text-[#1B4838]">
            {t.common.loading}
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  if (!data && errorMsg) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<Building2 className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={hp.noHospitalTitle}
          description={errorMsg || hp.noHospitalBody}
          action={
            <BigButton asChild variant="outline">
              <Link to="/hospital/register">
                <Building2 aria-hidden="true" />
                <span>{t.entryPages.hospitals.secondaryCta}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  const hospitalLocation = [
    data?.hospital.area,
    data?.hospital.city,
    data?.hospital.state,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <PageContainer className="space-y-8">
      <div className="space-y-2 min-w-0">
        <div className="flex items-start gap-3 min-w-0">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#D5EDE0] text-[#17724B]">
            <Building2 className="size-6" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-1">
            <h1 className="font-semibold text-[#0B2E22] break-words">
              {data?.hospital.name || hp.dashboardTitle}
            </h1>
            {hospitalLocation && (
              <p className="text-[1rem] text-[#1B4838] break-words">
                {hospitalLocation}
              </p>
            )}
          </div>
        </div>
        <p className="text-[1rem] text-[#1B4838] break-words">
          {hp.dashboardSubtitle}
        </p>
      </div>

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      {/* 3 big numbers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 min-w-0">
        <Card className="border-2 border-[#75B293] bg-white">
          <CardContent className="p-6 space-y-2 min-w-0">
            <div className="flex items-center gap-2 text-[#17724B]">
              <UserCheck className="size-6 shrink-0" aria-hidden="true" />
              <span className="text-[1rem] font-medium text-[#1B4838] break-words">
                {hp.waitingDoctorsStat}
              </span>
            </div>
            <p className="text-[2.25rem] font-semibold text-[#0B2E22] leading-tight">
              {data?.waiting_doctor_requests ?? 0}
            </p>
          </CardContent>
        </Card>

        <Card className="border-2 border-[#75B293] bg-white">
          <CardContent className="p-6 space-y-2 min-w-0">
            <div className="flex items-center gap-2 text-[#17724B]">
              <ClipboardPlus className="size-6 shrink-0" aria-hidden="true" />
              <span className="text-[1rem] font-medium text-[#1B4838] break-words">
                {hp.waitingNursesStat}
              </span>
            </div>
            <p className="text-[2.25rem] font-semibold text-[#0B2E22] leading-tight">
              {data?.waiting_nurse_requests ?? 0}
            </p>
          </CardContent>
        </Card>

        <Card className="border-2 border-[#75B293] bg-white">
          <CardContent className="p-6 space-y-2 min-w-0">
            <div className="flex items-center gap-2 text-[#17724B]">
              <Stethoscope className="size-6 shrink-0" aria-hidden="true" />
              <span className="text-[1rem] font-medium text-[#1B4838] break-words">
                {hp.doctorsHereStat}
              </span>
            </div>
            <p className="text-[2.25rem] font-semibold text-[#0B2E22] leading-tight">
              {data?.active_doctors_count ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Big action buttons (ONE primary filled green button, rest outlined) */}
      <div className="flex flex-col sm:flex-row flex-wrap gap-3.5 min-w-0">
        <BigButton asChild variant="default">
          <Link to="/hospital/requests">
            <UserCheck aria-hidden="true" />
            <span>{hp.openRequestsButton}</span>
          </Link>
        </BigButton>

        <BigButton asChild variant="outline">
          <Link to="/hospital/doctors">
            <Stethoscope aria-hidden="true" />
            <span>{hp.openDoctorsButton}</span>
          </Link>
        </BigButton>

        <BigButton asChild variant="outline">
          <Link to="/hospital/nurses">
            <ClipboardPlus aria-hidden="true" />
            <span>{hp.openNursesButton}</span>
          </Link>
        </BigButton>

        <BigButton asChild variant="outline">
          <Link to="/hospital/details">
            <Building2 aria-hidden="true" />
            <span>{hp.openDetailsButton}</span>
          </Link>
        </BigButton>
      </div>
    </PageContainer>
  );
}

export function HospitalDashboardPage() {
  const { t } = useTranslation();
  return (
    <HospitalAdminShell title={t.pages.hospitalPortal.dashboardTitle}>
      <DashboardContent />
    </HospitalAdminShell>
  );
}
