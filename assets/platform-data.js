// Fictional November workload. Each index represents one calendar day.
export const incident = {
  day: 25,
  workflow: 'invoices',
  failed: 2,
  events: [
    [
      '09:12',
      'Checks paused',
      'A supplier changed the name of the order number column. Two invoices stopped before posting.',
    ],
    [
      '09:18',
      'A reviewer checked both invoices',
      'The accounts team matched each invoice to the original order and handled both by hand.',
    ],
    [
      '09:32',
      'Delaro updated the check',
      'The workflow now accepts both column names and still flags any missing order number.',
    ],
    ['09:40', 'Checks resumed', 'A reviewer confirmed the next match. Neither invoice was posted twice.'],
  ],
};

export const workflows = [
  {
    id: 'email',
    name: 'Email drafting',
    task: 'Prepare a reply for review',
    minutes: 5,
    runs: [
      14, 23, 26, 20, 28, 25, 19, 15, 27, 24, 33, 29, 34, 21, 19, 30, 26, 35, 37, 32, 21, 18, 28, 34, 29, 24,
      33, 26, 21, 38,
    ],
    steps: [
      'A customer asks about an order.',
      'The workflow gathers the order details and drafts a reply.',
      'A coordinator checks the facts and decides what to send.',
    ],
    basis:
      'A coordinator typically spends 7 minutes drafting a reply and 2 minutes checking a prepared draft.',
  },
  {
    id: 'invoices',
    name: 'Invoice checks',
    task: 'Match invoices to orders',
    minutes: 8,
    runs: [
      5, 12, 10, 15, 13, 14, 7, 6, 10, 14, 16, 13, 18, 10, 7, 14, 16, 15, 17, 19, 11, 8, 14, 18, 13, 10, 17,
      12, 8, 20,
    ],
    steps: [
      'A supplier sends an invoice.',
      'The workflow compares the order number, price and quantity with the purchase order.',
      'The accounts team reviews mismatches and retains payment approval.',
    ],
    basis: 'A manual comparison takes 10 minutes. Reviewing a prepared match takes 2 minutes.',
  },
  {
    id: 'orders',
    name: 'Order routing',
    task: 'Assign orders to a team',
    minutes: 3,
    runs: [
      10, 16, 13, 11, 19, 14, 9, 8, 14, 17, 18, 16, 19, 14, 7, 15, 13, 21, 16, 20, 13, 9, 18, 14, 19, 12, 18,
      12, 11, 22,
    ],
    steps: [
      'A new order arrives.',
      'The workflow uses the delivery region and product line to assign the order.',
      'A dispatcher handles exceptions and confirms the delivery date.',
    ],
    basis:
      'Looking up the right team and forwarding an order takes 4 minutes. Checking an assignment takes 1 minute.',
  },
];

export function summary(days = 30, selection = workflows) {
  const first = 31 - days;
  const rows = selection.map((flow) => {
    const counts = flow.runs.slice(-days);
    const runs = counts.reduce((sum, n) => sum + n, 0);
    const failed = flow.id === incident.workflow && first <= incident.day ? incident.failed : 0;
    return { ...flow, counts, runs, failed, saved: runs * flow.minutes };
  });
  const sum = (key) => rows.reduce((total, row) => total + row[key], 0);
  const series = Array.from({ length: days }, (_, i) => ({
    day: first + i,
    runs: rows.reduce((total, row) => total + row.counts[i], 0),
    failed: first + i === incident.day ? sum('failed') : 0,
  }));
  return { rows, series, first, runs: sum('runs'), failed: sum('failed'), saved: sum('saved') };
}

export const count = (n) => n.toLocaleString('en-US');
export const time = (mins) => Math.floor(mins / 60) + 'h' + (mins % 60 ? ' ' + (mins % 60) + 'm' : '');
export const rate = ({ runs, failed }) => (runs ? (((runs - failed) / runs) * 100).toFixed(2) + '%' : '—');
