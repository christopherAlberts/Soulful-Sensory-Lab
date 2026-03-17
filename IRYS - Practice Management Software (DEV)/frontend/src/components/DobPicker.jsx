const DOB_YEARS = (() => {
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let y = currentYear; y >= currentYear - 120; y--) years.push(y);
  return years;
})();

const MONTHS = [
  { value: '', label: 'Month' },
  { value: '01', label: 'January' }, { value: '02', label: 'February' }, { value: '03', label: 'March' },
  { value: '04', label: 'April' }, { value: '05', label: 'May' }, { value: '06', label: 'June' },
  { value: '07', label: 'July' }, { value: '08', label: 'August' }, { value: '09', label: 'September' },
  { value: '10', label: 'October' }, { value: '11', label: 'November' }, { value: '12', label: 'December' },
];

export default function DobPicker({ value, onChange }) {
  const dateStr = value && typeof value === 'string' ? value.slice(0, 10) : '';
  const parts = dateStr ? dateStr.split('-') : ['', '', ''];
  let year = parts[0] || '';
  let month = parts[1] || '';
  let day = parts[2] ? parts[2].slice(0, 2) : '';
  const daysInMonth = (y, m) => {
    if (!y || !m) return 31;
    const d = new Date(parseInt(y, 10), parseInt(m, 10), 0);
    return d.getDate();
  };
  const maxDay = daysInMonth(year, month);
  if (day && parseInt(day, 10) > maxDay) day = String(maxDay).padStart(2, '0');
  const update = (y, m, d) => {
    if (y && m && d) onChange(`${y}-${m}-${d}`);
    else if (y && m) onChange(`${y}-${m}`);
    else if (y) onChange(y);
    else onChange('');
  };
  const days = Array.from({ length: maxDay }, (_, i) => {
    const d = String(i + 1).padStart(2, '0');
    return { value: d, label: d };
  });
  return (
    <div className="dob-picker-dropdowns">
      <select value={year} onChange={(e) => update(e.target.value, month, day)}>
        <option value="">Year</option>
        {DOB_YEARS.map((y) => (
          <option key={y} value={String(y)}>{y}</option>
        ))}
      </select>
      <select value={month} onChange={(e) => update(year, e.target.value, day)}>
        {MONTHS.map((m) => (
          <option key={m.value} value={m.value}>{m.label}</option>
        ))}
      </select>
      <select value={day} onChange={(e) => update(year, month, e.target.value)}>
        <option value="">Day</option>
        {days.map((d) => (
          <option key={d.value} value={d.value}>{d.label}</option>
        ))}
      </select>
    </div>
  );
}
