CREATE TABLE companies (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(150) NOT NULL,
  logo_url    VARCHAR(500),
  description TEXT,
  website     VARCHAR(255),
  location    VARCHAR(150),
  industry    VARCHAR(100),
  size        VARCHAR(30),
  is_verified BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX companies_name_unique ON companies (lower(name));

CREATE TABLE recruiter_profiles (
  user_id     UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  company_id  UUID REFERENCES companies(id) ON DELETE SET NULL,
  designation VARCHAR(100),
  department  VARCHAR(100),
  phone       VARCHAR(20)
);