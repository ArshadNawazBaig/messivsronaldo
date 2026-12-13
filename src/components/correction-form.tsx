"use client";
import Link from "@/components/public-link";
import { useState } from "react";
import { Check, Send } from "lucide-react";
import { supportCategories } from "@/lib/support/categories";
import { Select } from "@/components/ui/select";

const categoryOptions = Object.entries(supportCategories).map(([value, label]) => ({ value, label }));

export function CorrectionForm() {
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const [category, setCategory] = useState("correction");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setBusy(true); setError(""); setReference("");
    try {
      const response = await fetch("/api/support", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const result = await response.json();
      if (!response.ok) throw new Error(response.status === 429 ? "Too many reports. Please try again later." : "The report could not be saved. Please try again.");
      setReference(result.id); form.reset(); setCategory("correction");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "The report could not be saved. Please try again."); }
    finally { setBusy(false); }
  }
  return <form className="correction-form panel" onSubmit={submit} aria-busy={busy}>
    <div className="correction-field"><label htmlFor="support-category">What is your message about?</label><Select id="support-category" name="category" label="What is your message about?" disabled={busy} value={category} onValueChange={setCategory} options={categoryOptions}/></div>
    <label htmlFor="support-name">Name (optional)<input id="support-name" name="name" autoComplete="name" maxLength={100} disabled={busy}/></label>
    <label htmlFor="support-email">Email for a reply (optional)<input id="support-email" name="email" type="email" autoComplete="email" maxLength={254} disabled={busy}/><span>Without an email address, we can review your report but cannot reply to you.</span></label>
    <label htmlFor="correction-page">Page or comparison (optional)<input id="correction-page" name="page" placeholder="For example, Champions League" maxLength={300} disabled={busy}/></label>
    <label htmlFor="correction-source">Supporting source URL (optional)<input type="url" id="correction-source" name="source" placeholder="https://…" maxLength={1000} disabled={busy}/></label>
    <label htmlFor="correction-details">What should we look at?<textarea id="correction-details" name="details" required minLength={15} maxLength={4000} rows={5} disabled={busy} placeholder="Describe the issue and include any useful evidence. Do not include passwords or sensitive personal information."/></label>
    <div hidden aria-hidden="true"><label htmlFor="support-website">Website<input id="support-website" name="website" tabIndex={-1} autoComplete="off"/></label></div>
    <p className="form-note">Submitting sends your report to our private support inbox. Reports are available for up to 90 days. <Link href="/privacy#contact-and-corrections">Read the privacy policy</Link></p>
    <button className="primary-button" type="submit" disabled={busy}><Send size={16}/>{busy ? "Sending…" : "Submit report"}</button>
    {error && <p role="alert">{error}</p>}
    {reference && <div className="form-success" role="status"><Check size={18}/><div><strong>Your report has been received.</strong><p>Save this reference for any follow-up: <code>{reference}</code></p><p>Replies are not automatic. If you supplied an email address, the publisher can contact you there.</p></div></div>}
    <noscript>Please enable JavaScript to submit a support report.</noscript>
  </form>;
}
