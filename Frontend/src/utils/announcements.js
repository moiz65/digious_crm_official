export const monthLabel = (month) =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

/** Popup items the current user has not closed yet. `seen` is a list of ids. */
export const unseenAnnouncements = ({ today, birthdaysToday, winners }, seen) => {
  const latest = winners[0];
  return [
    ...(latest && latest.is_recent
      ? [{
          id: `eom:${latest.id}:${latest.employee_id}`,
          title: `Employee of the Month: ${latest.employee_name}`,
          subtitle: monthLabel(latest.month),
          message: latest.message,
        }]
      : []),
    ...birthdaysToday.map((b) => ({
      id: `birthday:${today}:${b.id}`,
      title: `Happy Birthday, ${b.name}!`,
      subtitle: b.department,
      birthday: true,
    })),
  ].filter((item) => !seen.includes(item.id));
};
