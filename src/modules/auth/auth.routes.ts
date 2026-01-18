// src/modules/auth/auth.routes.ts
import { Router, type RequestHandler } from "express";
import {
  register,
  login,
  logout,
  me,
  csrf,
  refreshAccessCookie,
  passwordResetRequest,
  passwordResetConfirm,
  resendEmailVerification,
  resendEmailVerificationPublic,
  emailVerifyConfirm,
  verifyEmailWithToken,
} from "./auth.controller";
import { googleLogin, githubLogin } from "./auth.social.controller";
import { requireAuth } from "./auth.middleware";
import { csrfProtect } from "../../shared/middlewares/csrf.middleware";

import { validate } from "../../shared/validation/validate"; // ✅ הוסף
import {
  registerSchema,
  loginSchema,
  passwordResetRequestSchema,
  passwordResetConfirmSchema,
  resendVerifyPublicSchema,
  verifyEmailTokenSchema,
  googleLoginSchema,
  githubLoginSchema,
} from "./auth.schemas"; // ✅ הוסף

export const authRouter = Router();

// public
authRouter.post("/register", validate({ body: registerSchema }), register);
authRouter.post("/login", validate({ body: loginSchema }), login);

authRouter.get("/csrf", csrf);

authRouter.post("/token/refresh-cookie", refreshAccessCookie);

authRouter.post("/password/forgot", validate({ body: passwordResetRequestSchema }), passwordResetRequest);
authRouter.post("/password/reset", validate({ body: passwordResetConfirmSchema }), passwordResetConfirm);

authRouter.post("/email/verify/resend/public", validate({ body: resendVerifyPublicSchema }), resendEmailVerificationPublic);
authRouter.get("/email/verify/confirm", emailVerifyConfirm);
authRouter.post("/verify", validate({ body: verifyEmailTokenSchema }), verifyEmailWithToken);

authRouter.post("/google", validate({ body: googleLoginSchema }), googleLogin);
authRouter.post("/github", validate({ body: githubLoginSchema }), githubLogin);

// protected (CSRF recommended on state-changing routes)
authRouter.get("/me", requireAuth, me);
authRouter.post("/logout", requireAuth, csrfProtect, logout);
authRouter.post("/email/verify/resend", requireAuth, csrfProtect, resendEmailVerification);
