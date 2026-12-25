/** A row of numbered buttons for a 1-to-5 answer, with words at each end. */
export function Scale({ label, low, high, value, onChange }: { label: string; low: string; high: string; value: number | undefined; onChange: (value: number) => void }) {
  return (
    <div className="scale">
      <span className="scale-label">{label}</span>
      <div className="scale-buttons" role="radiogroup" aria-label={label}>
        {Array.from({ length: 5 }, (_, index) => index + 1).map((option) => <button key={option} type="button" role="radio" aria-checked={value === option} aria-label={`${option} out of 5`} className={value === option ? "selected" : ""} onClick={() => onChange(option)}>{option}</button>)}
      </div>
      <div className="scale-ends"><span>{low}</span><span>{high}</span></div>
    </div>
  );
}
