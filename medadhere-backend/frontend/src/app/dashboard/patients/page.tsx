export default function PatientsPage() {
    return (
        <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Patient Registry</h1>
                    <p className="text-muted-foreground mt-1">Manage patients, assignments, and adherence reports.</p>
                </div>
                <button className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 bg-foreground text-background shadow-sm hover:opacity-90">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    Admit Patient
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                <PatientCard name="Ram Bahadur Thapa" id="P001" age={45} blood="B+" condition="Type 2 Diabetes" status="Critical" adherence={82} />
                <PatientCard name="Gita Sharma" id="P002" age={62} blood="A-" condition="Hypertension" status="Stable" adherence={95} />
                <PatientCard name="Hari Krishna" id="P003" age={28} blood="O+" condition="Asthma" status="Stable" adherence={100} />
                <PatientCard name="Suman Gurung" id="P004" age={51} blood="AB+" condition="Post-Surgery" status="Critical" adherence={40} />
            </div>
        </div>
    );
}

function PatientCard({ name, id, age, blood, condition, status, adherence }: { name: string, id: string, age: number, blood: string, condition: string, status: string, adherence: number }) {
    const isGood = adherence >= 90;
    const isWarn = adherence >= 70 && adherence < 90;

    return (
        <div className="glass-card p-6 flex flex-col gap-4 group hover:shadow-2xl hover:shadow-teal-500/10 transition-all duration-300">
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
                <span className={`px-2 py-0.5 text-xs font-bold rounded-full border ${status === 'Stable'
                        ? 'bg-teal-500/10 text-teal-600 border-teal-500/20'
                        : 'bg-red-500/10 text-red-600 border-red-500/20'
                    }`}>
                    {status}
                </span>
            </div>

            <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm mt-2 p-3 rounded-lg bg-muted/40">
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

            <div className="mt-4 pt-4 border-t border-border/50 flex gap-3">
                <button className="flex-1 py-1.5 text-sm font-medium rounded-md bg-muted/50 hover:bg-muted text-foreground transition-colors">
                    Schedule
                </button>
                <button className="flex-1 py-1.5 text-sm font-medium rounded-md bg-muted/50 hover:bg-muted text-foreground transition-colors">
                    Reports
                </button>
            </div>
        </div>
    );
}
