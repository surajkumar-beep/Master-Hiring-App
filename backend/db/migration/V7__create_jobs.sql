CREATE TABLE job_categories (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name      VARCHAR(80) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE UNIQUE INDEX job_categories_name_unique ON job_categories (lower(name));

INSERT INTO job_categories (name) VALUES
  ('Software Development'),
  ('Data Science'),
  ('Marketing'),
  ('Finance'),
  ('Human Resources'),
  ('UI/UX Design'),
  ('Cybersecurity'),
  ('Business Analysis');

CREATE TABLE jobs (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id       UUID NOT NULL REFERENCES companies(id),
  recruiter_id     UUID NOT NULL REFERENCES users(id),
  category_id      UUID NOT NULL REFERENCES job_categories(id),
  title            VARCHAR(150) NOT NULL,
  description      TEXT NOT NULL,
  responsibilities TEXT NOT NULL,
  qualifications   TEXT NOT NULL,
  location         VARCHAR(150) NOT NULL,
  work_mode        VARCHAR(20) NOT NULL CHECK (work_mode IN ('Remote', 'On-site', 'Hybrid')),
  job_type         VARCHAR(20) NOT NULL
                   CHECK (job_type IN ('Full time', 'Part time', 'Internship', 'Contract')),
  salary_min       INT NOT NULL CHECK (salary_min >= 0),
  salary_max       INT NOT NULL CHECK (salary_max >= salary_min),
  experience_min   INT NOT NULL CHECK (experience_min >= 0),
  deadline         DATE NOT NULL,
  status           VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
                   CHECK (status IN ('DRAFT', 'PUBLISHED', 'CLOSED')),
  published_at     TIMESTAMPTZ,
  deleted_at       TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX jobs_status_index ON jobs (status, published_at);

CREATE INDEX jobs_search_index ON jobs
  USING GIN (to_tsvector('english', title || ' ' || description));

CREATE TABLE job_skills (
  job_id   UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  PRIMARY KEY (job_id, skill_id)
);

CREATE TABLE saved_jobs (
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id     UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, job_id)
);