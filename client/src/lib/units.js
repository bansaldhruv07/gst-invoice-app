// Keep in sync with server/services/units.js
export const UNIT_LABELS = {
  pcs: "Pieces",
  nos: "Numbers",
  kg: "Kilogram",
  ton: "Tonne",
  ltr: "Litre",
  mtr: "Metre",
  sqft: "Square foot",
  box: "Box",
  bag: "Bag",
  bundle: "Bundle",
  carton: "Carton",
  roll: "Roll",
  set: "Set",
  pair: "Pair",
  dozen: "Dozen",
  hrs: "Hours",
  other: "Other",
};

export const UNITS = Object.keys(UNIT_LABELS);

// Keep in sync with server/services/gst.js
export const GST_RATES = [0, 0.25, 3, 5, 12, 18, 28, 40];
// What a new item or bill offers. 12% and 28% are still accepted, for credit
// notes and bills dated before the change.
export const CURRENT_RATES = [0, 0.25, 3, 5, 18, 40];
export const OLD_RATES = [12, 28];
