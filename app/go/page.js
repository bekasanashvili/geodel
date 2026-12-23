import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { homeFor, requireUser } from "@/lib/session";

export default async function Go() {
  if ((await auth())?.pending) redirect("/register/google");
  redirect(homeFor(await requireUser()));
}
