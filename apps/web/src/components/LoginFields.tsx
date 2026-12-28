"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

// Password box with a Show / Hide button
export function PasswordField() {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        className="input pr-20"
        id="password"
        name="password"
        type={show ? "text" : "password"}
        autoComplete="current-password"
        required
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="absolute inset-y-0 right-0 px-4 text-sm font-semibold text-brand hover:text-navy"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? "Hide" : "Show"}
      </button>
    </div>
  );
}

// Sign in button that shows it is working while the form is sent
export function SignInButton() {
  const { pending } = useFormStatus();
  return (
    <button className="btn w-full py-3.5 text-base" disabled={pending}>
      {pending ? (
        <span className="inline-flex items-center gap-2">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
          Signing in
        </span>
      ) : (
        "Sign in"
      )}
    </button>
  );
}
