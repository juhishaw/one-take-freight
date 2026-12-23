"use client";

import { useRef, useState, type FormEvent } from "react";
import { site } from "@/site.config";

const { endpoint, email, cta } = site.quote;
type Status = "idle" | "sending" | "drafted" | "sent" | "failed";
type Name = "origin" | "destination" | "weight" | "date" | "email";

const FIELDS: { name: Name; label: string; type: string; placeholder?: string; missing: string; autoComplete?: string }[] = [
  { name: "origin", label: "Origin", type: "text", placeholder: "City or port", missing: "Tell us where the freight starts." },
  { name: "destination", label: "Destination", type: "text", placeholder: "City or port", missing: "Tell us where the freight is going." },
  { name: "weight", label: "Weight in kilograms", type: "number", placeholder: "12000", missing: "Enter the weight as a number above 0." },
  { name: "date", label: "Ready to ship on", type: "date", missing: "Choose today or a later date." },
  // An email draft already carries the sender's address, so this is only needed with an endpoint.
  ...(endpoint ? [{ name: "email" as const, label: "Your email", type: "email", placeholder: "you@company.com", missing: "Enter an email address we can reply to.", autoComplete: "email" }] : []),
];

const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export function QuoteForm() {
  const form = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Partial<Record<Name, string>>>({});
  const [status, setStatus] = useState<Status>("idle");

  const problem = (name: Name, raw: string) => {
    const value = raw.trim();
    const bad =
      !value ||
      (name === "weight" && !(Number(value) > 0)) ||
      (name === "date" && value < today()) ||
      (name === "email" && !/^\S+@\S+\.\S+$/.test(value));
    return bad ? FIELDS.find((f) => f.name === name)!.missing : undefined;
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form.current!)) as Record<Name, string>;
    const found = Object.fromEntries(FIELDS.map((f) => [f.name, problem(f.name, data[f.name] ?? "")]).filter(([, e]) => e)) as Partial<Record<Name, string>>;
    setErrors(found);
    const first = FIELDS.find((f) => found[f.name]);
    if (first) {
      setStatus("idle");
      return (form.current!.elements.namedItem(first.name) as HTMLInputElement).focus();
    }
    if (!endpoint) {
      const body = `Origin: ${data.origin}\nDestination: ${data.destination}\nWeight: ${data.weight} kg\nReady to ship on: ${data.date}`;
      window.location.href = `mailto:${email}?subject=${encodeURIComponent(`Freight quote: ${data.origin} to ${data.destination}`)}&body=${encodeURIComponent(body)}`;
      return setStatus("drafted");
    }
    setStatus("sending");
    try {
      const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error(String(res.status));
      form.current!.reset();
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  }

  const message = {
    idle: "",
    sending: "Sending your request.",
    drafted: `Your email app should now have a draft addressed to ${email}. Press send there to request the quote.`,
    sent: "Request sent. We'll reply by email with a price.",
    failed: `That didn't go through. Try again, or email ${email}.`,
  }[status];

  return (
    <section id="quote" aria-labelledby="quote-title" className="relative flex min-h-svh flex-col justify-center bg-ink/85 px-5 pb-16 pt-28 md:px-10 md:pr-40">
      <h2 id="quote-title" className="headline text-[min(17vw,8rem)]">{cta}</h2>
      <form ref={form} noValidate onSubmit={submit} className="mt-10 grid max-w-5xl gap-x-12 gap-y-8 md:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.name}>
            <label htmlFor={f.name} className="label">{f.label}</label>
            <input
              id={f.name}
              name={f.name}
              type={f.type}
              required
              placeholder={f.placeholder}
              autoComplete={f.autoComplete ?? "off"}
              inputMode={f.type === "number" ? "decimal" : undefined}
              min={f.type === "number" ? 1 : undefined}
              step={f.type === "number" ? "any" : undefined}
              className="field"
              aria-invalid={errors[f.name] ? true : undefined}
              aria-describedby={errors[f.name] ? `${f.name}-error` : undefined}
              onChange={(e) => errors[f.name] && setErrors({ ...errors, [f.name]: problem(f.name, e.target.value) })}
            />
            {errors[f.name] && <p id={`${f.name}-error`} className="mt-2 text-[#ffb4a0]">{errors[f.name]}</p>}
          </div>
        ))}
        <div className="flex flex-col items-start gap-5 md:col-span-2 md:flex-row md:items-center">
          <button type="submit" className="button shrink-0" disabled={status === "sending"}>{cta}</button>
          <p role="status" className="max-w-[52ch] text-lg">{message}</p>
        </div>
      </form>
    </section>
  );
}
