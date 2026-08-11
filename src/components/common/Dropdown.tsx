interface Option<T extends string> {
  value: T;
  label: string;
}

interface DropdownProps<T extends string> {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}

export function Dropdown<T extends string>({ options, value, onChange, ariaLabel }: DropdownProps<T>) {
  return (
    <select
      className="dd-select"
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}
