import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, RotateCcw, Edit3, GitCompare } from 'lucide-react';
import { promptApi } from '../api/promptApi';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { CardSkeleton } from '../components/common/Skeleton';

export function PromptHistoryPage() {
  const { projectId, promptId } = useParams();
  const toast = useToast();

  const [prompt, setPrompt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [restoringId, setRestoringId] = useState(null);

  const [diffV1, setDiffV1] = useState('');
  const [diffV2, setDiffV2] = useState('');
  const [diffResult, setDiffResult] = useState(null);
  const [loadingDiff, setLoadingDiff] = useState(false);

  const loadHistory = async () => {
    try {
      const data = await promptApi.getVersions(promptId);
      setPrompt(data);
      if (data.versions.length >= 2) {
        setDiffV2(data.versions[0].id);
        setDiffV1(data.versions[1].id);
      }
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load version history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [promptId]);

  const handleRestore = async (versionId) => {
    setRestoringId(versionId);
    try {
      const created = await promptApi.restoreVersion(promptId, versionId);
      toast.success(`Restored as new immutable version v${created.versionNumber}!`);
      await loadHistory();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to restore version.');
    } finally {
      setRestoringId(null);
    }
  };

  const handleCompareDiff = async () => {
    if (!diffV1 || !diffV2) return;
    setLoadingDiff(true);
    try {
      const data = await promptApi.diffVersions(promptId, diffV1, diffV2);
      setDiffResult(data);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to compute diff.');
    } finally {
      setLoadingDiff(false);
    }
  };

  if (loading) return <CardSkeleton />;
  if (!prompt) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            to={`/projects/${projectId}`}
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Project
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">{prompt.name} — Version History</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            All prompt versions are immutable. Restoring a version creates a new version.
          </p>
        </div>

        <Link to={`/projects/${projectId}/prompts/${promptId}/edit`}>
          <Button size="sm">
            <Edit3 className="w-4 h-4" />
            New Version
          </Button>
        </Link>
      </div>

      {/* Diff Inspector */}
      {prompt.versions.length >= 2 && (
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold text-sm flex items-center gap-2">
              <GitCompare className="w-4 h-4 text-indigo-500" />
              Compare Prompt Text Changes
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={diffV1}
                onChange={(e) => setDiffV1(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              >
                {prompt.versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    v{v.versionNumber} — {v.commitMessage || 'No message'}
                  </option>
                ))}
              </select>
              <span className="text-xs text-slate-400">vs</span>
              <select
                value={diffV2}
                onChange={(e) => setDiffV2(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              >
                {prompt.versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    v{v.versionNumber} — {v.commitMessage || 'No message'}
                  </option>
                ))}
              </select>
              <Button size="sm" variant="secondary" onClick={handleCompareDiff} loading={loadingDiff}>
                View Diff
              </Button>
            </div>
          </div>

          {diffResult && (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 font-mono text-xs overflow-x-auto space-y-1">
              {diffResult.systemDiff.map((part, idx) => (
                <pre
                  key={idx}
                  className={`whitespace-pre-wrap px-2 py-0.5 rounded ${
                    part.added
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : part.removed
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {part.added ? '+ ' : part.removed ? '- ' : '  '}
                  {part.value}
                </pre>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Immutable Version Timeline */}
      <div className="space-y-4">
        {prompt.versions.map((version, idx) => (
          <div
            key={version.id}
            className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5">
                <Badge tone={idx === 0 ? 'green' : 'indigo'}>v{version.versionNumber}</Badge>
                {idx === 0 && <Badge tone="slate">Latest</Badge>}
                <span className="text-sm font-medium">
                  {version.commitMessage || 'No commit message'}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {new Date(version.createdAt).toLocaleString()}
                </span>
                {idx !== 0 && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleRestore(version.id)}
                    loading={restoringId === version.id}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restore as New Version
                  </Button>
                )}
              </div>
            </div>

            <pre className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
              {version.systemPrompt}
            </pre>
          </div>
        ))}
      </div>
    </div>
  );
}
