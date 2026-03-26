"use client";

import { useEffect, useState } from "react";
import { supervisorApi } from "@/lib/api";

export default function NursesPage() {
    const [nurses, setNurses] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editNurse, setEditNurse] = useState<any>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [departmentFilter, setDepartmentFilter] = useState("All Wards");
    const [formData, setFormData] = useState({
        fullName: "",
        nurseId: "",
        email: "",
        phone: "",
        department: "Ward 1",
        shift: "morning",
        password: "", 
    });

    useEffect(() => {
        fetchNurses();
    }, []);

    const fetchNurses = async () => {
        try {
            const data = await supervisorApi.getNurses();
            setNurses(data.nurses);
        } catch (err) {
            console.error("Failed to fetch nurses", err);
        } finally {
            setLoading(false);
        }
    };

    const handleAddNurse = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await supervisorApi.addNurse(formData);
            setShowModal(false);
            fetchNurses();
            setFormData({ fullName: "", nurseId: "", email: "", phone: "", department: "Ward 1", shift: "morning", password: "" });
        } catch (err) {
            alert("Failed to add nurse");
        }
    };

    const filteredNurses = nurses.filter((n: any) => {
        const matchesSearch = (n.fullName || "").toLowerCase().includes(searchQuery.toLowerCase()) || 
                              (n.nurseId || "").toLowerCase().includes(searchQuery.toLowerCase());
        const matchesDept = departmentFilter === "All Wards" || n.department === departmentFilter;
        return matchesSearch && matchesDept;
    });

    return (
        <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Nurse Management</h1>
                    <p className="text-muted-foreground mt-1">View and manage all registered nursing staff.</p>
                </div>
                <button 
                    onClick={() => setShowModal(true)}
                    className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 gradient-primary shadow-sm hover:opacity-90">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    Add New Nurse
                </button>
            </div>

            <div className="bg-white border border-border rounded-2xl shadow-sm flex flex-col w-full overflow-hidden">
                {/* Table Header / Filters */}
                <div className="p-4 border-b border-border flex flex-col sm:flex-row gap-4 justify-between items-center bg-slate-50/50">
                    <div className="relative w-full sm:max-w-xs">
                        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search nurses by name or ID..."
                            className="flex h-9 w-full rounded-md border border-input bg-background/50 pl-9 pr-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground font-medium">Department:</span>
                        <select 
                            value={departmentFilter}
                            onChange={(e) => setDepartmentFilter(e.target.value)}
                            className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-background/50 px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <option>All Wards</option>
                            <option>Ward 1</option>
                            <option>Ward 2</option>
                            <option>ICU</option>
                        </select>
                    </div>
                </div>

                {/* Stunning Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-muted-foreground uppercase bg-slate-50 border-b border-border">
                            <tr>
                                <th className="px-6 py-4 font-semibold">Nurse Profile</th>
                                <th className="px-6 py-4 font-semibold">ID</th>
                                <th className="px-6 py-4 font-semibold">Contact</th>
                                <th className="px-6 py-4 font-semibold">Department</th>
                                <th className="px-6 py-4 font-semibold text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                            {loading ? (
                                <tr><td colSpan={5} className="px-6 py-8 text-center text-muted-foreground italic">Loading nurses...</td></tr>
                            ) : filteredNurses.length === 0 ? (
                                <tr><td colSpan={5} className="px-6 py-8 text-center text-muted-foreground italic">No nurses found.</td></tr>
                            ) : (
                                filteredNurses.map((n) => (
                                    <NurseRow 
                                        key={n.uid} 
                                        uid={n.uid} 
                                        name={n.fullName} 
                                        id={n.nurseId} 
                                        email={n.email} 
                                        phone={n.phone} 
                                        dept={n.department} 
                                        createdAt={n.createdAt} 
                                        onEdit={() => { setEditNurse(n); setShowEditModal(true); }}
                                        onDelete={async () => {
                                            if (confirm("Are you sure? This will permanently delete the nurse.")) {
                                                await supervisorApi.deleteNurse(n.uid);
                                                fetchNurses();
                                            }
                                        }}
                                    />
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add New Nurse">
                <AddNurseForm 
                    formData={formData} 
                    setFormData={setFormData} 
                    onSubmit={handleAddNurse} 
                    onCancel={() => setShowModal(false)} 
                />
            </Modal>

            {showEditModal && editNurse && (
                <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Edit Nurse">
                    <EditNurseForm
                        nurse={editNurse}
                        onSave={async (uid: string, data: any) => {
                            try {
                                await supervisorApi.updateNurse(uid, data);
                                setShowEditModal(false);
                                fetchNurses();
                            } catch (err) { alert("Failed to update nurse"); }
                        }}
                        onCancel={() => setShowEditModal(false)}
                    />
                </Modal>
            )}
        </div>
    );
}

function NurseRow({ uid, name, id, email, phone, dept, createdAt, onEdit, onDelete }: { uid: string, name: string, id: string, email: string, phone: string, dept: string, createdAt: string, onEdit: () => void, onDelete: () => void }) {
    const since = createdAt ? new Date(createdAt).getFullYear() : "N/A";
    return (
        <tr className="hover:bg-muted/30 transition-colors group">
            <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-400 to-blue-500 text-white flex items-center justify-center font-bold text-sm shadow-sm">
                        {name.charAt(0)}
                    </div>
                    <div>
                        <div className="font-semibold text-foreground">{name}</div>
                        <div className="text-xs text-muted-foreground">Active Since {since}</div>
                    </div>
                </div>
            </td>
            <td className="px-6 py-4 whitespace-nowrap">
                <span className="px-2.5 py-1 text-xs font-mono font-medium rounded-md bg-muted text-muted-foreground border border-border">
                    {id}
                </span>
            </td>
            <td className="px-6 py-4 whitespace-nowrap">
                <div className="text-sm font-medium">{phone}</div>
                <div className="text-xs text-muted-foreground">{email}</div>
            </td>
            <td className="px-6 py-4 whitespace-nowrap">
                <span className="px-3 py-1 text-xs font-medium rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                    {dept}
                </span>
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-right">
                <div className="flex justify-end gap-2 px-6">
                    <button onClick={onEdit} className="text-muted-foreground hover:text-teal-600 dark:hover:text-teal-400 transition-colors p-2 opacity-0 group-hover:opacity-100 focus:opacity-100">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                    </button>
                    <button onClick={onDelete} className="text-muted-foreground hover:text-red-600 transition-colors p-2 opacity-0 group-hover:opacity-100 focus:opacity-100">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                </div>
            </td>
        </tr>
    );
}

function Modal({ isOpen, onClose, title, children }: { isOpen: boolean, onClose: () => void, title: string, children: React.ReactNode }) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="glass-card w-full max-w-md p-8 shadow-2xl relative animate-in zoom-in-95 duration-300">
                <button onClick={onClose} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
                <h3 className="text-xl font-bold mb-6">{title}</h3>
                {children}
            </div>
        </div>
    );
}

function AddNurseForm({ formData, setFormData, onSubmit, onCancel }: any) {
    const handleChange = (e: any) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <div className="grid gap-2">
                <label className="text-sm font-medium">Full Name</label>
                <input name="fullName" value={formData.fullName} onChange={handleChange} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" placeholder="John Doe" />
            </div>
            <div className="grid gap-2">
                <label className="text-sm font-medium">Nurse ID</label>
                <input name="nurseId" value={formData.nurseId} onChange={handleChange} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" placeholder="N001" />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Phone Number</label>
                    <input name="phone" value={formData.phone} onChange={handleChange} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" placeholder="98XXXXXXXX" />
                </div>
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Email Address</label>
                    <input name="email" type="email" value={formData.email} onChange={handleChange} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" placeholder="nurse@hospital.com" />
                </div>
            </div>
            <div className="grid gap-2">
                <label className="text-sm font-medium">Set Password</label>
                <input name="password" type="password" value={formData.password} onChange={handleChange} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" placeholder="••••••••" />
            </div>
            <div className="grid gap-2">
                <label className="text-sm font-medium">Department</label>
                <select name="department" value={formData.department} onChange={handleChange} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm">
                    <option>Ward 1</option>
                    <option>Ward 2</option>
                    <option>ICU</option>
                    <option>Emergency</option>
                </select>
            </div>
            <div className="grid gap-2">
                <label className="text-sm font-medium">Shift</label>
                <select name="shift" value={formData.shift} onChange={handleChange} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm">
                    <option value="morning">Morning</option>
                    <option value="evening">Evening</option>
                    <option value="night">Night</option>
                </select>
            </div>
            <div className="flex gap-3 mt-4">
                <button type="button" onClick={onCancel} className="flex-1 h-10 px-4 py-2 text-sm font-medium rounded-md border border-input hover:bg-muted transition-colors">Cancel</button>
                <button type="submit" className="flex-1 h-10 px-4 py-2 text-sm font-medium rounded-md gradient-primary text-white shadow-lg shadow-teal-500/20">Add Nurse</button>
            </div>
        </form>
    );
}

function EditNurseForm({ nurse, onSave, onCancel }: { nurse: any, onSave: (uid: string, data: any) => void, onCancel: () => void }) {
    const [data, setData] = useState({
        nurseId: nurse.nurseId || "",
        fullName: nurse.fullName || "",
        email: nurse.email || "",
        phone: nurse.phone || "",
        department: nurse.department || "Ward 1",
        shift: nurse.shift || "morning",
        active: nurse.active ?? true,
    });
    const handleChange = (e: any) => setData({ ...data, [e.target.name]: e.target.value });

    return (
        <form onSubmit={(e) => { e.preventDefault(); onSave(nurse.uid, data); }} className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Nurse ID</label>
                    <input name="nurseId" value={data.nurseId} onChange={handleChange} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" />
                </div>
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Full Name</label>
                    <input name="fullName" value={data.fullName} onChange={handleChange} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" />
                </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Email Address</label>
                    <input name="email" type="email" value={data.email} onChange={handleChange} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" />
                </div>
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Phone</label>
                    <input name="phone" value={data.phone} onChange={handleChange} required className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm" />
                </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Department</label>
                    <select name="department" value={data.department} onChange={handleChange} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm">
                        <option>Ward 1</option><option>Ward 2</option><option>ICU</option><option>Emergency</option>
                    </select>
                </div>
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Shift</label>
                    <select name="shift" value={data.shift} onChange={handleChange} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm">
                        <option value="morning">Morning</option><option value="evening">Evening</option><option value="night">Night</option>
                    </select>
                </div>
                <div className="grid gap-2">
                    <label className="text-sm font-medium">Status</label>
                    <select name="active" value={data.active ? "active" : "inactive"} onChange={(e) => setData({ ...data, active: e.target.value === "active" })} className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm">
                        <option value="active">Active</option><option value="inactive">Inactive</option>
                    </select>
                </div>
            </div>
            <div className="flex gap-3 mt-4">
                <button type="button" onClick={onCancel} className="flex-1 h-10 px-4 py-2 text-sm font-medium rounded-md border border-input hover:bg-muted transition-colors">Cancel</button>
                <button type="submit" className="flex-1 h-10 px-4 py-2 text-sm font-medium rounded-md gradient-primary text-white shadow-lg shadow-teal-500/20">Save Changes</button>
            </div>
        </form>
    );
}
