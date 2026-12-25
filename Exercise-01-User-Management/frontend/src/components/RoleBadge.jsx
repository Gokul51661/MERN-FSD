import { ShieldCheck, User } from 'lucide-react';

export default function RoleBadge({ role }) {
  const isAdmin = role === 'ADMIN';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        isAdmin
          ? 'bg-indigo-50 text-indigo-700 ring-indigo-600/20'
          : 'bg-slate-100 text-slate-700 ring-slate-500/20'
      }`}
    >
      {isAdmin ? <ShieldCheck className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
      {role}
    </span>
  );
}
