import { redirect } from "next/navigation";
import { currentUser, homeFor } from "@/lib/session";
import LoginForm from "./LoginForm";
import GoogleButton from "@/components/GoogleButton";
import { googleEnabled } from "@/auth";

export default async function LoginPage({ searchParams }) {
  const u = await currentUser();
  if (u) redirect(homeFor(u));
  const { error, wait } = await searchParams;
  return <LoginForm googleButton={googleEnabled ? <GoogleButton /> : null} googleDenied={Boolean(error)} wait={Number(wait) || 0} />;
}
