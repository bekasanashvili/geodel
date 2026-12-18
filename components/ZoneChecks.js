import { zoneName } from "@/lib/util";
import ZonePicker from "./ZonePicker";

export default function ZoneChecks({ zones, selected = [], locale }) {
  const items = zones.map((z) => ({ id: String(z._id), type: z.type, name: zoneName(z, locale) }));
  return <ZonePicker zones={items} selected={selected.map(String)} />;
}
