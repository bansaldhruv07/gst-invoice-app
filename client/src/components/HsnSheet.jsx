// The HSN finder in a sheet, for the product form and the line of a bill.
import Sheet from "./mobile/Sheet";
import HsnFinder from "./HsnFinder";

export default function HsnSheet({ onPick, onClose, initial }) {
  return (
    <Sheet title="Find HSN / SAC code" onClose={onClose} variant="full" wide>
      <HsnFinder autoFocus initial={initial} onPick={onPick} />
    </Sheet>
  );
}
