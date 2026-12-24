import { CURRENT_RATES, OLD_RATES } from "../../lib/units";

// The options of a GST rate list: the current slabs first, the retired ones after
export default function RateOptions({ zeroLabel }) {
  return (
    <>
      {CURRENT_RATES.map((r) => (
        <option key={r} value={r}>{r === 0 && zeroLabel ? zeroLabel : `${r}%`}</option>
      ))}
      <optgroup label="Old rates (older bills only)">
        {OLD_RATES.map((r) => <option key={r} value={r}>{r}%</option>)}
      </optgroup>
    </>
  );
}
