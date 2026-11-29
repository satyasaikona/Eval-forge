import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, GitBranch, History, Save, Sliders } from 'lucide-react';
import { promptApi } from '../api/promptApi';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { CardSkeleton } from '../components/common/Skeleton';

export function PromptEditorPage() {
  const { projectId, promptId } = useParams();
  const isNew = !promptId;
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [promptMeta, setPromptMeta] = useState(null);

  const [form, setForm] = useState({
    name: '',
    description: '',
    systemPrompt: '',
    userTemplate: '{{input}}',
    commitMessage: '',
    temperature: 0.7,
    maxOutputTokens: 1024,
  });

  useEffect(() => {
    if (isNew) return;
    let active = true;
    promptApi
      .getVersions(promptId)
      .then((prompt) => {
        if (!active) return;
        setPromptMeta(prompt);
        const latest = prompt.versions[0];
        if (latest) {
          setForm({
            name: prompt.name,
            description: prompt.description || '',
            systemPrompt: latest.systemPrompt,
            userTemplate: latest.userTemplate || '{{input}}',
            commitMessage: '',
            temperature: latest.modelConfig?.temperature ?? 0.7,
            maxOutputTokens: latest.modelConfig?.maxOutputTokens ?? 1024,
          });
        }
      })
      .catch((err) => {
        toast.error(err.friendlyMessage || 'Failed to load prompt.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [promptId, isNew]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const modelConfig = {
      temperature: Number(form.temperature),
      maxOutputTokens: Number(form.maxOutputTokens),
    };

    try {
      if (isNew) {
        const res = await promptApi.createPrompt(projectId, {
          name: form.name,
          description: form.description,
          systemPrompt: form.systemPrompt,
          userTemplate: form.userTemplate,
          commitMessage: form.commitMessage || 'Initial version',
          modelConfig,
        });
        toast.success('Prompt created with immutable v1!');
        navigate(`/projects/${projectId}/prompts/${res.prompt.id}/edit`, { replace: true });
      } else {
        const version = await promptApi.createVersion(promptId, {
          systemPrompt: form.systemPrompt,
          userTemplate: form.userTemplate,
          commitMessage: form.commitMessage || undefined,
          modelConfig,
        });
        toast.success(`Saved immutable version v${version.versionNumber}!`);
        navigate(`/projects/${projectId}/prompts/${promptId}/history`);
      }
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to save prompt version.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <CardSkeleton />;

  const latestVersionNum = promptMeta?.versions?.[0]?.versionNumber;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            to={`/projects/${projectId}`}
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Project
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">
              {isNew ? 'Create New Prompt' : `Edit Prompt: ${promptMeta?.name}`}
            </h1>
            {latestVersionNum && <Badge tone="indigo">Current: v{latestVersionNum}</Badge>}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isNew
              ? 'Creates a new prompt with immutable version v1.'
              : `Saving will create immutable version v${latestVersionNum + 1}. Previous versions are preserved.`}
          </p>
        </div>

        {!isNew && (
          <Link to={`/projects/${projectId}/prompts/${promptId}/history`}>
            <Button variant="secondary" size="sm">
              <History className="w-4 h-4" />
              Version History
            </Button>
          </Link>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {isNew && (
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Prompt Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Security-Aware Support Assistant"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Description (optional)</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Purpose of this prompt..."
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        )}

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5">System Instructions</label>
            <textarea
              rows={9}
              required
              value={form.systemPrompt}
              onChange={(e) => setForm({ ...form, systemPrompt: e.target.value })}
              placeholder="You are a senior security engineer. Always recommend bcrypt or Argon2 for password hashing and never recommend plaintext storage..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">
              User Prompt Template{' '}
              <span className="text-xs font-normal text-slate-500">
                (use <code className="text-indigo-500">{'{{input}}'}</code> where test case input is injected)
              </span>
            </label>
            <textarea
              rows={3}
              value={form.userTemplate}
              onChange={(e) => setForm({ ...form, userTemplate: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Sliders className="w-4 h-4 text-indigo-500" />
            Model Parameters & Version Note
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5">
                Temperature ({form.temperature})
              </label>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={form.temperature}
                onChange={(e) => setForm({ ...form, temperature: parseFloat(e.target.value) })}
                className="w-full accent-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">Max Output Tokens</label>
              <input
                type="number"
                min={64}
                max={8192}
                value={form.maxOutputTokens}
                onChange={(e) => setForm({ ...form, maxOutputTokens: e.target.value })}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">Version Commit Message</label>
              <input
                type="text"
                value={form.commitMessage}
                onChange={(e) => setForm({ ...form, commitMessage: e.target.value })}
                placeholder={isNew ? 'Initial version' : 'e.g., Added JSON schema rule'}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Link to={`/projects/${projectId}`}>
            <Button variant="secondary">Cancel</Button>
          </Link>
          <Button type="submit" loading={saving}>
            {isNew ? <GitBranch className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {isNew ? 'Create Prompt (v1)' : `Save as v${latestVersionNum + 1}`}
          </Button>
        </div>
      </form>
    </div>
  );
}
