import { registerUser, authenticateUser, findPublicUserById } from "../services/authService.js";
import { createAccessToken } from "../services/tokenService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.validated;
  const user = await registerUser({ name, email, password });
  res.status(201).json({ user });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.validated;
  const user = await authenticateUser(email, password);

  if (!user) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  // JWT создаётся только после успешной проверки email и пароля
  res.json({ user, accessToken: createAccessToken(user) });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  const user = await findPublicUserById(req.user.id);
  if (!user) {
    return res.status(401).json({ error: "User not found" });
  }
  res.json({ user });
});
