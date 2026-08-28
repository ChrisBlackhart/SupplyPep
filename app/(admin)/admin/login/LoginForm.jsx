'use client';

import { useActionState } from 'react';
import { signInAction } from './actions';

export function LoginForm({ next }) {
  const [state, formAction, pending] = useActionState(signInAction, null);

  return (
    <form action={formAction} style={{ marginTop: '2rem', textAlign: 'left' }}>
      <input type="hidden" name="next" value={next} />
      <div className="field">
        <label htmlFor="AdminEmail">Email</label>
        <input id="AdminEmail" name="email" type="email" autoComplete="username" required />
      </div>
      <div className="field">
        <label htmlFor="AdminPassword">Password</label>
        <input
          id="AdminPassword"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          minLength={8}
        />
      </div>
      {state?.error ? (
        <p className="form-message form-message--error" role="alert">
          {state.error}
        </p>
      ) : null}
      <button type="submit" className="btn btn--primary btn--full" disabled={pending}>
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}
