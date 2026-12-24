import React from "react";
import SettingsLayout from "../../components/SettingsLayout";
import PayrollSettingsPanel from "../../components/PayrollSettingsPanel";

const PayrollSettings = () => (
  <SettingsLayout activeTab="payroll">
    <PayrollSettingsPanel />
  </SettingsLayout>
);

export default PayrollSettings;
