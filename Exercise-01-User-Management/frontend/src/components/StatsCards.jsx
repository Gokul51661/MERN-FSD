import { Clock, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { isRecentlyCreated } from '../utils/formatters';

export default function StatsCards({ users = [] }) {
  const totalUsers = users.length;
  const adminUsers = users.filter((user) => user.role === 'ADMIN').length;
  const regularUsers = users.filter((user) => user.role === 'USER').length;
  const recentUsers = users.filter((user) => isRecentlyCreated(user.createdAt, 7)).length;

  const stats = [
    {
      label: 'Total Users',
      value: totalUsers,
      subtitle: 'Registered accounts',
      icon: Users,
      iconBg: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Admin Users',
      value: adminUsers,
      subtitle: totalUsers ? `${Math.round((adminUsers / totalUsers) * 100)}% of total` : 'Privileged role',
      icon: ShieldCheck,
      iconBg: 'bg-violet-50 text-violet-600',
    },
    {
      label: 'Regular Users',
      value: regularUsers,
      subtitle: totalUsers ? `${Math.round((regularUsers / totalUsers) * 100)}% of total` : 'Standard role',
      icon: UserCheck,
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Recently Created',
      value: recentUsers,
      subtitle: 'Added in last 7 days',
      icon: Clock,
      iconBg: 'bg-sky-50 text-sky-600',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className="card flex items-start justify-between p-5 transition-shadow duration-150 hover:shadow-md"
          >
            <div>
              <p className="text-sm font-medium text-slate-500">{stat.label}</p>
              <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{stat.subtitle}</p>
            </div>
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.iconBg}`}>
              <Icon className="h-5 w-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
