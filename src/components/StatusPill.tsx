import type { ReactNode } from 'react';

type Status =
  | 'graded'
  | 'pending_review'
  | 'late'
  | 'submitted'
  | 'not_submitted'
  | 'overdue'
  | 'missed'
  | 'published'
  | 'draft'
  | 'past_due'
  | 'returned'
  | 'under_review'
  | 'on_time'
  | 'active'
  | 'inactive';

const STYLES: Record<Status, string> = {
  graded: 'pill pill-success',
  pending_review: 'pill pill-warning',
  late: 'pill pill-error',
  submitted: 'pill pill-success',
  not_submitted: 'pill pill-neutral',
  overdue: 'pill pill-error',
  missed: 'pill pill-missed',
  published: 'pill pill-success',
  draft: 'pill pill-neutral',
  past_due: 'pill pill-error',
  returned: 'pill pill-info',
  under_review: 'pill pill-info',
  on_time: 'pill pill-success',
  active: 'pill pill-success',
  inactive: 'pill pill-neutral',
};

const LABELS: Record<Status, string> = {
  graded: 'Graded',
  pending_review: 'Pending Review',
  late: 'Late',
  submitted: 'Submitted',
  not_submitted: 'Not Submitted',
  overdue: 'Overdue',
  missed: 'Missed',
  published: 'Published',
  draft: 'Draft',
  past_due: 'Past Due',
  returned: 'Returned',
  under_review: 'Under Review',
  on_time: 'On Time',
  active: 'Active',
  inactive: 'Inactive',
};

export function StatusPill({
  status,
  children,
}: {
  status: Status;
  children?: ReactNode;
}) {
  return (
    <span className={STYLES[status]}>
      {children ?? LABELS[status]}
    </span>
  );
}

export { LABELS as STATUS_LABELS };
