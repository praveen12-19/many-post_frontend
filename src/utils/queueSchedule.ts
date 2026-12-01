import { Settings } from '../types';

export function estimatePostLabels(count: number, settings?: Settings): string[] {
  if (count <= 0) return [];
  if (settings?.paused) {
    return Array.from({ length: count }, () => 'Paused');
  }

  const times = settings?.postTimes?.length ? [...settings.postTimes].sort() : ['19:00'];
  const nowIst = getNowInIst();
  const todayDateStr = formatIstDate(nowIst);
  const currentHHmm = `${String(nowIst.getUTCHours()).padStart(2, '0')}:${String(nowIst.getUTCMinutes()).padStart(2, '0')}`;

  const labels: string[] = [];
  let dayOffset = 0;

  while (labels.length < count && dayOffset < 365) {
    const targetDate = new Date(nowIst.getTime() + dayOffset * 86400_000);
    const dateLabel =
      dayOffset === 0 ? 'Today' : dayOffset === 1 ? 'Tomorrow' : formatShortDate(targetDate);

    for (const slot of times) {
      if (dayOffset === 0 && slot <= currentHHmm) continue;
      labels.push(`${dateLabel} · ${slot} IST`);
      if (labels.length >= count) break;
    }
    dayOffset++;
    if (dayOffset === 1 && labels.length === 0 && todayDateStr === formatIstDate(nowIst)) {
      continue;
    }
  }
  return labels;
}

function getNowInIst(): Date {
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  return new Date(Date.now() + istOffsetMs);
}

function formatIstDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function formatShortDate(d: Date): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d.getUTCDate()} ${months[d.getUTCMonth()]}`;
}
