const SECRET_BYTES = 32;

const encode = (bytes: Uint8Array) => bytes.toBase64({ alphabet: "base64url", omitPadding: true });

export const createSecret = () => encode(crypto.getRandomValues(new Uint8Array(SECRET_BYTES)));

// A fast hash is enough. Nobody can guess 32 random bytes, unlike a password.
export async function hashSecret(secret: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return encode(new Uint8Array(hash));
}
