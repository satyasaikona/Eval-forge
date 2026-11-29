import { useEffect, useState } from 'react';
import { KeyRound, Sliders, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { platformApi } from '../api/platformApi';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { CardSkeleton } from '../components/common/Skeleton';

const MODELS = ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'];

export function SettingsPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [settings, setSettings] = useState(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [defaultModel, setDefaultModel] = useState('gemini-2.5-flash');
  const [defaultEvaluator, setDefaultEvaluator] = useState('gemini-2.5-flash');
  const [passThreshold, setPassThreshold] = useState(70);
  const [weights, setWeights] = useState({
    accuracy: 0.3,
    relevance: 0.2,
    completeness: 0.2,
    instruction: 0.15,
    format: 0.15,
  });

  const loadSettings = async () => {
    try {
      const data = await platformApi.getSettings();
      setSettings(data);
      setDefaultModel(data.defaultModel);
      setDefaultEvaluator(data.defaultEvaluator);
      setPassThreshold(data.passThreshold);
      if (data.evaluationWeights) setWeights(data.evaluationWeights);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await platformApi.updateSettings({
        ...(apiKeyInput.trim() ? { apiKey: apiKeyInput.trim() } : {}),
        defaultModel,
        defaultEvaluator,
        passThreshold: Number(passThreshold),
        evaluationWeights: {
          accuracy: Number(weights.accuracy),
          relevance: Number(weights.relevance),
          completeness: Number(weights.completeness),
          instruction: Number(weights.instruction),
          format: Number(weights.format),
        },
      });
      setSettings(updated);
      setApiKeyInput('');
      toast.success('Settings saved & encrypted successfully.');
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleClearKey = async () => {
    setSaving(true);
    try {
      const updated = await platformApi.updateSettings({ clearApiKey: true });
      setSettings(updated);
      toast.success('Stored API key removed.');
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to clear API key.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <CardSkeleton />;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Configure your encrypted Gemini API key, default models, and evaluation rubric weights.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* API Key */}
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <KeyRound className="w-5 h-5 text-indigo-500" />
              <h2 className="font-semibold">Google Gemini API Key</h2>
            </div>
            {settings?.hasApiKey ? (
              <Badge tone="green">
                <ShieldCheck className="w-3 h-3 mr-1" />
                Encrypted (•••{settings.keyLastFour})
              </Badge>
            ) : settings?.hasServerFallbackKey ? (
              <Badge tone="indigo">Using Server Default Key</Badge>
            ) : (
              <Badge tone="amber">Not Configured</Badge>
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Your API key is encrypted at rest using AES-256-GCM on the server and is never returned
            to the browser.
          </p>

          <div className="flex gap-2">
            <input
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder={
                settings?.hasApiKey
                  ? 'Enter a new Gemini API key to replace existing...'
                  : 'AIzaSy...'
              }
              className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
            />
            {settings?.hasApiKey && (
              <Button type="button" variant="danger" size="sm" onClick={handleClearKey}>
                <Trash2 className="w-4 h-4" />
                Remove
              </Button>
            )}
          </div>
        </div>

        {/* Default Models & Rubric Weights */}
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-indigo-500" />
            <h2 className="font-semibold">Evaluation Configuration</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5">Default Generation Model</label>
              <select
                value={defaultModel}
                onChange={(e) => setDefaultModel(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Default Evaluator Model</label>
              <select
                value={defaultEvaluator}
                onChange={(e) => setDefaultEvaluator(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Pass Threshold (%)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={passThreshold}
                onChange={(e) => setPassThreshold(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-medium mb-3">Scoring Weights (relative proportions)</p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {Object.entries(weights).map(([key, val]) => (
                <div key={key}>
                  <label className="block text-xs capitalize text-slate-500 mb-1">{key}</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    max="1"
                    value={val}
                    onChange={(e) =>
                      setWeights((prev) => ({ ...prev, [key]: e.target.value }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" loading={saving}>
            <Save className="w-4 h-4" />
            Save Settings
          </Button>
        </div>
      </form>
    </div>
  );
}
