-- What each employee had used when their leave balance was restarted. reset_by NULL = automatic new year.
CREATE TABLE IF NOT EXISTS leave_resets (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  leave_year INT NOT NULL,
  casual_used INT NOT NULL,
  sick_used INT NOT NULL,
  annual_used INT NOT NULL,
  reset_by VARCHAR(255) NULL,
  reset_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_leave_resets_employee (employee_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
