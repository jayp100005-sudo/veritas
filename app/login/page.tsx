import { AuthLayout } from "@/components/auth-layout";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sign in | Veritas" };

type LoginPageProps = {
  searchParams: Promise<{ next?: string; error?: string; notice?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  return (
    <AuthLayout
      error={params.error}
      mode="login"
      nextPath={params.next}
      notice={params.notice}
    />
  );
}
