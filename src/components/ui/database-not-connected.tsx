import { Link } from "react-router-dom";
import { ArrowLeft, Database } from "lucide-react";
import { BigButton } from "./big-button";
import { Card, CardContent } from "./card";
import { useTranslation } from "@/src/i18n/LanguageContext";

interface DatabaseNotConnectedProps {
  showHomeButton?: boolean;
}

export function DatabaseNotConnected({
  showHomeButton = true,
}: DatabaseNotConnectedProps) {
  const { t } = useTranslation();

  return (
    <Card className="text-center min-w-0">
      <CardContent className="flex flex-col items-center py-8 px-5 sm:px-8">
        <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-[#D5EDE0] text-[#0B2E22]">
          <Database className="size-8 text-[#17724B]" aria-hidden="true" />
        </div>
        <h2 className="text-[1.3rem] font-bold text-[#0B2E22] mb-3">
          {t.common.dbNotConnectedTitle}
        </h2>
        <p className="max-w-lg text-[1rem] text-[#1B4838] leading-relaxed mb-7">
          {t.common.dbNotConnectedBody}
        </p>
        {showHomeButton && (
          <BigButton asChild variant="outline">
            <Link to="/">
              <ArrowLeft aria-hidden="true" />
              <span>{t.common.backToHome}</span>
            </Link>
          </BigButton>
        )}
      </CardContent>
    </Card>
  );
}
