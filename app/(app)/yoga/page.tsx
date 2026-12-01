import type { Metadata } from "next";
import { Suspense } from "react";
import { YogaScreen } from "@/components/screens/yoga-screen";

export const metadata: Metadata = { title: "Yoga · RozFit" };

export default function Page() {
  return <Suspense><YogaScreen /></Suspense>;
}
