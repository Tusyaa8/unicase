import { supabase } from "@/src/lib/supabase";
import type { HospitalRow, VerifiedDoctorViewRow } from "@/src/types/database";

export interface DirectoryQuery {
  city?: string | null;
  q?: string | null;
}

export interface DirectoryDoctorItem extends VerifiedDoctorViewRow {
  status?: string;
}

export interface DirectoryResult {
  hospitals: HospitalRow[];
  doctors: VerifiedDoctorViewRow[];
}

export const COIMBATORE_REGION_CITIES = new Set([
  "coimbatore",
  "pollachi",
  "mettupalayam",
  "sulur",
  "tiruppur",
  "avinashi",
]);

function matchesCityFilter(cityValue: string | null | undefined, cleanCity: string): boolean {
  if (!cleanCity) return true;
  const normalized = (cityValue ?? "").trim().toLowerCase();
  if (
    cleanCity === "coimbatore_region" ||
    cleanCity === "coimbatore-region" ||
    cleanCity === "in-and-around-coimbatore"
  ) {
    return COIMBATORE_REGION_CITIES.has(normalized);
  }
  return normalized === cleanCity;
}

export function filterDirectoryData(
  rawHospitals: HospitalRow[],
  rawDoctors: DirectoryDoctorItem[],
  query: DirectoryQuery = {}
): DirectoryResult {
  const cleanCity = query.city?.trim().toLowerCase() || "";
  const cleanQ = query.q?.trim().toLowerCase() || "";

  const activeHospitals = rawHospitals.filter((h) => h.is_active !== false);
  const activeHospitalIds = new Set(activeHospitals.map((h) => h.id));
  const inactiveHospitalIds = new Set(
    rawHospitals.filter((h) => h.is_active === false).map((h) => h.id)
  );

  const verifiedActiveDoctors = rawDoctors.filter((doc) => {
    if (doc.status && doc.status !== "verified") return false;
    if (doc.hospital_id && inactiveHospitalIds.has(doc.hospital_id)) {
      return false;
    }
    if (doc.hospital_id && !activeHospitalIds.has(doc.hospital_id)) {
      return false;
    }
    return true;
  });

  const doctorsMatchingQuery = verifiedActiveDoctors.filter((doc) => {
    if (!matchesCityFilter(doc.hospital_city, cleanCity)) return false;
    if (cleanQ) {
      const haystack = [
        doc.display_name,
        doc.specialty,
        doc.hospital_name ?? "",
        doc.hospital_area ?? "",
        doc.hospital_city ?? "",
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(cleanQ)) return false;
    }
    return true;
  });

  const matchingHospitalIdsFromDoctors = new Set(
    verifiedActiveDoctors
      .filter((doc) => {
        if (!cleanQ) return false;
        const docText = `${doc.display_name} ${doc.specialty}`.toLowerCase();
        return docText.includes(cleanQ);
      })
      .map((doc) => doc.hospital_id)
      .filter((id): id is string => Boolean(id))
  );

  const hospitals = activeHospitals
    .filter((h) => {
      if (!matchesCityFilter(h.city, cleanCity)) {
        return false;
      }
      if (!cleanQ) return true;
      const hospitalText = [h.name, h.area ?? "", h.city, h.state]
        .join(" ")
        .toLowerCase();
      return (
        hospitalText.includes(cleanQ) ||
        matchingHospitalIdsFromDoctors.has(h.id)
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const doctors = doctorsMatchingQuery.sort((a, b) =>
    a.display_name.localeCompare(b.display_name)
  );

  return { hospitals, doctors };
}

export async function fetchDirectory(
  query: DirectoryQuery = {}
): Promise<DirectoryResult> {
  if (!supabase) {
    return { hospitals: [], doctors: [] };
  }

  const cityFilter = query.city?.trim() || null;
  const qFilter = query.q?.trim() || null;

  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "directory_search",
    {
      city_filter: cityFilter,
      q_filter: qFilter,
    }
  );

  if (!rpcError && rpcData && typeof rpcData === "object") {
    const payload = rpcData as {
      hospitals?: HospitalRow[];
      doctors?: VerifiedDoctorViewRow[];
    };
    return filterDirectoryData(
      payload.hospitals ?? [],
      payload.doctors ?? [],
      query
    );
  }

  // Fallback for databases where Phase 9 RPC is not yet deployed
  const hospitalsQuery = supabase
    .from("hospitals")
    .select("id, name, city, state, area, address, phone, registration_no, is_demo, is_active")
    .eq("is_active", true)
    .order("name");

  const doctorsQuery = supabase
    .from("verified_doctors_view")
    .select(
      "doctor_id, display_name, specialty, is_demo, hospital_id, hospital_name, hospital_area, hospital_city, hospital_state, doctor_user_id"
    )
    .order("display_name");

  const [hospRes, docRes] = await Promise.all([hospitalsQuery, doctorsQuery]);

  let hospitalRows = (hospRes.data as HospitalRow[] | null) ?? [];
  let doctorRows = (docRes.data as VerifiedDoctorViewRow[] | null) ?? [];

  // If area / is_active columns don't exist yet on an unmigrated database, retry legacy columns
  if (hospRes.error) {
    const legacyHosp = await supabase
      .from("hospitals")
      .select("id, name, city, state, address, phone, registration_no, is_demo")
      .order("name");
    hospitalRows = (legacyHosp.data as HospitalRow[] | null) ?? [];
  }
  if (docRes.error) {
    const legacyDoc = await supabase
      .from("verified_doctors_view")
      .select(
        "doctor_id, display_name, specialty, is_demo, hospital_id, hospital_name, hospital_city, hospital_state, doctor_user_id"
      )
      .order("display_name");
    doctorRows = (legacyDoc.data as VerifiedDoctorViewRow[] | null) ?? [];
  }

  return filterDirectoryData(hospitalRows, doctorRows, query);
}
