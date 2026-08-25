import { guidedCopy } from "@/lib/content/guided-copy";

export function ReassuranceBanner() {
  return (
    <div className="mb-5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900">
      {guidedCopy.shared.reassuranceBanner}
    </div>
  );
}