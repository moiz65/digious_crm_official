-- Phase 7: NTN + allowed signup/onboarding email domains.
-- MariaDB/MySQL often reject ADD COLUMN IF NOT EXISTS, so alter only when
-- information_schema says the column is missing.

SELECT COUNT(*) INTO @ntn_exists
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'company_settings'
  AND COLUMN_NAME = 'ntn';

SET @ntn_sql := IF(
  @ntn_exists = 0,
  'ALTER TABLE company_settings ADD COLUMN ntn VARCHAR(50) NULL AFTER bank_iban',
  'SELECT 1'
);
PREPARE ntn_stmt FROM @ntn_sql;
EXECUTE ntn_stmt;
DEALLOCATE PREPARE ntn_stmt;

SELECT COUNT(*) INTO @domains_exists
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'company_settings'
  AND COLUMN_NAME = 'allowed_email_domains';

SET @domains_sql := IF(
  @domains_exists = 0,
  'ALTER TABLE company_settings ADD COLUMN allowed_email_domains VARCHAR(500) NULL DEFAULT ''digioussolutions.com,digious.com'' AFTER ntn',
  'SELECT 1'
);
PREPARE domains_stmt FROM @domains_sql;
EXECUTE domains_stmt;
DEALLOCATE PREPARE domains_stmt;

UPDATE company_settings
SET allowed_email_domains = 'digioussolutions.com,digious.com'
WHERE id = 1
  AND (allowed_email_domains IS NULL OR allowed_email_domains = '');
