import { useState, type SubmitEvent as FormEvent } from 'react';
import { isValidPhone } from '@/lib/validate';

function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export default function ReservationForm() {
  const [form, setForm] = useState({ name: '', phone: '', email: '', date: today(), time: '19:00', guests: '2', notes: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const set = (k: keyof typeof form, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (form.name.trim().length < 2) errs.name = 'Please enter your name.';
    if (!isValidPhone(form.phone)) errs.phone = 'Enter a valid phone number.';
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Enter a valid email or leave it blank.';
    if (!form.date || form.date < today()) errs.date = 'Pick today or a future date.';
    const g = Number(form.guests);
    if (!Number.isInteger(g) || g < 1 || g > 20) errs.guests = 'Guests must be between 1 and 20.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setStatus('sending');
    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStatus('done');
    } catch (err) {
      setStatus('error');
      setMessage((err as Error).message || 'Something went wrong. Please call us instead.');
    }
  }

  if (status === 'done') {
    return (
      <div className="py-10 text-center" role="status">
        <div className="text-5xl" aria-hidden="true">🙏</div>
        <h2 className="mt-4 text-2xl font-bold">Dhanyabad, {form.name.split(' ')[0]}!</h2>
        <p className="mt-2 text-ink/70">We've received your request for {form.guests} on {form.date} at {form.time}. We'll call {form.phone} to confirm.</p>
      </div>
    );
  }

  const field = (k: keyof typeof form, label: string, input: React.ReactNode) => (
    <label className="block">
      <span className="label">{label}</span>
      {input}
      {errors[k] && <span className="mt-1 block text-xs text-chili" role="alert">{errors[k]}</span>}
    </label>
  );

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <div className="sm:col-span-2">{field('name', 'Full name', <input className="input" autoComplete="name" value={form.name} onChange={(e) => set('name', e.target.value)} maxLength={80} />)}</div>
      {field('phone', 'Phone', <input className="input" type="tel" autoComplete="tel" placeholder="98XXXXXXXX" value={form.phone} onChange={(e) => set('phone', e.target.value)} maxLength={20} />)}
      {field('email', 'Email (optional)', <input className="input" type="email" autoComplete="email" value={form.email} onChange={(e) => set('email', e.target.value)} maxLength={120} />)}
      {field('date', 'Date', <input className="input" type="date" min={today()} value={form.date} onChange={(e) => set('date', e.target.value)} />)}
      {field('time', 'Time', <input className="input" type="time" min="10:00" max="22:00" step={900} value={form.time} onChange={(e) => set('time', e.target.value)} />)}
      {field('guests', 'Guests', <input className="input" type="number" min={1} max={20} value={form.guests} onChange={(e) => set('guests', e.target.value)} />)}
      <div className="sm:col-span-2">{field('notes', 'Special requests (optional)', <textarea className="input" rows={3} value={form.notes} onChange={(e) => set('notes', e.target.value)} maxLength={500} />)}</div>
      {status === 'error' && <p className="rounded-lg bg-chili/10 p-3 text-sm text-chili sm:col-span-2" role="alert">{message}</p>}
      <button type="submit" className="btn-primary sm:col-span-2" disabled={status === 'sending'}>
        {status === 'sending' ? 'Sending…' : 'Request reservation'}
      </button>
    </form>
  );
}
