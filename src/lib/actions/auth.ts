"use server";

import { createClient } from "@/lib/supabase/server";

const DEFAULT_INVITE_PASSPHRASE = "すしちかみさま";

function normalizePassphrase(value: string): string {
  return value.trim().replace(/\s+/g, "");
}

function getConfiguredPassphrase(): string {
  return process.env.INVITE_PASSPHRASE?.trim() || DEFAULT_INVITE_PASSPHRASE;
}

export async function verifyInvitePassphraseAction(
  input: string
): Promise<{ ok: boolean }> {
  const expected = normalizePassphrase(getConfiguredPassphrase());
  const actual = normalizePassphrase(input);

  if (!actual) {
    return { ok: false };
  }

  return { ok: actual === expected };
}

export async function getInvitePassphraseAction(): Promise<{
  passphrase?: string;
  error?: string;
}> {
  const supabase = await createClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { error: "Unauthorized" };
    }
  }
  return { passphrase: getConfiguredPassphrase() };
}
