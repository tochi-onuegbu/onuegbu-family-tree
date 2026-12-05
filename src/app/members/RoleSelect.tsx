"use client";

import { useEffect, useId, useRef, useState } from "react";

// A custom access picker (instead of the browser's own dropdown).

const ROLES = [
  { value: "contributor", label: "Family member", note: "Adds stories and photos" },
  { value: "admin", label: "Admin", note: "Edits everyone and invites people" },
  { value: "viewer", label: "View only", note: "Can look around, not change" },
];

export function RoleSelect({ name, defaultValue = "contributor" }: { name: string; defaultValue?: string }) {
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  const current = ROLES.find((r) => r.value === value) ?? ROLES[0];

  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, [open]);

  const show = () => {
    setHi(ROLES.findIndex((r) => r.value === value));
    setOpen(true);
  };
  const pick = (v: string) => {
    setValue(v);
    setOpen(false);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") return setOpen(false);
    if (["ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      if (!open) return show();
      setHi((h) => (h + (e.key === "ArrowDown" ? 1 : ROLES.length - 1)) % ROLES.length);
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (open) pick(ROLES[hi].value);
      else show();
    }
  };

  return (
    <div className={`rs${open ? " open" : ""}`} ref={box}>
      <input type="hidden" name={name} value={value} />
      <button
        type="button"
        className="rs-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`Access: ${current.label}`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
      >
        <span>{current.label}</span>
        <svg viewBox="0 0 12 8" width="12" height="8" aria-hidden="true"><path d="M1 1.5 6 6.5l5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <ul className="rs-menu" role="listbox" id={id} aria-activedescendant={`${id}-${hi}`}>
          {ROLES.map((r, i) => (
            <li
              key={r.value}
              id={`${id}-${i}`}
              role="option"
              aria-selected={r.value === value}
              className={`${i === hi ? "hi" : ""}${r.value === value ? " on" : ""}`}
              onPointerEnter={() => setHi(i)}
              onClick={() => pick(r.value)}
            >
              <b>{r.label}</b>
              <small>{r.note}</small>
              {r.value === value && (
                <svg viewBox="0 0 14 10" width="14" height="10" aria-hidden="true"><path d="M1 5l4 4 8-8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
