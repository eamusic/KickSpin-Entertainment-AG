type AuthError = { message?: string; status?: number; code?: string };

// Traduce los errores de Better Auth y garantiza que siempre haya un mensaje que mostrar
export function authErrorMessage(error: AuthError, fallback: string) {
  const code = error.code ?? "";
  if (error.status === 429) return "Demasiados intentos. Espera un minuto e inténtalo de nuevo.";
  if (code === "INVALID_PASSWORD") return "La contraseña actual es incorrecta.";
  if (code === "INVALID_EMAIL_OR_PASSWORD" || error.status === 401) return "Correo o contraseña incorrectos.";
  if (code.startsWith("USER_ALREADY_EXISTS")) return "Ya existe una cuenta con ese correo.";
  if (code === "EMAIL_NOT_VERIFIED") return "Debes verificar tu correo antes de entrar.";
  if (code.startsWith("BANNED")) return "Tu cuenta está bloqueada. Contacta con soporte.";
  if (code === "PASSWORD_TOO_SHORT") return "La contraseña debe tener al menos 10 caracteres.";
  return error.message?.trim() || fallback;
}
