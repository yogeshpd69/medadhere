"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authApi } from "@/lib/api";

export default function Home() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("supervisor");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await authApi.login({ id: email, password, role });
      localStorage.setItem("idToken", data.idToken || data.accessToken);
      localStorage.setItem("role", data.role || role);
      localStorage.setItem("uid", data.uid);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center relative overflow-hidden bg-background">
      {/* Dynamic Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-teal-500/20 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/20 rounded-full blur-[120px]" />

      <div className="z-10 w-full max-w-6xl px-5 xl:px-0 grid lg:grid-cols-2 gap-12 items-center">

        {/* Left Column: Hero Copy */}
        <div className="flex flex-col gap-6 animate-in slide-in-from-left-8 fade-in duration-1000">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 text-teal-600 dark:text-teal-400 text-sm font-medium w-fit border border-teal-500/20">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
            </span>
            System Online
          </div>

          <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-foreground">
            Monitor Adherence <br />
            <span className="gradient-text">Intelligently.</span>
          </h1>

          <p className="text-lg text-muted-foreground max-w-xl">
            Cloud-based Medication Adherence Monitoring platform for modern hospitals.
            Streamline workflows, empower nurses, and improve patient health outcomes.
          </p>
        </div>

        {/* Right Column: Login Card (Glassmorphism) */}
        <div className="glass-card p-8 sm:p-10 flex flex-col gap-6 w-full max-w-md mx-auto animate-in slide-in-from-right-8 fade-in duration-1000 delay-150">
          <div className="flex flex-col items-center text-center pb-2">
            <div className="w-16 h-16 bg-gradient-to-tr from-teal-500 to-blue-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-teal-500/30">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                <path d="M12 5 9.04 7.96a2.17 2.17 0 0 0 0 3.08v0c.82.82 2.13.85 3 .07l2.07-1.9a2.82 2.82 0 0 1 3.79 0l2.96 2.66" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-foreground capitalize">{role} Portal</h2>
            <p className="text-sm text-muted-foreground mt-1">Authenticate to manage your hospital</p>
          </div>

          <form className="flex flex-col gap-4" onSubmit={handleLogin}>
            {error && <div className="p-3 text-sm rounded bg-red-500/10 text-red-500 border border-red-500/20">{error}</div>}
            
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none text-foreground">Select Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="flex h-11 w-full rounded-xl border border-input bg-card/50 px-4 py-2 text-sm focus:ring-2 focus:ring-teal-500 transition-all font-medium"
              >
                <option value="supervisor">Supervisor</option>
                <option value="nurse">Nurse</option>
                <option value="doctor">Doctor</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium leading-none text-foreground">
                {role === 'nurse' ? 'Nurse ID' : role === 'doctor' ? 'Doctor ID' : 'Email Address'}
              </label>
              <input
                type={['nurse', 'doctor'].includes(role) ? "text" : "email"}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex h-11 w-full rounded-xl border border-input bg-card/50 px-4 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all font-medium"
                placeholder={role === 'nurse' ? "e.g. N001" : role === 'doctor' ? "e.g. D001" : "admin@hospital.com"}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium leading-none text-foreground">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="flex h-11 w-full rounded-xl border border-input bg-card/50 px-4 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all font-medium"
                placeholder="••••••••"
              />
            </div>

            <button 
              disabled={loading}
              className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-11 px-8 mt-2 gradient-primary hover:opacity-90 shadow-md shadow-teal-500/20 active:scale-[0.98]">
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </form>

        </div>
      </div>
    </main>
  );
}
