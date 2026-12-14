import { Link } from "react-router-dom";
import { ArrowLeft, Database } from "lucide-react";
import { Button } from "./button";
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
    <Card className="text-center">
      <CardContent className="flex flex-col items-center py-10 px-6 sm:px-10">
        <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-[#CFEBDD] text-[#0F3D2E]">
          <Database className="size-8 text-[#1F8A5B]" aria-hidden="true" />
        </div>
        <h2 className="text-2xl font-bold text-[#0F3D2E] mb-3">
          {t.common.dbNotConnectedTitle}
        </h2>
        <p className="max-w-lg text-base text-[#2A5C4A] leading-relaxed mb-7">
          {t.common.dbNotConnectedBody}
        </p>
        {showHomeButton && (
          <Button asChild>
            <Link to="/">
              <ArrowLeft aria-hidden="true" />
              <span>{t.common.backToHome}</span>
            </Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
