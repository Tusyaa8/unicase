import { supabase } from "./supabase";

export type NotificationEmailEvent =
  | "access_requested"
  | "transfer_requested"
  | "transfer_approved"
  | "access_approved"
  | "emergency_helper_approved";

export const NOTIFICATIONS_UPDATED_EVENT = "unicase:notifications-updated";

export function emitNotificationsUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(NOTIFICATIONS_UPDATED_EVENT));
  }
}

export async function triggerNotificationEmail(payload: {
  event: NotificationEmailEvent;
  patientId: string;
  doctorName?: string | null;
  hospitalName?: string | null;
  fromHospitalName?: string | null;
  helperName?: string | null;
  transferRequestId?: string;
  accessRequestId?: string;
}): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.functions.invoke("send-notification-email", {
      body: {
        event: payload.event,
        patientId: payload.patientId,
        doctorName: payload.doctorName ?? undefined,
        hospitalName: payload.hospitalName ?? undefined,
        fromHospitalName: payload.fromHospitalName ?? undefined,
        helperName: payload.helperName ?? undefined,
        transferRequestId: payload.transferRequestId ?? undefined,
        accessRequestId: payload.accessRequestId ?? undefined,
      },
    });
  } catch {
    // Email sending is best-effort when Edge Functions / email provider are configured
  }
}
