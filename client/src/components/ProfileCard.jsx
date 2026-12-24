// The top of Settings: the business logo (a circle, with a preview) and the
// signature on the left, and the basic business details on the right.
import { useState } from "react";
import toast from "react-hot-toast";
import { Upload, Eye, Trash2, X, Building2 } from "lucide-react";
import FieldInput from "./FieldInput";

// Scales an uploaded image down so it stays small enough to store with the profile
function readImage(file, maxSide = 480) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file is not an image"));
    };
    img.src = url;
  });
}

async function chooseImage(e, onChange) {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const data = await readImage(file);
    if (data.length > 900_000) throw new Error("That image is too detailed. Use a smaller one.");
    onChange(data);
  } catch (err) {
    toast.error(err.message);
  }
}

function Preview({ src, title, round, onClose }) {
  return (
    <div role="dialog" aria-label={title} onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div onClick={(e) => e.stopPropagation()} className="relative max-w-sm w-full rounded-xl bg-white p-5 shadow-xl">
        <button type="button" onClick={onClose} aria-label="Close preview"
          className="absolute right-3 top-3 rounded-full p-1 text-slate-500 hover:bg-slate-100">
          <X className="h-4 w-4" />
        </button>
        <p className="mb-3 text-sm font-semibold">{title}</p>
        <div className="flex justify-center rounded-lg bg-slate-50 p-4">
          <img src={src} alt={title} className={`max-h-72 max-w-full object-contain ${round ? "rounded-full h-56 w-56 object-cover" : ""}`} />
        </div>
      </div>
    </div>
  );
}

export default function ProfileCard({ form, set, setGstin, bind }) {
  const [preview, setPreview] = useState(null); // "logo" | "signature" | null

  return (
    <section className="grid lg:grid-cols-[15rem_1fr] gap-x-8 gap-y-3 py-6">
      <div>
        <h2 className="text-sm font-semibold">Business profile</h2>
        <p className="mt-1 text-sm text-slate-500">Your logo and signature, and the details printed at the top of every invoice.</p>
      </div>

      <div className="card p-5 grid md:grid-cols-[13rem_1fr] gap-6">
        {/* Left: logo circle and signature box */}
        <div className="space-y-5">
          <div className="flex flex-col items-center text-center">
            <button type="button" onClick={() => form.logoUrl && setPreview("logo")}
              aria-label={form.logoUrl ? "Preview logo" : "No logo yet"}
              className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-slate-300 bg-slate-50">
              {form.logoUrl ? (
                <img src={form.logoUrl} alt="Business logo" className="h-full w-full object-cover" />
              ) : (
                <Building2 className="h-9 w-9 text-slate-300" />
              )}
            </button>
            <p className="mt-2 text-xs font-medium text-slate-700">Business logo</p>
            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              <label className="btn-secondary btn-sm cursor-pointer focus-within:ring-2 focus-within:ring-brand-500">
                <Upload className="h-3.5 w-3.5" /> {form.logoUrl ? "Change" : "Upload"}
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => chooseImage(e, (v) => set("logoUrl", v))} className="sr-only" />
              </label>
              {form.logoUrl && (
                <>
                  <button type="button" onClick={() => setPreview("logo")} className="btn-secondary btn-sm"><Eye className="h-3.5 w-3.5" /> Preview</button>
                  <button type="button" onClick={() => set("logoUrl", "")} aria-label="Remove logo" className="btn btn-sm text-red-700 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" /></button>
                </>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">Top left of the invoice.</p>
          </div>

          <div>
            <p className="label">Signature</p>
            <div className="flex h-20 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white">
              {form.signatureUrl ? (
                <img src={form.signatureUrl} alt="Signature" className="max-h-16 max-w-[90%] object-contain" />
              ) : (
                <span className="text-sm text-slate-400">None uploaded</span>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <label className="btn-secondary btn-sm cursor-pointer focus-within:ring-2 focus-within:ring-brand-500">
                <Upload className="h-3.5 w-3.5" /> {form.signatureUrl ? "Change" : "Upload"}
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => chooseImage(e, (v) => set("signatureUrl", v))} className="sr-only" />
              </label>
              {form.signatureUrl && (
                <>
                  <button type="button" onClick={() => setPreview("signature")} className="btn-secondary btn-sm"><Eye className="h-3.5 w-3.5" /> Preview</button>
                  <button type="button" onClick={() => set("signatureUrl", "")} aria-label="Remove signature" className="btn btn-sm text-red-700 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" /></button>
                </>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">Plain white or transparent background prints best. Used unless an invoice has its own.</p>
          </div>
        </div>

        {/* Right: business basic details */}
        <div className="grid sm:grid-cols-2 gap-4 content-start">
          <label className="block sm:col-span-2">
            <span className="label">Business name</span>
            <input required {...bind("name")} />
          </label>
          <label className="block">
            <span className="label">GSTIN</span>
            <FieldInput kind="gstin" value={form.gstin} onChange={setGstin} placeholder="07ABCDE1234F1Z5" className="input font-mono" />
            <span className="mt-1 block text-xs text-slate-500">
              15 characters: 2-digit state code, 10-character PAN, then 1 digit, Z and a check character. Example: <span className="font-mono">07ABCDE1234F1Z5</span>
            </span>
          </label>
          <label className="block">
            <span className="label">PAN</span>
            <FieldInput kind="pan" value={form.pan} onChange={(v) => set("pan", v)} placeholder="ABCDE1234F" />
            <span className="mt-1 block text-xs text-slate-500">Kept on your profile; not printed on the invoice.</span>
          </label>
          <label className="block">
            <span className="label">Phone</span>
            <FieldInput kind="mobile" required value={form.phone} onChange={(v) => set("phone", v)} />
            <span className="mt-1 block text-xs text-slate-500">10-digit mobile number.</span>
          </label>
          <label className="block">
            <span className="label">Email</span>
            <FieldInput kind="email" value={form.email} onChange={(v) => set("email", v)} />
          </label>
        </div>
      </div>

      {preview && (
        <Preview
          src={preview === "logo" ? form.logoUrl : form.signatureUrl}
          title={preview === "logo" ? "Business logo" : "Signature"}
          round={preview === "logo"}
          onClose={() => setPreview(null)}
        />
      )}
    </section>
  );
}
