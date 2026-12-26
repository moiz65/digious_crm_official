-- Phase 8: departments, designations, sub-departments.
-- Seeded from Employee_onboarding_compo.jsx lists. INSERT IGNORE keeps re-runs
-- from duplicating names. A renamed seed is inserted again if this file is re-run.

CREATE TABLE IF NOT EXISTS departments (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  is_active TINYINT NOT NULL DEFAULT 1,
  UNIQUE KEY uq_departments_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS designations (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  is_active TINYINT NOT NULL DEFAULT 1,
  UNIQUE KEY uq_designations_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sub_departments (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  department_id INT NULL,
  is_active TINYINT NOT NULL DEFAULT 1,
  UNIQUE KEY uq_sub_departments_name (name),
  KEY idx_sub_departments_department (department_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO departments (name) VALUES
  ('HR'),
  ('Sales'),
  ('Supporting Staff'),
  ('Production'),
  ('Digital Marketing'),
  ('Operations');

INSERT IGNORE INTO designations (name) VALUES
  ('Internee'),
  ('Operations Manager'),
  ('Sr. Sales Executive'),
  ('HR Intern'),
  ('HR Manager'),
  ('Sales Executive'),
  ('Bidder'),
  ('Team Lead Sales'),
  ('Team Lead Development'),
  ('Production Manager'),
  ('Business Unit Head'),
  ('Sr. Graphics Designer'),
  ('Jr. Graphics Designer'),
  ('Animation Artist'),
  ('SEO Executive'),
  ('SEO Speacialist'),
  ('Social Media Marketer'),
  ('Office Boy'),
  ('Support Staff'),
  ('Sr. Developer'),
  ('Jr.Developer');

INSERT IGNORE INTO sub_departments (name, department_id) VALUES
  ('Design - Sales', NULL),
  ('Sales Team', NULL),
  ('Bidding', NULL),
  ('HR Operations', NULL),
  ('Recruitment', NULL),
  ('Development', NULL),
  ('Graphics Design', NULL),
  ('Animation', NULL),
  ('SEO', NULL),
  ('Social Media', NULL),
  ('Operations', NULL),
  ('Support Staff', NULL),
  ('Production', NULL),
  ('Management', NULL),
  ('Digital Marketing', NULL),
  ('Administration', NULL);
