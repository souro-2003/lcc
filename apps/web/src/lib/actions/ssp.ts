"use server";

import { call } from "@/lib/api";

export type SspState = { ok: boolean; ref?: string; errors?: Record<string, string>; values?: Record<string, string> };

// SSP Registration form. Sent to the API, which checks every required box again.
export async function submitSsp(_prev: SspState, fd: FormData): Promise<SspState> {
  const values = Object.fromEntries(Array.from(fd.entries()).map(([k, v]) => [k, String(v)]));
  try {
    const res = await call<{ ok: boolean; ref?: string; errors?: Record<string, string> }>("/public/ssp", "POST", values);
    return res.ok ? { ok: true, ref: res.ref } : { ok: false, errors: res.errors ?? {}, values };
  } catch {
    return { ok: false, errors: { form: "Sorry, we could not send your form. Please try again or call us." }, values };
  }
}
