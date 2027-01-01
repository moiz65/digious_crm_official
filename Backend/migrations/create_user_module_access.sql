-- Modules granted to one person without a role. NULL expires_on = until removed.
CREATE TABLE IF NOT EXISTS user_module_access (
  user_id INT NOT NULL,
  module VARCHAR(50) NOT NULL,
  expires_on DATE NULL,
  granted_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, module)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
