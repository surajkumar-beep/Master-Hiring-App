export const NEXT = {
  APPLIED: ['UNDER_REVIEW', 'SHORTLISTED', 'REJECTED'],
  UNDER_REVIEW: ['SHORTLISTED', 'REJECTED'],
  SHORTLISTED: ['REJECTED'],
  INTERVIEW: ['SELECTED', 'REJECTED'],
};

export async function setStatus(db, applicationId, status, userId) {
  await db.query('UPDATE applications SET status = $2 WHERE id = $1', [applicationId, status]);
  await db.query(
    `INSERT INTO application_status_history (application_id, status, changed_by)
     VALUES ($1, $2, $3)`,
    [applicationId, status, userId]
  );
}

export async function closeInterviews(db, applicationId, status) {
  await db.query(
    `UPDATE interviews SET status = $2
     WHERE application_id = $1 AND status IN ('SCHEDULED', 'RESCHEDULED')`,
    [applicationId, status]
  );
}