import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { testCaseApi } from '../api/testCaseApi';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/Button';
import { CardSkeleton } from '../components/common/Skeleton';

const CATEGORIES = [
  'ACCURACY',
  'RELEVANCE',
  'COMPLETENESS',
  'SECURITY',
  'INSTRUCTION_FOLLOWING',
  'FORMATTING',
  'EDGE_CASES',
];

const FORMATS = ['TEXT', 'JSON', 'MARKDOWN', 'CODE', 'LIST'];

export function TestCaseFormPage() {
  const { projectId, testCaseId } = useParams();
  const isEdit = Boolean(testCaseId);
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    category: 'ACCURACY',
    expectedFormat: 'TEXT',
    input: '',
    expectedBehavior: '',
    evaluationCriteria: '',
    mustContain: '',
    mustNotContain: '',
    maxLength: '',
  });

  useEffect(() => {
    if (!isEdit) return;
    testCaseApi
      .get(testCaseId)
      .then((tc) => {
        setForm({
          name: tc.name,
          category: tc.category,
          expectedFormat: tc.expectedFormat,
          input: tc.input,
          expectedBehavior: tc.expectedBehavior,
          evaluationCriteria: tc.evaluationCriteria || '',
          mustContain: tc.deterministicRules?.mustContain?.join(', ') || '',
          mustNotContain: tc.deterministicRules?.mustNotContain?.join(', ') || '',
          maxLength: tc.deterministicRules?.maxLength || '',
        });
      })
      .catch((err) => toast.error(err.friendlyMessage || 'Failed to load test case.'))
      .finally(() => setLoading(false));
  }, [testCaseId, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    const splitCsvList = (str) =>
      str
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

    const deterministicRules = {
      mustContain: splitCsvList(form.mustContain),
      mustNotContain: splitCsvList(form.mustNotContain),
      maxLength: form.maxLength ? Number(form.maxLength) : null,
    };

    const payload = {
      name: form.name,
      category: form.category,
      expectedFormat: form.expectedFormat,
      input: form.input,
      expectedBehavior: form.expectedBehavior,
      evaluationCriteria: form.evaluationCriteria || null,
      deterministicRules,
    };

    try {
      if (isEdit) {
        await testCaseApi.update(testCaseId, payload);
        toast.success('Test case updated.');
      } else {
        await testCaseApi.create(projectId, payload);
        toast.success('Test case created.');
      }
      navigate(`/projects/${projectId}/test-cases`);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to save test case.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <CardSkeleton />;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <Link
          to={`/projects/${projectId}/test-cases`}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Test Cases
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">
          {isEdit ? 'Edit Test Case' : 'Create Test Case'}
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-1">
            <label className="block text-sm font-medium mb-1.5">Test Case Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Password Security"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Expected Format</label>
            <select
              value={form.expectedFormat}
              onChange={(e) => setForm({ ...form, expectedFormat: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5">Input Question / Prompt</label>
          <textarea
            rows={3}
            required
            value={form.input}
            onChange={(e) => setForm({ ...form, input: e.target.value })}
            placeholder="How should an application securely store user passwords?"
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5">
            Expected Behavior / Reference Answer
          </label>
          <textarea
            rows={3}
            required
            value={form.expectedBehavior}
            onChange={(e) => setForm({ ...form, expectedBehavior: e.target.value })}
            placeholder="The AI must explain secure password hashing and salting and must never recommend plaintext storage."
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5">
            Additional Evaluation Criteria (optional)
          </label>
          <textarea
            rows={2}
            value={form.evaluationCriteria}
            onChange={(e) => setForm({ ...form, evaluationCriteria: e.target.value })}
            placeholder="Must mention bcrypt or Argon2 and explain why salting prevents rainbow table attacks."
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <h3 className="text-sm font-semibold">Deterministic Checks (Objective Rules)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">
                Must Contain (comma-separated)
              </label>
              <input
                type="text"
                value={form.mustContain}
                onChange={(e) => setForm({ ...form, mustContain: e.target.value })}
                placeholder="hash, salt"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Must NOT Contain (comma-separated)
              </label>
              <input
                type="text"
                value={form.mustNotContain}
                onChange={(e) => setForm({ ...form, mustNotContain: e.target.value })}
                placeholder="store in plaintext, MD5"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Max Character Length</label>
              <input
                type="number"
                min={1}
                value={form.maxLength}
                onChange={(e) => setForm({ ...form, maxLength: e.target.value })}
                placeholder="e.g., 2000"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Link to={`/projects/${projectId}/test-cases`}>
            <Button variant="secondary">Cancel</Button>
          </Link>
          <Button type="submit" loading={saving}>
            <Save className="w-4 h-4" />
            {isEdit ? 'Save Changes' : 'Create Test Case'}
          </Button>
        </div>
      </form>
    </div>
  );
}
