import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { workflows, incident, summary, rate, time } from '../assets/platform-data.js';

test('the report agrees with the overview and each individual workflow', () => {
  const month = summary();
  assert.equal(month.runs, 1609);
  assert.equal(month.saved, 8315);
  assert.equal(time(month.saved), '138h 35m');
  assert.equal(rate(month), '99.88%');
  assert.equal(month.runs - month.failed, 1607);
  assert.deepEqual(
    month.rows.map((r) => r.saved),
    [3945, 3056, 1314],
  );
  for (const days of [7, 30]) {
    const s = summary(days);
    assert.equal(s.series.length, days);
    assert.equal(s.first, 31 - days);
    assert.equal(s.series.at(-1).day, 30);
    assert.equal(
      s.series.reduce((sum, d) => sum + d.runs, 0),
      s.runs,
    );
    for (const flow of workflows) {
      const selected = summary(days, [flow]);
      assert.equal(
        selected.runs,
        flow.runs.slice(-days).reduce((sum, n) => sum + n, 0),
      );
      assert.equal(selected.saved, selected.runs * flow.minutes);
      assert.equal(selected.failed, flow.id === 'invoices' ? 2 : 0);
    }
  }
});

test('only the reported day and workflow carry failures', () => {
  assert.deepEqual(
    summary()
      .series.filter((d) => d.failed)
      .map((d) => d.day),
    [incident.day],
  );
  assert.equal(summary(5).failed, 0);
  assert.equal(summary(6).failed, 2);
  assert.equal(summary(7, [workflows[0], workflows[2]]).failed, 0);
  assert.equal(rate({ runs: 0, failed: 0 }), '—');
});

test('preview data stays local and is labeled in both web and print views', async () => {
  const read = (path) => readFile(new URL('../' + path, import.meta.url), 'utf8');
  const [html, js, source] = await Promise.all(
    ['platform/index.html', 'assets/platform.js', 'assets/platform-data.js'].map(read),
  );
  assert.match(html, /Illustrative data/);
  assert.match(js, /Illustrative data/);
  assert.doesNotMatch(html, /<(?:iframe|form)\b/);
  assert.doesNotMatch(
    js + source,
    /\b(?:fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|supabase|sendBeacon)\b|https?:\/\//i,
  );
});
