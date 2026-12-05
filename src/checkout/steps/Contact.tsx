"use client";
import { useRef, useState, type RefObject } from "react";
import { COUNTRIES, validateContact, type Contact, type ContactErrors } from "../schema";
import s from "../checkout.module.css";

const FIELDS: { name: keyof Contact; label: string; auto: string; type?: string }[] = [
  { name: "email", label: "Email", auto: "email", type: "email" },
  { name: "fullName", label: "Full name", auto: "name" },
  { name: "address1", label: "Street address", auto: "address-line1" },
  { name: "city", label: "Town or city", auto: "address-level2" },
  { name: "postcode", label: "Postcode", auto: "postal-code" },
];

export function ContactStep({ initial, onDone, headingRef }: { initial: Record<string, string>; onDone: (c: Record<string, string>) => void; headingRef: RefObject<HTMLHeadingElement | null> }) {
  const [errors, setErrors] = useState<ContactErrors>({});
  const form = useRef<HTMLFormElement>(null);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    const r = validateContact(data);
    if (r.ok) { setErrors({}); onDone(r.value); return; }
    setErrors(r.errors);
    const first = [...FIELDS.map((f) => f.name), "country"].find((n) => r.errors[n as keyof Contact]);
    requestAnimationFrame(() => (form.current?.elements.namedItem(first!) as HTMLElement | null)?.focus());
  };

  const err = (n: keyof Contact) => errors[n] ? { "aria-invalid": true as const, "aria-describedby": `${n}-error` } : {};

  return (
    <form ref={form} className={s.form} noValidate onSubmit={submit}>
      <h1 ref={headingRef} tabIndex={-1}>Where should it go?</h1>
      <p className={s.lede}>We only use this to show you a real-looking order. It never leaves this browser.</p>
      <div className={s.grid}>
        {FIELDS.map((f) => (
          <div key={f.name} className={`${s.field} ${f.name === "email" || f.name === "address1" ? s.wide : ""}`}>
            <label htmlFor={f.name}>{f.label}</label>
            <input id={f.name} name={f.name} type={f.type ?? "text"} autoComplete={f.auto} defaultValue={initial[f.name] ?? ""} {...err(f.name)} />
            {errors[f.name] && <p id={`${f.name}-error`} className={s.error}>{errors[f.name]}</p>}
          </div>
        ))}
        <div className={s.field}>
          <label htmlFor="country">Country</label>
          <select id="country" name="country" autoComplete="country-name" defaultValue={initial.country ?? ""} {...err("country")}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); form.current?.requestSubmit(); } }}>
            <option value="" disabled>Choose…</option>
            {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          {errors.country && <p id="country-error" className={s.error}>{errors.country}</p>}
        </div>
      </div>
      <button type="submit" className={s.primary}>Continue to delivery</button>
    </form>
  );
}
