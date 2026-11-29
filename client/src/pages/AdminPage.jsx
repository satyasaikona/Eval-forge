import { useEffect, useState } from 'react';
import { ShieldCheck, Users, FolderKanban, Play, Cpu } from 'lucide-react';
import { platformApi } from '../api/platformApi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { CardSkeleton } from '../components/common/Skeleton';

export function AdminPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAdmin = async () => {
    try {
      const [s, u] = await Promise.all([
        platformApi.adminGetStats(),
        platformApi.adminListUsers(),
      ]);
      setStats(s);
      setUsers(u);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load admin panel.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdmin();
  }, []);

  const toggleActive = async (targetUser) => {
    if (targetUser.id === currentUser.id) {
      toast.warning('You cannot deactivate your own admin account.');
      return;
    }
    try {
      await platformApi.adminUpdateUser(targetUser.id, { isActive: !targetUser.isActive });
      toast.success(`Updated ${targetUser.name}'s status.`);
      await loadAdmin();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to update user.');
    }
  };

  if (loading || !stats) return <CardSkeleton />;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <ShieldCheck className="w-6 h-6 text-indigo-500" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Admin Panel</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            System-wide execution metrics and user account management.
          </p>
        </div>
      </div>

      {/* System Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Registered Users</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold mt-2">{stats.totalUsers}</p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Projects</span>
            <FolderKanban className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold mt-2">{stats.totalProjects}</p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Runs</span>
            <Play className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold mt-2">{stats.totalRuns}</p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Tokens Used</span>
            <Cpu className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold mt-2">{stats.totalTokensUsed.toLocaleString()}</p>
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <th className="py-3 px-4 font-medium">User</th>
              <th className="py-3 px-4 font-medium">Role</th>
              <th className="py-3 px-4 font-medium">Projects / Runs</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-3 px-4">
                  <p className="font-medium">{u.name}</p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </td>
                <td className="py-3 px-4">
                  <Badge tone={u.role === 'ADMIN' ? 'indigo' : 'slate'}>{u.role}</Badge>
                </td>
                <td className="py-3 px-4 text-xs text-slate-500">
                  {u._count.projects} projects • {u._count.testRuns} runs
                </td>
                <td className="py-3 px-4">
                  <Badge tone={u.isActive ? 'green' : 'red'}>
                    {u.isActive ? 'Active' : 'Disabled'}
                  </Badge>
                </td>
                <td className="py-3 px-4 text-right">
                  <Button
                    size="sm"
                    variant={u.isActive ? 'danger' : 'secondary'}
                    onClick={() => toggleActive(u)}
                    disabled={u.id === currentUser.id}
                  >
                    {u.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
