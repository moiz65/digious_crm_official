-- Phase 5: new employees take totals from leave_policy (fallback 8 / 8 / 12).
-- Column list and sql_mode match the live employee_onboarding_insert_leaves trigger.
SET @digious_prev_sql_mode = @@SESSION.sql_mode;
SET SESSION sql_mode = 'NO_AUTO_VALUE_ON_ZERO';

DROP TRIGGER IF EXISTS employee_onboarding_insert_leaves;

DELIMITER $$

CREATE TRIGGER employee_onboarding_insert_leaves
AFTER INSERT ON employee_onboarding
FOR EACH ROW
BEGIN
    DECLARE v_casual INT DEFAULT 8;
    DECLARE v_sick INT DEFAULT 8;
    DECLARE v_annual INT DEFAULT 12;

    SELECT
        COALESCE(MAX(casual_total), 8),
        COALESCE(MAX(sick_total), 8),
        COALESCE(MAX(annual_total), 12)
    INTO v_casual, v_sick, v_annual
    FROM leave_policy
    WHERE id = 1;

    IF (NEW.id IS NOT NULL) THEN
        INSERT INTO employee_leaves
            (employee_id, email, name, casual_leaves_used, casual_leaves_total,
             sick_leaves_used, sick_leaves_total, annual_leaves_used, annual_leaves_total, remarks)
        VALUES
            (NEW.id, NEW.email, NEW.name, 0, v_casual, 0, v_sick, 0, v_annual,
             'Auto-created on employee onboarding');
    END IF;
END$$

DELIMITER ;

SET SESSION sql_mode = @digious_prev_sql_mode;
