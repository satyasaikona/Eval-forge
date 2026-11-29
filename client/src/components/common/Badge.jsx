const TONES = {
  green: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  red: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  indigo: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
  slate: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20',
};

const STATUS_TO_TONE = {
  PASS: 'green',
  COMPLETED: 'green',
  IMPROVED: 'green',
  FAIL: 'red',
  FAILED: 'red',
  REGRESSED: 'red',
  NEEDS_REVIEW: 'amber',
  PARTIAL_FAILURE: 'amber',
  RUNNING: 'indigo',
  PENDING: 'slate',
  UNCHANGED: 'slate',
  CANCELLED: 'slate',
};

export function Badge({ children, tone, status, className = '' }) {
  const resolvedTone = tone || STATUS_TO_TONE[status] || 'slate';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${TONES[resolvedTone]} ${className}`}
    >
      {children}
    </span>
  );
}
