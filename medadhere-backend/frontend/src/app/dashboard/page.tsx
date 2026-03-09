export default function DashboardOverview() {
    return (
        <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">

            <div>
                <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
                <p className="text-muted-foreground mt-1">Real-time hospital adherence monitoring and staff assignments.</p>
            </div>

            {/* KPI Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Active Patients" value="124" trend="+4%" intent="primary" />
                <StatCard title="On-Duty Nurses" value="32" trend="stable" intent="secondary" />
                <StatCard title="Doses Administered" value="892" trend="+12%" subtitle="Today's count" intent="accent" />
                <StatCard title="Overdue Alerts" value="3" trend="-2" subtitle="Requires Attention" intent="destructive" />
            </div>

            {/* Main Layout Grid */}
            <div className="grid lg:grid-cols-3 gap-6">

                {/* Recent Assignments Widget */}
                <div className="glass-card p-6 lg:col-span-2 flex flex-col gap-4">
                    <div className="flex justify-between items-center">
                        <h3 className="font-semibold text-lg">Active Nurse-Patient Assignments</h3>
                        <button className="text-sm font-medium text-teal-600 hover:text-teal-700 dark:text-teal-400">View All</button>
                    </div>

                    <div className="relative overflow-x-auto rounded-xl border border-border/50 bg-white/40 dark:bg-slate-900/40">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border/50">
                                <tr>
                                    <th className="px-6 py-4 rounded-tl-xl font-medium">Nurse</th>
                                    <th className="px-6 py-4 font-medium">Patient</th>
                                    <th className="px-6 py-4 font-medium">Shift</th>
                                    <th className="px-6 py-4 font-medium rounded-tr-xl">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/50">
                                <TableRow nurse="Sita Sharma" patient="Ram Bahadur Thapa" shift="Morning" status="active" />
                                <TableRow nurse="Anita Rai" patient="Gopal Karki" shift="Morning" status="active" />
                                <TableRow nurse="Bishnu Gurung" patient="Maya Devi" shift="Evening" status="pending" />
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Adherence Trends Widget */}
                <div className="glass-card p-6 flex flex-col gap-4">
                    <h3 className="font-semibold text-lg">Daily Adherence Rate</h3>

                    <div className="flex-1 flex flex-col items-center justify-center min-h-[250px] relative">
                        <div className="absolute inset-0 bg-gradient-to-t from-teal-500/10 to-transparent rounded-full blur-[40px] opacity-50" />
                        <div className="relative flex flex-col items-center justify-center w-48 h-48 rounded-full border-[12px] border-teal-500 border-r-teal-500/20 shadow-[inset_0_4px_20px_rgba(0,0,0,0.1)] bg-white/80 dark:bg-slate-900/80">
                            <span className="text-4xl font-extrabold gradient-text">88%</span>
                            <span className="text-xs text-muted-foreground mt-1 font-medium tracking-wide uppercase">On Time</span>
                        </div>
                        <p className="text-sm text-center text-muted-foreground mt-4 px-4 font-medium">
                            Overall adherence has improved by 4% this month.
                        </p>
                    </div>
                </div>

            </div>
        </div>
    );
}

function StatCard({ title, value, trend, subtitle, intent }: { title: string, value: string, trend: string, subtitle?: string, intent: 'primary' | 'secondary' | 'accent' | 'destructive' }) {
    const colors = {
        primary: "border-l-teal-500 text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/20",
        secondary: "border-l-blue-500 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/20",
        accent: "border-l-violet-500 text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/20",
        destructive: "border-l-red-500 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20"
    };

    return (
        <div className={`glass-card p-6 border-l-4 ${colors[intent]} hover:-translate-y-1 transition-transform duration-300 relative overflow-hidden group`}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-current opacity-[0.03] rounded-full blur-2xl group-hover:opacity-[0.08] transition-opacity" />
            <h4 className="text-sm font-medium text-muted-foreground">{title}</h4>
            <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-foreground">{value}</span>
                {trend && (
                    <span className={`text-xs font-semibold ${trend.startsWith('+') ? 'text-teal-500' : trend.startsWith('-') ? 'text-red-500' : 'text-slate-500'}`}>
                        {trend}
                    </span>
                )}
            </div>
            {(subtitle || trend) && (
                <p className="text-xs text-muted-foreground mt-2">{subtitle || 'Compared to last week'}</p>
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
