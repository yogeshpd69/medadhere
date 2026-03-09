export default function SchedulesPage() {
    return (
        <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Medication Schedules</h1>
                    <p className="text-muted-foreground mt-1">Create and manage patient medication timings.</p>
                </div>
                <button className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 bg-foreground text-background shadow-sm hover:opacity-90">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    Add Recipe
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {/* Sample Schedule Cards */}
                <ScheduleCard patient="Ram Bahadur Thapa" med="Metformin 500mg" time="08:00 AM" shift="Morning" freq="Daily" />
                <ScheduleCard patient="Gita Sharma" med="Amlodipine 5mg" time="08:00 AM" shift="Morning" freq="Daily" />
                <ScheduleCard patient="Suman Gurung" med="Amoxicillin 250mg" time="02:00 PM" shift="Evening" freq="8 Hourly" />
                <ScheduleCard patient="Hari Krishna" med="Salbutamol" time="As Needed" shift="Any" freq="PRN" />
                <ScheduleCard patient="Ram Bahadur Thapa" med="Insulin" time="08:00 PM" shift="Night" freq="Daily" />
            </div>
        </div>
    );
}

function ScheduleCard({ patient, med, time, shift, freq }: { patient: string, med: string, time: string, shift: string, freq: string }) {
    return (
        <div className="glass-card p-5 border-t-4 border-t-blue-500 hover:-translate-y-1 transition-transform duration-300 relative group overflow-hidden">
            <div className="absolute -right-6 -top-6 w-24 h-24 bg-blue-500/10 rounded-full blur-xl group-hover:bg-blue-500/20 transition-colors" />

            <div className="flex justify-between items-start mb-4">
                <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400">
                    {shift} Shift
                </span>
                <button className="text-muted-foreground hover:text-foreground">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" /></svg>
                </button>
            </div>

            <h3 className="font-semibold text-lg text-foreground line-clamp-1">{patient}</h3>
            <p className="text-sm font-medium text-teal-600 dark:text-teal-400 mb-4">{med}</p>

            <div className="flex items-center gap-2 text-sm font-medium bg-muted/40 p-2.5 rounded-lg border border-border/50">
                <svg className="w-4 h-4 text-teal-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                {time} • <span className="text-muted-foreground font-normal">{freq}</span>
            </div>
        </div>
    );
}
