import { companyName } from './branding';
export const showDesktopNotification = (message, type, id, { title, onClick } = {}) => {
  if (
    typeof window === "undefined" ||
    !("Notification" in window) ||
    window.Notification.permission !== "granted"
  ) {
    return;
  }

  try {
    const notification = new window.Notification(
      title || (type === "error" ? `${companyName()} - Error` : `${companyName()} - Success`),
      {
        body: message,
        icon: "/favicon.ico",
        tag: `digious-crm-${id}`,
      },
    );

    notification.onclick = () => {
      window.focus();
      notification.close();
      onClick?.();
    };
  } catch (error) {
    console.error("Failed to show desktop notification:", error);
  }
};
