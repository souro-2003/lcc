"use server";

import { call } from "@/lib/api";

export type SspResult = { ok: boolean; ref?: string; errors?: Record<string, string>; step?: number };

// SSP course pre-registration. The API checks every applicable box again before saving.
export async function submitSsp(values: Record<string, unknown>): Promise<SspResult> {
  try {
    const res = await call<SspResult>("/public/ssp", "POST", values);
    return res.ok ? { ok: true, ref: res.ref } : { ok: false, errors: res.errors ?? {}, step: res.step };
  } catch {
    return { ok: false, errors: { form: "Sorry, we could not send your registration. Please try again. Your answers are still here." } };
  }
}
