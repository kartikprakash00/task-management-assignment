"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/store/hooks";

export default function Home() {
  const router = useRouter();
  const token = useAppSelector((state) => state.auth.token);

  useEffect(() => {
    router.replace(token ? "/dashboard" : "/login");
  }, [router, token]);

  return <main className="min-h-screen bg-background" />;
}
