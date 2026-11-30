import { createServerFn } from "@tanstack/react-start";
import { prisma } from "@/server/db";
import {
  hashPassword,
  verifyPassword,
  createSessionCookie,
  clearSessionCookie,
  getSessionUser,
} from "@/server/auth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const register = createServerFn({ method: "POST" })
  .inputValidator((data: { name: string; email: string; password: string }) => data)
  .handler(async ({ data }) => {
    const email = data.email.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw new Error("Email tidak valid");
    if (data.password.length < 8) throw new Error("Password minimal 8 karakter");
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new Error("Email sudah terdaftar");
    const isFirstUser = (await prisma.user.count()) === 0;
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: hashPassword(data.password),
        role: isFirstUser ? "admin" : "customer",
        profile: { create: { fullName: data.name.trim() } },
      },
    });
    await createSessionCookie(user.id);
    return { ok: true, role: user.role };
  });

export const login = createServerFn({ method: "POST" })
  .inputValidator((data: { email: string; password: string }) => data)
  .handler(async ({ data }) => {
    const email = data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !verifyPassword(data.password, user.passwordHash))
      throw new Error("Email atau password salah");
    await createSessionCookie(user.id);
    return { ok: true, role: user.role };
  });

export const logout = createServerFn({ method: "POST" }).handler(async () => {
  await clearSessionCookie();
  return { ok: true };
});

export const me = createServerFn({ method: "GET" }).handler(async () => {
  const user = await getSessionUser();
  return { user };
});
