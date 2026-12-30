ALTER TABLE educations
  ADD COLUMN start_date DATE,
  ADD COLUMN end_date DATE;

UPDATE educations
SET start_date = make_date(start_year, 1, 1)
WHERE start_year BETWEEN 1900 AND 2100;

UPDATE educations
SET end_date = make_date(end_year, 1, 1)
WHERE end_year BETWEEN 1900 AND 2100;

ALTER TABLE educations
  DROP COLUMN start_year,
  DROP COLUMN end_year;