"use client";

import { useEffect, useState } from "react";
import { supervisorApi } from "@/lib/api";

export default function SchedulesPage() {
    const [schedules, setSchedules] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAssign, setShowAssign] = useState(false);

    useEffect(() => { fetchSchedules(); }, []);

    const fetchSchedules = async () => {
        try {
            const data = await supervisorApi.getSchedules();
            setSchedules(data.schedules || []);
        } catch (err) { console.error("Failed to fetch schedules", err); }
        finally { setLoading(false); }
    };

    // Flatten schedules into individual dose cards
    const doseCards = schedules.flatMap((s: any) =>
        (s.doses || []).map((d: any) => ({
            scheduleId: s.id,
            patientName: s.patientName,
            diagnosis: s.diagnosis,
            ...d,
        }))
    );

    return (
        <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Medication Schedules</h1>
                    <p className="text-muted-foreground mt-1">View all active patient medication schedules.</p>
                </div>
                <button onClick={() => setShowAssign(true)}
                    className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium h-10 px-4 py-2 gradient-primary text-white shadow-sm hover:opacity-90">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    Assign Nurse
                </button>
            </div>

            {loading ? (
                <div className="py-12 text-center text-muted-foreground italic">Loading schedules...</div>
            ) : doseCards.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground italic">No active schedules. Doctors can create schedules from the Cardex page.</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {doseCards.map((dc: any, i: number) => (
                        <ScheduleCard key={`${dc.scheduleId}-${dc.doseId || i}`}
                            patient={dc.patientName} med={`${dc.medicineName} ${dc.dosage}`}
                            route={dc.route || "PO"} directions={dc.instructions || "OD"}
                            status={dc.status || "pending"} />
                    ))}
                </div>
            )}

            {showAssign && <AssignNurseModal onClose={() => { setShowAssign(false); }} />}
        </div>
    );
}

function ScheduleCard({ patient, med, route, directions, status }: { patient: string; med: string; route: string; directions: string; status: string }) {
    const statusColors: Record<string, string> = {
        pending: "bg-amber-500/10 text-amber-600 border-t-amber-500",
        taken: "bg-green-500/10 text-green-600 border-t-green-500",
        missed: "bg-red-500/10 text-red-600 border-t-red-500",
        delayed: "bg-orange-500/10 text-orange-600 border-t-orange-500",
    };
    const color = statusColors[status] || statusColors.pending;

    return (
        <div className={`glass-card p-5 border-t-4 ${color.split(" ")[2]} hover:-translate-y-1 transition-transform duration-300 relative group overflow-hidden`}>
            <div className="absolute -right-6 -top-6 w-24 h-24 bg-blue-500/10 rounded-full blur-xl group-hover:bg-blue-500/20 transition-colors" />
            <div className="flex justify-between items-start mb-3">
                <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md ${color.split(" ")[0]} ${color.split(" ")[1]}`}>
                    {status}
                </span>
                <span className="text-xs font-mono text-muted-foreground">{route}</span>
            </div>
            <h3 className="font-semibold text-lg text-foreground line-clamp-1">{patient}</h3>
            <p className="text-sm font-medium text-teal-600 dark:text-teal-400 mb-3">{med}</p>
            <div className="flex items-center gap-2 text-sm font-medium bg-muted/40 p-2.5 rounded-lg border border-border/50">
                <svg className="w-4 h-4 text-teal-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                Directions: <span className="text-muted-foreground font-normal">{directions}</span>
            </div>
        </div>
    );
}

function AssignNurseModal({ onClose }: { onClose: () => void }) {
    const [nurses, setNurses] = useState<any[]>([]);
    const [patients, setPatients] = useState<any[]>([]);
    const [form, setForm] = useState({ nurseId: "", patientId: "", shift: "morning" });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([supervisorApi.getNurses(), supervisorApi.getPatients()])
            .then(([n, p]) => {
                setNurses(n.nurses || []);
                setPatients(p.patients || []);
                if (n.nurses?.length) setForm(f => ({ ...f, nurseId: n.nurses[0].uid }));
                if (p.patients?.length) setForm(f => ({ ...f, patientId: p.patients[0].uid }));
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await supervisorApi.assignNurse(form);
            alert("Nurse assigned successfully!");
            onClose();
        } catch (err: any) {
            console.error(err);
            const errorMsg = err.response?.data?.error || err.message || "Failed to assign nurse";
            alert(`Assignment Error: ${errorMsg}`);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="glass-card w-full max-w-md p-8 shadow-2xl relative animate-in zoom-in-95 duration-300">
                <button onClick={onClose} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
                <h3 className="text-xl font-bold mb-6">Assign Nurse to Patient</h3>
                {loading ? <p className="text-muted-foreground italic">Loading...</p> : (
                    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                        <div className="grid gap-2">
                            <label className="text-sm font-medium">Patient</label>
                            <select value={form.patientId} onChange={e => setForm({ ...form, patientId: e.target.value })} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm">
                                {patients.map(p => <option key={p.uid} value={p.uid}>{p.fullName} ({p.patientId})</option>)}
                            </select>
                        </div>
                        <div className="grid gap-2">
                            <label className="text-sm font-medium">Nurse</label>
                            <select value={form.nurseId} onChange={e => setForm({ ...form, nurseId: e.target.value })} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm">
                                {nurses.map(n => <option key={n.uid} value={n.uid}>{n.fullName} ({n.nurseId})</option>)}
                            </select>
                        </div>
                        <div className="grid gap-2">
                            <label className="text-sm font-medium">Shift</label>
                            <select value={form.shift} onChange={e => setForm({ ...form, shift: e.target.value })} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm">
                                <option value="morning">Morning</option>
                                <option value="evening">Evening</option>
                                <option value="night">Night</option>
                            </select>
                        </div>
                        <div className="flex gap-3 mt-4">
                            <button type="button" onClick={onClose} className="flex-1 h-10 px-4 py-2 text-sm font-medium rounded-md border border-input hover:bg-muted transition-colors">Cancel</button>
                            <button type="submit" className="flex-1 h-10 px-4 py-2 text-sm font-medium rounded-md gradient-primary text-white shadow-lg shadow-teal-500/20">Assign</button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
