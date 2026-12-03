import { Icon } from './Icon';
import { MONL, cap, diffDays, fdl, isoOf, monthMatrix, todayIso } from '../lib/format';

export function MonthNav({ year, month, onChange }: any) {
  const now = new Date();
  const canPrev =
    year > now.getFullYear() ||
    (year === now.getFullYear() && month > now.getMonth());
  return (
    <div className="cal-head">
      <button
        type="button"
        className="ibtn"
        onClick={() => onChange(-1)}
        disabled={!canPrev}
        aria-label="Mes anterior"
      >
        <Icon name="left" />
      </button>
      <b>
        {cap(MONL[month])} {year}
      </b>
      <button
        type="button"
        className="ibtn"
        onClick={() => onChange(1)}
        aria-label="Mes siguiente"
      >
        <Icon name="right" />
      </button>
    </div>
  );
}

export function CalendarGrid({
  year,
  month,
  selected,
  onSelect,
  dayInfo,
}: any) {
  const { offset, days } = monthMatrix(year, month);
  const blanks = Array.from({ length: offset });
  return (
    <div className="cal">
      {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => (
        <span className="dow" key={`${d}-${i}`}>
          {d}
        </span>
      ))}
      {blanks.map((_, i) => (
        <span key={`blank-${i}`} />
      ))}
      {Array.from({ length: days }).map((_, index) => {
        const day = index + 1;
        const iso = isoOf(new Date(year, month, day));
        const info = dayInfo?.(iso) || {};
        const isToday = diffDays(iso) === 0;
        return (
          <button
            type="button"
            key={iso}
            className={`d ${info.className || ''} ${iso === selected ? 'sel' : ''} ${
              isToday ? 'today' : ''
            }`}
            onClick={() => onSelect(iso, info)}
            aria-disabled={info.disabled ? 'true' : undefined}
            aria-label={`${fdl(iso)}${info.label ? `, ${info.label}` : ''}`}
          >
            {day}
          </button>
        );
      })}
    </div>
  );
}

export function nextMonth(year: number, month: number, delta: number) {
  const date = new Date(year, month + delta, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

export const isPast = (iso: string) => diffDays(iso) < 0;
export const DEFAULT_SELECTED = todayIso();
