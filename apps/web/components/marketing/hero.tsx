import Link from "next/link";

import { Button } from "@/components/ui/button";

export function Hero() {
  return (
    <section className="relative isolate flex min-h-screen flex-col items-center justify-center px-6 text-center">
      {/* Faint blueprint grid — locked aesthetic signature on the hero only */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />

      <p className="mb-8 font-mono text-xs uppercase tracking-[0.2em] text-foreground-muted">
        <span className="text-accent">{">"} </span>
        LowLvl // build 0.1
      </p>

      <h1 className="text-balance font-sans text-5xl font-medium tracking-tight md:text-7xl">
        From code{" "}
        <span className="text-foreground-muted">to</span>{" "}
        <span className="text-accent cursor-blink">CPU.</span>
      </h1>

      <p className="mt-6 max-w-xl text-balance text-base text-foreground-muted md:text-lg">
        Interactive systems-engineering education. Real{" "}
        <code className="font-mono text-foreground">gcc</code>. Real{" "}
        <code className="font-mono text-foreground">gdb</code>. Real memory. No shortcuts.
      </p>

      <div className="mt-10 flex gap-3">
        <Button asChild size="lg">
          <Link href="/auth/signin">Start the path</Link>
        </Button>
        <Button asChild size="lg" variant="ghost">
          <Link href="/dashboard">Open dashboard</Link>
        </Button>
      </div>

      <p className="mt-16 font-mono text-xs text-foreground-subtle">
        §1 // hello, c &nbsp;·&nbsp; §7 // strings &nbsp;·&nbsp; §9 // memory &nbsp;·&nbsp; §15 // allocator
      </p>
    </section>
  );
}
