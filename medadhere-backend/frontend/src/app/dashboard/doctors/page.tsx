"use client";

import { useEffect, useState } from "react";
import { supervisorApi } from "@/lib/api";

export default function DoctorsPage() {
    const [doctors, setDoctors] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
    const [searchQuery, setSearchQuery] = useState("");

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

    useEffect(() => {
        fetchDoctors();
    }, []);

    const handleDelete = async (uid: string) => {
        if (!confirm("Are you sure you want to remove this doctor?")) return;
        try {
            await supervisorApi.deleteDoctor(uid);
            fetchDoctors();
        } catch (err) {
            alert("Failed to delete doctor");
        }
    };

    const filteredDoctors = doctors.filter(d => 
        (d.fullName || "").toLowerCase().includes(searchQuery.toLowerCase()) || 
        (d.doctorId || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (d.specialty || "").toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Doctor Registry</h1>
                    <p className="text-muted-foreground mt-1">Manage hospital staff and their specializations.</p>
                </div>
                <button 
                    onClick={() => setShowModal(true)}
                    className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 bg-foreground text-background shadow-sm hover:opacity-90">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    Register Doctor
                </button>
            </div>

            <div className="glass-card overflow-hidden flex flex-col w-full">
                {/* Search Bar */}
                <div className="p-4 border-b border-border bg-slate-50/50">
                    <div className="relative w-full sm:max-w-xs">
                        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search doctors by name, ID, or specialty..."
                            className="flex h-9 w-full rounded-md border border-input bg-background/50 pl-9 pr-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                        />
                    </div>
                </div>

                <div className="relative overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-muted-foreground uppercase bg-slate-50 border-b border-border">
                            <tr>
                                <th className="px-6 py-4 font-medium">Doctor</th>
                                <th className="px-6 py-4 font-medium">Specialty</th>
                                <th className="px-6 py-4 font-medium">Contact</th>
                                <th className="px-6 py-4 font-medium">Status</th>
                                <th className="px-6 py-4 font-medium text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                            {loading ? (
                                <tr><td colSpan={5} className="px-6 py-8 text-center italic text-muted-foreground">Loading doctors...</td></tr>
                            ) : filteredDoctors.length === 0 ? (
                                <tr><td colSpan={5} className="px-6 py-8 text-center italic text-muted-foreground">No doctors found.</td></tr>
                            ) : (
                                filteredDoctors.map((doc) => (
                                    <tr key={doc.uid} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-teal-500/10 flex items-center justify-center font-bold text-teal-600">
                                                    {doc.fullName.charAt(0)}
                                                </div>
                                                <div className="font-semibold">{doc.fullName}</div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-muted-foreground">{doc.specialty}</td>
                                        <td className="px-6 py-4 font-mono text-xs">{doc.email || doc.phone || "N/A"}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${doc.active ? 'bg-green-500/10 text-green-600' : 'bg-red-500/10 text-red-600'}`}>
                                                {doc.active ? "Active" : "Inactive"}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button 
                                                    onClick={() => { setSelectedDoctor(doc); setShowEditModal(true); }}
                                                    className="text-teal-600 hover:text-teal-700 text-sm font-medium px-3 py-1 bg-teal-500/10 rounded-md"
                                                >
                                                    Edit
                                                </button>
                                                <button 
                                                    onClick={() => handleDelete(doc.uid)}
                                                    className="text-red-600 hover:text-red-700 text-sm font-medium px-3 py-1 bg-red-500/10 rounded-md"
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {showModal && <AddDoctorModal onClose={() => setShowModal(false)} onRefresh={fetchDoctors} />}
            {showEditModal && selectedDoctor && (
                <EditDoctorModal 
                    doctor={selectedDoctor} 
                    onClose={() => setShowEditModal(false)} 
                    onRefresh={fetchDoctors} 
                />
            )}
        </div>
    );
}

function EditDoctorModal({ doctor, onClose, onRefresh }: { doctor: any, onClose: () => void, onRefresh: () => void }) {
    const [form, setForm] = useState({
        fullName: doctor.fullName || "",
        doctorId: doctor.doctorId || "",
        specialty: doctor.specialty || "",
        email: doctor.email || "",
        phone: doctor.phone || "",
        active: doctor.active ?? true
    });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await supervisorApi.updateDoctor(doctor.uid, form);
            alert("Doctor updated successfully!");
            onRefresh();
            onClose();
        } catch (err: any) {
            alert(err.message || "Failed to update doctor");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="glass-card w-full max-w-lg p-8 shadow-2xl relative animate-in zoom-in-95 duration-300">
                <button onClick={onClose} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
                <h3 className="text-xl font-bold mb-6">Edit Doctor</h3>
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2 col-span-2 sm:col-span-1">
                            <label className="text-sm font-medium">Doctor ID</label>
                            <input required value={form.doctorId} onChange={e => setForm({...form, doctorId: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" />
                        </div>
                        <div className="space-y-2 col-span-2 sm:col-span-1">
                            <label className="text-sm font-medium">Full Name</label>
                            <input required value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Specialty</label>
                            <input required value={form.specialty} onChange={e => setForm({...form, specialty: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Status</label>
                            <select value={form.active ? "active" : "inactive"} onChange={e => setForm({...form, active: e.target.value === "active"})} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm">
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Email</label>
                            <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Phone</label>
                            <input type="text" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" />
                        </div>
                    </div>
                    
                    <div className="flex gap-3 mt-4">
                        <button type="button" onClick={onClose} className="flex-1 h-10 px-4 py-2 text-sm font-medium rounded-md border border-input hover:bg-muted transition-colors">Cancel</button>
                        <button type="submit" disabled={loading} className="flex-1 h-10 px-4 py-2 text-sm font-medium rounded-md gradient-primary text-white shadow-lg shadow-teal-500/20 disabled:opacity-50">
                            {loading ? "Updating..." : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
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
