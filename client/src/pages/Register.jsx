import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";
import { Eye, EyeOff } from "lucide-react";
import AuthShell from "../components/AuthShell";
import { useT } from "../i18n/context";
import FieldInput from "../components/FieldInput";
import PasswordStrength from "../components/PasswordStrength";
import { startPage } from "../lib/startPage";

const FIELDS = [
  { name: "name", label: "Your name", type: "text", autoComplete: "name" },
  { name: "mobile", kind: "mobile", label: "Mobile number", autoComplete: "tel-national", optional: true, note: "Optional. You can sign in with it." },
  { name: "email", kind: "email", label: "Email", autoComplete: "email", note: "Password reset links are sent here." },
];

const isMobile = (value) => /^(\+?91|0)?[6-9]\d{9}$/.test(value.replace(/[\s()-]/g, ""));

export default function Register() {
  const t = useT();
  const navigate = useNavigate();
  const { register } = useAuth();

  const [form, setForm] = useState({ name: "", mobile: "", email: "", password: "", confirmPassword: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name || !form.email || !form.password) {
      toast.error("Fill in all the fields");
      return;
    }
    if (form.mobile.trim() && !isMobile(form.mobile)) {
      toast.error("Enter a 10-digit mobile number");
      return;
    }
    if (form.password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const { user } = await register(form.name, form.email, form.password, form.mobile);
      toast.success("Account created");
      navigate(startPage(user));
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not create the account");
    } finally {
      setLoading(false);
    }
  };

  const passwordType = showPassword ? "text" : "password";

  return (
    <AuthShell
      title={t("Create your account")}
      subtitle={
        <>
          {t("Already registered?")}{" "}
          <Link to="/login" className="text-brand-700 font-medium hover:underline">
            {t("Sign in")}
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {FIELDS.map(({ label, note, optional, kind, ...f }) => (
          <div key={f.name}>
            <label htmlFor={f.name} className="label">{t(label)}</label>
            {kind ? (
              <FieldInput kind={kind} id={f.name} {...f} required={!optional} value={form[f.name]}
                onChange={(value) => setForm((old) => ({ ...old, [f.name]: value }))} className="input h-10" />
            ) : (
              <input id={f.name} {...f} required={!optional} value={form[f.name]} onChange={handleChange} className="input h-10" />
            )}
            {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
          </div>
        ))}
        <div>
          <label htmlFor="password" className="label">{t("Password")}</label>
          <div className="relative">
            <input id="password" name="password" type={passwordType} autoComplete="new-password"
              required minLength={8} value={form.password} onChange={handleChange} className="input h-10 pr-10" />
            <button type="button" onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <PasswordStrength password={form.password} />
        </div>
        <div>
          <label htmlFor="confirmPassword" className="label">{t("Confirm password")}</label>
          <input id="confirmPassword" name="confirmPassword" type={passwordType} autoComplete="new-password"
            required value={form.confirmPassword} onChange={handleChange} className="input h-10" />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full h-10">
          {loading ? t("Creating account…") : t("Create account")}
        </button>
      </form>
    </AuthShell>
  );
}
