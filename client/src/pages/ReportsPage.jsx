import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { projectApi } from '../api/projectApi';
import { runApi } from '../api/runApi';
import { platformApi } from '../api/platformApi';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { EmptyState } from '../components/common/EmptyState';
import { CardSkeleton } from '../components/common/Skeleton';

export function ReportsPage() {
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    projectApi
      .list()
      .then((list) => {
        setProjects(list);
        if (list.length > 0) setSelectedProjectId(list[0].id);
        else setLoading(false);
      })
      .catch((err) => {
        toast.error(err.friendlyMessage || 'Failed to load projects.');
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!selectedProjectId) return;
    setLoading(true);
    runApi
      .listByProject(selectedProjectId, { limit: 30 })
      .then((data) => setRuns(data.items))
      .catch((err) => toast.error(err.friendlyMessage || 'Failed to load runs.'))
      .finally(() => setLoading(false));
  }, [selectedProjectId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Evaluation Reports</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Export verified PDF and CSV reports generated directly from recorded evaluation runs.
          </p>
        </div>

        {projects.length > 0 && (
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <CardSkeleton />
      ) : runs.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No evaluation reports available"
          description="Execute an evaluation run in a project to generate downloadable PDF and CSV reports."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <th className="py-3 px-4 font-medium">Prompt & Version</th>
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Pass / Total</th>
                <th className="py-3 px-4 font-medium">Avg Score</th>
                <th className="py-3 px-4 font-medium text-right">Exports</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {runs.map((run) => (
                <tr key={run.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-medium">
                    {run.promptVersion?.prompt?.name} (v{run.promptVersion?.versionNumber})
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500">
                    {new Date(run.createdAt).toLocaleString()}
                  </td>
                  <td className="py-3 px-4">
                    <Badge status={run.status}>{run.status}</Badge>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    {run.passedTests} / {run.totalTests}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs">
                    {run.averageScore != null ? `${run.averageScore}%` : '—'}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          platformApi
                            .downloadReport(run.id, 'csv')
                            .catch((err) => toast.error(err.friendlyMessage || 'CSV export failed.'))
                        }
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        CSV
                      </Button>
                      <Button
                        size="sm"
                        onClick={() =>
                          platformApi
                            .downloadReport(run.id, 'pdf')
                            .catch((err) => toast.error(err.friendlyMessage || 'PDF export failed.'))
                        }
                      >
                        <Download className="w-3.5 h-3.5" />
                        PDF
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
