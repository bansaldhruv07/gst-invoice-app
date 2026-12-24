// A live "weak / strong" note under a password field.
import { passwordStrength } from "../lib/password";
import { useT } from "../i18n/context";

export default function PasswordStrength({ password }) {
  const t = useT();
  const s = passwordStrength(password);
  return (
    <div className="mt-1.5" aria-live="polite">
      <div className="flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={`h-1.5 flex-1 rounded-full ${!s.empty && s.level >= n ? s.bar : "bg-slate-200"}`} />
        ))}
      </div>
      <p className="mt-1 text-xs text-slate-500">
        {s.empty ? t(s.tip) : (
          <>
            <span className={`font-semibold ${s.text}`}>{t(s.label)}.</span> {t(s.tip, s.tipVars)}
          </>
        )}
      </p>
    </div>
  );
}
