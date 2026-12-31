CREATE TABLE applications (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id     UUID NOT NULL REFERENCES jobs(id),
  seeker_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resume_id  UUID NOT NULL REFERENCES resumes(id),
  status     VARCHAR(20) NOT NULL DEFAULT 'APPLIED'
             CHECK (status IN ('APPLIED', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW',
                               'SELECTED', 'REJECTED', 'WITHDRAWN')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (job_id, seeker_id)
);

CREATE TABLE application_status_history (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  status         VARCHAR(20) NOT NULL,
  changed_by     UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE interviews (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  scheduled_at   TIMESTAMPTZ NOT NULL,
  mode           VARCHAR(20) NOT NULL CHECK (mode IN ('Online', 'In person', 'Phone')),
  meeting_link   VARCHAR(500),
  venue          VARCHAR(250),
  notes          TEXT,
  status         VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED'
                 CHECK (status IN ('SCHEDULED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX interviews_one_active ON interviews (application_id)
  WHERE status IN ('SCHEDULED', 'RESCHEDULED');