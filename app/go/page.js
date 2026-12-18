import { redirect } from "next/navigation";
import { homeFor, requireUser } from "@/lib/session";

export default async function Go() {
  redirect(homeFor(await requireUser()));
}
