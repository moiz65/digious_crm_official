-- The confidential-module passcode lock is opt-in per person (0 = off).
ALTER TABLE user_passcodes ADD COLUMN lock_enabled TINYINT(1) NOT NULL DEFAULT 0;
