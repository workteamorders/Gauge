import type { Metadata } from "next";
import { Styleguide } from "@/components/styleguide";

export const metadata: Metadata = { title: "Styleguide", description: "Halaman internal: token dan komponen.", robots: { index: false } };

export default function Page() {
  return <Styleguide />;
}
