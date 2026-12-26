import React from "react";
import SettingsLayout from "../../components/SettingsLayout";
import OrgStructureSettingsPanel from "../../components/OrgStructureSettingsPanel";

const OrgStructureSettings = () => (
  <SettingsLayout activeTab="org">
    <OrgStructureSettingsPanel />
  </SettingsLayout>
);

export default OrgStructureSettings;
