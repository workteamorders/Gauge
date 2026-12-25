import type { Metadata } from "next";
import { Styleguide } from "@/components/styleguide";

export const metadata: Metadata = { title: "Styleguide", description: "Internal page: tokens and components.", robots: { index: false } };

export default function Page() {
  return <Styleguide />;
}
