import { login } from "@/lib/actions/admin";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="flex min-h-screen items-center justify-center bg-hero px-4">
      <form action={login} className="card w-full max-w-sm space-y-4">
        <div>
          <span className="inline-block bg-navy p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/lcc_logo.png" alt="Learning Connect Construction" className="h-10 w-auto" />
          </span>
          <h1 className="mt-4 text-2xl font-semibold text-navy">Admin sign in</h1>
        </div>
        {error ? (
          <p className="bg-error/10 p-3 text-sm text-error">
            {error === "api" ? "The API is not running. Start it and try again." : "Wrong email or password."}
          </p>
        ) : null}
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input className="input" id="email" name="email" type="email" autoComplete="username" required />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        <button className="btn w-full">Sign in</button>
      </form>
    </div>
  );
}
