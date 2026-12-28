import { login } from "@/lib/actions/admin";
import { PasswordField, SignInButton } from "@/components/LoginFields";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="login-bg relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      {/* Soft moving shapes in the background */}
      <span className="login-blob login-blob-a" aria-hidden="true" />
      <span className="login-blob login-blob-b" aria-hidden="true" />

      <div className="login-rise relative w-full max-w-[680px]">
        <form action={login} className="border border-line bg-white/95 px-8 pb-12 pt-10 shadow-[0_24px_60px_-20px_rgba(25,61,104,0.35)] backdrop-blur sm:px-16">
          <div className="h-1 -mx-8 -mt-10 mb-10 bg-gradient-to-r from-brand via-teal to-brand sm:-mx-16" />

          <div className="flex flex-col items-center text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/lcc_logo.png" alt="Learning Connect Construction" className="login-logo h-20 w-auto sm:h-24" />
            <h1 className="login-fade mt-7 text-[28px] font-semibold text-navy" style={{ animationDelay: "250ms" }}>
              Admin sign in
            </h1>
            <p className="login-fade mt-1.5 text-sm text-ink/60" style={{ animationDelay: "350ms" }}>
              Manage courses, bookings and payments
            </p>
          </div>

          {error ? (
            <p className="login-fade mt-7 border-l-4 border-error bg-error/10 p-3 text-sm text-error">
              {error === "api" ? "The API is not running. Start it and try again." : "Wrong email or password. Please try again."}
            </p>
          ) : null}

          <div className="login-fade mt-8 space-y-5" style={{ animationDelay: "450ms" }}>
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input className="input" id="email" name="email" type="email" autoComplete="username" required autoFocus />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <PasswordField />
            </div>
            <div className="pt-2">
              <SignInButton />
            </div>
          </div>
        </form>

        <p className="login-fade mt-6 text-center text-sm text-ink/60" style={{ animationDelay: "600ms" }}>
          <a href="/" className="font-semibold text-brand hover:text-navy">Back to the website</a>
        </p>
      </div>
    </div>
  );
}
