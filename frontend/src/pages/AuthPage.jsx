import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { user, login, register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const field = (name) => ({
    name, value: form[name], required: true, className: 'field',
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await (isRegister ? register(form) : login({ email: form.email, password: form.password }));
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="flex flex-col justify-between bg-gradient-to-br from-indigo-700 to-violet-700 p-8 text-white lg:p-14">
        <p className="flex items-center gap-2 text-xl font-bold"><Ticket aria-hidden /> EventHub</p>
        <div className="my-10">
          <h1 className="text-4xl font-extrabold leading-tight lg:text-5xl">Your seat is waiting.</h1>
          <p className="mt-4 max-w-md text-indigo-100">Find upcoming events, book tickets in seconds and manage every booking in one place.</p>
        </div>
        <span aria-hidden className="hidden lg:block" />
      </section>
      <section className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <h2 className="text-2xl font-bold">{isRegister ? 'Create your account' : 'Log in'}</h2>
          {isRegister && <label className="block text-sm font-medium">Name<input {...field('name')} autoComplete="name" /></label>}
          <label className="block text-sm font-medium">Email<input {...field('email')} type="email" autoComplete="email" /></label>
          <label className="block text-sm font-medium">Password
            <input {...field('password')} type="password" minLength={isRegister ? 8 : undefined}
              autoComplete={isRegister ? 'new-password' : 'current-password'} />
            {isRegister && <span className="mt-1 block text-xs font-normal text-slate-500">At least 8 characters.</span>}
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button className="btn-primary w-full" disabled={busy}>{isRegister ? 'Create account' : 'Log in'}</button>
          <p className="text-center text-sm text-slate-600">
            {isRegister ? 'Already registered? ' : 'New to EventHub? '}
            <Link className="font-semibold text-indigo-700 underline" to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Log in' : 'Create an account'}
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}
