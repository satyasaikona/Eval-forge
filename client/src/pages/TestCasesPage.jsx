import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Search,
  Upload,
  Trash2,
  Edit3,
  CheckSquare,
  Play,
} from 'lucide-react';
import { testCaseApi } from '../api/testCaseApi';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal, ConfirmModal } from '../components/common/Modal';
import { EmptyState } from '../components/common/EmptyState';
import { CardSkeleton } from '../components/common/Skeleton';

const CATEGORIES = [
  'ALL',
  'ACCURACY',
  'RELEVANCE',
  'COMPLETENESS',
  'SECURITY',
  'INSTRUCTION_FOLLOWING',
  'FORMATTING',
  'EDGE_CASES',
];

export function TestCasesPage() {
  const { projectId } = useParams();
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');

  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [importing, setImporting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadTestCases = async () => {
    try {
      const data = await testCaseApi.list(projectId, { search, category });
      setItems(data.items);
      setTotal(data.total);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load test cases.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadTestCases();
    }, 200);
    return () => clearTimeout(timer);
  }, [projectId, search, category]);

  const handleImportCsv = async (e) => {
    e.preventDefault();
    if (!csvFile) return;
    setImporting(true);
    try {
      const res = await testCaseApi.importCsv(projectId, csvFile);
      toast.success(`Imported ${res.importedCount} test cases!`);
      setCsvModalOpen(false);
      setCsvFile(null);
      await loadTestCases();
    } catch (err) {
      toast.error(err.friendlyMessage || 'CSV import failed.');
    } finally {
      setImporting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await testCaseApi.remove(deleteTarget.id);
      toast.success('Test case deleted.');
      setDeleteTarget(null);
      await loadTestCases();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to delete test case.');
    } finally {
      setDeleting(false);
    }
  };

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
          <h1 className="text-2xl font-bold tracking-tight">Test Cases ({total})</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Reusable test inputs, expected behaviors, and deterministic rules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={() => setCsvModalOpen(true)}>
            <Upload className="w-4 h-4" />
            Import CSV
          </Button>
          <Link to={`/projects/${projectId}/test-cases/new`}>
            <Button size="sm">
              <Plus className="w-4 h-4" />
              New Test Case
            </Button>
          </Link>
          <Link to={`/projects/${projectId}/evaluate`}>
            <Button variant="secondary" size="sm">
              <Play className="w-4 h-4" />
              Run Suite
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, input, or expected behavior..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c === 'ALL' ? 'All Categories' : c.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <CardSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No test cases found"
          description="Add test cases manually or import a CSV suite to evaluate your prompts."
          action={
            <Link to={`/projects/${projectId}/test-cases/new`}>
              <Button>
                <Plus className="w-4 h-4" />
                Add First Test Case
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-medium">Name</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium">Format</th>
                <th className="py-3 px-4 font-medium">Input Preview</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((tc) => (
                <tr key={tc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-medium">{tc.name}</td>
                  <td className="py-3 px-4">
                    <Badge tone="indigo">{tc.category.replace('_', ' ')}</Badge>
                  </td>
                  <td className="py-3 px-4">
                    <Badge tone="slate">{tc.expectedFormat}</Badge>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 max-w-xs truncate">
                    {tc.input}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <Link
                        to={`/projects/${projectId}/test-cases/${tc.id}/edit`}
                        className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <Edit3 className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => setDeleteTarget(tc)}
                        className="p-1.5 rounded-md text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CSV Import Modal */}
      <Modal
        isOpen={csvModalOpen}
        onClose={() => setCsvModalOpen(false)}
        title="Import Test Cases from CSV"
      >
        <form onSubmit={handleImportCsv} className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Required CSV columns: <code>name</code>, <code>input</code>,{' '}
            <code>expectedBehavior</code>. Optional: <code>category</code>,{' '}
            <code>expectedFormat</code>, <code>evaluationCriteria</code>.
          </p>
          <input
            type="file"
            accept=".csv"
            required
            onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
            className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 dark:file:bg-indigo-500/15 dark:file:text-indigo-400"
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setCsvModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={importing}>
              Upload & Import
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Test Case"
        message={`Delete "${deleteTarget?.name}"?`}
        confirmText="Delete"
        loading={deleting}
      />
    </div>
  );
}
