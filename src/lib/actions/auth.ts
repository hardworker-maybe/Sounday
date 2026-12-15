"use server";

const DEFAULT_INVITE_PASSPHRASE = "すしちかみさま";

function normalizePassphrase(value: string): string {
  return value.trim().replace(/\s+/g, "");
}

export async function verifyInvitePassphraseAction(
  input: string
): Promise<{ ok: boolean }> {
  const expected = normalizePassphrase(
    process.env.INVITE_PASSPHRASE || DEFAULT_INVITE_PASSPHRASE
  );
  const actual = normalizePassphrase(input);

  if (!actual) {
    return { ok: false };
  }

  return { ok: actual === expected };
}
