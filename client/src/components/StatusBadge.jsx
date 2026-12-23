import { OUTCOME_STYLES, PRIORITY_STYLES, STATUS_STYLES } from '../utils/constants.js';

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Saved;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const style = PRIORITY_STYLES[priority] || PRIORITY_STYLES.Medium;
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${style}`}
    >
      {priority}
    </span>
  );
}

export function OutcomeBadge({ outcome }) {
  const style = OUTCOME_STYLES[outcome] || OUTCOME_STYLES.Pending;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style}`}
    >
      {outcome}
    </span>
  );
}
