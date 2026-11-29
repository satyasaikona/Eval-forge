import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  FileCode2,
  CheckSquare,
  Play,
  GitCompare,
  Plus,
  History,
  ArrowRight,
} from 'lucide-react';
import { projectApi } from '../api/projectApi';
import { useToast } from '../context/ToastContext';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { CardSkeleton } from '../components/common/Skeleton';

export function ProjectDetailsPage() {
  const { projectId } = useParams();
  const toast = useToast();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    projectApi
      .get(projectId)
      .then((data) => {
        if (active) setProject(data);
      })
      .catch((err) => {
        toast.error(err.friendlyMessage || 'Failed to load project.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId]);

  if (loading) {
    return (
      <div className="space-y-6">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <p className="text-sm text-slate-500">Project not found.</p>
        <Link to="/projects" className="text-indigo-500 text-sm mt-2 inline-block hover:underline">
          Back to Projects
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Projects
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">{project.name}</h1>
            <Badge tone="indigo">{project.category}</Badge>
            <Badge tone="slate">{project.aiProvider}</Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {project.description || 'No description provided.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to={`/projects/${projectId}/prompts/new`}>
            <Button variant="secondary" size="sm">
              <Plus className="w-4 h-4" />
              New Prompt
            </Button>
          </Link>
          <Link to={`/projects/${projectId}/test-cases`}>
            <Button variant="secondary" size="sm">
              <CheckSquare className="w-4 h-4" />
              Test Cases
            </Button>
          </Link>
          <Link to={`/projects/${projectId}/compare`}>
            <Button variant="secondary" size="sm">
              <GitCompare className="w-4 h-4" />
              Compare Versions
            </Button>
          </Link>
          <Link to={`/projects/${projectId}/evaluate`}>
            <Button size="sm">
              <Play className="w-4 h-4" />
              Run Evaluation
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Prompts</p>
          <p className="text-2xl font-bold mt-1">{project._count.prompts}</p>
        </div>
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Test Cases</p>
          <p className="text-2xl font-bold mt-1">{project._count.testCases}</p>
        </div>
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Evaluation Runs</p>
          <p className="text-2xl font-bold mt-1">{project._count.testRuns}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Prompts List */}
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2">
              <FileCode2 className="w-4 h-4 text-indigo-500" />
              Prompts & Versions
            </h2>
            <Link
              to={`/projects/${projectId}/prompts/new`}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              + Create Prompt
            </Link>
          </div>

          {project.prompts.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              No prompts created yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {project.prompts.map((prompt) => {
                const latest = prompt.versions[0];
                return (
                  <div key={prompt.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{prompt.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {latest ? `v${latest.versionNumber} • ${latest.commitMessage || 'No message'}` : 'No versions'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        to={`/projects/${projectId}/prompts/${prompt.id}/history`}
                        className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Version History"
                      >
                        <History className="w-4 h-4" />
                      </Link>
                      <Link
                        to={`/projects/${projectId}/prompts/${prompt.id}/edit`}
                        className="text-xs font-medium px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20"
                      >
                        Edit
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Evaluation Runs */}
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2">
              <Play className="w-4 h-4 text-emerald-500" />
              Recent Evaluation Runs
            </h2>
            <Link
              to={`/projects/${projectId}/evaluate`}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Run New
            </Link>
          </div>

          {project.testRuns.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              No evaluation runs executed yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {project.testRuns.map((run) => (
                <div key={run.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {run.promptVersion?.prompt?.name} (v{run.promptVersion?.versionNumber})
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {run.passedTests}/{run.totalTests} passed •{' '}
                      {run.averageScore != null ? `${run.averageScore.toFixed(1)}% avg` : 'Pending'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge status={run.status}>{run.status}</Badge>
                    <Link
                      to={
                        run.status === 'PENDING' || run.status === 'RUNNING'
                          ? `/runs/${run.id}/progress`
                          : `/runs/${run.id}/results`
                      }
                      className="text-slate-400 hover:text-indigo-500"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
