# MedAdhere — Firebase Schema & Setup Guide

This document describes **every Firestore collection**, its document fields, Firebase Auth setup, FCM configuration, and the `.env` values you need to fill in.

---

## 1. Firebase Project Setup

### Step 1: Create a Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **Add project** → Name it `medadhere` (or your preferred name)
3. Enable Google Analytics (optional)

### Step 2: Enable Authentication
1. Go to **Build → Authentication → Sign-in method**
2. Enable **Email/Password** provider

### Step 3: Create Firestore Database
1. Go to **Build → Firestore Database** → Click **Create database**
2. Choose **Start in test mode** (for development; tighten rules before production)
3. Select your preferred region

### Step 4: Enable Cloud Messaging (FCM)
1. Go to **Project Settings → Cloud Messaging**
2. Note the **Server key** (for legacy HTTP API) or use Firebase Admin SDK (already set up)

### Step 5: Download Service Account Key
1. Go to **Project Settings → Service accounts**
2. Click **Generate new private key** → Download the JSON file
3. Save it as `config/serviceAccountKey.json` in the backend

### Step 6: Get Web API Key
1. Go to **Project Settings → General**
2. Copy the **Web API Key** (needed for password verification via REST)

---

## 2. Environment Variables (`.env`)

```env
PORT=5000
NODE_ENV=development

# Path to your downloaded Firebase service account JSON
FIREBASE_SERVICE_ACCOUNT_PATH=./config/serviceAccountKey.json

# Web API Key from Firebase Console → Project Settings → General
FIREBASE_WEB_API_KEY=AIzaSy...your_key_here

# Anthropic Claude API key (for chatbot)
ANTHROPIC_API_KEY=sk-ant-...your_key_here

# JWT Secret (for additional custom token signing if needed)
JWT_SECRET=replace_with_a_long_random_secret_string

# App Config
DEFAULT_LANGUAGE=en
DOSE_REMINDER_MINUTES_BEFORE=30
OVERDUE_ALERT_MINUTES_AFTER=15
```

---

## 3. Firestore Collections Schema

### `supervisors`
| Field | Type | Description |
|-------|------|-------------|
| `fullName` | string | Supervisor's full name |
| `email` | string | Login email |
| `hospitalName` | string | Hospital they belong to |
| `role` | string | Always `"supervisor"` |
| `createdAt` | string (ISO) | Account creation timestamp |

> Document ID = Firebase Auth UID

---

### `doctors`
| Field | Type | Description |
|-------|------|-------------|
| `fullName` | string | Doctor's full name |
| `email` | string | Login email |
| `specialty` | string | e.g. "Hemato", "Cardio" |
| `role` | string | Always `"doctor"` |
| `createdAt` | string (ISO) | Account creation timestamp |

> Document ID = Firebase Auth UID

---

### `nurses`
| Field | Type | Description |
|-------|------|-------------|
| `nurseId` | string | **Unique** hospital-assigned ID (e.g. `N001`) |
| `fullName` | string | Nurse's full name |
| `email` | string | Email (or auto-generated `nurseId@medadhere.internal`) |
| `phone` | string | Contact number |
| `department` | string | Ward/department name |
| `active` | boolean | `true` if currently employed |
| `preferredLang` | string | `"en"` or `"ne"` |
| `fcmToken` | string \| null | FCM device token for push notifications |
| `createdAt` | string (ISO) | Account creation timestamp |
| `updatedAt` | string (ISO) | Last update timestamp |

> Document ID = Firebase Auth UID. Login uses `nurseId` + password.

---

### `patients`
| Field | Type | Description |
|-------|------|-------------|
| `patientId` | string | **Unique** hospital-assigned ID (e.g. `P001`) |
| `fullName` | string | Patient's full name |
| `dob` | string | Date of birth (`YYYY-MM-DD`) |
| `gender` | string | `"male"` / `"female"` / `"other"` |
| `email` | string | Email (or auto-generated) |
| `phone` | string | Contact number |
| `emergencyContactName` | string | Emergency contact name |
| `emergencyContactPhone` | string | Emergency contact number |
| `bloodGroup` | string | e.g. `"O+"`, `"A-"` |
| `medicalHistory` | string | Free-text medical history |
| `diagnosedDiseases` | array[string] | List of diagnoses |
| `insuranceProvider` | string | Insurance company name |
| `insurancePolicyNo` | string | Policy number |
| `active` | boolean | `true` if admitted, `false` if discharged |
| `preferredLang` | string | `"en"` or `"ne"` |
| `fcmToken` | string \| null | FCM device token |
| `createdAt` | string (ISO) | Admission timestamp |
| `updatedAt` | string (ISO) | Last update timestamp |

> Document ID = Firebase Auth UID. Login uses `patientId` + password.

---

### `assignments`
| Field | Type | Description |
|-------|------|-------------|
| `nurseId` | string | UID of the assigned nurse |
| `patientId` | string | UID of the patient |
| `shift` | string | `"morning"` / `"evening"` / `"night"` |
| `active` | boolean | `true` if currently active |
| `assignedAt` | string (ISO) | Assignment timestamp |

> Auto-generated document ID. Queried by `nurseId` + `active`.

---

### `schedules` (Cardex Front)
| Field | Type | Description |
|-------|------|-------------|
| `patientId` | string | UID of the patient |
| `patientName` | string | Denormalized patient name for display |
| `diagnosis` | string | Condition (e.g., "Thrombocytopenia (ITP)") |
| `diet` | string | Dietary instructions (e.g., "DAT") |
| `specialAdvice` | string | Free text advice |
| `doses` | array[Dose] | Array of dose objects (see below) |
| `active` | boolean | `true` if schedule is current |
| `createdBy` | string | UID of the expected doctor/supervisor |
| `createdAt` | string (ISO) | Creation timestamp |

**Dose object (inside `doses` array):**
| Field | Type | Description |
|-------|------|-------------|
| `doseId` | string | Unique ID (`uuid`) |
| `medicineName` | string | Name of the medication (`Drug`) |
| `dosage` | string | e.g. `"500mg"`, `"1500mcg"` (`Each Dose`) |
| `route` | string | e.g. `"PO"`, `"IV"` (`Route`) |
| `instructions`| string | e.g. `"OD"`, `"BD"`, `"SOS"` (`Directions`) |
| `frequency` | string | e.g. `"twice_daily"`, `"once_daily"` |
| `scheduledAt` | string (ISO) | Exact date+time the dose is due |
| `startDate` | string (ISO)\|null| e.g. `"2023-11-23"` |
| `discontinueDate`|string (ISO)\|null| e.g. `"2023-11-26"` |
| `status` | string | `"pending"` / `"taken"` / `"delayed"` / `"missed"` / `"skipped"` |
| `loggedAt` | string (ISO) \| null | When the nurse logged this dose |
| `loggedBy` | string \| null | UID of the nurse who logged it |

---

### `doseLogs` (Cardex Back)
| Field | Type | Description |
|-------|------|-------------|
| `patientId` | string | UID of the patient |
| `nurseId` | string | UID of the nurse who logged |
| `scheduleId` | string | Reference to the schedule doc |
| `doseId` | string | Reference to the specific dose |
| `medicineName` | string | Medicine name |
| `dosage` | string | Dosage administered |
| `scheduledAt` | string (ISO) | Original scheduled time |
| `temperature` | string \| null | Patient temperature reading at dose time |
| `bloodPressure`| string \| null | Patient BP reading at dose time |
| `heartRate` | string \| null | Patient Heart Rate at dose time |
| `status` | string | `"taken"` / `"delayed"` / `"missed"` / `"skipped"` |
| `note` | string \| null | Optional nurse note |
| `loggedAt` | string (ISO) | Actual log timestamp |

> Auto-generated ID. Used for adherence history and reports.

---

### `clinicalNotes`
| Field | Type | Description |
|-------|------|-------------|
| `patientId` | string | UID of the patient |
| `nurseId` | string | UID of the authoring nurse |
| `note` | string | Free-text clinical observation |
| `doseLogId` | string \| null | Optional link to a dose log |
| `createdAt` | string (ISO) | Note timestamp |

---

### `reports`
| Field | Type | Description |
|-------|------|-------------|
| `patientId` | string | UID of the patient |
| `title` | string | Report title |
| `category` | string | `"lab_report"` / `"imaging"` / `"billing"` / `"prescription"` |
| `fileUrl` | string | Firebase Storage download URL |
| `uploadedBy` | string | UID of the uploader (supervisor) |
| `uploadedAt` | string (ISO) | Upload timestamp |

---

### `notifications`
| Field | Type | Description |
|-------|------|-------------|
| `targetUserId` | string | UID of the recipient (nurse or patient) |
| `type` | string | `"assignment"` / `"dose_reminder"` / `"overdue"` / `"report_uploaded"` / `"schedule_updated"` |
| `title` | string | Notification title |
| `body` | string | Notification body text |
| `read` | boolean | `false` initially |
| `createdAt` | string (ISO) | Notification timestamp |

---

### `overdueAlerts`
| Field | Type | Description |
|-------|------|-------------|
| `patientId` | string | UID of the patient |
| `scheduleId` | string | Reference to the schedule doc |
| `doseId` | string | Reference to the specific dose |
| `medicineName` | string | Medicine name |
| `scheduledAt` | string (ISO) | When it was originally due |
| `alertedAt` | string (ISO) | When the overdue alert fired |
| `resolved` | boolean | Set to `true` when nurse logs the dose |

---

## 4. Firestore Security Rules (Production)

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Supervisors: only authenticated supervisors
    match /supervisors/{uid} {
      allow read, write: if request.auth != null && request.auth.token.role == 'supervisor';
    }

    // Nurses: supervisors can create/edit, nurses read own
    match /nurses/{uid} {
      allow read: if request.auth != null && (request.auth.uid == uid || request.auth.token.role == 'supervisor');
      allow write: if request.auth != null && request.auth.token.role == 'supervisor';
    }

    // Patients: supervisors can create/edit, patients read own
    match /patients/{uid} {
      allow read: if request.auth != null && (request.auth.uid == uid || request.auth.token.role == 'supervisor');
      allow write: if request.auth != null && request.auth.token.role == 'supervisor';
      allow update: if request.auth != null && request.auth.uid == uid;
    }

    // Assignments, Schedules, DoseLogs, etc: authenticated users
    match /{collection}/{docId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

---

## 5. Required Firestore Indexes

Create these in **Firebase Console → Firestore → Indexes**:

| Collection | Fields | Order |
|---|---|---|
| `assignments` | `nurseId` (Asc), `active` (Asc) | — |
| `assignments` | `patientId` (Asc), `active` (Asc) | — |
| `assignments` | `patientId` (Asc), `shift` (Asc), `active` (Asc) | — |
| `schedules` | `patientId` (Asc), `active` (Asc) | — |
| `doseLogs` | `patientId` (Asc), `loggedAt` (Desc) | — |
| `notifications` | `targetUserId` (Asc), `createdAt` (Desc) | — |
| `reports` | `patientId` (Asc), `uploadedAt` (Desc) | — |

> **Tip:** Firebase will also auto-suggest indexes when queries fail. You can click the link in the error to create them automatically.

---

## 6. Authentication Logic (Hybrid Strategy)

The system uses a **Hybrid Authentication** model to balance ease of management with backend customization.

### Role: Supervisor
- **Provider**: Firebase Authentication (Email/Password).
- **Control**: Managed via Firebase Console.
- **Verification**: Backend uses `firebase-admin` to verify the ID Token.

### Roles: Nurse & Patient
- **Provider**: **Custom JWT (Internal)**.
- **Credentials**: Stored in Firestore (`passwordHash`).
- **Flow**:
    1. Client calls `POST /auth/login` with ID and password.
    2. Backend verifies `bcrypt` hash in Firestore.
    3. Backend issues an **Access Token** (short-lived) and a **Refresh Token** (long-lived).
    4. Client stores both and uses Access Token for API calls.
    5. When Access Token expires (401), client calls `POST /auth/refresh` to get a new one.

### New Firestore Fields
| Collection | Field | Type | Description |
|------------|-------|------|-------------|
| `nurses` / `patients` | `passwordHash` | string | Bcrypt hashed password |
| `nurses` / `patients` | `refreshToken` | string | Current valid refresh token |

---

## 7. Authentication Flow Diagram

```
[Supervisor] -> (Firebase Auth) -> [ID Token] -> [Backend (firebase-admin)]
[Nurse/Patient] -> (ID+Pass) -> [Backend (bcrypt)] -> [JWT Access + Refresh]
```

---

## Quick Start Checklist

- [ ] Create Firebase project
- [ ] Enable Email/Password auth
- [ ] Create Firestore database (test mode)
- [ ] Download `serviceAccountKey.json` → save to `config/`
- [ ] Copy `.env.example` → `.env` and fill in all values
- [ ] Run `npm run dev` to start the backend
- [ ] Test with `GET http://localhost:5000/health`
