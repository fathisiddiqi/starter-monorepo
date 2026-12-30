import bcrypt from "bcryptjs";
import type { DatabaseContext } from "@/types";
import * as tenantsRepository from "../../tenants/repository";
import * as repository from "../repository";
import { authenticateSessionService, loginService, registerService } from "../service";

vi.mock("../repository");
vi.mock("../../tenants/repository");
// Pin generated ids so the response mapping can be asserted.
vi.mock("uuid", () => ({ v4: () => "user-uuid" }));

// Apart from mockDb, so a write outside the transaction does not go unnoticed.
const tx = { name: "tx" } as unknown as DatabaseContext;
const mockDb = {
  transaction: vi.fn(async (callback: any) => callback(tx)),
} as unknown as DatabaseContext;

const buildUser = (overrides: Record<string, unknown> = {}) =>
  ({
    id: 3,
    uuid: "user-uuid",
    email: "sari@example.com",
    name: "Sari",
    passwordHash: bcrypt.hashSync("rahasia-123", 4),
    emailVerifiedAt: new Date("2026-01-05T03:00:00Z"),
    createdAt: new Date("2026-01-05T03:00:00Z"),
    updatedAt: new Date("2026-01-05T03:00:00Z"),
    deletedAt: null,
    ...overrides,
  }) as Awaited<ReturnType<typeof repository.createUserRepository>>;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(repository.getUserByEmailRepository).mockResolvedValue(undefined);
  vi.mocked(repository.createUserRepository).mockImplementation(
    async (_db, data) => buildUser(data),
  );
  vi.mocked(repository.createSessionRepository).mockImplementation(
    async (_db, data) =>
      ({ id: 9, ...data }) as Awaited<
        ReturnType<typeof repository.createSessionRepository>
      >,
  );
  vi.mocked(tenantsRepository.createTenantRepository).mockResolvedValue(
    {} as Awaited<ReturnType<typeof tenantsRepository.createTenantRepository>>,
  );
});

describe("registerService", () => {
  const payload = {
    name: "Sari",
    tenantName: "Toko Sari",
    email: "sari@example.com",
    password: "rahasia-123",
  };

  it("creates the user, their workspace and a session in one transaction", async () => {
    const result = await registerService(mockDb, payload, "vitest");

    expect(repository.createUserRepository).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({ email: "sari@example.com", name: "Sari" }),
    );
    expect(tenantsRepository.createTenantRepository).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({ ownerId: 3, name: "Toko Sari" }),
    );
    expect(repository.createSessionRepository).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({ userId: 3, tokenHash: expect.any(String) }),
    );
    expect(result.token).toEqual(expect.any(String));
    expect(result.user).toMatchObject({ id: "user-uuid", name: "Sari" });
  });

  it("never stores the password itself", async () => {
    await registerService(mockDb, payload, null);

    const data = vi.mocked(repository.createUserRepository).mock.calls[0][1];
    expect(data.passwordHash).not.toContain("rahasia-123");
    expect(JSON.stringify(data)).not.toContain("rahasia-123");
  });

  it("refuses an email that is already registered", async () => {
    vi.mocked(repository.getUserByEmailRepository).mockResolvedValue(
      buildUser(),
    );

    await expect(registerService(mockDb, payload, null)).rejects.toThrow(
      "Email sudah terdaftar",
    );
    expect(repository.createUserRepository).not.toHaveBeenCalled();
  });
});

describe("loginService", () => {
  it("starts a session for a valid credential", async () => {
    vi.mocked(repository.getUserByEmailRepository).mockResolvedValue(
      buildUser(),
    );

    const result = await loginService(
      mockDb,
      { email: "sari@example.com", password: "rahasia-123" },
      null,
    );

    expect(result.token).toEqual(expect.any(String));
    expect(repository.createSessionRepository).toHaveBeenCalledWith(
      mockDb,
      expect.objectContaining({ userId: 3 }),
    );
  });

  it.each([
    ["an unknown email", undefined],
    ["a wrong password", buildUser()],
  ])("answers the same for %s", async (_name, user) => {
    vi.mocked(repository.getUserByEmailRepository).mockResolvedValue(user);

    await expect(
      loginService(
        mockDb,
        { email: "sari@example.com", password: "salah-semua" },
        null,
      ),
    ).rejects.toThrow("Email atau kata sandi salah");
    expect(repository.createSessionRepository).not.toHaveBeenCalled();
  });
});

describe("authenticateSessionService", () => {
  const buildSession = (overrides: Record<string, unknown> = {}) => ({
    id: 9,
    uuid: "session-uuid",
    userId: 3,
    tokenHash: "stored-hash",
    expiresAt: new Date(Date.now() + 60_000),
    lastUsedAt: new Date(),
    userAgent: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    user: buildUser(),
    ...overrides,
  });

  it("answers the session and its user for a live token", async () => {
    vi.mocked(
      repository.getActiveSessionByTokenHashRepository,
    ).mockResolvedValue(buildSession() as any);

    const result = await authenticateSessionService(mockDb, "token");

    expect(result.user).toMatchObject({ id: 3 });
    expect(result.session).toMatchObject({ id: 9 });
  });

  it("refuses a token without a live session", async () => {
    vi.mocked(
      repository.getActiveSessionByTokenHashRepository,
    ).mockResolvedValue(undefined);

    await expect(authenticateSessionService(mockDb, "token")).rejects.toThrow(
      "Sesi tidak valid. Silakan masuk lagi",
    );
  });

  it("refuses a session whose user was deleted", async () => {
    vi.mocked(
      repository.getActiveSessionByTokenHashRepository,
    ).mockResolvedValue(
      buildSession({ user: buildUser({ deletedAt: new Date() }) }) as any,
    );

    await expect(authenticateSessionService(mockDb, "token")).rejects.toThrow(
      "Sesi tidak valid. Silakan masuk lagi",
    );
  });
});
