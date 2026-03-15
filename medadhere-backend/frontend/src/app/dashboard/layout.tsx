"use client";

import Link from "next/link";
import { ReactNode, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { nurseApi, supervisorApi } from "@/lib/api";

export default function DashboardLayout({ children }: { children: ReactNode }) {
    const router = useRouter();
    const [role, setRole] = useState<string | null>(null);
    const [userName, setUserName] = useState("User");

    useEffect(() => {
        const storedRole = localStorage.getItem("role");
        if (!storedRole) {
            router.push("/");
        } else {
            setRole(storedRole);
            fetchUser(storedRole);
        }
    }, [router]);

    const fetchUser = async (userRole: string) => {
        try {
            if (userRole === "nurse") {
                const res = await nurseApi.getProfile();
                setUserName(res.nurse.fullName || "Nurse");
            } else if (userRole === "supervisor") {
                const res = await supervisorApi.getProfile();
                setUserName(res.supervisor.fullName || res.supervisor.name || "Supervisor");
            }
        } catch (err) {
            console.error("Failed to fetch profile", err);
        }
    };

    const handleSignOut = () => {
        localStorage.clear();
        router.push("/");
    };

    if (!role) return null;

    return (
        <div className="flex h-screen bg-background text-foreground overflow-hidden">
            {/* Sidebar Navigation */}
            <aside className="w-64 flex-shrink-0 border-r bg-card relative z-20 flex flex-col shadow-sm">
                <div className="p-6">
                    <h2 className="text-2xl font-bold gradient-text tracking-tight">MedAdhere</h2>
                    <p className="text-xs text-muted-foreground mt-1 font-medium uppercase">{role} PORTAL</p>
                </div>

                <nav className="flex-1 px-4 space-y-2 mt-4 overflow-y-auto">
                    <NavItem href="/dashboard" label="Overview" icon="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                    
                    {role === "supervisor" && (
                        <>
                            <NavItem href="/dashboard/nurses" label="Nurses" icon="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            <NavItem href="/dashboard/doctors" label="Doctors" icon="M16 7a4 4 0 11-8 0 4 4 0 018 0zm-4 7a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            <NavItem href="/dashboard/patients" label="Patients" icon="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            <NavItem href="/dashboard/schedules" label="Global Schedules" icon="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </>
                    )}

                    {role === "nurse" && (
                        <>
                            <NavItem href="/dashboard/nurse-cardex" label="Nurse Cardex" icon="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1.01.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            <NavItem href="/dashboard/notifications" label="Notifications" icon="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                        </>
                    )}

                    {role === "doctor" && (
                        <NavItem href="/dashboard/cardex" label="Fill Cardex" icon="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    )}

                    <NavItem href="/dashboard/reports" label="Reports" icon="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </nav>

                <div className="p-4 mt-auto border-t border-border/50">
                    <button 
                        onClick={handleSignOut}
                        className="flex items-center gap-3 px-4 py-3 w-full rounded-xl text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col h-full bg-background relative">
                <header className="h-16 flex items-center justify-between px-8 border-b border-border bg-card z-10 sticky top-0 shadow-sm">
                    <div className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                        <span>Green Valley Hospital</span>
                        <span className="h-1.5 w-1.5 rounded-full bg-teal-500 animate-pulse"></span>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-teal-400 to-blue-500 text-white flex items-center justify-center font-bold text-sm shadow-sm ring-2 ring-background">
                            {userName ? userName[0] : "U"}
                        </div>
                        <span className="text-sm font-semibold">{userName}</span>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto p-8 relative z-0">
                    {children}
                </div>
            </main>
        </div>
    );
}

function NavItem({ href, label, icon }: { href: string; label: string; icon: string }) {
    return (
        <Link
            href={href}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 
        text-muted-foreground hover:bg-primary/10 hover:text-primary 
        hover:shadow-[inset_2px_0_0_0_var(--primary)]`}
        >
            <svg className="w-5 h-5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={icon} />
            </svg>
            {label}
        </Link>
    );
}
