import React from "react";
import SettingsLayout from "../../components/SettingsLayout";
import HolidayCalendarSettingsPanel from "../../components/HolidayCalendarSettingsPanel";

const HolidayCalendarSettings = () => (
  <SettingsLayout activeTab="holidays">
    <HolidayCalendarSettingsPanel />
  </SettingsLayout>
);

export default HolidayCalendarSettings;
