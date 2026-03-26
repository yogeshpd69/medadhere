"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { nurseApi, supervisorApi } from "@/lib/api";

export default function DashboardOverview() {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [role, setRole] = useState<string | null>(null);
    const [patientsCount, setPatientsCount] = useState(0);
    const [doctorsCount, setDoctorsCount] = useState(0);

    useEffect(() => {
        const storedRole = localStorage.getItem("role");
        setRole(storedRole);
        fetchData(storedRole);
    }, []);

    const fetchData = async (userRole: string | null) => {
        try {
            if (userRole === "nurse") {
                const [pendingRes, patientsRes] = await Promise.all([
                    nurseApi.getTodayPending(),
                    nurseApi.getMyPatients()
                ]);
                setData({ pending: pendingRes.pending });
                setPatientsCount(patientsRes.patients.length);
            } else {
                const [overviewRes, nursesRes, doctorsRes, patientsRes] = await Promise.all([
                    supervisorApi.getOverview(),
                    supervisorApi.getNurses(),
                    supervisorApi.getDoctors(),
                    supervisorApi.getPatients()
                ]);
                setData({ 
                    assignments: overviewRes.assignments,
                    nursesTotal: nursesRes.nurses?.length || 0,
                    nursesActive: nursesRes.nurses?.filter((n: any) => n.active).length || 0,
                    doctorsTotal: doctorsRes.doctors?.length || 0,
                    patientsTotal: patientsRes.patients?.length || 0,
                    avgAdherence: "Loading..." // Initial state
                });

                // Fetch adherence data asynchronously so it doesn't block the main dashboard load
                (async () => {
                    let totalAdherence = 0;
                    let adherenceCount = 0;
                    const activePatients = patientsRes.patients?.filter((p: any) => p.active) || [];
                    
                    for (const p of activePatients) {
                        try {
                            const adData = await supervisorApi.getPatientAdherence(p.uid);
                            if (adData && adData.adherenceRate && adData.adherenceRate !== "N/A") {
                                totalAdherence += parseFloat(adData.adherenceRate);
                                adherenceCount++;
                            }
                        } catch (err) { /* ignore individual failures */ }
                    }
                    
                    const avgAdherence = adherenceCount > 0 ? (totalAdherence / adherenceCount).toFixed(1) : "N/A";
                    setData((prev: any) => ({ ...prev, avgAdherence }));
                })();
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div>
                <h1 className="text-3xl font-bold tracking-tight capitalize">{role} Overview</h1>
                <p className="text-muted-foreground mt-1">
                    {role === 'nurse' ? "Today's medication task list and patient status." : "Real-time hospital adherence monitoring and staff assignments."}
                </p>
            </div>

            {/* KPI Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {role === 'nurse' ? (
                    <>
                        <StatCard title="My Patients" value={patientsCount.toString()} trend="+0" intent="primary" />
                        <StatCard title="Pending Doses" value={data?.pending?.length?.toString() || "0"} trend="-0" intent="destructive" />
                        <StatCard title="Completed Today" value="--" trend="stable" intent="accent" />
                        <StatCard title="Alerts" value="0" trend="stable" intent="secondary" />
                    </>
                ) : (
                    <>
                        <StatCard title="Active Assignments" value={data?.assignments?.length?.toString() || "0"} trend="" intent="primary" />
                        <StatCard title="On-Duty Nurses" value={data?.nursesActive?.toString() || "0"} trend="" subtitle={`Out of ${data?.nursesTotal || 0} total`} intent="secondary" />
                        <StatCard title="Registered Doctors" value={data?.doctorsTotal?.toString() || "0"} trend="" subtitle="Total active and inactive" intent="accent" />
                        <StatCard title="Admitted Patients" value={data?.patientsTotal?.toString() || "0"} trend="" subtitle="Total registered" intent="destructive" />
                    </>
                )}
            </div>

            {/* Main Layout Grid */}
            <div className="grid lg:grid-cols-3 gap-6">

                {/* Left Column Widget */}
                <div className="glass-card p-6 lg:col-span-2 flex flex-col gap-4">
                    <div className="flex justify-between items-center">
                        <h3 className="font-semibold text-lg">{role === 'nurse' ? "Upcoming Doses" : "Active Nurse-Patient Assignments"}</h3>
                        <Link href="/dashboard/nurses" className="text-sm font-medium text-teal-600 hover:text-teal-700 dark:text-teal-400">View All</Link>
                    </div>

                    <div className="relative overflow-x-auto rounded-xl border border-border bg-white shadow-sm">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-muted-foreground uppercase bg-slate-50 border-b border-border">
                                {role === 'nurse' ? (
                                    <tr>
                                        <th className="px-6 py-4 rounded-tl-xl font-medium">Patient</th>
                                        <th className="px-6 py-4 font-medium">Medicine</th>
                                        <th className="px-6 py-4 font-medium">Dosage</th>
                                        <th className="px-6 py-4 font-medium rounded-tr-xl">Time</th>
                                    </tr>
                                ) : (
                                    <tr>
                                        <th className="px-6 py-4 rounded-tl-xl font-medium">Nurse</th>
                                        <th className="px-6 py-4 font-medium">Patient</th>
                                        <th className="px-6 py-4 font-medium">Shift</th>
                                        <th className="px-6 py-4 font-medium rounded-tr-xl">Status</th>
                                    </tr>
                                )}
                            </thead>
                            <tbody className="divide-y divide-border/50">
                                {loading ? (
                                    <tr><td colSpan={4} className="px-6 py-4 text-center italic text-muted-foreground">Loading...</td></tr>
                                ) : role === 'nurse' ? (
                                    data?.pending?.length > 0 ? (
                                        data.pending.map((p: any) => p.doses.map((d: any) => (
                                            <tr key={d.doseId} className="hover:bg-muted/30 transition-colors">
                                                <td className="px-6 py-4 font-medium">{p.patientName}</td>
                                                <td className="px-6 py-4 font-medium text-teal-600">{d.medicineName}</td>
                                                <td className="px-6 py-4">{d.dosage}</td>
                                                <td className="px-6 py-4 font-semibold">
                                                    {new Date(d.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    <span className={`ml-2 px-2 py-0.5 text-xs rounded-full ${d.status === 'taken' ? 'bg-green-100 text-green-700' : d.status === 'missed' ? 'bg-red-100 text-red-700' : d.status === 'delayed' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                                                        {d.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        )))
                                    ) : (
                                        <tr><td colSpan={4} className="px-6 py-4 text-center italic text-muted-foreground">No pending doses for today.</td></tr>
                                    )
                                ) : data?.assignments?.length > 0 ? (
                                    data.assignments.map((a: any) => (
                                        <TableRow key={a.id} nurse={a.nurseName} patient={a.patientName} shift={a.shift} status={a.active ? "active" : "pending"} />
                                    ))
                                ) : (
                                    <tr><td colSpan={4} className="px-6 py-4 text-center italic text-muted-foreground">No active assignments.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Right Column Widget */}
                <div className="glass-card p-6 flex flex-col gap-4">
                    <h3 className="font-semibold text-lg">{role === 'nurse' ? "Quick Actions" : "Daily Adherence Rate"}</h3>
                    
                    {role === 'nurse' ? (
                        <div className="flex flex-col gap-3 mt-2">
                             <Link href="/dashboard/nurse-cardex" className="p-4 rounded-xl border border-teal-500/20 bg-teal-500/5 hover:bg-teal-500/10 transition-colors group">
                                <p className="font-bold text-teal-700">Open Cardex</p>
                                <p className="text-xs text-teal-600/70 mt-1">Log medication administration</p>
                             </Link>
                             <div className="p-4 rounded-xl border border-border bg-card/50 opacity-50 cursor-not-allowed">
                                <p className="font-bold">Add Clinical Note</p>
                                <p className="text-xs mt-1">Record observations</p>
                             </div>
                             <div className="p-4 rounded-xl border border-border bg-card/50 opacity-50 cursor-not-allowed">
                                <p className="font-bold">Patient Vitals</p>
                                <p className="text-xs mt-1">Update BP, Temp, etc.</p>
                             </div>
                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center min-h-[250px] relative">
                            <div className="absolute inset-0 bg-gradient-to-t from-teal-500/10 to-transparent rounded-full blur-[40px] opacity-20 dark:opacity-50" />
                            <div className={`relative flex flex-col items-center justify-center w-48 h-48 rounded-full border-[12px] shadow-[inset_0_4px_20px_rgba(0,0,0,0.1)] bg-white/90 dark:bg-slate-900/80 transition-all duration-1000 ${
                                data?.avgAdherence === "Loading..." ? "border-slate-200 animate-pulse" :
                                data?.avgAdherence !== "N/A" && parseFloat(data?.avgAdherence) >= 90 ? "border-teal-400" :
                                data?.avgAdherence !== "N/A" && parseFloat(data?.avgAdherence) >= 70 ? "border-amber-400" :
                                data?.avgAdherence !== "N/A" ? "border-red-400" : "border-slate-200"
                            }`}>
                                <span className={`text-5xl font-extrabold ${
                                    data?.avgAdherence === "Loading..." ? "text-slate-400 text-2xl" :
                                    data?.avgAdherence !== "N/A" && parseFloat(data?.avgAdherence) >= 90 ? "text-teal-600 dark:text-teal-400" :
                                    data?.avgAdherence !== "N/A" && parseFloat(data?.avgAdherence) >= 70 ? "text-amber-600 dark:text-amber-400" :
                                    data?.avgAdherence !== "N/A" ? "text-red-600 dark:text-red-400" : "text-slate-400"
                                }`}>
                                    {data?.avgAdherence !== "N/A" && data?.avgAdherence !== "Loading..." ? `${Math.round(parseFloat(data?.avgAdherence))}%` : data?.avgAdherence || "N/A"}
                                </span>
                                <span className="text-xs text-muted-foreground mt-1 font-medium tracking-wide uppercase">
                                    {data?.avgAdherence === "Loading..." ? "Calculating" : data?.avgAdherence !== "N/A" ? "Hospital Avg" : "No Data"}
                                </span>
                            </div>
                            <p className="text-sm text-center text-muted-foreground mt-4 px-4 font-medium">
                                {data?.avgAdherence === "Loading..." ? "Fetching recent logs..." : data?.avgAdherence !== "N/A" ? "Based on daily logs of all active patients." : "Adherence metrics are currently unavailable."}
                            </p>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}

function StatCard({ title, value, trend, subtitle, intent }: { title: string, value: string, trend: string, subtitle?: string, intent: 'primary' | 'secondary' | 'accent' | 'destructive' }) {
    const intents = {
        primary: "border-l-primary text-primary bg-primary/5",
        secondary: "border-l-secondary text-secondary bg-secondary/5",
        accent: "border-l-accent text-accent bg-accent/5",
        destructive: "border-l-destructive text-destructive bg-destructive/5"
    };

    return (
        <div className={`glass-card p-6 border-l-4 ${intents[intent]} hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group`}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-current opacity-[0.03] rounded-full blur-2xl group-hover:opacity-[0.08] transition-opacity" />
            <h4 className="text-sm font-semibold tracking-wide uppercase opacity-70 mb-1">{title}</h4>
            <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-foreground">{value}</span>
                {trend && (
                    <span className={`text-xs font-bold px-1.5 py-0.5 rounded-md ${trend.startsWith('+') ? 'bg-teal-500/10 text-teal-600' : trend.startsWith('-') ? 'bg-red-500/10 text-red-600' : 'bg-slate-500/10 text-slate-600'}`}>
                        {trend}
                    </span>
                )}
            </div>
            {(subtitle || trend) && (
                <p className="text-xs text-muted-foreground mt-3 font-medium">{subtitle || 'Compared to last week'}</p>
            )}
        </div>
    );
}

function TableRow({ nurse, patient, shift, status }: { nurse: string, patient: string, shift: string, status: string }) {
    return (
        <tr className="hover:bg-muted/30 transition-colors">
            <td className="px-6 py-4 font-medium whitespace-nowrap">{nurse}</td>
            <td className="px-6 py-4 font-medium whitespace-nowrap text-muted-foreground">{patient}</td>
            <td className="px-6 py-4 whitespace-nowrap text-muted-foreground">{shift}</td>
            <td className="px-6 py-4 whitespace-nowrap">
                <span className={`px-3 py-1 text-xs font-medium rounded-full ${status === 'active'
                        ? 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20'
                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                    }`}>
                    {status === 'active' ? 'Active' : 'Pending'}
                </span>
            </td>
        </tr>
    );
}
