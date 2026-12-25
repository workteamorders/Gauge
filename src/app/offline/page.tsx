import type { Metadata } from "next";
import { buttonClass } from "@/components/button-class";
import { EmptyState } from "@/components/ui";

export const metadata: Metadata = { title: "No connection", robots: { index: false } };

export default function Page() {
  return (
    <div className="wrap page-head">
      <h1>No connection</h1>
      <EmptyState
        title="This device is offline"
        action={
          <a className={buttonClass("primary")} href="/">
            Try again
          </a>
        }
      >
        Old numbers are left out on purpose, so nobody reads them as current. Alerts saved on this device are still here.
      </EmptyState>
    </div>
  );
}
