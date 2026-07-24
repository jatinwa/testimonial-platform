import { useState } from "react";
import StarRating from "../components/StarRating.jsx";
import { submitTestimonial } from "../api.js";

const initialForm = { name: "", email: "", company: "", text: "", rating: 0 };

export default function SubmitPage() {
  const [form, setForm] = useState(initialForm);
  const [photo, setPhoto] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | submitting | success | error
  const [errorMessage, setErrorMessage] = useState("");

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function validate() {
    const errors = {};
    if (!form.name.trim()) errors.name = "Name is required.";
    if (!form.email.trim()) errors.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = "Enter a valid email address.";
    if (!form.text.trim() || form.text.trim().length < 10) errors.text = "Please write at least 10 characters.";
    if (!form.rating) errors.rating = "Please choose a star rating.";
    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setStatus("submitting");
    setErrorMessage("");

    const body = new FormData();
    body.append("name", form.name.trim());
    body.append("email", form.email.trim());
    body.append("company", form.company.trim());
    body.append("text", form.text.trim());
    body.append("rating", String(form.rating));
    if (photo) body.append("photo", photo);

    try {
      await submitTestimonial(body);
      setStatus("success");
      setForm(initialForm);
      setPhoto(null);
    } catch (err) {
      setStatus("error");
      if (err.body?.fieldErrors) setFieldErrors(err.body.fieldErrors);
      setErrorMessage(err.message);
    }
  }

  if (status === "success") {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
        <p className="text-lg font-semibold text-emerald-800">Thank you!</p>
        <p className="mt-1 text-sm text-emerald-700">
          Your testimonial was submitted and is waiting for review. It'll appear on the wall once approved.
        </p>
        <button
          onClick={() => setStatus("idle")}
          className="mt-6 rounded-full bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700"
        >
          Submit another
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Share your experience</h1>
      <p className="mt-1 text-sm text-zinc-500">
        We'd love to hear what you think — it helps others decide, and helps us improve.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-5">
        <Field label="Name" error={fieldErrors.name}>
          <input
            type="text"
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            className={inputClass(fieldErrors.name)}
            placeholder="Jane Doe"
          />
        </Field>

        <Field label="Email" error={fieldErrors.email}>
          <input
            type="email"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            className={inputClass(fieldErrors.email)}
            placeholder="jane@company.com"
          />
        </Field>

        <Field label="Company (optional)">
          <input
            type="text"
            value={form.company}
            onChange={(e) => update("company", e.target.value)}
            className={inputClass()}
            placeholder="Acme Inc."
          />
        </Field>

        <Field label="Your testimonial" error={fieldErrors.text}>
          <textarea
            value={form.text}
            onChange={(e) => update("text", e.target.value)}
            rows={4}
            className={inputClass(fieldErrors.text)}
            placeholder="What did you like most? Be as specific as you can."
          />
        </Field>

        <Field label="Rating" error={fieldErrors.rating}>
          <StarRating value={form.rating} onChange={(v) => update("rating", v)} size="lg" />
        </Field>

        <Field label="Photo (optional)">
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
            className="text-sm text-zinc-600 file:mr-4 file:rounded-full file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-brand-700 hover:file:bg-brand-100"
          />
        </Field>

        {status === "error" && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errorMessage}</p>
        )}

        <button
          type="submit"
          disabled={status === "submitting"}
          className="mt-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {status === "submitting" ? "Submitting…" : "Submit testimonial"}
        </button>
      </form>
    </div>
  );
}

function Field({ label, error, children }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-zinc-700">{label}</span>
      {children}
      {error && <span className="text-xs text-red-600">{error}</span>}
    </label>
  );
}

function inputClass(error) {
  return `w-full rounded-lg border px-3 py-2 text-sm text-zinc-900 outline-none transition-colors focus:border-brand-500 focus:ring-2 focus:ring-brand-100 ${
    error ? "border-red-300" : "border-zinc-300"
  }`;
}
