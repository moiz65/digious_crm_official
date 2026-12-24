import React from "react";
import SettingsLayout from "../../components/SettingsLayout";
import LeavePolicySettingsPanel from "../../components/LeavePolicySettingsPanel";

const LeavePolicySettings = () => (
  <SettingsLayout activeTab="leave-policy">
    <LeavePolicySettingsPanel />
  </SettingsLayout>
);

export default LeavePolicySettings;
