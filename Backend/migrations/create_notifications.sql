-- recipient_id and actor_id are employee_onboarding.id (the chat / socket identity, never admin_users.id).
CREATE TABLE IF NOT EXISTS notifications (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  recipient_id INT NOT NULL,
  actor_id INT NULL,
  type VARCHAR(30) NOT NULL,
  title VARCHAR(150) NOT NULL,
  body VARCHAR(300) NOT NULL,
  dedupe_key VARCHAR(100) NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_notification_dedupe (recipient_id, dedupe_key),
  KEY idx_notification_inbox (recipient_id, is_read, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
