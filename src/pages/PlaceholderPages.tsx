import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { EmptyState } from "@/src/components/ui/empty-state";
import { useTranslation } from "@/src/i18n/LanguageContext";

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12">
      <EmptyState
        icon={<ArrowLeft className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
        title={t.pages.notFound.title}
        description={t.pages.notFound.body}
        action={
          <Button asChild>
            <Link to="/">
              <ArrowLeft aria-hidden="true" />
              <span>{t.pages.notFound.actionLabel}</span>
            </Link>
          </Button>
        }
      />
    </div>
  );
}
