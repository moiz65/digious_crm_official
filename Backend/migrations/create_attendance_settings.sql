-- Phase 1: Attendance / shift rules (Super Admin editable)
CREATE TABLE IF NOT EXISTS attendance_settings (
  id INT NOT NULL PRIMARY KEY DEFAULT 1,
  shift_start TIME NOT NULL DEFAULT '21:00:00',
  shift_end TIME NOT NULL DEFAULT '06:00:00',
  late_grace_minutes INT NOT NULL DEFAULT 15,
  half_day_start TIME NOT NULL DEFAULT '00:00:00',
  half_day_end TIME NOT NULL DEFAULT '06:00:00',
  day_window_start TIME NOT NULL DEFAULT '09:00:00',
  expected_working_minutes INT NOT NULL DEFAULT 540,
  weekly_off_days VARCHAR(32) NOT NULL DEFAULT '0,6',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO attendance_settings (
  id, shift_start, shift_end, late_grace_minutes,
  half_day_start, half_day_end, day_window_start,
  expected_working_minutes, weekly_off_days
) VALUES (
  1, '21:00:00', '06:00:00', 15,
  '00:00:00', '06:00:00', '09:00:00',
  540, '0,6'
)
ON DUPLICATE KEY UPDATE id = id;
