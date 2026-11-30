"use client";

// Sticky contents list: marks the section being read and slides the green marker to it

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";

export interface TocItem {
  id: string;
  label: string;
}

export default function Toc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState(items[0]?.id);
  const [bar, setBar] = useState({ top: 0, height: 0 });
  const links = useRef<Record<string, HTMLAnchorElement | null>>({});

  // The current section is the last one whose top has passed a third of the way down the screen
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight / 3;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      let current = items[0]?.id;
      for (const { id } of items) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setActive(atBottom ? items[items.length - 1]?.id : current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [items]);

  // Re-measure after fonts load too: wrapped labels change the marker's height
  useEffect(() => {
    const measure = () => {
      const el = active ? links.current[active] : null;
      if (el) setBar({ top: el.offsetTop, height: el.offsetHeight });
    };
    measure();
    document.fonts?.ready.then(measure);
  }, [active]);

  return (
    <nav className="toc" aria-label="On this page">
      <div className="toc-list">
      <span className="toc-bar" aria-hidden="true" style={{ transform: `translateY(${bar.top}px)`, height: bar.height }} />
      <ol>
        {items.map(({ id, label }, i) => (
          <li key={id}>
            <a
              href={`#${id}`}
              ref={(el) => {
                links.current[id] = el;
              }}
              aria-current={active === id ? "true" : undefined}
            >
              <span>{i + 1}</span>
              {label}
            </a>
          </li>
        ))}
      </ol>
      </div>
      <Link className="btn btn-dark" href="/assessment/1">
        Start assessment
        <ArrowRight className="ic" aria-hidden="true" />
      </Link>
    </nav>
  );
}
