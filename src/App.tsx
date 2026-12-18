import { BrowserRouter, Route, Routes } from "react-router-dom";
import { MotionConfig } from "motion/react";
import { AccessibilityProvider } from "./context/AccessibilityContext";
import { LanguageProvider } from "./i18n/LanguageContext";
import { AuthProvider } from "./context/AuthContext";
import { RoleProvider } from "./context/RoleContext";
import { ToastProvider } from "./components/ui/toast";
import { AppShell } from "./components/layout/AppShell";
import {
  AdminPortalGuard,
  DoctorPortalGuard,
  GuestOrPatientGuard,
  NursePortalGuard,
  PatientPortalGuard,
} from "./components/security/RouteGuards";
import { LandingPage } from "./pages/LandingPage";
import {
  ForDoctorsPage,
  ForHospitalsPage,
  ForNursesPage,
  ForPatientsPage,
} from "./pages/EntryPages";
import { RegisterPage } from "./pages/RegisterPage";
import { LoginPage } from "./pages/LoginPage";
import { PatientAppPage } from "./pages/PatientAppPage";
import { UploadReportPage } from "./pages/UploadReportPage";
import { RecordsPage } from "./pages/RecordsPage";
import { FamilyHistoryPage } from "./pages/FamilyHistoryPage";
import { VitalsPage } from "./pages/VitalsPage";
import { DoctorPage } from "./pages/DoctorPage";
import { DoctorPatientPage } from "./pages/DoctorPatientPage";
import { DoctorTransfersPage } from "./pages/DoctorTransfersPage";
import { NursePage } from "./pages/NursePage";
import { NursePatientPage } from "./pages/NursePatientPage";
import { AdminPage } from "./pages/AdminPage";
import { AdminDoctorsPage } from "./pages/AdminDoctorsPage";
import { AdminHospitalApplicationsPage } from "./pages/AdminHospitalApplicationsPage";
import { HospitalRegisterPage } from "./pages/HospitalRegisterPage";
import { HospitalDashboardPage } from "./pages/hospital/HospitalDashboardPage";
import { HospitalRequestsPage } from "./pages/hospital/HospitalRequestsPage";
import { HospitalDoctorsPage } from "./pages/hospital/HospitalDoctorsPage";
import { HospitalNursesPage } from "./pages/hospital/HospitalNursesPage";
import { HospitalDetailsPage } from "./pages/hospital/HospitalDetailsPage";
import { DoctorHospitalsPage } from "./pages/DoctorHospitalsPage";
import { DoctorApplyPage } from "./pages/DoctorApplyPage";
import { NurseApplyPage } from "./pages/NurseApplyPage";
import { ScanPage } from "./pages/ScanPage";
import { PublicPrescriptionPage } from "./pages/PublicPrescriptionPage";
import { PatientAuditPage } from "./pages/PatientAuditPage";
import { PatientNotificationsPage } from "./pages/PatientNotificationsPage";
import {
  DoctorPatientsPage,
  DoctorPrescribePage,
  NotFoundPage,
  NurseIntakePage,
  PatientMedicinesPage,
  PrivacyPage,
  PublicHelpPage,
} from "./pages/PlaceholderPages";

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AccessibilityProvider>
          <LanguageProvider>
            <ToastProvider>
              <AuthProvider>
                <RoleProvider>
                  <AppShell>
                    <Routes>
                      {/* Public overview & role entry pages */}
                      <Route path="/" element={<LandingPage />} />
                      <Route path="/for-patients" element={<ForPatientsPage />} />
                      <Route path="/for-doctors" element={<ForDoctorsPage />} />
                      <Route path="/for-nurses" element={<ForNursesPage />} />
                      <Route path="/for-hospitals" element={<ForHospitalsPage />} />
                      <Route
                        path="/hospital/register"
                        element={<HospitalRegisterPage />}
                      />
                      <Route path="/privacy" element={<PrivacyPage />} />
                      <Route path="/help" element={<PublicHelpPage />} />
                      <Route path="/login" element={<LoginPage />} />
                      <Route
                        path="/register"
                        element={
                          <GuestOrPatientGuard>
                            <RegisterPage />
                          </GuestOrPatientGuard>
                        }
                      />

                      {/* Patient / Guardian portal */}
                      <Route
                        path="/app"
                        element={
                          <PatientPortalGuard>
                            <PatientAppPage />
                          </PatientPortalGuard>
                        }
                      />
                      <Route
                        path="/app/share"
                        element={
                          <PatientPortalGuard>
                            <PatientAppPage />
                          </PatientPortalGuard>
                        }
                      />
                      <Route
                        path="/app/medicines"
                        element={
                          <PatientPortalGuard>
                            <PatientMedicinesPage />
                          </PatientPortalGuard>
                        }
                      />
                      <Route
                        path="/app/audit"
                        element={
                          <PatientPortalGuard>
                            <PatientAuditPage />
                          </PatientPortalGuard>
                        }
                      />
                      <Route
                        path="/app/notifications"
                        element={
                          <PatientPortalGuard>
                            <PatientNotificationsPage />
                          </PatientPortalGuard>
                        }
                      />
                      <Route
                        path="/app/upload"
                        element={
                          <PatientPortalGuard>
                            <UploadReportPage />
                          </PatientPortalGuard>
                        }
                      />
                      <Route
                        path="/app/records"
                        element={
                          <PatientPortalGuard>
                            <RecordsPage />
                          </PatientPortalGuard>
                        }
                      />
                      <Route
                        path="/app/family-history"
                        element={
                          <PatientPortalGuard>
                            <FamilyHistoryPage />
                          </PatientPortalGuard>
                        }
                      />
                      <Route
                        path="/app/vitals"
                        element={
                          <PatientPortalGuard>
                            <VitalsPage />
                          </PatientPortalGuard>
                        }
                      />

                      {/* Doctor portal (role + doctors.status + AAL2 MFA guards) */}
                      <Route
                        path="/doctor"
                        element={
                          <DoctorPortalGuard>
                            <DoctorPage />
                          </DoctorPortalGuard>
                        }
                      />
                      <Route
                        path="/doctor/patients"
                        element={
                          <DoctorPortalGuard>
                            <DoctorPatientsPage />
                          </DoctorPortalGuard>
                        }
                      />
                      <Route
                        path="/doctor/prescribe"
                        element={
                          <DoctorPortalGuard>
                            <DoctorPrescribePage />
                          </DoctorPortalGuard>
                        }
                      />
                      <Route
                        path="/doctor/transfers"
                        element={
                          <DoctorPortalGuard>
                            <DoctorTransfersPage />
                          </DoctorPortalGuard>
                        }
                      />
                      <Route
                        path="/doctor/hospitals"
                        element={
                          <DoctorPortalGuard>
                            <DoctorHospitalsPage />
                          </DoctorPortalGuard>
                        }
                      />
                      <Route
                        path="/doctor/patient/:id"
                        element={
                          <DoctorPortalGuard>
                            <DoctorPatientPage />
                          </DoctorPortalGuard>
                        }
                      />
                      <Route
                        path="/doctor/apply"
                        element={<DoctorApplyPage />}
                      />

                      {/* Nurse portal (role + AAL2 MFA guards) */}
                      <Route
                        path="/nurse"
                        element={
                          <NursePortalGuard>
                            <NursePage />
                          </NursePortalGuard>
                        }
                      />
                      <Route
                        path="/nurse/intake"
                        element={
                          <NursePortalGuard>
                            <NurseIntakePage />
                          </NursePortalGuard>
                        }
                      />
                      <Route
                        path="/nurse/patient/:id"
                        element={
                          <NursePortalGuard>
                            <NursePatientPage />
                          </NursePortalGuard>
                        }
                      />
                      <Route
                        path="/nurse/apply"
                        element={<NurseApplyPage />}
                      />

                      {/* Hospital Admin portal (role + AAL2 MFA guards) */}
                      <Route
                        path="/hospital"
                        element={
                          <AdminPortalGuard allowedRoles={["hospital_admin"]}>
                            <HospitalDashboardPage />
                          </AdminPortalGuard>
                        }
                      />
                      <Route
                        path="/hospital/requests"
                        element={
                          <AdminPortalGuard allowedRoles={["hospital_admin"]}>
                            <HospitalRequestsPage />
                          </AdminPortalGuard>
                        }
                      />
                      <Route
                        path="/hospital/doctors"
                        element={
                          <AdminPortalGuard allowedRoles={["hospital_admin"]}>
                            <HospitalDoctorsPage />
                          </AdminPortalGuard>
                        }
                      />
                      <Route
                        path="/hospital/nurses"
                        element={
                          <AdminPortalGuard allowedRoles={["hospital_admin"]}>
                            <HospitalNursesPage />
                          </AdminPortalGuard>
                        }
                      />
                      <Route
                        path="/hospital/details"
                        element={
                          <AdminPortalGuard allowedRoles={["hospital_admin"]}>
                            <HospitalDetailsPage />
                          </AdminPortalGuard>
                        }
                      />

                      {/* Admin portal (hospital_admin / super_admin + AAL2 MFA guards) */}
                      <Route
                        path="/admin"
                        element={
                          <AdminPortalGuard
                            allowedRoles={["hospital_admin", "super_admin"]}
                          >
                            <AdminPage />
                          </AdminPortalGuard>
                        }
                      />
                      <Route
                        path="/admin/doctor-requests"
                        element={
                          <AdminPortalGuard allowedRoles={["hospital_admin"]}>
                            <HospitalRequestsPage />
                          </AdminPortalGuard>
                        }
                      />
                      <Route
                        path="/admin/our-doctors"
                        element={
                          <AdminPortalGuard allowedRoles={["hospital_admin"]}>
                            <HospitalDoctorsPage />
                          </AdminPortalGuard>
                        }
                      />
                      <Route
                        path="/admin/nurses"
                        element={
                          <AdminPortalGuard allowedRoles={["hospital_admin"]}>
                            <HospitalNursesPage />
                          </AdminPortalGuard>
                        }
                      />
                      <Route
                        path="/admin/hospital"
                        element={
                          <AdminPortalGuard allowedRoles={["hospital_admin"]}>
                            <HospitalDetailsPage />
                          </AdminPortalGuard>
                        }
                      />
                      <Route
                        path="/admin/doctors"
                        element={
                          <AdminPortalGuard allowedRoles={["super_admin"]}>
                            <AdminDoctorsPage />
                          </AdminPortalGuard>
                        }
                      />
                      <Route
                        path="/admin/hospital-applications"
                        element={
                          <AdminPortalGuard allowedRoles={["super_admin"]}>
                            <AdminHospitalApplicationsPage />
                          </AdminPortalGuard>
                        }
                      />
                      <Route
                        path="/admin/hospitals"
                        element={
                          <AdminPortalGuard allowedRoles={["super_admin"]}>
                            <AdminHospitalApplicationsPage />
                          </AdminPortalGuard>
                        }
                      />

                      {/* Public QR scan & prescription */}
                      <Route path="/scan" element={<ScanPage />} />
                      <Route path="/rx/:token" element={<PublicPrescriptionPage />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </AppShell>
                </RoleProvider>
              </AuthProvider>
            </ToastProvider>
          </LanguageProvider>
        </AccessibilityProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
