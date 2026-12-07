import jwt from "jsonwebtoken";

// Секрет и настройки только из .env, в коде их нет
function getJwtConfig() {
  const { JWT_SECRET, JWT_EXPIRES_IN, JWT_ISSUER, JWT_AUDIENCE } = process.env;

  if (!JWT_SECRET || !JWT_EXPIRES_IN || !JWT_ISSUER || !JWT_AUDIENCE) {
    throw new Error(
      "JWT is not configured: set JWT_SECRET, JWT_EXPIRES_IN, JWT_ISSUER, JWT_AUDIENCE in .env"
    );
  }
  return { JWT_SECRET, JWT_EXPIRES_IN, JWT_ISSUER, JWT_AUDIENCE };
}

export function createAccessToken(user) {
  const config = getJwtConfig();

  return jwt.sign({ role: user.role }, config.JWT_SECRET, {
    algorithm: "HS256",
    subject: String(user.id),
    issuer: config.JWT_ISSUER,
    audience: config.JWT_AUDIENCE,
    expiresIn: config.JWT_EXPIRES_IN
  });
}

// jwt.verify() проверяет подпись, срок действия, issuer и audience
export function verifyAccessToken(token) {
  const config = getJwtConfig();

  return jwt.verify(token, config.JWT_SECRET, {
    algorithms: ["HS256"],
    issuer: config.JWT_ISSUER,
    audience: config.JWT_AUDIENCE
  });
}
