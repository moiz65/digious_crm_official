-- Phase 5: Company leave allotment defaults (id = 1)
CREATE TABLE IF NOT EXISTS leave_policy (
  id INT NOT NULL PRIMARY KEY DEFAULT 1,
  casual_total INT NOT NULL DEFAULT 8,
  sick_total INT NOT NULL DEFAULT 8,
  annual_total INT NOT NULL DEFAULT 12,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO leave_policy (id, casual_total, sick_total, annual_total)
VALUES (1, 8, 8, 12)
ON DUPLICATE KEY UPDATE id = id;
