-- Employee Announcements: one Employee of the Month per month.
-- Birthdays need no table; they are derived from employee_onboarding.dob.

CREATE TABLE IF NOT EXISTS employee_of_month (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  month CHAR(7) NOT NULL,
  employee_id INT NOT NULL,
  employee_name VARCHAR(255) NOT NULL,
  department VARCHAR(100) NULL,
  designation VARCHAR(100) NULL,
  message VARCHAR(500) NOT NULL,
  created_by VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_employee_of_month_month (month)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
