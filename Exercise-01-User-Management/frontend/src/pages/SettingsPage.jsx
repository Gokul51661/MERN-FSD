import { Database, Info, Lock, Server } from 'lucide-react';

export default function SettingsPage() {
  const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Settings</h2>
        <p className="mt-1 text-sm text-slate-500">
          Application overview and environment summary (visual section only).
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm text-indigo-800">
        <Info className="mt-0.5 h-[18px] w-[18px] shrink-0 text-indigo-600" />
        <p>
          This settings panel is a visual overview for T.I.M.E MERN FSD Exercise 01. Configuration
          values are controlled through separate frontend and backend <code>.env</code> files.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <Server className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">API Endpoint</h3>
              <p className="text-xs text-slate-500">Configured via VITE_API_BASE_URL</p>
            </div>
          </div>
          <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700">
            {apiUrl}
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Database Engine</h3>
              <p className="text-xs text-slate-500">Backend persistence layer</p>
            </div>
          </div>
          <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
            MongoDB with Mongoose ODM (unique email index & timestamps)
          </p>
        </div>

        <div className="card p-5 md:col-span-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Security Controls</h3>
              <p className="text-xs text-slate-500">Active protections across REST endpoints</p>
            </div>
          </div>
          <ul className="mt-4 grid grid-cols-1 gap-2 text-sm text-slate-600 sm:grid-cols-2">
            <li className="rounded-lg bg-slate-50 px-3 py-2">bcryptjs salted password hashing</li>
            <li className="rounded-lg bg-slate-50 px-3 py-2">Password exclusion on all API responses</li>
            <li className="rounded-lg bg-slate-50 px-3 py-2">Strict server-side input validation</li>
            <li className="rounded-lg bg-slate-50 px-3 py-2">CORS restricted to configured origin</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
