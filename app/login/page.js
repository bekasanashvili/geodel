import { redirect } from "next/navigation";
import { currentUser, homeFor } from "@/lib/session";
import { demoEnabled } from "@/lib/demo";
import LoginForm from "./LoginForm";

export default async function LoginPage() {
  const u = await currentUser();
  if (u) redirect(homeFor(u));
  return <LoginForm demo={demoEnabled()} />;
}
