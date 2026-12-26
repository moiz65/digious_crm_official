-- Linux MySQL (lower_case_table_names=0) is case-sensitive.
-- App code + views expect lowercase; live tables were created PascalCase.
-- Safe to re-run: only renames when PascalCase source exists.

SET @db := DATABASE();

-- Employee_Attendance -> employee_attendance
SET @src_exists := (
  SELECT COUNT(*) FROM information_schema.TABLES
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'Employee_Attendance' AND TABLE_TYPE = 'BASE TABLE'
);
SET @dst_exists := (
  SELECT COUNT(*) FROM information_schema.TABLES
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'employee_attendance' AND TABLE_TYPE = 'BASE TABLE'
);
SET @sql := IF(@src_exists > 0 AND @dst_exists = 0,
  'RENAME TABLE `Employee_Attendance` TO `employee_attendance`',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Employee_Absent -> employee_absent
SET @src_exists := (
  SELECT COUNT(*) FROM information_schema.TABLES
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'Employee_Absent' AND TABLE_TYPE = 'BASE TABLE'
);
SET @dst_exists := (
  SELECT COUNT(*) FROM information_schema.TABLES
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'employee_absent' AND TABLE_TYPE = 'BASE TABLE'
);
SET @sql := IF(@src_exists > 0 AND @dst_exists = 0,
  'RENAME TABLE `Employee_Absent` TO `employee_absent`',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Employee_Breaks -> employee_breaks (FK to attendance; rename after attendance)
SET @src_exists := (
  SELECT COUNT(*) FROM information_schema.TABLES
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'Employee_Breaks' AND TABLE_TYPE = 'BASE TABLE'
);
SET @dst_exists := (
  SELECT COUNT(*) FROM information_schema.TABLES
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'employee_breaks' AND TABLE_TYPE = 'BASE TABLE'
);
SET @sql := IF(@src_exists > 0 AND @dst_exists = 0,
  'RENAME TABLE `Employee_Breaks` TO `employee_breaks`',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
