import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Play, CheckSquare } from 'lucide-react';
import { promptApi } from '../api/promptApi';
import { testCaseApi } from '../api/testCaseApi';
import { runApi } from '../api/runApi';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { CardSkeleton } from '../components/common/Skeleton';

const MODELS = ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'];

export function RunEvaluationPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [prompts, setPrompts] = useState([]);
  const [versions, setVersions] = useState([]);
  const [testCases, setTestCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  const [selectedPromptId, setSelectedPromptId] = useState('');
  const [selectedVersionId, setSelectedVersionId] = useState('');
  const [selectedTestIds, setSelectedTestIds] = useState([]);
  const [modelIdentifier, setModelIdentifier] = useState('gemini-2.5-flash');
  const [evaluatorModel, setEvaluatorModel] = useState('gemini-2.5-flash');

  useEffect(() => {
    Promise.all([
      promptApi.listByProject(projectId),
      testCaseApi.list(projectId, { limit: 100 }),
    ])
      .then(([pList, tcData]) => {
        setPrompts(pList);
        setTestCases(tcData.items);
        setSelectedTestIds(tcData.items.map((t) => t.id));
        if (pList.length > 0) {
          setSelectedPromptId(pList[0].id);
        }
      })
      .catch((err) => toast.error(err.friendlyMessage || 'Failed to load project data.'))
      .finally(() => setLoading(false));
  }, [projectId]);

  useEffect(() => {
    if (!selectedPromptId) return;
    promptApi.getVersions(selectedPromptId).then((p) => {
      setVersions(p.versions || []);
      if (p.versions?.length > 0) {
        setSelectedVersionId(p.versions[0].id);
      }
    });
  }, [selectedPromptId]);

  const toggleTest = (id) => {
    setSelectedTestIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleStart = async (e) => {
    e.preventDefault();
    if (!selectedVersionId || selectedTestIds.length === 0) {
      toast.error('Select a prompt version and at least one test case.');
      return;
    }
    setStarting(true);
    try {
      const run = await runApi.start(projectId, {
        promptVersionId: selectedVersionId,
        testCaseIds: selectedTestIds,
        modelIdentifier,
        evaluatorModel,
      });
      toast.success('Evaluation run started!');
      navigate(`/runs/${run.id}/progress`);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to start evaluation run.');
    } finally {
      setStarting(false);
    }
  };

  if (loading) return <CardSkeleton />;

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <Link
          to={`/projects/${projectId}`}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Project
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Run Evaluation</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Select a prompt version, target Gemini model, and test cases to execute.
        </p>
      </div>

      <form onSubmit={handleStart} className="space-y-6">
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1.5">Prompt</label>
            <select
              value={selectedPromptId}
              onChange={(e) => setSelectedPromptId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {prompts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Prompt Version</label>
            <select
              value={selectedVersionId}
              onChange={(e) => setSelectedVersionId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  v{v.versionNumber} — {v.commitMessage || 'No message'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Generation Model</label>
            <select
              value={modelIdentifier}
              onChange={(e) => setModelIdentifier(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {MODELS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Evaluator Model</label>
            <select
              value={evaluatorModel}
              onChange={(e) => setEvaluatorModel(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {MODELS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Test Cases Selection */}
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-sm flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-indigo-500" />
              Select Test Cases ({selectedTestIds.length} / {testCases.length})
            </h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSelectedTestIds(testCases.map((t) => t.id))}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setSelectedTestIds([])}
                className="text-xs text-slate-500 hover:underline"
              >
                Clear
              </button>
            </div>
          </div>

          {testCases.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No test cases in this project yet.{' '}
              <Link to={`/projects/${projectId}/test-cases/new`} className="text-indigo-500 underline">
                Create one first
              </Link>
              .
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
              {testCases.map((tc) => (
                <label
                  key={tc.id}
                  className="flex items-center justify-between py-2.5 px-2 hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedTestIds.includes(tc.id)}
                      onChange={() => toggleTest(tc.id)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-sm font-medium truncate">{tc.name}</span>
                  </div>
                  <Badge tone="indigo">{tc.category}</Badge>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3">
          <Link to={`/projects/${projectId}`}>
            <Button variant="secondary">Cancel</Button>
          </Link>
          <Button
            type="submit"
            loading={starting}
            disabled={!selectedVersionId || selectedTestIds.length === 0}
          >
            <Play className="w-4 h-4" />
            Start Evaluation ({selectedTestIds.length} tests)
          </Button>
        </div>
      </form>
    </div>
  );
}
