import { useState, FormEvent } from 'react';
import { useToast } from '@/components/ui/Toast';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { EditorialPageHero } from '@/components/layout/EditorialPageHero';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/hooks/useApi';

interface FormState {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const SUBJECTS = [
  'Cake enquiry',
  'Catering & events',
  'Press & media',
  'Careers',
  'Feedback',
  'Other',
];

export default function ContactPage() {
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>({ name: '', email: '', subject: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState<Partial<FormState>>({});

  function validate(): boolean {
    const e: Partial<FormState> = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) e.email = 'Enter a valid email';
    if (!form.subject) e.subject = 'Please choose a subject';
    if (form.message.trim().length < 10) e.message = 'Message must be at least 10 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await apiFetch('/api/contact', { method: 'POST', body: JSON.stringify(form) });
      setDone(true);
      toast("Message sent — we'll be in touch within 24 hours.", 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Something went wrong', 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageTransition>
      <SEO title="Contact" description="Get in touch with Golden Crust Bakery. Cake enquiries, catering, careers and feedback." />

      <EditorialPageHero
        eyebrow="A note, a question, a cake"
        title={<>Let's talk <em>bread.</em></>}
        description="Cake ideas, event plans, kind words or a quick question—we'd love to hear from you."
        image="https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=1400&q=85"
        imageAlt="A warm neighbourhood bakery café"
        stamp="Come on in"
        stampDetail="We reply within 24 hours"
      />

      <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-20 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        {/* Left: info */}
        <div>
          <div className="mb-8">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-text-muted">Three neighbourhood bakeries</p>
            <h2 className="font-display text-3xl leading-tight text-text-primary md:text-4xl">Pick the closest counter.</h2>
          </div>

          <div className="flex flex-col gap-3">
            {[
              { label: 'Marylebone', address: '42 Chiltern Street, W1U 7QJ', phone: '+44 20 7123 4567' },
              { label: 'Shoreditch', address: '78 Redchurch Street, E2 7DP', phone: '+44 20 7234 5678' },
              { label: 'Notting Hill', address: '15 Portobello Road, W11 2DY', phone: '+44 20 7345 6789' },
            ].map((b) => (
              <div key={b.label} className="rounded-2xl border border-border bg-surface p-5 transition-transform duration-300 hover:-translate-y-1">
                <p className="mb-1 font-display text-xl text-text-primary">{b.label}</p>
                <p className="text-sm text-text-secondary">{b.address}</p>
                <a href={`tel:${b.phone}`} className="mt-2 inline-block text-sm font-medium text-accent hover:underline">{b.phone}</a>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-2xl bg-brown-900 p-5 text-cream-50">
            <p className="font-display text-xl">Planning something special?</p>
            <p className="mt-2 text-sm leading-relaxed text-cream-100/80">
              Cake and catering enquiries are welcome. For anything urgent, call your branch directly.
            </p>
          </div>
        </div>

        {/* Right: form */}
        <div className="rounded-3xl border border-border bg-cream-100 p-5 sm:p-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-text-muted">Send us a message</p>
          <h2 className="mb-6 font-display text-3xl text-text-primary">What's on your mind?</h2>
          {done ? (
            <div className="flex flex-col items-center gap-4 rounded-2xl bg-surface px-6 py-12 text-center">
              <span className="text-5xl">✉️</span>
              <h3 className="font-display text-2xl text-text-primary">Message sent</h3>
              <p className="text-text-muted text-sm">We'll reply to {form.email} within 24 hours.</p>
              <Button variant="outline" onClick={() => { setDone(false); setForm({ name: '', email: '', subject: '', message: '' }); }}>
                Send another
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 rounded-2xl bg-surface p-5 sm:p-6">
              {/* Name */}
              <div className="flex flex-col gap-1">
                <label htmlFor="name" className="text-sm font-medium text-text-secondary">Name</label>
                <input
                  id="name" type="text" autoComplete="name" required
                  value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="h-11 px-3 rounded-xl border border-border bg-surface text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
                {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
              </div>

              {/* Email */}
              <div className="flex flex-col gap-1">
                <label htmlFor="contact-email" className="text-sm font-medium text-text-secondary">Email</label>
                <input
                  id="contact-email" type="email" autoComplete="email" required
                  value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="h-11 px-3 rounded-xl border border-border bg-surface text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
                {errors.email && <p className="text-xs text-red-500">{errors.email}</p>}
              </div>

              {/* Subject */}
              <div className="flex flex-col gap-1">
                <label htmlFor="subject" className="text-sm font-medium text-text-secondary">Subject</label>
                <select
                  id="subject" required
                  value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="h-11 px-3 rounded-xl border border-border bg-surface text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  <option value="">Choose a subject...</option>
                  {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                {errors.subject && <p className="text-xs text-red-500">{errors.subject}</p>}
              </div>

              {/* Message */}
              <div className="flex flex-col gap-1">
                <label htmlFor="message" className="text-sm font-medium text-text-secondary">Message</label>
                <textarea
                  id="message" rows={5} required
                  value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="px-3 py-2.5 rounded-xl border border-border bg-surface text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent resize-none"
                />
                {errors.message && <p className="text-xs text-red-500">{errors.message}</p>}
              </div>

              <Button type="submit" loading={loading} className="mt-2">Send message</Button>
            </form>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
