import React from "react";
import SettingsLayout from "../../components/SettingsLayout";
import CompanySettingsPanel from "../../components/CompanySettingsPanel";

const CompanySettings = () => (
  <SettingsLayout activeTab="company">
    <CompanySettingsPanel />
  </SettingsLayout>
);

export default CompanySettings;
