"use client";

import { FormEvent, ReactNode, useState } from "react";

type FormState = {
  name: string;
  email: string;
  role: string;
  interest: string;
  message: string;
};

const initialState: FormState = {
  name: "",
  email: "",
  role: "Reviewer",
  interest: "Digiprint MVP",
  message: "",
};

export function EarlyAccessForm() {
  const [form, setForm] = useState<FormState>(initialState);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!form.name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="glass rounded-[28px] p-7" role="status">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#c4b5fd]">
          Confirmation
        </p>
        <h3 className="font-display mt-3 text-2xl tracking-[-0.04em] text-white">
          Thank you, {form.name.trim()}.
        </h3>
        <p className="mt-3 text-sm leading-7 text-[#b7abc9]">
          This early-access form is a client-side confirmation for the public
          website. It does not send your details to a DigiSkye server, mailing
          list, or third-party inbox. Keep a copy of your note if you want to
          share it later through a published contact channel.
        </p>
        <dl className="mt-5 grid gap-2 text-sm text-[#d7ccea]">
          <div>
            <dt className="text-[#9d90b3]">Email</dt>
            <dd>{form.email.trim()}</dd>
          </div>
          <div>
            <dt className="text-[#9d90b3]">Interest</dt>
            <dd>{form.interest}</dd>
          </div>
        </dl>
        <button
          type="button"
          className="btn-secondary mt-6"
          onClick={() => {
            setSubmitted(false);
            setForm(initialState);
          }}
        >
          Send another note
        </button>
      </div>
    );
  }

  return (
    <form className="glass rounded-[28px] p-6 sm:p-7" onSubmit={onSubmit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="early-name">
          <input
            id="early-name"
            name="name"
            autoComplete="name"
            value={form.name}
            onChange={(event) => update("name", event.target.value)}
            className={fieldClass}
            required
          />
        </Field>
        <Field label="Email" htmlFor="early-email">
          <input
            id="early-email"
            name="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(event) => update("email", event.target.value)}
            className={fieldClass}
            required
          />
        </Field>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="I am a" htmlFor="early-role">
          <select
            id="early-role"
            name="role"
            value={form.role}
            onChange={(event) => update("role", event.target.value)}
            className={fieldClass}
          >
            <option>Reviewer</option>
            <option>Founder or operator</option>
            <option>Developer</option>
            <option>Startup program</option>
            <option>Other</option>
          </select>
        </Field>
        <Field label="Interest" htmlFor="early-interest">
          <select
            id="early-interest"
            name="interest"
            value={form.interest}
            onChange={(event) => update("interest", event.target.value)}
            className={fieldClass}
          >
            <option>Digiprint MVP</option>
            <option>Security review</option>
            <option>Startup credits / diligence</option>
            <option>Future mobile apps</option>
            <option>Other</option>
          </select>
        </Field>
      </div>

      <div className="mt-4">
        <Field label="Message" htmlFor="early-message">
          <textarea
            id="early-message"
            name="message"
            rows={4}
            value={form.message}
            onChange={(event) => update("message", event.target.value)}
            className={`${fieldClass} min-h-28 py-3`}
            placeholder="Optional context for the founder."
          />
        </Field>
      </div>

      {error ? (
        <p className="mt-4 text-sm text-rose-200" role="alert">
          {error}
        </p>
      ) : null}

      <button type="submit" className="btn-primary mt-5 w-full sm:w-auto">
        Confirm early-access note
      </button>
      <p className="mt-3 text-xs leading-5 text-[#9d90b3]">
        No backend is attached to this form. Submitting only shows a local
        confirmation on this page.
      </p>
    </form>
  );
}

const fieldClass =
  "w-full min-h-12 rounded-[14px] border border-[rgba(196,181,253,0.16)] bg-[#0a0712] px-3.5 text-white outline-none transition focus:border-violet-300/50";

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm font-semibold text-[#efe8fb]" htmlFor={htmlFor}>
      <span className="mb-2 block">{label}</span>
      {children}
    </label>
  );
}
