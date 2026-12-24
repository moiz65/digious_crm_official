import React from "react";
import SettingsLayout from "../../components/SettingsLayout";
import AttendanceSettingsPanel from "../../components/AttendanceSettingsPanel";

const AttendanceSettings = () => (
  <SettingsLayout activeTab="attendance-settings">
    <AttendanceSettingsPanel />
  </SettingsLayout>
);

export default AttendanceSettings;
