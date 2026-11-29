import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  FileCode2,
  CheckSquare,
  Play,
  ArrowRight,
  Plus,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { platformApi } from '../api/platformApi';
import { useToast } from '../context/ToastContext';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { CardSkeleton } from '../components/common/Skeleton';

export function DashboardPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    platformApi
      .getAnalytics()
      .then(setData)
      .catch((err) => toast.error(err.friendlyMessage || 'Failed to load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  const { kpis, runTrends, failureDistribution, recentRuns } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Real-time overview of your AI testing projects, pass rates, and recent evaluations.
          </p>
        </div>
        <Link to="/projects">
          <Button size="sm">
            <Plus className="w-4 h-4" />
            Manage Projects
          </Button>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Total Projects</span>
            <FolderKanban className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold mt-2">{kpis.totalProjects}</p>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Prompts / Test Cases</span>
            <CheckSquare className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold mt-2">
            {kpis.totalPrompts} / {kpis.totalTestCases}
          </p>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Overall Pass Rate</span>
            <Play className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold mt-2 text-emerald-500">{kpis.overallPassRate}%</p>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Avg Score / Failed</span>
            <FileCode2 className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold mt-2">
            {kpis.averageScore}%{' '}
            <span className="text-sm font-normal text-rose-500">({kpis.failedCount} fail)</span>
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <h2 className="text-sm font-semibold mb-4">Pass Rate & Average Score Over Runs</h2>
          {runTrends.length === 0 ? (
            <p className="text-sm text-slate-500 py-16 text-center">
              Run your first evaluation to see real trend charts here.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={runTrends}>
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                  <Tooltip />
                  <Line type="monotone" dataKey="passRate" stroke="#10b981" strokeWidth={2} name="Pass Rate %" />
                  <Line type="monotone" dataKey="averageScore" stroke="#6366f1" strokeWidth={2} name="Avg Score %" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <h2 className="text-sm font-semibold mb-4">Evaluation Distribution</h2>
          {failureDistribution.every((d) => d.value === 0) ? (
            <p className="text-sm text-slate-500 py-16 text-center">No evaluated tests yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={failureDistribution}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {failureDistribution.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Recent Runs */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <h2 className="text-sm font-semibold mb-4">Recent Evaluation Activity</h2>
        {recentRuns.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">No evaluation runs yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentRuns.map((run) => (
              <div key={run.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">
                    {run.project.name} — {run.promptVersion.prompt.name} (v
                    {run.promptVersion.versionNumber})
                  </p>
                  <p className="text-xs text-slate-500">
                    {run.passedTests}/{run.totalTests} passed •{' '}
                    {new Date(run.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge status={run.status}>{run.status}</Badge>
                  <Link to={`/runs/${run.id}/results`} className="text-slate-400 hover:text-indigo-500">
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
