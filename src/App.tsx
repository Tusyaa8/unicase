import { BrowserRouter, Route, Routes } from "react-router-dom";
import { MotionConfig } from "motion/react";
import { AccessibilityProvider } from "./context/AccessibilityContext";
import { LanguageProvider } from "./i18n/LanguageContext";
import { AuthProvider } from "./context/AuthContext";
import { RoleProvider } from "./context/RoleContext";
import { ToastProvider } from "./components/ui/toast";
import { AppShell } from "./components/layout/AppShell";
import { LandingPage } from "./pages/LandingPage";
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
import { StaffApplyPage } from "./pages/StaffApplyPage";
import { ScanPage } from "./pages/ScanPage";
import { PublicPrescriptionPage } from "./pages/PublicPrescriptionPage";
import { PatientAuditPage } from "./pages/PatientAuditPage";
import { PatientNotificationsPage } from "./pages/PatientNotificationsPage";
import { NotFoundPage } from "./pages/PlaceholderPages";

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
                      <Route path="/" element={<LandingPage />} />
                      <Route path="/register" element={<RegisterPage />} />
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/app" element={<PatientAppPage />} />
                      <Route path="/app/share" element={<PatientAppPage />} />
                      <Route path="/app/audit" element={<PatientAuditPage />} />
                      <Route
                        path="/app/notifications"
                        element={<PatientNotificationsPage />}
                      />
                      <Route path="/app/upload" element={<UploadReportPage />} />
                      <Route path="/app/records" element={<RecordsPage />} />
                      <Route
                        path="/app/family-history"
                        element={<FamilyHistoryPage />}
                      />
                      <Route path="/app/vitals" element={<VitalsPage />} />
                      <Route path="/doctor" element={<DoctorPage />} />
                      <Route
                        path="/doctor/transfers"
                        element={<DoctorTransfersPage />}
                      />
                      <Route
                        path="/doctor/patient/:id"
                        element={<DoctorPatientPage />}
                      />
                      <Route
                        path="/doctor/apply"
                        element={<StaffApplyPage mode="doctor" />}
                      />
                      <Route path="/nurse" element={<NursePage />} />
                      <Route
                        path="/nurse/patient/:id"
                        element={<NursePatientPage />}
                      />
                      <Route
                        path="/nurse/apply"
                        element={<StaffApplyPage mode="nurse" />}
                      />
                      <Route path="/admin" element={<AdminPage />} />
                      <Route path="/admin/doctors" element={<AdminDoctorsPage />} />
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
