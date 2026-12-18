import { redirect } from "next/navigation";
import { cleanCode } from "@/lib/util";

export default async function TrackRedirect({ searchParams }) {
  const code = cleanCode((await searchParams).code);
  redirect(code ? `/track/${encodeURIComponent(code)}` : "/");
}
