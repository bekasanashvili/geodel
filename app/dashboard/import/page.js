import { requireUser } from "@/lib/session";
import ImportForm from "./ImportForm";

export default async function ImportPage() {
  await requireUser(["individual"]);
  return <ImportForm />;
}
