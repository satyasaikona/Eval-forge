import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, GitCompare, Play } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { promptApi } from '../api/promptApi';
import { testCaseApi } from '../api/testCaseApi';
import { runApi } from '../api/runApi';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { CardSkeleton } from '../components/common/Skeleton';

export function PromptComparisonPage() {
  const { projectId } = useParams();
  const toast = useToast();

  const [allVersions, setAllVersions] = useState([]);
  const [testCases, setTestCases] = useState([]);
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);

  const [versionAId, setVersionAId] = useState('');
  const [versionBId, setVersionBId] = useState('');
  const [runningAB, setRunningAB] = useState(false);

  const [runAId, setRunAId] = useState('');
  const [runBId, setRunBId] = useState('');
  const [comparison, setComparison] = useState(null);
  const [loadingComp, setLoadingComp] = useState(false);

  const loadData = async () => {
    try {
      const [pList, tcData, runData] = await Promise.all([
        promptApi.listByProject(projectId),
        testCaseApi.list(projectId, { limit: 100 }),
        runApi.listByProject(projectId, { limit: 30 }),
      ]);
      setTestCases(tcData.items);
      setRuns(runData.items);

      // Fetch all versions for all prompts in project
      const fullPrompts = await Promise.all(pList.map((p) => promptApi.getVersions(p.id)));
      const flatVersions = fullPrompts.flatMap((p) =>
        p.versions.map((v) => ({
          ...v,
          promptName: p.name,
        }))
      );
      setAllVersions(flatVersions);
      if (flatVersions.length >= 2) {
        setVersionBId(flatVersions[0].id);
        setVersionAId(flatVersions[1].id);
      }
      if (runData.items.length >= 2) {
        setRunBId(runData.items[0].id);
        setRunAId(runData.items[1].id);
      }
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load comparison data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [projectId]);

  const handleRunAB = async () => {
    if (!versionAId || !versionBId || versionAId === versionBId) {
      toast.error('Select two different prompt versions.');
      return;
    }
    if (testCases.length === 0) {
      toast.error('Add at least one test case before running a comparison.');
      return;
    }
    setRunningAB(true);
    try {
      const res = await runApi.startComparison(projectId, {
        versionAId,
        versionBId,
        testCaseIds: testCases.map((t) => t.id),
      });
      toast.success('A/B comparison started! Polling runs...');
      setRunAId(res.runA.id);
      setRunBId(res.runB.id);
      await loadData();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to start A/B comparison.');
    } finally {
      setRunningAB(false);
    }
  };

  const handleCompareExisting = async () => {
    if (!runAId || !runBId) return;
    setLoadingComp(true);
    try {
      const data = await runApi.getComparison(projectId, runAId, runBId);
      setComparison(data);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to compare runs.');
    } finally {
      setLoadingComp(false);
    }
  };

  if (loading) return <CardSkeleton />;

  const chartData = comparison
    ? [
        {
          metric: 'Pass Rate (%)',
          Baseline: comparison.summaryA.passRate,
          Candidate: comparison.summaryB.passRate,
        },
        {
          metric: 'Avg Score (%)',
          Baseline: comparison.summaryA.averageScore,
          Candidate: comparison.summaryB.averageScore,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <Link
          to={`/projects/${projectId}`}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Project
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Prompt Version Comparison</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Execute the exact same test suite against two prompt versions to detect improvements and regressions.
        </p>
      </div>

      {/* Launch New A/B Comparison */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <Play className="w-4 h-4 text-indigo-500" />
          Run Same Test Suite Against Two Versions ({testCases.length} tests)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium mb-1">Baseline Version (A)</label>
            <select
              value={versionAId}
              onChange={(e) => setVersionAId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              {allVersions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.promptName} — v{v.versionNumber}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Candidate Version (B)</label>
            <select
              value={versionBId}
              onChange={(e) => setVersionBId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              {allVersions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.promptName} — v{v.versionNumber}
                </option>
              ))}
            </select>
          </div>
          <Button onClick={handleRunAB} loading={runningAB}>
            <GitCompare className="w-4 h-4" />
            Run A/B Suite
          </Button>
        </div>
      </div>

      {/* Compare Two Completed Runs */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <h2 className="text-sm font-semibold">Inspect Side-by-Side Run Comparison</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium mb-1">Run A (Baseline)</label>
            <select
              value={runAId}
              onChange={(e) => setRunAId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              {runs.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.promptVersion?.prompt?.name} v{r.promptVersion?.versionNumber} ({r.status} •{' '}
                  {r.averageScore != null ? `${r.averageScore}%` : '—'})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Run B (Candidate)</label>
            <select
              value={runBId}
              onChange={(e) => setRunBId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              {runs.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.promptVersion?.prompt?.name} v{r.promptVersion?.versionNumber} ({r.status} •{' '}
                  {r.averageScore != null ? `${r.averageScore}%` : '—'})
                </option>
              ))}
            </select>
          </div>
          <Button variant="secondary" onClick={handleCompareExisting} loading={loadingComp}>
            Compare Results
          </Button>
        </div>
      </div>

      {comparison && (
        <div className="space-y-6">
          {/* Delta Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5">
              <p className="text-xs text-emerald-500 font-medium">Improved</p>
              <p className="text-2xl font-bold mt-1">{comparison.counts.improved}</p>
            </div>
            <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/5">
              <p className="text-xs text-rose-500 font-medium">Regressed</p>
              <p className="text-2xl font-bold mt-1">{comparison.counts.regressed}</p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <p className="text-xs text-slate-500 font-medium">Unchanged</p>
              <p className="text-2xl font-bold mt-1">{comparison.counts.unchanged}</p>
            </div>
            <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/5">
              <p className="text-xs text-amber-500 font-medium">Needs Review</p>
              <p className="text-2xl font-bold mt-1">{comparison.counts.needsReview}</p>
            </div>
          </div>

          {/* Chart */}
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="metric" stroke="#94a3b8" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Baseline" fill="#64748b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Candidate" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Side-by-Side Test Cases */}
          <div className="space-y-4">
            {comparison.comparisons.map((item) => (
              <div
                key={item.testCase.id}
                className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-semibold text-sm">{item.testCase.name}</span>
                    <Badge status={item.outcome}>{item.outcome}</Badge>
                  </div>
                  <span className="text-xs font-mono text-slate-500">
                    Score Delta: {item.scoreDelta >= 0 ? `+${item.scoreDelta}` : item.scoreDelta}%
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-medium">
                        Baseline (v{comparison.summaryA.versionNumber})
                      </span>
                      <Badge status={item.resultA.evaluation?.status || 'FAIL'}>
                        {item.resultA.evaluation?.overallScore ?? 0}%
                      </Badge>
                    </div>
                    <pre className="text-xs font-mono whitespace-pre-wrap max-h-40 overflow-y-auto text-slate-600 dark:text-slate-300">
                      {item.resultA.generatedResponse || item.resultA.errorMessage || '—'}
                    </pre>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-medium">
                        Candidate (v{comparison.summaryB.versionNumber})
                      </span>
                      <Badge status={item.resultB.evaluation?.status || 'FAIL'}>
                        {item.resultB.evaluation?.overallScore ?? 0}%
                      </Badge>
                    </div>
                    <pre className="text-xs font-mono whitespace-pre-wrap max-h-40 overflow-y-auto text-slate-600 dark:text-slate-300">
                      {item.resultB.generatedResponse || item.resultB.errorMessage || '—'}
                    </pre>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
