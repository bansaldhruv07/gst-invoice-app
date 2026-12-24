// HSN / SAC finder: look up a code and its usual GST rate.
import HsnFinder from "../components/HsnFinder";

export default function HsnFinderPage() {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-4">
        <h2 className="text-xl font-bold">HSN / SAC finder</h2>
        <p className="mt-1 text-sm text-slate-600">
          Find the code for what you sell and the GST rate usually charged. When you add a product you can search here too, and the code and rate are filled in for you.
        </p>
      </div>
      <div className="card overflow-hidden">
        <HsnFinder />
      </div>
    </div>
  );
}
