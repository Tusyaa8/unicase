import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/src/context/AuthContext";
import { supabase } from "@/src/lib/supabase";
import type { PatientRow } from "@/src/types/database";

export function useActivePatient() {
  const { isConfigured, user, loading: authLoading } = useAuth();
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const refreshPatients = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from("patients")
        .select("*, hospitals:primary_hospital_id(name, city)")
        .eq("is_active", true)
        .order("created_at", { ascending: true });

      const list = (data as PatientRow[]) ?? [];
      setPatients(list);
      if (list.length > 0) {
        setSelectedPatientId((prev) =>
          list.some((p) => p.id === prev) ? prev : list[0].id
        );
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (isConfigured && user) {
      void refreshPatients();
    } else {
      setPatients([]);
      setSelectedPatientId("");
    }
  }, [isConfigured, user, refreshPatients]);

  const activePatient =
    patients.find((p) => p.id === selectedPatientId) ?? patients[0] ?? null;

  return {
    isConfigured,
    user,
    authLoading,
    loading,
    patients,
    activePatient,
    selectedPatientId,
    setSelectedPatientId,
    refreshPatients,
  };
}
