// Top bar on every app screen; wordmark plus an optional action

import Image from "next/image";
import Link from "next/link";
import { ReactNode } from "react";

export default function AppHeader({ action }: { action?: ReactNode }) {
  return (
    <header className="border-b border-[#F5F5F7] bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 md:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <Image
            src="/logo.svg"
            alt=""
            width={36}
            height={36}
            priority
            className="h-9 w-9 shrink-0"
          />
          <span className="whitespace-nowrap text-lg font-semibold text-on-surface sm:text-headline-md">Buy or Rent Advisor</span>
        </Link>
        {action}
      </div>
    </header>
  );
}
