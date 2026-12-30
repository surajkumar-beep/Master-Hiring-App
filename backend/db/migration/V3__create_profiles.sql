CREATE TABLE seeker_profiles (
  user_id       UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  phone         VARCHAR(20),
  headline      VARCHAR(150),
  location      VARCHAR(120),
  about         TEXT,
  portfolio_url VARCHAR(255),
  linkedin_url  VARCHAR(255),
  github_url    VARCHAR(255),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE educations (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  institute  VARCHAR(150) NOT NULL,
  degree     VARCHAR(120) NOT NULL,
  field      VARCHAR(120),
  start_year INT,
  end_year   INT,
  grade      VARCHAR(30),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE experiences (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_name VARCHAR(150) NOT NULL,
  title        VARCHAR(120) NOT NULL,
  start_date   DATE,
  end_date     DATE,
  description  TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE certifications (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       VARCHAR(150) NOT NULL,
  issuer     VARCHAR(150),
  issued_on  DATE,
  url        VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE skills (
  id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(60) NOT NULL
);

CREATE UNIQUE INDEX skills_name_unique ON skills (lower(name));

CREATE TABLE user_skills (
  user_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  level    VARCHAR(20) NOT NULL,
  PRIMARY KEY (user_id, skill_id)
);