import React from "react";
import SettingsLayout from "../../components/SettingsLayout";
import PoliciesSettingsPanel from "../../components/PoliciesSettingsPanel";

const PoliciesSettings = () => (
  <SettingsLayout activeTab="policies">
    <PoliciesSettingsPanel />
  </SettingsLayout>
);

export default PoliciesSettings;
