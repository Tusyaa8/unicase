import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PageContainer } from "@/src/components/ui/page-container";
import { BigButton } from "@/src/components/ui/big-button";
import { EmptyState } from "@/src/components/ui/empty-state";
import { useTranslation } from "@/src/i18n/LanguageContext";

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <PageContainer maxWidth="narrow">
      <EmptyState
        icon={<ArrowLeft className="size-8 text-[#17724B]" aria-hidden="true" />}
        title={t.pages.notFound.title}
        description={t.pages.notFound.body}
        action={
          <BigButton asChild>
            <Link to="/">
              <ArrowLeft aria-hidden="true" />
              <span>{t.pages.notFound.actionLabel}</span>
            </Link>
          </BigButton>
        }
      />
    </PageContainer>
  );
}
