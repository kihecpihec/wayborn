// Apple signs the digest. Supabase verifies it against the original nonce.
export async function appleLogin(
  nonce: string,
  digest: (value: string) => Promise<string>,
  authorize: (hash: string) => Promise<{ identityToken: string | null }>,
  exchange: (credentials: { provider: "apple"; token: string; nonce: string }) => Promise<{ error: unknown }>,
) {
  try {
    const { identityToken } = await authorize(await digest(nonce));
    if (!identityToken) return "failed";
    const { error } = await exchange({ provider: "apple", token: identityToken, nonce });
    return error ? "failed" : "signed-in";
  } catch (error) {
    return typeof error === "object" && error && "code" in error && error.code === "ERR_REQUEST_CANCELED"
      ? "cancelled" : "failed";
  }
}
