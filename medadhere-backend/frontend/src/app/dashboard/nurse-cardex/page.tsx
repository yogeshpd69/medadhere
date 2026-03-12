"use client";

import { useEffect, useState } from "react";
import { nurseApi } from "@/lib/api";

export default function NurseCardex() {
    const [patients, setPatients] = useState<any[]>([]);
    const [selectedPatient, setSelectedPatient] = useState<any>(null);
    const [schedule, setSchedule] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [loggingDose, setLoggingDose] = useState<any>(null);
    const [logForm, setLogForm] = useState({
        temperature: "",
        bloodPressure: "",
        heartRate: "",
        note: "",
        status: "taken"
    });

    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        try {
            const data = await nurseApi.getMyPatients();
            setPatients(data.patients);
            if (data.patients.length > 0) {
                handlePatientSelect(data.patients[0]);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handlePatientSelect = async (patient: any) => {
        setSelectedPatient(patient);
        try {
            const today = new Date().toISOString().split('T')[0];
            const data = await nurseApi.getPatientSchedule(patient.id, today);
            setSchedule(data.schedules);
        } catch (err) {
            console.error(err);
        }
    };

    const openLogModal = (dose: any, scheduleId: string) => {
        setLoggingDose({ ...dose, scheduleId });
        setLogForm({
            temperature: "",
            bloodPressure: "",
            heartRate: "",
            note: "",
            status: "taken"
        });
    };

    const handleLogSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await nurseApi.logDose({
                scheduleId: loggingDose.scheduleId,
                doseId: loggingDose.doseId,
                patientId: selectedPatient.id,
                ...logForm
            });
            alert("Dose logged successfully!");
            setLoggingDose(null);
            handlePatientSelect(selectedPatient); // Refresh
        } catch (err) {
            alert("Failed to log dose");
            console.error(err);
        }
    };

    if (loading) return <div className="p-8 text-center">Loading Data...</div>;

    return (
        <div className="flex flex-col gap-8 animate-in fade-in duration-700">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Nurse Cardex</h1>
                    <p className="text-muted-foreground mt-1">Manage medication administration for your assigned patients.</p>
                </div>
            </div>

            <div className="grid lg:grid-cols-4 gap-6">
                {/* Patient List Sidebar */}
                <div className="lg:col-span-1 flex flex-col gap-4">
                    <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">My Patients</h3>
                    <div className="flex flex-col gap-2">
                        {patients.map(p => (
                            <button
                                key={p.id}
                                onClick={() => handlePatientSelect(p)}
                                className={`p-4 rounded-xl border text-left transition-all ${selectedPatient?.id === p.id 
                                    ? 'bg-primary/10 border-primary shadow-sm ring-1 ring-primary/20' 
                                    : 'bg-card hover:bg-muted/50 border-border'}`}
                            >
                                <p className="font-bold text-sm">{p.fullName}</p>
                                <p className="text-xs text-muted-foreground mt-0.5">ID: {p.patientId}</p>
                            </button>
                        ))}
                        {patients.length === 0 && <p className="text-sm italic text-muted-foreground">No patients assigned.</p>}
                    </div>
                </div>

                {/* Patient Detail & Schedule */}
                <div className="lg:col-span-3 flex flex-col gap-6">
                    {selectedPatient ? (
                        <>
                            <div className="glass-card p-6 flex flex-col md:flex-row gap-6 justify-between items-start">
                                <div>
                                    <h2 className="text-2xl font-bold">{selectedPatient.fullName}</h2>
                                    <div className="flex gap-4 mt-2 text-sm text-muted-foreground">
                                        <span>Gender: <span className="text-foreground font-medium capitalize">{selectedPatient.gender}</span></span>
                                        <span>DOB: <span className="text-foreground font-medium">{selectedPatient.dob}</span></span>
                                        <span>Blood: <span className="text-foreground font-medium">{selectedPatient.bloodGroup}</span></span>
                                    </div>
                                </div>
                                <div className="bg-teal-500/10 border border-teal-500/20 p-3 rounded-lg">
                                    <p className="text-xs font-bold text-teal-600 uppercase">Diagnosis</p>
                                    <p className="text-sm font-medium">{selectedPatient.diagnosedDiseases?.join(", ") || "No diagnosis listed"}</p>
                                </div>
                            </div>

                            <div className="flex flex-col gap-4">
                                <h3 className="font-semibold text-lg">Today's Medication Schedule</h3>
                                <div className="grid gap-4">
                                    {schedule.map(s => (
                                        <div key={s.id} className="border rounded-xl bg-card overflow-hidden shadow-sm">
                                            <div className="bg-slate-50 px-4 py-2 border-b flex justify-between items-center">
                                                <span className="text-xs font-bold text-slate-500 uppercase">Schedule for {s.diagnosis}</span>
                                            </div>
                                            <div className="divide-y">
                                                {s.doses.map((dose: any) => (
                                                    <div key={dose.doseId} className="p-4 flex flex-col md:flex-row justify-between items-center gap-4">
                                                        <div className="flex gap-4 items-center flex-1">
                                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${dose.status === 'taken' ? 'bg-teal-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                                                                {dose.status === 'taken' ? '✓' : '!'}
                                                            </div>
                                                            <div>
                                                                <p className="font-bold">{dose.medicineName} - {dose.dosage}</p>
                                                                <p className="text-xs text-muted-foreground">{dose.route} • {dose.instructions} • Scheduled at {new Date(dose.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-3">
                                                            {dose.status === 'pending' ? (
                                                                <button 
                                                                    onClick={() => openLogModal(dose, s.id)}
                                                                    className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-lg hover:opacity-90 transition-all shadow-md shadow-primary/20"
                                                                >
                                                                    Log Administration
                                                                </button>
                                                            ) : (
                                                                <span className="text-xs font-bold text-teal-600 px-3 py-1 bg-teal-50 rounded-full border border-teal-100 uppercase">
                                                                    {dose.status} at {new Date(dose.loggedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                    {schedule.length === 0 && <p className="text-center py-12 text-muted-foreground border-2 border-dashed rounded-xl ">No medication scheduled for today.</p>}
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex items-center justify-center border-2 border-dashed rounded-2xl p-12 text-muted-foreground">
                            Select a patient to view their Cardex
                        </div>
                    )}
                </div>
            </div>

            {/* Log Modal */}
            {loggingDose && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-300">
                        <div className="p-6 border-b bg-slate-50/50">
                            <h3 className="text-xl font-bold">Log Administration</h3>
                            <p className="text-sm text-muted-foreground">{loggingDose.medicineName} ({loggingDose.dosage}) for {selectedPatient.fullName}</p>
                        </div>
                        <form onSubmit={handleLogSubmit} className="p-6 flex flex-col gap-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold uppercase text-muted-foreground">Temp (°F)</label>
                                    <input type="text" placeholder="98.6" className="w-full p-2 border rounded-lg text-sm" value={logForm.temperature} onChange={e => setLogForm({...logForm, temperature: e.target.value})} />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold uppercase text-muted-foreground">BP (mmHg)</label>
                                    <input type="text" placeholder="120/80" className="w-full p-2 border rounded-lg text-sm" value={logForm.bloodPressure} onChange={e => setLogForm({...logForm, bloodPressure: e.target.value})} />
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold uppercase text-muted-foreground">Heart Rate (bpm)</label>
                                <input type="text" placeholder="72" className="w-full p-2 border rounded-lg text-sm" value={logForm.heartRate} onChange={e => setLogForm({...logForm, heartRate: e.target.value})} />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold uppercase text-muted-foreground">Status</label>
                                <select className="w-full p-2 border rounded-lg text-sm bg-white" value={logForm.status} onChange={e => setLogForm({...logForm, status: e.target.value})}>
                                    <option value="taken">Taken</option>
                                    <option value="delayed">Delayed</option>
                                    <option value="skipped">Skipped</option>
                                    <option value="missed">Missed</option>
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold uppercase text-muted-foreground">Nurse Note / Response</label>
                                <textarea placeholder="Any observations..." className="w-full p-2 border rounded-lg text-sm min-h-[80px]" value={logForm.note} onChange={e => setLogForm({...logForm, note: e.target.value})} />
                            </div>

                            <div className="flex gap-3 mt-4">
                                <button type="button" onClick={() => setLoggingDose(null)} className="flex-1 px-4 py-2 border rounded-lg font-bold text-sm hover:bg-slate-50">Cancel</button>
                                <button type="submit" className="flex-1 px-4 py-2 bg-teal-600 text-white rounded-lg font-bold text-sm shadow-lg shadow-teal-500/20 hover:opacity-90">Save Log</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
