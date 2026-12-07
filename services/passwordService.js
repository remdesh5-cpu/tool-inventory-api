import * as argon2 from "argon2";

// Salt генерируется библиотекой автоматически и входит в encoded hash (Argon2id).
export async function hashPassword(password) {
  return argon2.hash(password);
}

export async function verifyPassword(passwordHash, password) {
  try {
    return await argon2.verify(passwordHash, password);
  } catch {
    return false;
  }
}
