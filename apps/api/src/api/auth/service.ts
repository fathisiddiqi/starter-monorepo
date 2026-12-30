import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import { generateSecureToken, hashToken } from "@/lib/crypto";
import { BadRequestError, UnauthorizedError } from "@/lib/error";
import type { DatabaseContext } from "@/types";
import { createTenantRepository } from "../tenants/repository";
import {
  createSessionRepository,
  createUserRepository,
  getActiveSessionByTokenHashRepository,
  getUserByEmailRepository,
  revokeSessionRepository,
  touchSessionRepository,
} from "./repository";
import {
  authResponseSchema,
  type LoginPayload,
  type RegisterPayload,
  type SessionRow,
  type UserRow,
  userResponseSchema,
} from "./schema";

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const SESSION_TOUCH_INTERVAL_MS = 60 * 1000;
const BCRYPT_ROUNDS = 10;

export const toUserResponse = (user: UserRow) =>
  userResponseSchema.parse({
    id: user.uuid,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt.getTime(),
  });

const startSession = async (
  db: DatabaseContext,
  user: UserRow,
  userAgent: string | null,
) => {
  const token = generateSecureToken(32);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);

  await createSessionRepository(db, {
    uuid: uuidv4(),
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt,
    lastUsedAt: now,
    userAgent,
  });

  return authResponseSchema.parse({
    token,
    expiresAt: expiresAt.getTime(),
    user: toUserResponse(user),
  });
};

export const registerService = async (
  db: DatabaseContext,
  payload: RegisterPayload,
  userAgent: string | null,
) => {
  const existing = await getUserByEmailRepository(db, payload.email);
  if (existing) {
    throw new BadRequestError("Email sudah terdaftar");
  }

  const passwordHash = await bcrypt.hash(payload.password, BCRYPT_ROUNDS);

  return db.transaction(async (tx) => {
    const user = await createUserRepository(tx, {
      uuid: uuidv4(),
      email: payload.email,
      name: payload.name,
      passwordHash,
      // The starter skips email verification. A production app leaves this
      // null and sends a verification link instead.
      emailVerifiedAt: new Date(),
    });

    // The user's workspace, so tenant-scoped modules work right away.
    await createTenantRepository(tx, {
      uuid: uuidv4(),
      ownerId: user.id,
      name: payload.tenantName,
    });

    return startSession(tx, user, userAgent);
  });
};

export const loginService = async (
  db: DatabaseContext,
  payload: LoginPayload,
  userAgent: string | null,
) => {
  const user = await getUserByEmailRepository(db, payload.email);
  // The same answer whether the email or the password is wrong, so the
  // refusal does not tell a stranger which emails are registered.
  const isValid =
    user?.passwordHash &&
    (await bcrypt.compare(payload.password, user.passwordHash));

  if (!user || !isValid) {
    throw new UnauthorizedError("Email atau kata sandi salah");
  }

  return startSession(db, user, userAgent);
};

export const authenticateSessionService = async (
  db: DatabaseContext,
  token: string,
) => {
  const now = new Date();
  const session = await getActiveSessionByTokenHashRepository(
    db,
    hashToken(token),
    now,
  );

  if (!session || !session.user || session.user.deletedAt) {
    throw new UnauthorizedError("Sesi tidak valid. Silakan masuk lagi");
  }

  if (
    now.getTime() - session.lastUsedAt.getTime() >
    SESSION_TOUCH_INTERVAL_MS
  ) {
    await touchSessionRepository(db, session.id, now);
  }

  const { user, ...sessionRow } = session;
  return { session: sessionRow, user };
};

export const logoutService = async (
  db: DatabaseContext,
  session: Pick<SessionRow, "id">,
) => {
  await revokeSessionRepository(db, session.id, new Date());
};
