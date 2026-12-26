import React from "react";
import SettingsLayout from "../../components/SettingsLayout";
import ZkDeviceSettingsPanel from "../../components/ZkDeviceSettingsPanel";

const ZkDeviceSettings = () => (
  <SettingsLayout activeTab="zk-devices">
    <ZkDeviceSettingsPanel />
  </SettingsLayout>
);

export default ZkDeviceSettings;
