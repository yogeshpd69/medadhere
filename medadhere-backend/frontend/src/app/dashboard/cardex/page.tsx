"use client";

import { useEffect, useState } from "react";
import { doctorApi } from "@/lib/api";

export default function CardexPage() {
    const [patients, setPatients] = useState<any[]>([]);
    const [selectedPatient, setSelectedPatient] = useState<string>("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [existingCardex, setExistingCardex] = useState<any[]>([]);

    const [cardexData, setCardexData] = useState({
        diagnosis: "",
        diet: "",
        specialAdvice: "",
        doses: [{ medicineName: "", dosage: "", route: "PO", instructions: "OD", durationDays: "7", dateStarted: new Date().toISOString().split("T")[0] }],
    });

    useEffect(() => { fetchPatients(); }, []);

    const fetchPatients = async () => {
        try {
            const data = await doctorApi.getPatients();
            setPatients(data.patients);
            if (data.patients.length > 0) {
                setSelectedPatient(data.patients[0].uid);
                fetchExistingCardex(data.patients[0].uid);
            }
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const fetchExistingCardex = async (patientId: string) => {
        try {
            const data = await doctorApi.getPatientCardex(patientId);
            setExistingCardex(data.schedules || []);
        } catch (err) { console.error(err); }
    };

    const handlePatientChange = (uid: string) => {
        setSelectedPatient(uid);
        fetchExistingCardex(uid);
    };

    const handleDoseChange = (index: number, field: string, value: string) => {
        const newDoses = [...cardexData.doses];
        newDoses[index] = { ...newDoses[index], [field]: value };
        setCardexData({ ...cardexData, doses: newDoses });
    };

    const addDoseRow = () => {
        setCardexData({
            ...cardexData,
            doses: [...cardexData.doses, { medicineName: "", dosage: "", route: "PO", instructions: "OD", durationDays: "7", dateStarted: new Date().toISOString().split("T")[0] }]
        });
    };

    const removeDoseRow = (index: number) => {
        const newDoses = cardexData.doses.filter((_, i) => i !== index);
        setCardexData({ ...cardexData, doses: newDoses });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            await doctorApi.createCardex({ patientId: selectedPatient, ...cardexData });
            alert("Cardex Record Saved Successfully!");
            setCardexData({
                diagnosis: "", diet: "", specialAdvice: "",
                doses: [{ medicineName: "", dosage: "", route: "PO", instructions: "OD", durationDays: "7", dateStarted: new Date().toISOString().split("T")[0] }]
            });
            fetchExistingCardex(selectedPatient);
        } catch (err) { alert("Failed to save Cardex"); console.error(err); }
        finally { setSaving(false); }
    };

    const selectedPatientData = patients.find(p => p.uid === selectedPatient);

    if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-500"></div></div>;

    return (
        <div className="flex flex-col gap-6 max-w-6xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">

            {/* Header styled like Hospital */}
            <div className="bg-white border-2 border-slate-300 rounded-lg shadow-md overflow-hidden">
                <div className="bg-gradient-to-r from-slate-700 to-slate-800 text-white text-center py-4 px-6">
                    <h1 className="text-xl font-bold tracking-widest uppercase">Cardex Record</h1>
                    <p className="text-xs text-slate-300 mt-0.5">Digital Medical Cardex — Doctor Portal</p>
                </div>

                {/* Patient Info Row */}
                <div className="grid grid-cols-2 md:grid-cols-5 border-b text-sm">
                    <div className="p-3 border-r border-b md:border-b-0 col-span-2 md:col-span-2">
                        <label className="text-[10px] font-bold text-slate-500 uppercase block">Name of the Patient *</label>
                        <select className="w-full mt-1 p-2 border rounded text-sm font-medium focus:ring-teal-500 focus:border-teal-500"
                            value={selectedPatient} onChange={(e) => handlePatientChange(e.target.value)}>
                            {patients.map(p => <option key={p.uid} value={p.uid}>{p.fullName} — {p.patientId}</option>)}
                        </select>
                    </div>
                    <div className="p-3 border-r">
                        <label className="text-[10px] font-bold text-slate-500 uppercase block">Age / Sex</label>
                        <p className="mt-1 font-semibold text-sm">{selectedPatientData?.age || '—'} / {selectedPatientData?.gender?.[0]?.toUpperCase() || '—'}</p>
                    </div>
                    <div className="p-3 border-r">
                        <label className="text-[10px] font-bold text-slate-500 uppercase block">Ward</label>
                        <p className="mt-1 font-semibold text-sm">{selectedPatientData?.ward || selectedPatientData?.location || '—'}</p>
                    </div>
                    <div className="p-3">
                        <label className="text-[10px] font-bold text-slate-500 uppercase block">Inpatient No.</label>
                        <p className="mt-1 font-semibold text-sm">{selectedPatientData?.patientId || '—'}</p>
                    </div>
                </div>

                {/* Existing Medications (read-only view) */}
                {existingCardex.length > 0 && (
                    <div className="border-b">
                        <div className="bg-amber-50 px-4 py-2 border-b"><span className="text-xs font-bold text-amber-700 uppercase tracking-wider">Current Active Orders</span></div>
                        <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 border-b text-[10px] uppercase text-slate-500 font-bold">
                                <tr>
                                    <th className="px-4 py-2.5">Date Started</th>
                                    <th className="px-4 py-2.5">Drug</th>
                                    <th className="px-4 py-2.5">Each Dose</th>
                                    <th className="px-4 py-2.5">Route</th>
                                    <th className="px-4 py-2.5">Directions</th>
                                    <th className="px-4 py-2.5">Duration</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {existingCardex.flatMap(s => {
                                    // Group doses by medicine name
                                    const grouped: Record<string, any> = {};
                                    (s.doses || []).forEach((d: any) => {
                                        if (!grouped[d.medicineName]) {
                                            grouped[d.medicineName] = { ...d, createdAt: s.createdAt };
                                        }
                                    });
                                    return Object.values(grouped).map((d: any, idx: number) => (
                                        <tr key={`${s.id}-${idx}`} className="text-xs hover:bg-slate-50/50">
                                            <td className="px-4 py-2.5 text-slate-500">{d.scheduledAt?.split('T')[0] || d.createdAt?.split('T')[0] || '—'}</td>
                                            <td className="px-4 py-2.5 font-semibold">{d.medicineName}</td>
                                            <td className="px-4 py-2.5">{d.dosage}</td>
                                            <td className="px-4 py-2.5">{d.route || 'PO'}</td>
                                            <td className="px-4 py-2.5">{d.instructions || 'OD'}</td>
                                            <td className="px-4 py-2.5 font-medium">{d.durationDays || 7} Days</td>
                                        </tr>
                                    ));
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* New Medication Entry Form */}
                <form onSubmit={handleSubmit}>
                    <div className="bg-teal-50/50 px-4 py-2 border-b border-t">
                        <span className="text-xs font-bold text-teal-700 uppercase tracking-wider">+ New Medication Orders</span>
                    </div>

                    <div className="border-b">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-100 border-b text-[10px] uppercase text-slate-600 font-bold">
                                <tr>
                                    <th className="px-4 py-2.5">Date Started</th>
                                    <th className="px-4 py-2.5">Drug</th>
                                    <th className="px-4 py-2.5">Each Dose</th>
                                    <th className="px-4 py-2.5">Route</th>
                                    <th className="px-4 py-2.5">Directions</th>
                                    <th className="px-4 py-2.5">Days</th>
                                    <th className="px-4 py-2.5 w-10"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {cardexData.doses.map((dose: any, idx) => (
                                    <tr key={idx} className="bg-white hover:bg-teal-50/30 transition-colors">
                                        <td className="px-3 py-2">
                                            <input type="date" value={dose.dateStarted} onChange={e => handleDoseChange(idx, 'dateStarted', e.target.value)}
                                                className="w-full p-1.5 border rounded text-xs focus:ring-teal-500 focus:border-teal-500" />
                                        </td>
                                        <td className="px-3 py-2">
                                            <input type="text" required value={dose.medicineName} onChange={e => handleDoseChange(idx, 'medicineName', e.target.value)}
                                                className="w-full p-1.5 border rounded text-xs focus:ring-teal-500 focus:border-teal-500" placeholder="e.g. TAB PCM" />
                                        </td>
                                        <td className="px-3 py-2">
                                            <input type="text" required value={dose.dosage} onChange={e => handleDoseChange(idx, 'dosage', e.target.value)}
                                                className="w-full p-1.5 border rounded text-xs focus:ring-teal-500 focus:border-teal-500" placeholder="e.g. 500mg" />
                                        </td>
                                        <td className="px-3 py-2">
                                            <select value={dose.route} onChange={e => handleDoseChange(idx, 'route', e.target.value)}
                                                className="w-full p-1.5 border rounded text-xs bg-white focus:ring-teal-500 focus:border-teal-500">
                                                <option value="PO">PO (Oral)</option>
                                                <option value="IV">IV (Intravenous)</option>
                                                <option value="IM">IM (Intramuscular)</option>
                                                <option value="SC">SC (Subcutaneous)</option>
                                            </select>
                                        </td>
                                        <td className="px-3 py-2">
                                            <select value={dose.instructions} onChange={e => handleDoseChange(idx, 'instructions', e.target.value)}
                                                className="w-full p-1.5 border rounded text-xs bg-white focus:ring-teal-500 focus:border-teal-500">
                                                <option value="OD">OD (Once daily)</option>
                                                <option value="BD">BD (Twice daily)</option>
                                                <option value="TDS">TDS (Three times)</option>
                                                <option value="SOS">SOS (As needed)</option>
                                            </select>
                                        </td>
                                        <td className="px-3 py-2">
                                            <input type="number" value={dose.durationDays || 7} min="1" max="90" onChange={e => handleDoseChange(idx, 'durationDays', e.target.value)}
                                                className="w-16 p-1.5 border rounded text-xs focus:ring-teal-500 focus:border-teal-500" />
                                        </td>
                                        <td className="px-3 py-2 text-center">
                                            {cardexData.doses.length > 1 && (
                                                <button type="button" onClick={() => removeDoseRow(idx)}
                                                    className="text-red-400 hover:text-red-600 transition-colors text-lg font-bold">×</button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div className="bg-slate-50 p-2 border-t">
                            <button type="button" onClick={addDoseRow}
                                className="text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1 transition-colors">
                                <span className="text-base leading-none">+</span> Add Medication Row
                            </button>
                        </div>
                    </div>

                    {/* Instructions / Diet / Special Advice — mirroring the physical cardex */}
                    <div className="grid grid-cols-1 md:grid-cols-2 border-b">
                        <div className="p-4 border-r border-b md:border-b-0">
                            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-2 tracking-wider border-b pb-1">Instructions / Diagnosis</label>
                            <input type="text" value={cardexData.diagnosis} onChange={e => setCardexData({...cardexData, diagnosis: e.target.value})}
                                className="w-full p-2 text-sm border-0 focus:ring-0 bg-transparent placeholder-slate-400"
                                placeholder="e.g. Thrombocytopenia eval (ITP)" />
                        </div>
                        <div className="p-4">
                            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-2 tracking-wider border-b pb-1">Diet</label>
                            <input type="text" value={cardexData.diet} onChange={e => setCardexData({...cardexData, diet: e.target.value})}
                                className="w-full p-2 text-sm border-0 focus:ring-0 bg-transparent placeholder-slate-400" placeholder="e.g. DAT" />
                        </div>
                    </div>
                    <div className="p-4 border-b">
                        <label className="text-[10px] font-bold uppercase text-slate-500 block mb-2 tracking-wider border-b pb-1">Special Advice</label>
                        <input type="text" value={cardexData.specialAdvice} onChange={e => setCardexData({...cardexData, specialAdvice: e.target.value})}
                            className="w-full p-2 text-sm border-0 focus:ring-0 bg-transparent placeholder-slate-400" placeholder="MVR, send CBC tomorrow..." />
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between p-4 bg-slate-50">
                        <div className="text-xs text-slate-400">
                            Diagnosis: <span className="font-medium text-slate-600">{cardexData.diagnosis || '—'}</span>
                            <span className="mx-2">|</span>
                            Bed No.: <span className="font-medium text-slate-600">{selectedPatientData?.bedNo || '—'}</span>
                        </div>
                        <button type="submit" disabled={saving}
                            className="px-6 py-2.5 gradient-primary text-white rounded-lg font-semibold text-sm shadow-lg shadow-teal-500/20 hover:opacity-90 transition-all disabled:opacity-50">
                            {saving ? "Saving..." : "Sign & Save Cardex"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
