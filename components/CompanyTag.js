import StatusIcon from "@/components/StatusIcon";

// Which delivery company handles a parcel (populated `partner`); none = Geodel's own couriers.
export default function CompanyTag({ partner }) {
  return (
    <div className="mt-1 flex items-center gap-1 text-xs text-slate-600">
      <StatusIcon status="out_for_delivery" className="h-3.5 w-3.5 shrink-0" />
      {partner?.companyName ?? "Geodel"}
    </div>
  );
}
