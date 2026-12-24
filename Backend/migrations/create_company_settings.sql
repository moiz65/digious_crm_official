-- Phase 0: Company / org settings (Super Admin editable)
CREATE TABLE IF NOT EXISTS company_settings (
  id INT NOT NULL PRIMARY KEY DEFAULT 1,
  company_name VARCHAR(200) NOT NULL DEFAULT 'Digious Solutions',
  legal_name VARCHAR(200) DEFAULT NULL,
  phone VARCHAR(50) DEFAULT NULL,
  email VARCHAR(150) DEFAULT NULL,
  website VARCHAR(200) DEFAULT NULL,
  address TEXT DEFAULT NULL,
  timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Karachi',
  currency VARCHAR(10) NOT NULL DEFAULT 'PKR',
  fiscal_year_start VARCHAR(20) NOT NULL DEFAULT 'January',
  logo_path VARCHAR(500) DEFAULT NULL,
  bank_name VARCHAR(100) DEFAULT NULL,
  bank_account_title VARCHAR(150) DEFAULT NULL,
  bank_account_number VARCHAR(64) DEFAULT NULL,
  bank_iban VARCHAR(64) DEFAULT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO company_settings (
  id, company_name, legal_name, phone, email, website, address,
  timezone, currency, fiscal_year_start,
  bank_name, bank_account_title, bank_account_number, bank_iban
) VALUES (
  1,
  'Digious Solutions',
  'Digious Solutions',
  '(+92) 33 127 38475',
  'digious.info@gmail.com',
  'www.digioussolutions.com',
  'B-71 Block D, North Nazimabad, Karachi',
  'Asia/Karachi',
  'PKR',
  'January',
  'Meezan Bank',
  'DIGIOUS SOLUTIONS',
  '99060107878756',
  'PK49MEZN0099060107878756'
)
ON DUPLICATE KEY UPDATE id = id;
