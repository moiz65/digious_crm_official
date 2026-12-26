-- Phase 2: allow dynamic break types (was ENUM Smoke|Dinner|Washroom|Prayer|Other)
ALTER TABLE Employee_Breaks
  MODIFY COLUMN break_type VARCHAR(50) NOT NULL;
