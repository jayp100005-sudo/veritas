import { AuthLayout } from "@/components/auth-layout";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Create account | Veritas" };

type SignupPageProps = {
  searchParams: Promise<{ next?: string; error?: string }>;
};

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const params = await searchParams;
  return (
    <AuthLayout error={params.error} mode="signup" nextPath={params.next} />
  );
}
