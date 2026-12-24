// How strong a password looks as it is typed. This only guides the person; the
// server applies its own rules when the password is saved.

const COMMON = ["password", "passw0rd", "12345678", "123456789", "1234567890", "qwerty", "qwertyuiop",
  "abcd1234", "abc12345", "iloveyou", "india123", "admin123", "welcome", "1q2w3e4r", "11223344"];

export const LEVELS = [
  { label: "Too short", bar: "bg-red-500", text: "text-red-700" },
  { label: "Weak", bar: "bg-red-500", text: "text-red-700" },
  { label: "Okay", bar: "bg-amber-500", text: "text-amber-700" },
  { label: "Good", bar: "bg-lime-500", text: "text-lime-700" },
  { label: "Strong", bar: "bg-emerald-600", text: "text-emerald-700" },
];

// level 0 = nothing/too short ... 4 = strong; tip says what to do next
export function passwordStrength(password = "") {
  const value = String(password);
  if (!value) return { level: 0, empty: true, ...LEVELS[0], tip: "Use at least 8 characters.", tipVars: {} };
  if (value.length < 8) {
    const left = 8 - value.length;
    return {
      level: 0, ...LEVELS[0], tipVars: { n: left },
      tip: left === 1 ? "1 more character needed." : "{n} more characters needed.",
    };
  }

  const lower = value.toLowerCase();
  if (COMMON.some((word) => lower.includes(word)) || /^(.)\1+$/.test(value) || /^(0123|1234|2345|abcd)/.test(lower)) {
    return { level: 1, ...LEVELS[1], tip: "This is easy to guess. Avoid common words and number runs.", tipVars: {} };
  }

  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(value)).length;
  const unique = new Set(value).size;
  let level = 1;
  if (classes >= 2 && unique >= 5) level = 2;
  if (classes >= 3 && value.length >= 10 && unique >= 6) level = 3;
  if ((classes >= 4 && value.length >= 10) || (classes >= 3 && value.length >= 14) || value.length >= 18) level = 4;
  if (unique <= 3) level = Math.min(level, 1);

  const tip = level === 4 ? "Strong password."
    : !/\d/.test(value) ? "Add a number."
    : !/[A-Z]/.test(value) || !/[a-z]/.test(value) ? "Mix capital and small letters."
    : !/[^A-Za-z0-9]/.test(value) ? "Add a symbol such as @ or #, or make it longer."
    : "Make it a little longer.";
  return { level, ...LEVELS[level], tip, tipVars: {} };
}
