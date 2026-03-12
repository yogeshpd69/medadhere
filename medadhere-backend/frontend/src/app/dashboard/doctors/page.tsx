"use client";

import { useEffect, useState } from "react";
import { supervisorApi } from "@/lib/api";

export default function DoctorsPage() {
    const [doctors, setDoctors] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);

    useEffect(() => {
        fetchDoctors();
    }, []);

    const fetchDoctors = async () => {
        try {
            const data = await supervisorApi.getDoctors();
            setDoctors(data.doctors || []);
        } catch (err) {
            console.error("Failed to fetch doctors", err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Doctors</h1>
                    <p className="text-muted-foreground mt-1">Manage hospital doctors and consultants.</p>
                </div>
                <button 
                    onClick={() => setShowModal(true)}
                    className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium h-10 px-4 py-2 gradient-primary text-white shadow-sm hover:opacity-90"
                >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    Register Doctor
                </button>
            </div>

            <div className="glass-card overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-muted-foreground uppercase bg-slate-50 border-b border-border">
                            <tr>
                                <th className="px-6 py-4 font-medium">Doctor ID</th>
                                <th className="px-6 py-4 font-medium">Full Name</th>
                                <th className="px-6 py-4 font-medium">Specialty</th>
                                <th className="px-6 py-4 font-medium">Contact</th>
                                <th className="px-6 py-4 font-medium">Status</th>
                                <th className="px-6 py-4 font-medium text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                            {loading ? (
                                <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground italic">Loading doctors...</td></tr>
                            ) : doctors.length === 0 ? (
                                <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground italic">No doctors found.</td></tr>
                            ) : (
                                doctors.map((doc) => (
                                    <tr key={doc.uid} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-6 py-4 font-mono text-xs">{doc.doctorId}</td>
                                        <td className="px-6 py-4 font-medium">{doc.fullName}</td>
                                        <td className="px-6 py-4 text-muted-foreground">{doc.specialty || "General"}</td>
                                        <td className="px-6 py-4 text-muted-foreground">{doc.email || doc.phone || "N/A"}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md ${
                                                doc.active ? 'bg-teal-500/10 text-teal-600' : 'bg-slate-500/10 text-slate-600'
                                            }`}>
                                                {doc.active ? "Active" : "Inactive"}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button className="text-teal-600 hover:text-teal-700 text-sm font-medium px-3 py-1 bg-teal-500/10 rounded-md">Edit</button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {showModal && <AddDoctorModal onClose={() => setShowModal(false)} onRefresh={fetchDoctors} />}
        </div>
    );
}

function AddDoctorModal({ onClose, onRefresh }: { onClose: () => void, onRefresh: () => void }) {
    const [form, setForm] = useState({
        doctorId: "",
        fullName: "",
        specialty: "",
        email: "",
        phone: "",
        password: ""
    });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await supervisorApi.addDoctor(form);
            alert("Doctor registered successfully!");
            onRefresh();
            onClose();
        } catch (err: any) {
            alert(err.message || "Failed to add doctor");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="glass-card w-full max-w-lg p-8 shadow-2xl relative animate-in zoom-in-95 duration-300 overflow-y-auto max-h-[90vh]">
                <button onClick={onClose} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
                <h3 className="text-xl font-bold mb-6">Register New Doctor</h3>
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Doctor ID</label>
                            <input required value={form.doctorId} onChange={e => setForm({...form, doctorId: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" placeholder="e.g. D001" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Full Name</label>
                            <input required value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" placeholder="Dr. John Doe" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Specialty</label>
                            <input required value={form.specialty} onChange={e => setForm({...form, specialty: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" placeholder="e.g. Cardiologist" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Password</label>
                            <input required type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" placeholder="••••••••" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Email (Optional)</label>
                            <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" placeholder="doctor@hospital.com" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Phone (Optional)</label>
                            <input type="text" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" placeholder="Contact number" />
                        </div>
                    </div>
                    
                    <div className="flex gap-3 mt-4">
                        <button type="button" onClick={onClose} className="flex-1 h-10 px-4 py-2 text-sm font-medium rounded-md border border-input hover:bg-muted transition-colors">Cancel</button>
                        <button type="submit" disabled={loading} className="flex-1 h-10 px-4 py-2 text-sm font-medium rounded-md gradient-primary text-white shadow-lg shadow-teal-500/20 disabled:opacity-50">
                            {loading ? "Registering..." : "Register Doctor"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
