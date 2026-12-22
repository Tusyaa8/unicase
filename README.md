# UniCase 🩺

**All your health records, in one safe place.**

UniCase is a patient case tracking portal we built as a Design Thinking project. Every patient gets one Health Card (a QR code and a number), and their records live in one organised place instead of in a pile of paper folders. The patient decides who can see them. The doctor makes every medical decision. UniCase just keeps things tidy and easy to find.

🌐 **Live demo:** https://unicase.tusyaa.qzz.io

> ⚠️ **Demo only.** Please don't enter real patient information. The hospitals listed are for testing, and every doctor's name is invented.

---

## Why we made this

We started by listening. We surveyed 40 patients and 20 family members who go with them to the hospital, and we interviewed a doctor and two nurses. The same problems kept coming up:

- 85% of patients struggle to find an old report when they need it.
- 1 in 5 patients has been handed the wrong medicine because a prescription was confusing or unreadable.
- Doctors often decide with half the picture: no family history, no old scans, no idea what was prescribed last time.
- Nurses spend a lot of time (sometimes up to an hour for one patient) asking the same questions again and again.

So we asked: *what if each person had one record that follows them, and they were the one holding the key?*

---

## Who it's for

| If you are… | UniCase lets you… |
|---|---|
| **A patient** | Get a Health Card, upload reports and X-rays, keep family history, and choose which doctor sees what. |
| **A family member / attender** | Help look after a parent, grandparent or child, with the patient's permission. |
| **A doctor** | See a patient's full history in seconds, but only after the patient says yes. |
| **A nurse** | Do quick guided intake and record vitals, so nobody repeats the same questions. |
| **A hospital** | List its doctors and nurses, and approve who really works there. |

---

## What it can do

**For everyone**
- Big text, simple wording, and clear menus. We designed it with older people in mind.
- English and Tamil.
- Works on phones, tablets and laptops.

**Health Card and registration**
- A unique Health Card number with a QR code, the same across all hospitals.
- Register as an adult, or register a baby or child as a parent or guardian.
- Pick your usual hospital and doctor, or skip it for now.

**Records**
- Upload reports, prescriptions, X-rays and scans (photos, PDFs, DICOM, documents and more, up to 50 MB).
- Family history, allergies, long-term conditions, medicines, surgeries, vaccines and vitals.
- A "Read this for me" helper that you check and correct before it's saved.

**Sharing and privacy**
- A doctor has to ask. You say "Yes, allow" or "No, don't allow".
- You choose what they can see, and for how long: 1 day, 7 days, 30 days, or until you stop it.
- One tap on **Stop sharing** takes effect immediately.
- A "Who looked at my records" page shows every view in plain sentences.
- Transfers: when you move hospitals, the new hospital requests your records and you approve.
- An optional "emergency delegate", a family member who can say yes for you if you can't.

**For doctors and nurses**
- A Quick Summary you can read in under 15 seconds: allergies, long-term conditions, current medicines, blood group and family-history flags.
- A timeline of visits, files, vitals and prescriptions, with notes that keep their version history.
- Prescriptions with a barcode and a QR code. Anyone with the barcode can open a clean, readable copy (no login needed). It shows only the medicines, the doctor and the patient's first name and age.
- Gentle warnings about allergies and medicine clashes. They only warn, and the doctor always decides.

**For hospitals**
- Doctors request to join a hospital, and the hospital approves or declines.
- Hospitals manage their own list of doctors and nurses.

---

## How we keep it private

- **You own your record.** Doctors and nurses see nothing until you approve them.
- **Searching a Health Card number shows no name and no data.** It only sends the patient a request.
- **Doctors and nurses must be approved first**, and they must use two-step login (an authenticator app).
- **Sessions end on their own** after a period of inactivity.
- **Files are private.** They open only through short-lived links.
- **Every view is logged**, and the log can't be edited or deleted.
- **There is no AI diagnosis.** UniCase organises information. Clinicians make the decisions.

---

## Try it out

1. Open the live demo and choose **Patient**, then **Get my Health Card**.
2. Fill in the short steps (you can skip the optional ones).
3. Add a report, then open **Share** to see how permission works.
4. To see the doctor side, use **Doctor**, then **Apply to join**. A super admin approves doctors before they can use the portal.

> Demo hospitals are in Coimbatore. The doctors listed are made up for testing.

---

## Run it on your own computer

You'll need Node.js 20 or newer and Git.

```bash
git clone <your-repo-url>
cd unicase
npm install
```

Create a file called `.env.local` in the project folder:

```
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

> Use only the **anon** key here. Never put a service-role key in the app or commit it to GitHub.

Then start it:

```bash
npm run dev
```

and open http://localhost:5173.

**The database:** UniCase uses a Supabase project (Postgres, login and file storage). Run the SQL files in `supabase/migrations/` in number order, using the Supabase SQL Editor. In the Supabase dashboard, also:
- turn on the **Email** sign-in provider (switch "Confirm email" off only while testing),
- enable **TOTP** multi-factor,
- add `http://localhost:5173` and your live site address under **URL Configuration**,
- set the storage file limit to 50 MB.

**Making your first admin:** sign up in the app, then run this once in the SQL Editor:

```sql
update public.profiles set role = 'super_admin'
where id = (select id from auth.users where email = 'YOUR@EMAIL');
```

---

## What's built with what

React · TypeScript · Vite · Tailwind CSS · shadcn/ui · React Router · TanStack Query · Supabase (Postgres, Auth, Storage) · i18next · Tesseract.js (reading reports) · html5-qrcode (scanning) · jsbarcode and qrcode.react (barcodes and QR codes)

---

## How we got here

We followed the Design Thinking steps:

1. **Empathize:** surveys and interviews with patients, family members, doctors and nurses.
2. **Define:** pain points and a point of view for each user.
3. **Ideate:** brainstorming and SCAMPER.
4. **Prototype:** this website.
5. **Test:** still to come with real users.

---

## What it doesn't do (yet)

- It's a student project and a demo. It is **not** a certified medical system and shouldn't hold real patient data until it has had a proper security and legal review (for example, India's DPDP Act, 2023).
- Notifications are inside the app only. There's no email or SMS sending yet.
- The report-reading helper can make mistakes, so a person always checks it.
- Medicine-clash warnings use a small set of demo rules and are not clinical advice.

---

Thank you to the patients, family members, doctor and nurses who took the time to talk to us. This is for you.

---

*Made with care in Coimbatore, Tamil Nadu.* 💚