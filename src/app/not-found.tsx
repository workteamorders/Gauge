import Link from "next/link";
import { buttonClass } from "@/components/button-class";
import { EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="wrap page-head">
      <h1>This page is not available from source</h1>
      <EmptyState
        title="Error 404"
        action={
          <Link className={buttonClass("primary")} href="/">
            See all markets
          </Link>
        }
      >
        The address may be mistyped or have moved. As with a missing number, we do not fill the gap with a guess.
      </EmptyState>
    </div>
  );
}
