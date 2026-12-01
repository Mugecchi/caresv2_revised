import {
  AUDIT_ACTION_PREFIXES,
  normalizeUserRole,
  type AdminResetPasswordBody,
  type CreateUserBody,
  type PaginationMeta,
  type UpdateUserBody,
  type UserDto,
  type UsersQuery
} from "@repo/shared";
import {
  USER_PUBLIC_SELECT,
  type DbClient,
  type Prisma,
  type UserPublicRecord
} from "../../core/database/index.js";
import {
  BadRequestError,
  ConflictError,
  NotFoundError
} from "../../core/errors/app-error.js";
import { writeAuditLog } from "../../core/utils/audit-writer.js";
import {
  resolveStoredFilePath,
  safeUnlinkStoredFile,
  saveUploadedFile,
  type ResolvedStoredFile
} from "../../core/utils/file-security.js";
import { buildPaginationMeta } from "../../core/utils/pagination.js";
import { hashPassword } from "../../core/utils/password.js";

function mapUserDto(record: UserPublicRecord): UserDto {
  const hasAvatar = Boolean(record.user_image && record.user_image.trim().length > 0);
  return {
    id: record.id,
    username: record.username,
    role: normalizeUserRole(record.role),
    firstName: record.user_firstname,
    middleName: record.user_middlename,
    lastName: record.user_lastname,
    office: record.user_office,
    email: record.user_email,
    hasAvatar,
    avatarUrl: hasAvatar ? `/api/v1/users/${record.id}/avatar` : null
  };
}

export class UsersService {
  constructor(
    private readonly db: DbClient,
    private readonly uploadsDir: string
  ) {}

  async list(
    query: UsersQuery
  ): Promise<{ items: UserDto[]; pagination: PaginationMeta }> {
    const where: Prisma.usersWhereInput = query.search
      ? {
          OR: [
            { username: { contains: query.search } },
            { user_firstname: { contains: query.search } },
            { user_lastname: { contains: query.search } },
            { user_office: { contains: query.search } },
            { user_email: { contains: query.search } }
          ]
        }
      : {};

    // Because legacy production `users.role` may have mixed casing/synonyms ("Admin", "Staff", "User"),
    // we normalize roles in memory when filtering by canonical role so legacy rows are never missed.
    if (query.role !== "all") {
      const allMatching = await this.db.users.findMany({
        where,
        orderBy: [{ id: "asc" }],
        select: USER_PUBLIC_SELECT
      });
      const filtered = allMatching
        .map(mapUserDto)
        .filter((u) => u.role === query.role);
      const skip = (query.page - 1) * query.limit;
      const items = filtered.slice(skip, skip + query.limit);
      return {
        items,
        pagination: buildPaginationMeta(query.page, query.limit, filtered.length)
      };
    }

    const skip = (query.page - 1) * query.limit;
    const [total, rows] = await Promise.all([
      this.db.users.count({ where }),
      this.db.users.findMany({
        where,
        orderBy: [{ id: "asc" }],
        skip,
        take: query.limit,
        select: USER_PUBLIC_SELECT
      })
    ]);

    return {
      items: rows.map(mapUserDto),
      pagination: buildPaginationMeta(query.page, query.limit, total)
    };
  }

  async getById(id: number): Promise<UserDto> {
    const record = await this.db.users.findUnique({
      where: { id },
      select: USER_PUBLIC_SELECT
    });
    if (!record) {
      throw new NotFoundError("User not found.");
    }
    return mapUserDto(record);
  }

  async prepareAvatarStream(id: number): Promise<ResolvedStoredFile> {
    const record = await this.db.users.findUnique({
      where: { id },
      select: { id: true, user_image: true }
    });
    if (!record || !record.user_image) {
      throw new NotFoundError("User avatar not found.");
    }
    return resolveStoredFilePath(this.uploadsDir, record.user_image);
  }

  async create(
    actorId: number,
    input: CreateUserBody,
    avatarFile?: Express.Multer.File
  ): Promise<UserDto> {
    const existing = await this.db.users.findUnique({
      where: { username: input.username },
      select: { id: true }
    });
    if (existing) {
      throw new ConflictError(`Username "${input.username}" is already taken.`);
    }

    let savedAvatar: string | null = null;
    if (avatarFile) {
      savedAvatar = await saveUploadedFile(this.uploadsDir, avatarFile, "avatar");
    }

    const hashedPassword = await hashPassword(input.password);

    try {
      const created = await this.db.$transaction(async (tx) => {
        const record = await tx.users.create({
          data: {
            username: input.username,
            password: hashedPassword,
            role: input.role,
            user_firstname: input.firstName,
            user_middlename: input.middleName,
            user_lastname: input.lastName,
            user_office: input.office,
            user_email: input.email,
            user_image: savedAvatar
          },
          select: USER_PUBLIC_SELECT
        });

        await writeAuditLog(tx, {
          userId: actorId,
          ordinanceId: null,
          action: `${AUDIT_ACTION_PREFIXES.USER_CREATED} "${record.username}" (${input.role})`
        });

        return record;
      });

      return mapUserDto(created);
    } catch (err) {
      if (savedAvatar) {
        await safeUnlinkStoredFile(this.uploadsDir, savedAvatar);
      }
      throw err;
    }
  }

  async update(
    actorId: number,
    targetId: number,
    input: UpdateUserBody,
    avatarFile?: Express.Multer.File
  ): Promise<UserDto> {
    const existing = await this.db.users.findUnique({
      where: { id: targetId },
      select: USER_PUBLIC_SELECT
    });
    if (!existing) {
      throw new NotFoundError("User not found.");
    }

    if (input.username && input.username !== existing.username) {
      const duplicate = await this.db.users.findUnique({
        where: { username: input.username },
        select: { id: true }
      });
      if (duplicate) {
        throw new ConflictError(`Username "${input.username}" is already taken.`);
      }
    }

    const currentRole = normalizeUserRole(existing.role);
    if (input.role && currentRole === "admin" && input.role !== "admin") {
      if (targetId === actorId) {
        throw new BadRequestError("Administrators cannot demote their own account.");
      }

      const allRoles = await this.db.users.findMany({ select: { id: true, role: true } });
      const adminCount = allRoles.filter((u) => normalizeUserRole(u.role) === "admin").length;
      if (adminCount <= 1) {
        throw new ConflictError(
          "Cannot demote the last remaining administrator account."
        );
      }
    }

    let newAvatarPath: string | null = null;
    if (avatarFile) {
      newAvatarPath = await saveUploadedFile(this.uploadsDir, avatarFile, "avatar");
    }

    const nextAvatar =
      newAvatarPath !== null
        ? newAvatarPath
        : input.removeAvatar === true
          ? null
          : undefined;

    try {
      const updated = await this.db.$transaction(async (tx) => {
        const record = await tx.users.update({
          where: { id: targetId },
          data: {
            ...(input.username !== undefined ? { username: input.username } : {}),
            ...(input.role !== undefined ? { role: input.role } : {}),
            ...(input.firstName !== undefined ? { user_firstname: input.firstName } : {}),
            ...(input.middleName !== undefined
              ? { user_middlename: input.middleName }
              : {}),
            ...(input.lastName !== undefined ? { user_lastname: input.lastName } : {}),
            ...(input.office !== undefined ? { user_office: input.office } : {}),
            ...(input.email !== undefined ? { user_email: input.email } : {}),
            ...(nextAvatar !== undefined ? { user_image: nextAvatar } : {})
          },
          select: USER_PUBLIC_SELECT
        });

        await writeAuditLog(tx, {
          userId: actorId,
          ordinanceId: null,
          action: `${AUDIT_ACTION_PREFIXES.USER_UPDATED} "${record.username}"`
        });

        return record;
      });

      if (
        existing.user_image &&
        (newAvatarPath !== null || input.removeAvatar === true) &&
        existing.user_image !== newAvatarPath
      ) {
        await safeUnlinkStoredFile(this.uploadsDir, existing.user_image);
      }

      return mapUserDto(updated);
    } catch (err) {
      if (newAvatarPath) {
        await safeUnlinkStoredFile(this.uploadsDir, newAvatarPath);
      }
      throw err;
    }
  }

  async resetPassword(
    actorId: number,
    targetId: number,
    input: AdminResetPasswordBody
  ): Promise<void> {
    const existing = await this.db.users.findUnique({
      where: { id: targetId },
      select: { id: true, username: true }
    });
    if (!existing) {
      throw new NotFoundError("User not found.");
    }

    const hashed = await hashPassword(input.newPassword);
    await this.db.$transaction(async (tx) => {
      await tx.users.update({
        where: { id: targetId },
        data: { password: hashed }
      });

      await writeAuditLog(tx, {
        userId: actorId,
        ordinanceId: null,
        action: `${AUDIT_ACTION_PREFIXES.USER_PASSWORD_RESET} "${existing.username}"`
      });
    });
  }

  async delete(actorId: number, targetId: number): Promise<{ id: number }> {
    if (targetId === actorId) {
      throw new BadRequestError("You cannot delete your own administrator account.");
    }

    const deletedAvatar = await this.db.$transaction(async (tx) => {
      const target = await tx.users.findUnique({
        where: { id: targetId },
        select: { id: true, username: true, role: true, user_image: true }
      });

      if (!target) {
        throw new NotFoundError("User not found.");
      }

      if (normalizeUserRole(target.role) === "admin") {
        const allUsers = await tx.users.findMany({ select: { id: true, role: true } });
        const adminCount = allUsers.filter(
          (u) => normalizeUserRole(u.role) === "admin"
        ).length;
        if (adminCount <= 1) {
          throw new ConflictError(
            "Cannot delete the last remaining administrator account."
          );
        }
      }

      // Preserve audit history and respect `records_logs_ibfk_1` (`onDelete: NoAction`, PCR-06)
      await tx.records_logs.updateMany({
        where: { user_id: targetId },
        data: { user_id: null }
      });

      await tx.users.delete({ where: { id: targetId } });

      await writeAuditLog(tx, {
        userId: actorId,
        ordinanceId: null,
        action: `${AUDIT_ACTION_PREFIXES.USER_DELETED} "${target.username}"`
      });

      return target.user_image;
    });

    if (deletedAvatar) {
      await safeUnlinkStoredFile(this.uploadsDir, deletedAvatar);
    }

    return { id: targetId };
  }
}
