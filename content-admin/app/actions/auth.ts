"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import {
  createAdminSession,
  deleteAdminSession,
  isAdminAuthConfigured,
  validateAdminPassword,
} from "@/lib/admin-auth";
import {
  checkLoginRateLimit,
  clearLoginFailures,
  recordLoginFailure,
} from "@/lib/login-rate-limit";

export type LoginState = { error?: string };

async function loginClientKey(): Promise<string> {
  const requestHeaders = await headers();
  return (
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    requestHeaders.get("x-real-ip") ||
    "unknown"
  );
}

export async function loginAction(
  _state: LoginState,
  formData: FormData
): Promise<LoginState> {
  if (!isAdminAuthConfigured()) {
    return { error: "Inloggningen är inte konfigurerad ännu." };
  }

  const clientKey = await loginClientKey();
  const rateLimit = checkLoginRateLimit(clientKey);
  if (!rateLimit.allowed) {
    return { error: `För många försök. Försök igen om ${rateLimit.retryAfterSeconds} sekunder.` };
  }

  const password = String(formData.get("password") ?? "");
  if (!password) {
    return { error: "Ange lösenord." };
  }
  if (!validateAdminPassword(password)) {
    recordLoginFailure(clientKey);
    return { error: "Fel lösenord." };
  }

  clearLoginFailures(clientKey);
  await createAdminSession();
  redirect("/admin/treatment-pages");
}

export async function logoutAction() {
  await deleteAdminSession();
  redirect("/login");
}
