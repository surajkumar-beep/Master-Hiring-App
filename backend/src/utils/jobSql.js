export const selectJobs = (extra = '') => `
  SELECT j.*, c.name AS company, c.website, c.description AS company_about,
    cat.name AS category,
    CASE WHEN j.status = 'PUBLISHED' AND j.deadline < CURRENT_DATE
      THEN 'EXPIRED' ELSE j.status END AS state,
    ARRAY(SELECT s.name FROM job_skills js JOIN skills s ON s.id = js.skill_id
      WHERE js.job_id = j.id ORDER BY s.name) AS skills
    ${extra}
  FROM jobs j
  JOIN companies c ON c.id = j.company_id
  JOIN job_categories cat ON cat.id = j.category_id`;