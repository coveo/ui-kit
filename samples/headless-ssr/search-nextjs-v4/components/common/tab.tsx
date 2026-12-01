interface TabCommonProps {
  label: string;
  isActive: boolean;
  onSelect?(): void;
}

export default function TabCommon({label, isActive, onSelect}: TabCommonProps) {
  return (
    <button type="button" aria-pressed={isActive} onClick={() => !isActive && onSelect?.()}>
      {isActive ? <strong>{label}</strong> : label}
    </button>
  );
}
