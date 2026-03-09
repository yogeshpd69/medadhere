export default function ReportsPage() {
    return (
        <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Reports & Documents</h1>
                    <p className="text-muted-foreground mt-1">Upload and manage hospital billing and lab reports for patients.</p>
                </div>
                <button className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 gradient-primary shadow-sm hover:opacity-90">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                    Upload Document
                </button>
            </div>

            <div className="glass-card p-8 flex flex-col items-center justify-center text-center min-h-[400px] border-dashed border-2 border-border/60 bg-muted/10 hover:bg-muted/30 transition-colors cursor-pointer group">
                <div className="w-20 h-20 bg-teal-500/10 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <svg className="w-10 h-10 text-teal-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                </div>
                <h3 className="text-xl font-semibold mb-2">Drag and drop documents here</h3>
                <p className="text-muted-foreground max-w-md">
                    Supported file types: PDF, JPG, PNG. Maximum file size 10MB. Uploaded documents will be immediately available in the patient&apos;s app.
                </p>
                <button className="mt-6 font-medium text-teal-600 dark:text-teal-400 hover:underline underline-offset-4">
                    Browse Files
                </button>
            </div>

            <div className="mt-4">
                <h3 className="font-semibold text-lg mb-4">Recent Uploads</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <DocCard type="Lab Report" name="Blood Test Results - Ram Bahadur" date="Today, 09:42 AM" />
                    <DocCard type="Billing" name="Discharge Summary - Hari" date="Yesterday, 04:15 PM" />
                    <DocCard type="Image" name="X-Ray Scan - Gita" date="Oct 24, 11:30 AM" />
                </div>
            </div>
        </div>
    );
}

function DocCard({ type, name, date }: { type: string, name: string, date: string }) {
    return (
        <div className="glass-card p-4 flex items-center gap-4 hover:border-teal-500/50 transition-colors cursor-pointer group">
            <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center shrink-0 group-hover:bg-teal-500/10 transition-colors">
                <svg className="w-6 h-6 text-muted-foreground group-hover:text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex justify-between">
                    <span className="text-xs font-semibold text-teal-600 dark:text-teal-400 uppercase tracking-wider">{type}</span>
                </div>
                <h4 className="text-sm font-medium text-foreground truncate mt-0.5">{name}</h4>
                <p className="text-xs text-muted-foreground mt-1">{date}</p>
            </div>
        </div>
    );
}
