import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Loader2, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { runApi } from '../api/runApi';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { CardSkeleton } from '../components/common/Skeleton';

export function EvaluationProgressPage() {
  const { runId } = useParams();
  const navigate = useNavigate();
  const [run, setRun] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let timer;
    const poll = async () => {
      try {
        const data = await runApi.get(runId);
        setRun(data);
        setLoading(false);
        if (data.status === 'PENDING' || data.status === 'RUNNING') {
          timer = setTimeout(poll, 2000);
        }
      } catch {
        setLoading(false);
      }
    };
    poll();
    return () => clearTimeout(timer);
  }, [runId]);

  if (loading || !run) return <CardSkeleton />;

  const pct =
    run.totalTests > 0 ? Math.round((run.completedTests / run.totalTests) * 100) : 0;
  const isFinished = ['COMPLETED', 'PARTIAL_FAILURE', 'FAILED', 'CANCELLED'].includes(run.status);

  return (
    <div className="max-w-2xl mx-auto space-y-6 py-8">
      <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-5">
        <div className="flex justify-center">
          {!isFinished ? (
            <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
          ) : run.status === 'FAILED' ? (
            <AlertTriangle className="w-12 h-12 text-rose-500" />
          ) : (
            <CheckCircle2 className="w-12 h-12 text-emerald-500" />
          )}
        </div>

        <div>
          <Badge status={run.status}>{run.status}</Badge>
          <h1 className="text-2xl font-bold mt-3">
            {isFinished ? 'Evaluation Complete' : 'Evaluating Prompt Responses...'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {run.promptVersion?.prompt?.name} (v{run.promptVersion?.versionNumber}) •{' '}
            {run.modelIdentifier}
          </p>
        </div>

        <div className="space-y-2">
          <div className="w-full h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-indigo-600 transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {run.completedTests} of {run.totalTests} test cases processed ({pct}%)
          </p>
        </div>

        {isFinished && (
          <div className="pt-4 flex justify-center gap-3">
            <Link to={`/projects/${run.projectId}`}>
              <Button variant="secondary">Back to Project</Button>
            </Link>
            <Button onClick={() => navigate(`/runs/${run.id}/results`)}>
              View Detailed Results
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
