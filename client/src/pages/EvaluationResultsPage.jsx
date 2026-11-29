import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, FileSpreadsheet, ArrowRight } from 'lucide-react';
import { runApi } from '../api/runApi';
import { platformApi } from '../api/platformApi';
import { useToast } from '../context/ToastContext';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { CardSkeleton } from '../components/common/Skeleton';

export function EvaluationResultsPage() {
  const { runId } = useParams();
  const toast = useToast();

  const [run, setRun] = useState(null);
  const [results, setResults] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([runApi.get(runId), runApi.getResults(runId, { status: statusFilter })])
      .then(([runData, resData]) => {
        setRun(runData);
        setResults(resData.items);
      })
      .catch((err) => toast.error(err.friendlyMessage || 'Failed to load results.'))
      .finally(() => setLoading(false));
  }, [runId, statusFilter]);

  if (loading || !run) return <CardSkeleton />;

  const passRate =
    run.totalTests > 0 ? ((run.passedTests / run.totalTests) * 100).toFixed(1) : '0.0';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            to={`/projects/${run.projectId}`}
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Project
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">Evaluation Results</h1>
            <Badge status={run.status}>{run.status}</Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {run.promptVersion?.prompt?.name} (v{run.promptVersion?.versionNumber}) •{' '}
            {run.modelIdentifier}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              platformApi
                .downloadReport(run.id, 'csv')
                .catch((err) => toast.error(err.friendlyMessage || 'CSV export failed.'))
            }
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export CSV
          </Button>
          <Button
            size="sm"
            onClick={() =>
              platformApi
                .downloadReport(run.id, 'pdf')
                .catch((err) => toast.error(err.friendlyMessage || 'PDF export failed.'))
            }
          >
            <Download className="w-4 h-4" />
            Export PDF
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-xs text-slate-500">Pass Rate</p>
          <p className="text-2xl font-bold mt-1">{passRate}%</p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-xs text-slate-500">Avg Score</p>
          <p className="text-2xl font-bold mt-1">
            {run.averageScore != null ? `${run.averageScore.toFixed(1)}%` : '—'}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-xs text-emerald-500">Passed</p>
          <p className="text-2xl font-bold mt-1">{run.passedTests}</p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-xs text-rose-500">Failed</p>
          <p className="text-2xl font-bold mt-1">{run.failedTests}</p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-xs text-amber-500">Needs Review</p>
          <p className="text-2xl font-bold mt-1">{run.needsReviewTests}</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-2">
        {['ALL', 'PASS', 'FAIL', 'NEEDS_REVIEW'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              statusFilter === st
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {st.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Results Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <th className="py-3 px-4 font-medium">Test Case</th>
              <th className="py-3 px-4 font-medium">Category</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium">Overall Score</th>
              <th className="py-3 px-4 font-medium">Latency</th>
              <th className="py-3 px-4 font-medium text-right">Inspect</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {results.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                <td className="py-3 px-4 font-medium">{r.testCase.name}</td>
                <td className="py-3 px-4">
                  <Badge tone="indigo">{r.testCase.category}</Badge>
                </td>
                <td className="py-3 px-4">
                  <Badge status={r.evaluation?.status || r.executionStatus}>
                    {r.evaluation?.status || r.executionStatus}
                  </Badge>
                </td>
                <td className="py-3 px-4 font-mono text-xs">
                  {r.evaluation?.overallScore != null ? `${r.evaluation.overallScore}%` : '—'}
                </td>
                <td className="py-3 px-4 text-xs text-slate-500">
                  {r.executionTimeMs != null ? `${r.executionTimeMs} ms` : '—'}
                </td>
                <td className="py-3 px-4 text-right">
                  <Link
                    to={`/runs/${runId}/results/${r.id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Details <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
