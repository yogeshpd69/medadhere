"use client";

import { useEffect, useState } from "react";
import { doctorApi, supervisorApi } from "@/lib/api"; // Added supervisorApi for temporary fetch ease if testing

export default function CardexPage() {
    const [patients, setPatients] = useState<any[]>([]);
    const [selectedPatient, setSelectedPatient] = useState<string>("");
    const [loading, setLoading] = useState(true);

    const [cardexData, setCardexData] = useState({
        diagnosis: "",
        diet: "",
        specialAdvice: "",
        doses: [{ medicineName: "", dosage: "", route: "PO", instructions: "OD" }],
    });

    useEffect(() => {
        fetchPatients();
    }, []);

    const fetchPatients = async () => {
        try {
            const data = await doctorApi.getPatients();
            setPatients(data.patients);
            if (data.patients.length > 0) setSelectedPatient(data.patients[0].uid);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleDoseChange = (index: number, field: string, value: string) => {
        const newDoses = [...cardexData.doses];
        newDoses[index] = { ...newDoses[index], [field]: value };
        setCardexData({ ...cardexData, doses: newDoses });
    };

    const addDoseRow = () => {
        setCardexData({
            ...cardexData,
            doses: [...cardexData.doses, { medicineName: "", dosage: "", route: "PO", instructions: "OD" }]
        });
    };

    const removeDoseRow = (index: number) => {
        const newDoses = cardexData.doses.filter((_, i) => i !== index);
        setCardexData({ ...cardexData, doses: newDoses });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await doctorApi.createCardex({
                patientId: selectedPatient,
                ...cardexData
            });
            alert("Cardex Record Saved Successfully!");
            setCardexData({
                diagnosis: "", diet: "", specialAdvice: "",
                doses: [{ medicineName: "", dosage: "", route: "PO", instructions: "OD" }]
            });
        } catch (err) {
            alert("Failed to save Cardex");
            console.error(err);
        }
    };

    if (loading) return <div>Loading...</div>;

    return (
        <div className="flex flex-col gap-6 max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">CARDEX RECORD (Doctor)</h1>
                <p className="text-muted-foreground mt-1">Digital equivalent of the Bir Hospital Cardex record front.</p>
            </div>

            <div className="bg-white border rounded-lg shadow-sm overflow-hidden">
                {/* Header mimicking the physical paper */}
                <div className="bg-slate-50 border-b p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
                     <div className="flex-1 w-full">
                         <label className="text-xs font-semibold text-muted-foreground block mb-1">Name of the Patient *</label>
                         <select 
                            className="w-full h-10 border rounded px-3 text-sm focus:ring-teal-500"
                            value={selectedPatient}
                            onChange={(e) => setSelectedPatient(e.target.value)}
                         >
                             {patients.map(p => <option key={p.uid} value={p.uid}>{p.fullName} - {p.patientId}</option>)}
                         </select>
                     </div>
                </div>

                {/* Form Body */}
                <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-6">
                    {/* Medication Table */}
                    <div className="border rounded-md overflow-hidden">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-100 border-b text-xs uppercase text-slate-600">
                                <tr>
                                    <th className="px-4 py-3">Drug</th>
                                    <th className="px-4 py-3">Each Dose</th>
                                    <th className="px-4 py-3">Route</th>
                                    <th className="px-4 py-3">Directions</th>
                                    <th className="px-4 py-3 w-10"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {cardexData.doses.map((dose, idx) => (
                                    <tr key={idx} className="bg-white">
                                        <td className="px-4 py-2">
                                            <input type="text" required value={dose.medicineName} onChange={e => handleDoseChange(idx, 'medicineName', e.target.value)} 
                                                className="w-full p-1.5 border rounded text-xs" placeholder="e.g. TAB PCM" />
                                        </td>
                                        <td className="px-4 py-2">
                                            <input type="text" required value={dose.dosage} onChange={e => handleDoseChange(idx, 'dosage', e.target.value)} 
                                                className="w-full p-1.5 border rounded text-xs" placeholder="e.g. 500mg" />
                                        </td>
                                        <td className="px-4 py-2">
                                            <select value={dose.route} onChange={e => handleDoseChange(idx, 'route', e.target.value)} className="w-full p-1.5 border rounded text-xs bg-white">
                                                <option value="PO">PO (Oral)</option>
                                                <option value="IV">IV (Intravenous)</option>
                                                <option value="IM">IM (Intramuscular)</option>
                                                <option value="SC">SC (Subcutaneous)</option>
                                            </select>
                                        </td>
                                        <td className="px-4 py-2">
                                            <select value={dose.instructions} onChange={e => handleDoseChange(idx, 'instructions', e.target.value)} className="w-full p-1.5 border rounded text-xs bg-white">
                                                <option value="OD">OD (Once)</option>
                                                <option value="BD">BD (Twice)</option>
                                                <option value="TDS">TDS (Thrice)</option>
                                                <option value="SOS">SOS (As needed)</option>
                                            </select>
                                        </td>
                                        <td className="px-4 py-2 text-center">
                                            <button type="button" onClick={() => removeDoseRow(idx)} className="text-red-500 hover:text-red-700">✕</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div className="bg-slate-50 p-2 border-t">
                            <button type="button" onClick={addDoseRow} className="text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center">
                                + Add Medication Row
                            </button>
                        </div>
                    </div>

                    {/* Bottom Instructions mapping the physical paper */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="border rounded-md p-3">
                            <label className="text-xs font-bold uppercase block mb-2 border-b pb-1">Instructions / Diagnosis</label>
                            <input type="text" value={cardexData.diagnosis} onChange={e => setCardexData({...cardexData, diagnosis: e.target.value})} 
                                className="w-full p-2 text-sm border-0 focus:ring-0 bg-transparent placeholder-slate-400" placeholder="e.g. Thrombocytopenia eval" />
                        </div>
                        <div className="border rounded-md p-3">
                            <label className="text-xs font-bold uppercase block mb-2 border-b pb-1">Diet</label>
                            <input type="text" value={cardexData.diet} onChange={e => setCardexData({...cardexData, diet: e.target.value})} 
                                className="w-full p-2 text-sm border-0 focus:ring-0 bg-transparent placeholder-slate-400" placeholder="e.g. DAT" />
                        </div>
                        <div className="md:col-span-2 border rounded-md p-3">
                            <label className="text-xs font-bold uppercase block mb-2 border-b pb-1">Special Advice</label>
                            <input type="text" value={cardexData.specialAdvice} onChange={e => setCardexData({...cardexData, specialAdvice: e.target.value})} 
                                className="w-full p-2 text-sm border-0 focus:ring-0 bg-transparent placeholder-slate-400" placeholder="Any special care instructions..." />
                        </div>
                    </div>

                    <div className="flex justify-end pt-4 border-t">
                        <button type="submit" className="px-6 py-2 gradient-primary text-white rounded-md font-semibold text-sm shadow-md">
                            Sign & Save Cardex
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
