ALTER TABLE jobs ADD COLUMN experience_max INT;
UPDATE jobs SET experience_max = experience_min;
ALTER TABLE jobs
  ADD CONSTRAINT jobs_experience_range CHECK (experience_max >= experience_min);