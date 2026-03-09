export default function NursesPage() {
    return (
        <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Nurse Management</h1>
                    <p className="text-muted-foreground mt-1">View and manage all registered nursing staff.</p>
                </div>
                <button className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 gradient-primary shadow-sm hover:opacity-90">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    Add New Nurse
                </button>
            </div>

            <div className="glass-card flex flex-col w-full overflow-hidden">
                {/* Table Header / Filters */}
                <div className="p-4 border-b border-border/50 flex flex-col sm:flex-row gap-4 justify-between items-center bg-muted/20">
                    <div className="relative w-full sm:max-w-xs">
                        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                        <input
                            type="text"
                            placeholder="Search nurses by name or ID..."
                            className="flex h-9 w-full rounded-md border border-input bg-background/50 pl-9 pr-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground font-medium">Department:</span>
                        <select className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-background/50 px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50">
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
                        <thead className="text-xs text-muted-foreground uppercase bg-muted/30">
                            <tr>
                                <th className="px-6 py-4 font-semibold">Nurse Profile</th>
                                <th className="px-6 py-4 font-semibold">ID</th>
                                <th className="px-6 py-4 font-semibold">Contact</th>
                                <th className="px-6 py-4 font-semibold">Department</th>
                                <th className="px-6 py-4 font-semibold text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                            <NurseRow name="Sita Sharma" id="N001" email="sita@hospital.com" phone="9841000001" dept="Ward 3" />
                            <NurseRow name="Anita Rai" id="N002" email="anita@hospital.com" phone="9841000005" dept="ICU" />
                            <NurseRow name="Bishnu Gurung" id="N003" email="bishnu@hospital.com" phone="9841000009" dept="Emergency" />
                            <NurseRow name="Reecha Thapa" id="N004" email="reecha@hospital.com" phone="9841000012" dept="Ward 1" />
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

function NurseRow({ name, id, email, phone, dept }: { name: string, id: string, email: string, phone: string, dept: string }) {
    return (
        <tr className="hover:bg-muted/30 transition-colors group">
            <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-400 to-blue-500 text-white flex items-center justify-center font-bold text-sm shadow-sm">
                        {name.charAt(0)}
                    </div>
                    <div>
                        <div className="font-semibold text-foreground">{name}</div>
                        <div className="text-xs text-muted-foreground">Active Since 2023</div>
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
                <button className="text-muted-foreground hover:text-teal-600 dark:hover:text-teal-400 transition-colors p-2 opacity-0 group-hover:opacity-100 focus:opacity-100">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                </button>
            </td>
        </tr>
    );
}
