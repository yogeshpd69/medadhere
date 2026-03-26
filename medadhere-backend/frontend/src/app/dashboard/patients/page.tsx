"use client";

import { useEffect, useState } from "react";
import { supervisorApi } from "@/lib/api";
import { useRouter } from "next/navigation";

export default function PatientsPage() {
    const [patients, setPatients] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedPatient, setSelectedPatient] = useState<any>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [adherenceMap, setAdherenceMap] = useState<Record<string, number>>({});
    const router = useRouter();
    const [formData, setFormData] = useState({
        fullName: "",
        patientId: "",
        dob: "",
        gender: "Male",
        phone: "",
        bloodGroup: "B+",
        diagnosedDiseases: [] as string[],
        medicalHistory: "",
        emergencyContactName: "",
        emergencyContactPhone: "",
        email: "",
        password: "",
    });

    useEffect(() => {
        fetchPatients();
    }, []);

    const fetchPatients = async () => {
        try {
            const data = await supervisorApi.getPatients();
            // Default to showing only active patients
            setPatients(data.patients || []);
        } catch (err) {
            console.error("Failed to fetch patients", err);
        } finally {
            setLoading(false);
        }
    };

    // Fetch adherence for each loaded patient
    useEffect(() => {
        if (patients.length === 0) return;
        patients.forEach(async (p) => {
            try {
                const data = await supervisorApi.getPatientAdherence(p.uid);
                setAdherenceMap(prev => ({ ...prev, [p.uid]: parseFloat(data.adherenceRate) || 0 }));
            } catch { /* skip if no data */ }
        });
    }, [patients]);

    const handleAddPatient = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await supervisorApi.addPatient(formData);
            setShowModal(false);
            fetchPatients();
            setFormData({
                fullName: "",
                patientId: "",
                dob: "",
                gender: "Male",
                phone: "",
                bloodGroup: "B+",
                diagnosedDiseases: [],
                medicalHistory: "",
                emergencyContactName: "",
                emergencyContactPhone: "",
                email: "",
                password: "",
            });
        } catch (err) {
            alert("Failed to admit patient");
        }
    };

    // Filtered patients for display
    const activePatients = patients.filter(p => {
        if (!p.active) return false;
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return (p.fullName || "").toLowerCase().includes(q) ||
               (p.patientId || "").toLowerCase().includes(q);
    });

    return (
        <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Patient Registry</h1>
                    <p className="text-muted-foreground mt-1">Manage patients, assignments, and adherence reports.</p>
                </div>
                <button 
                    onClick={() => setShowModal(true)}
                    className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 bg-foreground text-background shadow-sm hover:opacity-90">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    Admit Patient
                </button>
            </div>

            <div className="bg-slate-50/50 p-4 border border-border rounded-xl">
                <div className="relative w-full sm:max-w-md">
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search patients by name or ID..."
                        className="flex h-10 w-full rounded-md border border-input bg-background/50 pl-10 pr-3 py-2 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {loading ? (
                    <div className="col-span-full py-12 text-center text-muted-foreground italic">Loading patients...</div>
                ) : activePatients.length === 0 ? (
                    <div className="col-span-full py-12 text-center text-muted-foreground italic">No active patients registered yet.</div>
                ) : (
                    activePatients.map((p) => (
                        <PatientCard 
                            key={p.uid} 
                            uid={p.uid}
                            name={p.fullName} 
                            id={p.patientId} 
                            age={new Date().getFullYear() - new Date(p.dob).getFullYear() || 0} 
                            blood={p.bloodGroup} 
                            condition={p.diagnosedDiseases?.join(", ") || "No records"} 
                            status={p.active ? "Stable" : "Discharged"} 
                            adherence={adherenceMap[p.uid] ?? 0}
                             onSchedule={() => router.push("/dashboard/schedules")}
                            onReports={() => router.push("/dashboard/reports")}
                            onEdit={() => { setSelectedPatient(p); setShowEditModal(true); }}
                            onDeactivate={async () => {
                                if (confirm("Deactivate (Discharge) this patient? They will stay in history.")) {
                                    await supervisorApi.deactivatePatient(p.uid);
                                    fetchPatients();
                                }
                            }}
                            onDelete={async () => {
                                if (confirm("PERMANENTLY DELETE this patient record? This cannot be undone.")) {
                                    await supervisorApi.deletePatient(p.uid);
                                    fetchPatients();
                                }
                            }}
                        />
                    ))
                )}
            </div>

            <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Admit New Patient">
                <AddPatientForm 
                    formData={formData} 
                    setFormData={setFormData} 
                    onSubmit={handleAddPatient} 
                    onCancel={() => setShowModal(false)} 
                />
            </Modal>

            <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Edit Patient Details">
                {selectedPatient && (
                    <EditPatientForm 
                        patient={selectedPatient} 
                        onClose={() => setShowEditModal(false)} 
                        onRefresh={fetchPatients} 
                    />
                )}
            </Modal>
        </div>
    );
}

function EditPatientForm({ patient, onClose, onRefresh }: any) {
    const [formData, setFormData] = useState({
        fullName: patient.fullName || "",
        patientId: patient.patientId || "",
        dob: patient.dob || "",
        gender: patient.gender || "Male",
        phone: patient.phone || "",
        bloodGroup: patient.bloodGroup || "B+",
        diagnosedDiseases: Array.isArray(patient.diagnosedDiseases) ? patient.diagnosedDiseases : [],
        medicalHistory: patient.medicalHistory || "",
        emergencyContactName: patient.emergencyContactName || "",
        emergencyContactPhone: patient.emergencyContactPhone || "",
        email: patient.email || "",
    });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await supervisorApi.updatePatient(patient.uid, formData);
            alert("Patient details updated!");
            onRefresh();
            onClose();
        } catch (err: any) {
            alert(err.message || "Update failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Full Name</label>
                    <input value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" />
                </div>
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Patient ID</label>
                    <input value={formData.patientId} onChange={e => setFormData({...formData, patientId: e.target.value})} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" />
                </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Phone</label>
                    <input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" />
                </div>
                <div className="grid gap-2">
                    <label className="text-sm font-medium">DOB</label>
                    <input type="date" value={formData.dob} onChange={e => setFormData({...formData, dob: e.target.value})} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" />
                </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
                 <div className="grid gap-2">
                    <label className="text-sm font-medium">Gender</label>
                    <select value={formData.gender} onChange={e => setFormData({...formData, gender: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm">
                        <option>Male</option><option>Female</option><option>Other</option>
                    </select>
                </div>
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Blood Group</label>
                    <select value={formData.bloodGroup} onChange={e => setFormData({...formData, bloodGroup: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm">
                        {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map(bg => <option key={bg}>{bg}</option>)}
                    </select>
                </div>
            </div>
            <div className="grid gap-2">
                <label className="text-sm font-medium">Medical History / Diagnoses</label>
                <textarea value={formData.medicalHistory} onChange={e => setFormData({...formData, medicalHistory: e.target.value})} className="flex min-h-[80px] w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" />
            </div>
            <div className="flex gap-3 mt-4">
                <button type="button" onClick={onClose} className="flex-1 h-10 px-4 py-2 text-sm font-medium rounded-md border border-input hover:bg-muted transition-colors">Cancel</button>
                <button type="submit" disabled={loading} className="flex-1 h-10 px-4 py-2 text-sm font-medium rounded-md gradient-primary text-white shadow-lg shadow-teal-500/20 disabled:opacity-50">
                    {loading ? "Saving..." : "Save Changes"}
                </button>
            </div>
        </form>
    );
}


function PatientCard({ uid, name, id, age, blood, condition, status, adherence, onSchedule, onReports, onEdit, onDeactivate, onDelete }: any) {
    const isGood = adherence >= 90;
    const isWarn = adherence >= 70 && adherence < 90;

    return (
        <div className="bg-white border border-border p-6 flex flex-col gap-4 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300">
            <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center font-bold text-lg text-muted-foreground shadow-sm">
                        {name.charAt(0)}
                    </div>
                    <div>
                        <h3 className="font-semibold text-lg leading-tight">{name}</h3>
                        <span className="text-xs text-muted-foreground font-mono">{id}</span>
                    </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                    <span className={`px-2 py-0.5 text-xs font-bold rounded-full border ${status === 'Stable'
                            ? 'bg-teal-500/10 text-teal-600 border-teal-500/20'
                            : 'bg-red-500/10 text-red-600 border-red-500/20'
                        }`}>
                        {status}
                    </span>
                    <button onClick={onDeactivate} className="text-[10px] text-amber-600 hover:underline">Discharge</button>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm mt-2 p-3 rounded-lg bg-slate-50">
                <div className="flex flex-col"><span className="text-muted-foreground text-xs">Age</span><span className="font-medium">{age} yrs</span></div>
                <div className="flex flex-col"><span className="text-muted-foreground text-xs">Blood Group</span><span className="font-medium">{blood}</span></div>
                <div className="flex flex-col col-span-2"><span className="text-muted-foreground text-xs">Diagnoses</span><span className="font-medium truncate">{condition}</span></div>
            </div>

            <div className="mt-2 flex flex-col gap-1.5">
                <div className="flex justify-between items-end text-sm">
                    <span className="font-medium text-muted-foreground">Daily Adherence</span>
                    <span className={`font-bold ${isGood ? 'text-teal-500' : isWarn ? 'text-amber-500' : 'text-red-500'}`}>{adherence}%</span>
                </div>
                <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                    <div
                        className={`h-full rounded-full transition-all duration-1000 ${isGood ? 'bg-teal-500' : isWarn ? 'bg-amber-500' : 'bg-red-500'
                            }`}
                        style={{ width: `${adherence}%` }}
                    />
                </div>
            </div>

            <div className="mt-4 pt-4 border-t border-border/50 flex flex-wrap gap-2">
                <button onClick={onSchedule} className="flex-1 py-1.5 text-xs font-medium rounded-md bg-muted/50 hover:bg-muted text-foreground transition-colors">
                    Schedule
                </button>
                <button onClick={onReports} className="flex-1 py-1.5 text-xs font-medium rounded-md bg-muted/50 hover:bg-muted text-foreground transition-colors">
                    Reports
                </button>
                <button onClick={onEdit} className="px-3 py-1.5 text-xs font-medium rounded-md text-teal-600 hover:bg-teal-50 transition-colors">
                    Edit
                </button>
                <button onClick={onDelete} className="px-3 py-1.5 text-xs font-medium rounded-md text-red-600 hover:bg-red-50 transition-colors">
                    Remove
                </button>
            </div>
        </div>
    );
}

function Modal({ isOpen, onClose, title, children }: { isOpen: boolean, onClose: () => void, title: string, children: React.ReactNode }) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="glass-card w-full max-w-lg p-8 shadow-2xl relative animate-in zoom-in-95 duration-300 overflow-y-auto max-h-[90vh]">
                <button onClick={onClose} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
                <h3 className="text-xl font-bold mb-6">{title}</h3>
                {children}
            </div>
        </div>
    );
}

function AddPatientForm({ formData, setFormData, onSubmit, onCancel }: any) {
    const handleChange = (e: any) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Full Name</label>
                    <input name="fullName" value={formData.fullName} onChange={handleChange} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" placeholder="Patient Name" />
                </div>
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Patient ID</label>
                    <input name="patientId" value={formData.patientId} onChange={handleChange} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" placeholder="P001" />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <label className="text-sm font-medium">DOB</label>
                    <input type="date" name="dob" value={formData.dob} onChange={handleChange} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" />
                </div>
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Gender</label>
                    <select name="gender" value={formData.gender} onChange={handleChange} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm">
                        <option>Male</option><option>Female</option><option>Other</option>
                    </select>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Phone</label>
                    <input name="phone" value={formData.phone} onChange={handleChange} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" placeholder="98XXXXXXXX" />
                </div>
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Email (Optional)</label>
                    <input name="email" type="email" value={formData.email} onChange={handleChange} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" placeholder="patient@mail.com" />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Blood Group</label>
                    <select name="bloodGroup" value={formData.bloodGroup} onChange={handleChange} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm">
                        {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map(bg => <option key={bg}>{bg}</option>)}
                    </select>
                </div>
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Temporary Password</label>
                    <input name="password" type="password" value={formData.password} onChange={handleChange} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" placeholder="••••••••" />
                </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl space-y-4">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Emergency Contact</p>
                <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                        <label className="text-sm font-medium">Contact Name</label>
                        <input name="emergencyContactName" value={formData.emergencyContactName} onChange={handleChange} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" />
                    </div>
                    <div className="grid gap-2">
                        <label className="text-sm font-medium">Contact Phone</label>
                        <input name="emergencyContactPhone" value={formData.emergencyContactPhone} onChange={handleChange} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" />
                    </div>
                </div>
            </div>

            <div className="grid gap-2">
                <label className="text-sm font-medium">Medical History / Diagnoses</label>
                <textarea 
                    name="medicalHistory" 
                    value={formData.medicalHistory} 
                    onChange={handleChange} 
                    className="flex min-h-[80px] w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" 
                    placeholder="Brief history, underlying conditions..."
                />
            </div>

            <div className="flex gap-3 mt-4">
                <button type="button" onClick={onCancel} className="flex-1 h-10 px-4 py-2 text-sm font-medium rounded-md border border-input hover:bg-muted transition-colors">Cancel</button>
                <button type="submit" className="flex-1 h-10 px-4 py-2 text-sm font-medium rounded-md gradient-primary text-white shadow-lg shadow-teal-500/20">Admit Patient</button>
            </div>
        </form>
    );
}
