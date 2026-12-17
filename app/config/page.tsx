"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import AuthGuard from "@/components/AuthGuard";

function Redirect() {
  const router = useRouter();
  useEffect(() => { router.replace("/config/world"); }, [router]);
  return null;
}

export default function Page() {
  return <AuthGuard><Redirect /></AuthGuard>;
}
