"use client";

import { useEffect, useRef, useState } from "react";

export function DeveloperContact() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div className="developer-contact" ref={rootRef}>
      <button
        className="developer-contact-trigger"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        Talk to developer @skillfolio <span aria-hidden="true">↗</span>
      </button>
      {open && (
        <div className="developer-contact-popup" role="group" aria-label="Contact the developer">
          <a href="mailto:adarshthakur.dev@gmail.com" aria-label="Email the developer" title="Email">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m4 7 8 6 8-6" />
            </svg>
          </a>
          <a href="https://www.linkedin.com/in/adarshthakur11/" target="_blank" rel="noreferrer" aria-label="Visit the developer on LinkedIn" title="LinkedIn">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 9v10M5 5v.01M10 19v-6a4 4 0 0 1 8 0v6M10 10v9" />
              <rect x="3" y="3" width="18" height="18" rx="2" />
            </svg>
          </a>
        </div>
      )}
    </div>
  );
}
