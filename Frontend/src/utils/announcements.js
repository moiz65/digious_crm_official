export const monthLabel = (month) =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

/** An award stays on dashboards through its own month and the month after, when it is usually given. */
export const currentWinners = (winners, today) => {
  const [year, month] = today.split('-').map(Number);
  const previous = month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, '0')}`;
  return winners.filter((w) => w.month >= previous);
};

/** Celebrations for the signed-in person only, not yet closed. `seen` is a list of ids. */
export const unseenAnnouncements = ({ today, birthdaysToday, winners }, seen) => {
  const mine = winners.find((w) => w.isMine && w.is_recent);
  return [
    ...(mine
      ? [{
          id: `eom:${mine.id}:${mine.employee_id}`,
          title: `Employee of the Month: ${mine.employee_name}`,
          subtitle: monthLabel(mine.month),
          message: mine.message,
        }]
      : []),
    ...birthdaysToday.filter((b) => b.isMine).map((b) => ({
      id: `birthday:${today}:${b.id}`,
      title: `Happy Birthday, ${b.name}!`,
      subtitle: b.department,
      birthday: true,
    })),
  ].filter((item) => !seen.includes(item.id));
};
