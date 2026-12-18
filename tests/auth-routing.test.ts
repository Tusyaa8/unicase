import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

describe("UniCase auth loading gate and role-based portal routing", () => {
  const authContext = fs.readFileSync(
    path.resolve("src/context/AuthContext.tsx"),
    "utf8"
  );
  const roleContext = fs.readFileSync(
    path.resolve("src/context/RoleContext.tsx"),
    "utf8"
  );
  const routeGuards = fs.readFileSync(
    path.resolve("src/components/security/RouteGuards.tsx"),
    "utf8"
  );
  const appTsx = fs.readFileSync(path.resolve("src/App.tsx"), "utf8");
  const loginPage = fs.readFileSync(
    path.resolve("src/pages/LoginPage.tsx"),
    "utf8"
  );
  const entryPages = fs.readFileSync(
    path.resolve("src/pages/EntryPages.tsx"),
    "utf8"
  );
  const translations = fs.readFileSync(
    path.resolve("src/i18n/translations.ts"),
    "utf8"
  );

  it("tracks session loading, profileLoading, and profileError and clears stale state", () => {
    assert.match(authContext, /profileLoading/);
    assert.match(authContext, /profileError/);
    assert.match(authContext, /clearAuthState/);
    assert.match(authContext, /requestIdRef/);
    assert.match(authContext, /profile_not_found/);
    assert.match(
      authContext,
      /\(event === "TOKEN_REFRESHED" \|\| event === "SIGNED_IN"\)/
    );
  });

  it("never defaults to role = 'patient' in RoleContext or EntryPages", () => {
    assert.doesNotMatch(roleContext, /\?\?\s*"patient"/);
    assert.doesNotMatch(entryPages, /\?\?\s*"patient"/);
    assert.match(roleContext, /if \(profileLoading \|\| profileError \|\| !profile\?\.role\) \{\s*setRole\(null\);/);
    assert.match(roleContext, /case "hospital_admin":\s*case "super_admin":\s*return "\/admin";/);
  });

  it("keeps /login role-neutral and never falls back to /app", () => {
    assert.doesNotMatch(loginPage, /default:\s*return\s*"\/app"/);
    assert.match(loginPage, /case "hospital_admin":\s*case "super_admin":\s*return "\/admin";/);
    assert.match(loginPage, /patientRows && patientRows\.length > 0 \? "\/app" : "\/register"/);
    assert.match(loginPage, /t\.login\.errors\.profileLoadFailed/);
    assert.match(
      translations,
      /subtitle: "Sign in with your email and password to open your UniCase workspace\."/
    );
    assert.match(translations, /createCardLink: "Create an account"/);
  });

  it("guards /app*, /register, /doctor*, /nurse*, /hospital*, and /admin* in App.tsx", () => {
    assert.match(appTsx, /<PatientPortalGuard>[\s\S]*?<PatientAppPage \/>/);
    assert.match(appTsx, /<GuestOrPatientGuard>[\s\S]*?<RegisterPage \/>/);
    assert.match(appTsx, /<DoctorPortalGuard>[\s\S]*?<DoctorPage \/>/);
    assert.match(appTsx, /<NursePortalGuard>[\s\S]*?<NursePage \/>/);
    assert.match(
      appTsx,
      /<AdminPortalGuard[\s\S]*?allowedRoles=\{\["hospital_admin", "super_admin"\]\}[\s\S]*?<AdminPage \/>/
    );
    assert.match(
      appTsx,
      /<AdminPortalGuard allowedRoles=\{\["hospital_admin"\]\}>[\s\S]*?<HospitalDashboardPage \/>/
    );
    assert.match(
      appTsx,
      /<AdminPortalGuard allowedRoles=\{\["super_admin"\]\}>[\s\S]*?<AdminDoctorsPage \/>/
    );
  });

  it("checks doctors.status and enforces MfaGate inside DoctorPortalGuard, NursePortalGuard, and AdminPortalGuard", () => {
    assert.match(routeGuards, /doctorRow\.status === "pending"/);
    assert.match(routeGuards, /doctorRow\.status === "suspended"/);
    assert.match(routeGuards, /doctorRow\.status === "rejected"/);
    assert.match(routeGuards, /const userId = user\?\.id \?\? null;/);
    const mfaGateMatches = routeGuards.match(/<MfaGate>\{children\}<\/MfaGate>/g) ?? [];
    assert.equal(mfaGateMatches.length, 3);
  });

  it("audits public entry CTAs, /loinig typo absence, ?role= helper copy, and signed-in LandingPage routing", () => {
    const landingPage = fs.readFileSync(
      path.resolve("src/pages/LandingPage.tsx"),
      "utf8"
    );

    assert.doesNotMatch(entryPages, /loinig/i);
    assert.doesNotMatch(landingPage, /loinig/i);
    assert.doesNotMatch(loginPage, /loinig/i);

    assert.match(entryPages, /primaryTo="\/register"[\s\S]*?secondaryTo="\/login\?role=patient"/);
    assert.match(entryPages, /primaryTo="\/login\?role=doctor"[\s\S]*?secondaryTo="\/doctor\/apply"/);
    assert.match(entryPages, /primaryTo="\/login\?role=nurse"[\s\S]*?secondaryTo="\/nurse\/apply"/);
    assert.match(entryPages, /primaryTo="\/login\?role=hospital"[\s\S]*?secondaryTo="\/hospital\/register"/);

    // ?role= must never appear inside resolveDestination
    const resolveMatch = loginPage.match(/const resolveDestination = useCallback\(([\s\S]*?),\s*\[\]\s*\);/);
    assert.ok(resolveMatch, "resolveDestination helper should exist in LoginPage");
    assert.doesNotMatch(resolveMatch[1], /roleHint|searchParams|\?role=/);

    // Signed-in LandingPage routes to role workspace, not /register
    assert.match(landingPage, /getHomePathForRole\(profile\?\.role\)/);
    assert.match(landingPage, /signedInHomePath \?\? \(user \? "\/login" : "\/for-doctors"\)/);
    assert.match(landingPage, /signedInHomePath \?\? \(user \? "\/login" : "\/for-patients"\)/);
  });

  it("keeps signed-out auth gates role-specific across /doctor/apply, /nurse/apply, /hospital/register, and portal guards", () => {
    const staffApply = fs.readFileSync(
      path.resolve("src/pages/StaffApplyPage.tsx"),
      "utf8"
    );
    const hospitalRegister = fs.readFileSync(
      path.resolve("src/pages/HospitalRegisterPage.tsx"),
      "utf8"
    );

    for (const src of [staffApply, hospitalRegister, routeGuards]) {
      assert.doesNotMatch(src, /signInToContinueTitle|signInToContinueBody/);
      assert.doesNotMatch(src, /t\.nav\.register/);
    }

    assert.match(staffApply, /t\.authGates\.doctorApply/);
    assert.match(staffApply, /t\.authGates\.nurseApply/);
    assert.match(staffApply, /\/login\?role=doctor/);
    assert.match(staffApply, /\/login\?role=nurse/);
    assert.match(hospitalRegister, /t\.authGates\.hospitalRegister/);
    assert.match(hospitalRegister, /\/login\?role=hospital/);

    assert.match(routeGuards, /\/login\?role=doctor/);
    assert.match(routeGuards, /\/login\?role=nurse/);
    assert.match(routeGuards, /\/login\?role=hospital/);

    assert.match(translations, /title: "Doctor Account Application"/);
    assert.match(translations, /title: "Nurse Account Application"/);
    assert.match(translations, /title: "Hospital Registration"/);
    assert.match(translations, /title: "மருத்துவர் கணக்கு விண்ணப்பம்"/);
    assert.match(translations, /title: "செவிலியர் கணக்கு விண்ணப்பம்"/);
    assert.match(translations, /title: "மருத்துவமனைப் பதிவு"/);
  });
});
