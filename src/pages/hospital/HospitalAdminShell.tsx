import { Link } from "react-router-dom";
import { ArrowLeft, Building2, LogIn } from "lucide-react";
import { MfaGate } from "@/src/components/security/MfaGate";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent } from "@/src/components/ui/card";
import { EmptyState } from "@/src/components/ui/empty-state";
import { PageContainer } from "@/src/components/ui/page-container";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";

interface HospitalAdminShellProps {
  title: string;
  children: React.ReactNode;
}

export function HospitalAdminShell({
  title,
  children,
}: HospitalAdminShellProps) {
  const { t } = useTranslation();
  const { isConfigured, user, profile, loading: authLoading } = useAuth();
  const hp = t.pages.hospitalPortal;

  if (!isConfigured) {
    return (
      <PageContainer>
        <h1 className="font-semibold text-[#0B2E22] break-words">{title}</h1>
        <DatabaseNotConnected />
      </PageContainer>
    );
  }

  if (authLoading) {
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

  if (!user) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<Building2 className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={hp.notAdminTitle}
          description={hp.notAdminBody}
          action={
            <BigButton asChild>
              <Link to="/login?role=hospital">
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  if (profile?.role !== "hospital_admin") {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<Building2 className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={hp.notAdminTitle}
          description={hp.notAdminBody}
          action={
            <BigButton asChild variant="outline">
              <Link to="/">
                <ArrowLeft aria-hidden="true" />
                <span>{t.common.backToHome}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  return <MfaGate>{children}</MfaGate>;
}
