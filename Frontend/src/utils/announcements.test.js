import { unseenAnnouncements, currentWinners } from './announcements';

const data = {
  today: '2026-12-24',
  birthdaysToday: [{ id: 7, name: 'Sara', department: 'HR', isMine: true }],
  winners: [{ id: 2, employee_id: 5, employee_name: 'Ali', month: '2026-12', message: 'Great', is_recent: 1, isMine: true }],
};

test('shows each announcement once', () => {
  const first = unseenAnnouncements(data, []);
  expect(first.map((i) => i.id)).toEqual(['eom:2:5', 'birthday:2026-12-24:7']);
  expect(unseenAnnouncements(data, first.map((i) => i.id))).toEqual([]);
});

test('a changed winner pops up again, an old one never', () => {
  const changed = { ...data, birthdaysToday: [], winners: [{ ...data.winners[0], employee_id: 6 }] };
  expect(unseenAnnouncements(changed, ['eom:2:5'])).toHaveLength(1);
  const old = { ...changed, winners: [{ ...data.winners[0], is_recent: 0 }] };
  expect(unseenAnnouncements(old, [])).toEqual([]);
});

test('only the person concerned gets the popup; the dashboard keeps it for everyone', () => {
  const others = {
    ...data,
    birthdaysToday: [{ ...data.birthdaysToday[0], isMine: false }],
    winners: [{ ...data.winners[0], isMine: false }],
  };
  expect(unseenAnnouncements(others, [])).toEqual([]);
  expect(currentWinners(others.winners, '2027-01-15').map((w) => w.employee_name)).toEqual(['Ali']);
  expect(currentWinners(others.winners, '2027-02-01')).toEqual([]);
});
