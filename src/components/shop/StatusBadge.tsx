import React from 'react';

const styles: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-900',
  processing: 'bg-sky-100 text-sky-900',
  delivered: 'bg-mint-100 text-mint-800',
  cancelled: 'bg-berry-50 text-berry-700',
  read: 'bg-sky-100 text-sky-900',
  replied: 'bg-mint-100 text-mint-800',
  resolved: 'bg-ink/10 text-ink-soft',
  active: 'bg-mint-100 text-mint-800',
  suspended: 'bg-berry-50 text-berry-700',
  inactive: 'bg-ink/10 text-ink-soft',
};

const labels: Record<string, string> = { processing: 'Preparing', delivered: 'Completed' };

const StatusBadge: React.FC<{ status: string; className?: string }> = ({ status, className = '' }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status] || 'bg-ink/10 text-ink-soft'} ${className}`}>
    <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden />
    {labels[status] || status.charAt(0).toUpperCase() + status.slice(1)}
  </span>
);

export default StatusBadge;
