"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { loginUrlFor, nextFromLocation } from "@/lib/next-path";

interface GuardProps {
  children: React.ReactNode;
}

/** Not authenticated: to the login page, coming back here afterwards
 *  (for pages on the ?next allow-list; anything else goes to the homepage). */
export function RequireAuth({ children }: GuardProps) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      const here = window.location.pathname + window.location.search;
      const target = loginUrlFor(here);
      router.replace(target === "/login/" ? "/" : target);
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return <LoadingScreen />;
  }

  return <>{children}</>;
}

/** Redirects to /dashboard if already authenticated + has interests,
 *  or to /onboarding if authenticated but no interests yet */
export function RequireGuest({ children }: GuardProps) {
  const { user, loading, hasInterests } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      const next = hasInterests ? nextFromLocation() : null;
      router.replace(next ?? (hasInterests ? "/dashboard" : "/onboarding"));
    }
  }, [user, loading, hasInterests, router]);

  if (loading || user) {
    return <LoadingScreen />;
  }

  return <>{children}</>;
}

/** Redirects to /dashboard if user already has interests saved */
export function RequireOnboarding({ children }: GuardProps) {
  const { user, loading, hasInterests } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace("/login");
      } else if (hasInterests) {
        router.replace("/dashboard");
      }
    }
  }, [user, loading, hasInterests, router]);

  if (loading || !user || hasInterests) {
    return <LoadingScreen />;
  }

  return <>{children}</>;
}

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-black border-t-transparent" />
    </div>
  );
}
