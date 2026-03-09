# 🏥 Cloud-Based Medication Adherence Monitoring System
## Backend API Reference — v1.0.0
**Stack:** Node.js · Express · Firebase (Auth + Firestore + Storage + FCM)
**Languages:** English (`en`) · Nepali (`ne`) via `Accept-Language` header

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js v18+
- Firebase project with Firestore, Auth, Storage, and FCM enabled
- Anthropic API key (for patient chatbot)

### 2. Setup
```bash
git clone <repo>
cd medadhere-backend
npm install
cp .env.example .env        # fill in all values
```

### 3. Add Firebase Service Account
- Firebase Console → Project Settings → Service Accounts → Generate new private key
- Save as `config/serviceAccountKey.json`

### 4. Create Supervisor Account (run once)
```bash
SUPERVISOR_EMAIL=admin@hospital.com \
SUPERVISOR_PASSWORD=Admin@1234 \
HOSPITAL_NAME="Green Valley Hospital" \
npm run seed:supervisor
```

### 5. Start the Backend API Server
```bash
npm run dev      # development (nodemon), runs on port 5000
npm start        # production
```

### 6. Start the Supervisor Web Portal (Frontend)
The web portal for the Supervisor is built using Next.js and Tailwind CSS.
```bash
cd frontend
npm install
npm run dev
```
Then, open your browser and navigate to `http://localhost:3000` to view the Supervisor Dashboard.

---

## 🌐 Language Support
Send `Accept-Language` header with every request:
| Header Value | Language |
|---|---|
| `en` | English (default) |
| `ne` | Nepali (नेपाली) |

---

## 🔐 Authentication

### Login (Nurse / Patient only)
Supervisor logs in directly via Firebase Auth on the web portal.

```
POST /auth/login
Body: { id, password, role }
role: "nurse" | "patient"
```
**Response:**
```json
{
  "idToken": "...",
  "refreshToken": "...",
  "uid": "...",
  "role": "nurse",
  "preferredLang": "ne"
}
```
Use `idToken` as `Authorization: Bearer <idToken>` on all subsequent requests.

### Refresh Token
```
POST /auth/refresh
Body: { refreshToken }
```

---

## 👔 Supervisor Routes
> All routes require: `Authorization: Bearer <supervisorIdToken>`

### Nurse Management
| Method | Endpoint | Description |
|---|---|---|
| POST | `/supervisor/nurses` | Create nurse account |
| PATCH | `/supervisor/nurses/:uid` | Edit nurse details |

**Create Nurse Body:**
```json
{
  "fullName": "Sita Sharma",
  "nurseId": "N001",
  "email": "sita@hospital.com",
  "phone": "9841000001",
  "department": "Ward 3",
  "password": "Nurse@1234",
  "preferredLang": "ne"
}
```

### Patient Management
| Method | Endpoint | Description |
|---|---|---|
| POST | `/supervisor/patients` | Create patient account |
| PATCH | `/supervisor/patients/:uid` | Update patient info |
| PATCH | `/supervisor/patients/:uid/deactivate` | Discharge patient |

**Create Patient Body:**
```json
{
  "fullName": "Ram Bahadur Thapa",
  "patientId": "P001",
  "dob": "1980-05-15",
  "gender": "male",
  "phone": "9841000002",
  "emergencyContactName": "Gita Thapa",
  "emergencyContactPhone": "9841000003",
  "bloodGroup": "B+",
  "medicalHistory": "Hypertension since 2018",
  "diagnosedDiseases": ["Type 2 Diabetes", "Hypertension"],
  "password": "Patient@1234",
  "preferredLang": "ne"
}
```

### Assignments (Shift-Based)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/supervisor/assignments` | Assign nurse to patient on a shift |
| PATCH | `/supervisor/assignments/reassign` | Reassign nurse on a shift |

**Assign Body:**
```json
{ "nurseId": "<uid>", "patientId": "<uid>", "shift": "morning" }
```
`shift`: `"morning"` | `"evening"` | `"night"`

### Schedules
| Method | Endpoint | Description |
|---|---|---|
| POST | `/supervisor/schedules` | Create medication schedule |
| PATCH | `/supervisor/schedules/:id` | Update schedule |
| GET | `/supervisor/schedules` | View all active schedules |

**Create Schedule Body:**
```json
{
  "patientId": "<uid>",
  "doses": [
    {
      "doseId": "d001",
      "medicineName": "Metformin",
      "dosage": "500mg",
      "scheduledAt": "2025-03-10T08:00:00.000Z",
      "shift": "morning",
      "instructions": "Take after breakfast"
    }
  ]
}
```

### Overview & Reports
| Method | Endpoint | Description |
|---|---|---|
| GET | `/supervisor/overview` | All active nurse-patient assignments |
| GET | `/supervisor/patients/:uid/adherence` | Patient adherence report (+ PDF option) |
| POST | `/reports/upload` | Upload lab report / billing doc |
| GET | `/reports/:patientId` | View reports for a patient |

---

## 👩‍⚕️ Nurse Routes
> All routes require: `Authorization: Bearer <nurseIdToken>`

| Method | Endpoint | Description |
|---|---|---|
| PATCH | `/nurse/profile` | Update own profile / FCM token |
| GET | `/nurse/patients` | List assigned patients |
| GET | `/nurse/patients/:id` | View full patient info |
| GET | `/nurse/patients/:id/schedule?date=YYYY-MM-DD` | View patient schedule (filter by date) |
| GET | `/nurse/pending` | Today's pending doses across all patients |
| POST | `/nurse/doses/log` | Log a dose event |
| POST | `/nurse/patients/:id/notes` | Add clinical note |
| GET | `/nurse/patients/:id/notes` | View clinical notes |
| GET | `/nurse/notifications` | Notification history |

**Log Dose Body:**
```json
{
  "scheduleId": "<scheduleId>",
  "doseId": "d001",
  "patientId": "<uid>",
  "status": "taken",
  "note": "Patient took medicine without issues."
}
```
`status`: `"taken"` | `"delayed"` | `"missed"` | `"skipped"`

---

## 🧑‍🦽 Patient Routes
> All routes require: `Authorization: Bearer <patientIdToken>`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/patient/profile` | Full medical profile + assigned nurses |
| PATCH | `/patient/profile` | Update contact info / FCM token |
| GET | `/patient/medications` | Current active medicine schedule |
| GET | `/patient/adherence?from=YYYY-MM-DD&to=YYYY-MM-DD` | Adherence history |
| GET | `/patient/reports` | Lab reports & billing |
| GET | `/patient/notifications` | Notification history |
| PATCH | `/patient/notifications/:id/read` | Mark notification as read |
| POST | `/patient/chatbot` | Ask health assistant |

**Chatbot Body:**
```json
{
  "message": "What is hemoglobin?",
  "conversationHistory": []
}
```
**Chatbot Response:**
```json
{
  "reply": "Hemoglobin is a protein in red blood cells that carries oxygen...",
  "disclaimer": "This information is for general awareness only.",
  "updatedHistory": [...]
}
```
> Store `updatedHistory` in Flutter and send it back with the next message for multi-turn conversation.

---

## 🔔 Push Notification Types
| Type | Sent To | Trigger |
|---|---|---|
| `DOSE_REMINDER` | Nurse | X mins before scheduled dose |
| `OVERDUE_ALERT` | Nurse | Dose not logged after window |
| `NEW_ASSIGNMENT` | Nurse | Supervisor assigns patient |
| `REASSIGNMENT` | Old Nurse | Patient moved to another nurse |
| `NURSE_CHANGE` | Patient | Their nurse was changed |
| `DOSE_CONFIRMED` | Patient | Nurse logs their dose |

---

## 🗄️ Firestore Collections
| Collection | Purpose |
|---|---|
| `supervisors` | One supervisor per hospital |
| `nurses` | Nurse profiles |
| `patients` | Patient profiles + medical data |
| `assignments` | Nurse-patient shift assignments |
| `schedules` | Medication schedules with dose array |
| `doseLogs` | Each individual dose event log |
| `clinicalNotes` | Nurse's observations per patient |
| `reports` | Lab reports & billing metadata |
| `notifications` | Notification history per user |
| `overdueAlerts` | Auto-filed when dose is missed |

---

## ⚙️ Environment Variables
| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Server port (default 5000) |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | ✅ | Path to serviceAccountKey.json |
| `FIREBASE_WEB_API_KEY` | Recommended | For server-side password verification |
| `ANTHROPIC_API_KEY` | ✅ | Claude AI for patient chatbot |
| `DOSE_REMINDER_MINUTES_BEFORE` | No | Minutes before dose to notify (default 30) |
| `OVERDUE_ALERT_MINUTES_AFTER` | No | Minutes after due time to fire alert (default 15) |

