import {
  normalizeUserRole,
  type AuthUser,
  type ChangePasswordRequest,
  type LoginRequest,
  type UpdateProfileRequest
} from "@repo/shared";
import {
  USER_PUBLIC_SELECT,
  type DbClient,
  type UserPublicRecord
} from "../../core/database/index.js";
import {
  BadRequestError,
  ForbiddenError,
  UnauthorizedError
} from "../../core/errors/app-error.js";
import {
  safeUnlinkStoredFile,
  saveUploadedFile
} from "../../core/utils/file-security.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken
} from "../../core/utils/jwt.js";
import { hashPassword, verifyPassword } from "../../core/utils/password.js";

export function toAuthUserDto(record: UserPublicRecord): AuthUser {
  const role = normalizeUserRole(record.role);
  if (!role) {
    throw new ForbiddenError("Account role is not configured. Contact an administrator.");
  }

  const hasAvatar = Boolean(record.user_image && record.user_image.trim().length > 0);
  return {
    id: record.id,
    username: record.username,
    role,
    firstName: record.user_firstname,
    middleName: record.user_middlename,
    lastName: record.user_lastname,
    office: record.user_office,
    email: record.user_email,
    hasAvatar,
    avatarUrl: hasAvatar ? `/api/v1/users/${record.id}/avatar` : null
  };
}

export class AuthService {
  constructor(
    private readonly db: DbClient,
    private readonly uploadsDir: string
  ) {}

  async login(
    input: LoginRequest
  ): Promise<{ user: AuthUser; accessToken: string; refreshToken: string }> {
    const record = await this.db.users.findUnique({
      where: { username: input.username }
    });

    if (!record) {
      throw new UnauthorizedError("Invalid username or password.");
    }

    const validPassword = await verifyPassword(input.password, record.password);
    if (!validPassword) {
      throw new UnauthorizedError("Invalid username or password.");
    }

    const canonicalRole = normalizeUserRole(record.role);
    if (!canonicalRole) {
      throw new ForbiddenError("Account role is not configured. Contact an administrator.");
    }

    const user = toAuthUserDto(record);
    const tokenSubject = { id: user.id, username: user.username, role: canonicalRole };
    const accessToken = signAccessToken(tokenSubject);
    const refreshToken = signRefreshToken(tokenSubject);

    return { user, accessToken, refreshToken };
  }

  async refresh(
    rawRefreshToken: string | undefined
  ): Promise<{ user: AuthUser; accessToken: string; refreshToken: string }> {
    if (!rawRefreshToken) {
      throw new UnauthorizedError("Refresh token is missing.");
    }

    const payload = verifyRefreshToken(rawRefreshToken);
    if (!payload) {
      throw new UnauthorizedError("Refresh token is invalid or expired.");
    }

    const record = await this.db.users.findUnique({
      where: { id: payload.sub },
      select: USER_PUBLIC_SELECT
    });

    if (!record) {
      throw new UnauthorizedError("Account no longer exists.");
    }

    const canonicalRole = normalizeUserRole(record.role);
    if (!canonicalRole) {
      throw new ForbiddenError("Account role is not configured. Contact an administrator.");
    }

    const user = toAuthUserDto(record);
    const tokenSubject = { id: user.id, username: user.username, role: canonicalRole };
    const accessToken = signAccessToken(tokenSubject);
    const refreshToken = signRefreshToken(tokenSubject);

    return { user, accessToken, refreshToken };
  }

  async getMe(userId: number): Promise<AuthUser> {
    const record = await this.db.users.findUnique({
      where: { id: userId },
      select: USER_PUBLIC_SELECT
    });

    if (!record) {
      throw new UnauthorizedError("Authenticated user no longer exists.");
    }

    return toAuthUserDto(record);
  }

  async updateProfile(userId: number, input: UpdateProfileRequest): Promise<AuthUser> {
    const updated = await this.db.users.update({
      where: { id: userId },
      data: {
        user_firstname: input.firstName,
        user_middlename: input.middleName,
        user_lastname: input.lastName,
        user_office: input.office,
        user_email: input.email
      },
      select: USER_PUBLIC_SELECT
    });

    return toAuthUserDto(updated);
  }

  async updateAvatar(userId: number, file: Express.Multer.File | undefined): Promise<AuthUser> {
    if (!file) {
      throw new BadRequestError("Avatar image file is required.");
    }

    const existing = await this.db.users.findUnique({
      where: { id: userId },
      select: { user_image: true }
    });
    if (!existing) {
      throw new UnauthorizedError("Authenticated user no longer exists.");
    }

    const newPath = await saveUploadedFile(this.uploadsDir, file, "avatar");
    try {
      const updated = await this.db.users.update({
        where: { id: userId },
        data: { user_image: newPath },
        select: USER_PUBLIC_SELECT
      });

      if (existing.user_image && existing.user_image !== newPath) {
        await safeUnlinkStoredFile(this.uploadsDir, existing.user_image);
      }

      return toAuthUserDto(updated);
    } catch (err) {
      await safeUnlinkStoredFile(this.uploadsDir, newPath);
      throw err;
    }
  }

  async changePassword(userId: number, input: ChangePasswordRequest): Promise<void> {
    const record = await this.db.users.findUnique({
      where: { id: userId },
      select: { id: true, password: true }
    });

    if (!record) {
      throw new UnauthorizedError("Authenticated user no longer exists.");
    }

    const valid = await verifyPassword(input.currentPassword, record.password);
    if (!valid) {
      throw new BadRequestError("Current password is incorrect.", {
        currentPassword: ["Current password is incorrect."]
      });
    }

    const hashed = await hashPassword(input.newPassword);
    await this.db.users.update({
      where: { id: userId },
      data: { password: hashed }
    });
  }
}
