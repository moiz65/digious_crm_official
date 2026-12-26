-- Phase 6: Payroll calculation settings (id = 1)
CREATE TABLE IF NOT EXISTS payroll_settings (
  id INT NOT NULL PRIMARY KEY DEFAULT 1,
  salary_days_divisor INT NOT NULL DEFAULT 30,
  lates_per_deduction_day INT NOT NULL DEFAULT 3,
  half_days_per_absent INT NOT NULL DEFAULT 2,
  issue_day_of_month INT NOT NULL DEFAULT 5,
  default_fx_rate DECIMAL(12,2) NOT NULL DEFAULT 280.00,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO payroll_settings (
  id, salary_days_divisor, lates_per_deduction_day, half_days_per_absent,
  issue_day_of_month, default_fx_rate
) VALUES (
  1, 30, 3, 2, 5, 280.00
)
ON DUPLICATE KEY UPDATE id = id;
