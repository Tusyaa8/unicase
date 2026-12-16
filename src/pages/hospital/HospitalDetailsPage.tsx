import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent } from "@/src/components/ui/card";
import { FormField } from "@/src/components/ui/form-field";
import { InfoCard } from "@/src/components/ui/info-card";
import { Input } from "@/src/components/ui/input";
import { KindError } from "@/src/components/ui/kind-error";
import { PageContainer } from "@/src/components/ui/page-container";
import { useToast } from "@/src/components/ui/toast";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import {
  fetchHospitalAdminDashboard,
  updateHospitalDetailsRpc,
} from "@/src/lib/hospital-memberships";
import type { HospitalRow } from "@/src/types/database";
import { HospitalAdminShell } from "./HospitalAdminShell";

function DetailsContent() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { user, profile } = useAuth();
  const hp = t.pages.hospitalPortal;

  const [hospital, setHospital] = useState<HospitalRow | null>(null);
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  const loadDetails = useCallback(async () => {
    if (!user || profile?.role !== "hospital_admin") return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchHospitalAdminDashboard();
      setHospital(res.hospital);
      setName(res.hospital.name ?? "");
      setArea(res.hospital.area ?? "");
      setPhone(res.hospital.phone ?? "");
      setAddress(res.hospital.address ?? "");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.share.errorLoad);
    } finally {
      setLoading(false);
    }
  }, [user, profile?.role, t.share.errorLoad]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNameError(null);

    if (name.trim().length < 2) {
      setNameError(hp.nameRequired);
      return;
    }

    setSaving(true);
    try {
      const updated = await updateHospitalDetailsRpc({
        name,
        area,
        phone,
        address,
      });
      setHospital(updated);
      showToast(hp.detailsSavedToast, "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.share.errorAction;
      setErrorMsg(msg);
      showToast(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageContainer maxWidth="narrow" className="space-y-6">
      <div className="space-y-3 min-w-0">
        <BigButton asChild variant="outline">
          <Link to="/hospital">
            <ArrowLeft aria-hidden="true" />
            <span>{hp.backToDashboard}</span>
          </Link>
        </BigButton>

        <div className="space-y-1">
          <h1 className="font-semibold text-[#0B2E22] break-words">
            {hp.detailsTitle}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">
            {hp.detailsSubtitle}
          </p>
        </div>
      </div>

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      {loading ? (
        <Card>
          <CardContent className="p-8 text-center text-[1rem] text-[#1B4838]">
            {t.common.loading}
          </CardContent>
        </Card>
      ) : (
        <InfoCard title={hp.detailsTitle}>
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <FormField
              id="hosp-name"
              label={hp.nameLabel}
              required
              error={nameError ?? undefined}
            >
              <Input
                id="hosp-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setNameError(null);
                }}
                required
              />
            </FormField>

            <FormField id="hosp-area" label={hp.areaLabel}>
              <Input
                id="hosp-area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
              />
            </FormField>

            <FormField id="hosp-phone" label={hp.phoneLabel}>
              <Input
                id="hosp-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </FormField>

            <FormField id="hosp-address" label={hp.addressLabel}>
              <Input
                id="hosp-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </FormField>

            {hospital && (
              <div className="rounded-xl border border-[#75B293] bg-[#F1F8F4] p-4 space-y-1 text-[0.95rem] text-[#1B4838] min-w-0">
                <p className="break-words">
                  <span className="font-medium text-[#0B2E22]">
                    {hp.cityLabel}:
                  </span>{" "}
                  {[hospital.city, hospital.state].filter(Boolean).join(", ")}
                </p>
                {hospital.registration_no && (
                  <p className="break-words">
                    <span className="font-medium text-[#0B2E22]">
                      {hp.regNoReadonlyLabel}:
                    </span>{" "}
                    {hospital.registration_no}
                  </p>
                )}
              </div>
            )}

            <BigButton type="submit" disabled={saving}>
              <Save aria-hidden="true" />
              <span>{saving ? hp.savingDetailsButton : hp.saveDetailsButton}</span>
            </BigButton>
          </form>
        </InfoCard>
      )}
    </PageContainer>
  );
}

export function HospitalDetailsPage() {
  const { t } = useTranslation();
  return (
    <HospitalAdminShell title={t.pages.hospitalPortal.detailsTitle}>
      <DetailsContent />
    </HospitalAdminShell>
  );
}
