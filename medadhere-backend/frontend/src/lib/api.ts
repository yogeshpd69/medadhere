const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
  const token = typeof window !== "undefined" ? localStorage.getItem("idToken") : null;
  
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { "Authorization": `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }

  return data;
};

export const authApi = {
  login: (credentials: any) => apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  }),
};

export const supervisorApi = {
  getProfile: () => apiFetch("/supervisor/profile"),
  getNurses: () => apiFetch("/supervisor/nurses"),
  getPatients: () => apiFetch("/supervisor/patients"),
  getOverview: () => apiFetch("/supervisor/overview"),
  getSchedules: () => apiFetch("/supervisor/schedules"),
  
  addNurse: (nurse: any) => apiFetch("/supervisor/nurses", {
    method: "POST",
    body: JSON.stringify(nurse),
  }),
  updateNurse: (uid: string, data: any) => apiFetch(`/supervisor/nurses/${uid}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  }),
  deleteNurse: (uid: string) => apiFetch(`/supervisor/nurses/${uid}`, { method: "DELETE" }), 

  getDoctors: () => apiFetch("/supervisor/doctors"),
  addDoctor: (doctor: any) => apiFetch("/supervisor/doctors", {
    method: "POST",
    body: JSON.stringify(doctor),
  }),
  updateDoctor: (uid: string, data: any) => apiFetch(`/supervisor/doctors/${uid}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  }),

  deleteDoctor: (uid: string) => apiFetch(`/supervisor/doctors/${uid}`, { method: "DELETE" }), 

  addPatient: (patient: any) => apiFetch("/supervisor/patients", {
    method: "POST",
    body: JSON.stringify(patient),
  }),
  deletePatient: (uid: string) => apiFetch(`/supervisor/patients/${uid}`, { method: "DELETE" }),
  deactivatePatient: (uid: string) => apiFetch(`/supervisor/patients/${uid}/deactivate`, { method: "PATCH" }),
  updatePatient: (uid: string, data: any) => apiFetch(`/supervisor/patients/${uid}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  }),
  getPatientAdherence: (uid: string) => apiFetch(`/supervisor/patients/${uid}/adherence`),
  
  assignNurse: (data: any) => apiFetch("/supervisor/assignments", {
    method: "POST",
    body: JSON.stringify(data),
  }),
  reassignNurse: (data: any) => apiFetch("/supervisor/assignments/reassign", {
    method: "PATCH",
    body: JSON.stringify(data),
  }),
};

export const doctorApi = {
  getPatients: () => apiFetch("/doctor/patients"),
  getPatientCardex: (patientId: string) => apiFetch(`/doctor/schedules/${patientId}`),
  createCardex: (data: any) => apiFetch("/doctor/schedules", {
    method: "POST",
    body: JSON.stringify(data),
  }),
};

export const nurseApi = {
  getProfile: () => apiFetch("/nurse/profile"),
  getMyPatients: () => apiFetch("/nurse/patients"),
  getPatientSchedule: (patientId: string, date?: string) => 
    apiFetch(`/nurse/patients/${patientId}/schedule${date ? `?date=${date}` : ''}`),
  getTodayPending: () => apiFetch("/nurse/pending"),
  logDose: (data: any) => apiFetch("/nurse/doses/log", {
    method: "POST",
    body: JSON.stringify(data),
  }),
  addClinicalNote: (patientId: string, note: string) => apiFetch(`/nurse/patients/${patientId}/notes`, {
    method: "POST",
    body: JSON.stringify({ note }),
  }),
  getClinicalNotes: (patientId: string) => apiFetch(`/nurse/patients/${patientId}/notes`),
};

