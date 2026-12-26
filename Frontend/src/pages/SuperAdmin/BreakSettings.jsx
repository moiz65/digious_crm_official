import React from "react";
import SettingsLayout from "../../components/SettingsLayout";
import BreakRulesPanel from "../../components/BreakRulesPanel";

const BreakSettings = () => (
  <SettingsLayout activeTab="break-settings">
    <BreakRulesPanel />
  </SettingsLayout>
);

export default BreakSettings;
