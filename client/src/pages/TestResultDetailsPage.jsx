import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, XCircle, Clock, Cpu, UserCheck } from 'lucide-react';
import { runApi } from '../api/runApi';
import { useToast } from '../context/ToastContext';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { CardSkeleton } from '../components/common/Skeleton';

export function TestResultDetailsPage() {
  const { runId, resultId } = useParams();
  const toast = useToast();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [overrideStatus, setOverrideStatus] = useState('PASS');
  const [reviewNotes, setReviewNotes] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  const load = async () => {
    try {
      const data = await runApi.getResultDetails(resultId);
      setResult(data);
      if (data.evaluation) {
        setOverrideStatus(data.evaluation.status);
        setReviewNotes(data.evaluation.humanReviewNotes || '');
      }
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load result details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [resultId]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSavingReview(true);
    try {
      await runApi.submitReview(resultId, {
        humanOverrideStatus: overrideStatus,
        humanReviewNotes: reviewNotes,
      });
      toast.success('Human review saved.');
      await load();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to submit review.');
    } finally {
      setSavingReview(false);
    }
  };

  if (loading || !result) return <CardSkeleton />;

  const ev = result.evaluation;

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <Link
          to={`/runs/${runId}/results`}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Run Results
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">{result.testCase.name}</h1>
          <Badge tone="indigo">{result.testCase.category}</Badge>
          <Badge status={ev?.status || result.executionStatus}>
            {ev?.status || result.executionStatus}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-2">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {result.executionTimeMs ?? '—'} ms
          </span>
          <span className="inline-flex items-center gap-1">
            <Cpu className="w-3.5 h-3.5" />
            {result.modelIdentifier} • {result.totalTokens ?? '—'} tokens
          </span>
        </div>
      </div>

      {/* Input vs Generated Response */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <h2 className="text-sm font-semibold">Test Input & Expected Behavior</h2>
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1">Input</p>
            <pre className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 text-xs font-mono whitespace-pre-wrap">
              {result.testCase.input}
            </pre>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1">Expected Behavior</p>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {result.testCase.expectedBehavior}
            </p>
          </div>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <h2 className="text-sm font-semibold">Generated AI Response</h2>
          {result.errorMessage ? (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-500">
              {result.errorMessage}
            </div>
          ) : (
            <pre className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 text-xs font-mono whitespace-pre-wrap max-h-72 overflow-y-auto">
              {result.generatedResponse || 'No response recorded.'}
            </pre>
          )}
        </div>
      </div>

      {ev && (
        <>
          {/* Dimension Scores */}
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Evaluation Rubric Breakdown</h2>
              <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
                Overall: {ev.overallScore}%
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                ['Accuracy', ev.accuracyScore],
                ['Relevance', ev.relevanceScore],
                ['Completeness', ev.completenessScore],
                ['Instruction', ev.instructionScore],
                ['Format', ev.formatScore],
              ].map(([label, score]) => (
                <div
                  key={label}
                  className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                >
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="text-lg font-bold mt-0.5">{score}%</p>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <p className="text-xs font-medium text-slate-500 mb-1">Evaluator Explanation</p>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {ev.explanation}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div>
                <p className="text-xs font-semibold text-rose-500 mb-1.5">Identified Issues</p>
                <ul className="list-disc pl-4 text-xs space-y-1 text-slate-600 dark:text-slate-300">
                  {(ev.identifiedIssues || []).length > 0
                    ? ev.identifiedIssues.map((i, idx) => <li key={idx}>{i}</li>)
                    : <li>None</li>}
                </ul>
              </div>
              <div>
                <p className="text-xs font-semibold text-amber-500 mb-1.5">Missing Information</p>
                <ul className="list-disc pl-4 text-xs space-y-1 text-slate-600 dark:text-slate-300">
                  {(ev.missingInformation || []).length > 0
                    ? ev.missingInformation.map((i, idx) => <li key={idx}>{i}</li>)
                    : <li>None</li>}
                </ul>
              </div>
              <div>
                <p className="text-xs font-semibold text-indigo-500 mb-1.5">Suggestions</p>
                <ul className="list-disc pl-4 text-xs space-y-1 text-slate-600 dark:text-slate-300">
                  {(ev.suggestions || []).length > 0
                    ? ev.suggestions.map((i, idx) => <li key={idx}>{i}</li>)
                    : <li>None</li>}
                </ul>
              </div>
            </div>
          </div>

          {/* Deterministic Checks */}
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <h2 className="text-sm font-semibold">Deterministic Objective Checks</h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(ev.deterministicDetails || []).map((chk, idx) => (
                <div key={idx} className="py-2 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    {chk.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-500" />
                    )}
                    <span className="font-medium">{chk.name}</span>
                  </div>
                  <span className="text-slate-500">{chk.detail}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Human Review */}
          <form
            onSubmit={handleReviewSubmit}
            className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
          >
            <div className="flex items-center gap-2 text-sm font-semibold">
              <UserCheck className="w-4 h-4 text-indigo-500" />
              Human Verification & Override
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Final Status</label>
                <select
                  value={overrideStatus}
                  onChange={(e) => setOverrideStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  <option value="PASS">PASS</option>
                  <option value="FAIL">FAIL</option>
                  <option value="NEEDS_REVIEW">NEEDS REVIEW</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Reviewer Notes</label>
                <input
                  type="text"
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Optional justification for human override..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm" loading={savingReview}>
                Save Human Review
              </Button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
