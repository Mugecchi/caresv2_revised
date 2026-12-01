import type {
  CreateSponsorBody,
  PaginationMeta,
  SponsorDto,
  SponsorsQuery,
  ToggleSponsorStatusBody,
  UpdateSponsorBody
} from "@repo/shared";
import type { DbClient, Prisma, sponsor } from "../../core/database/index.js";
import { ConflictError, NotFoundError } from "../../core/errors/app-error.js";
import { buildPaginationMeta } from "../../core/utils/pagination.js";

function mapSponsor(record: sponsor): SponsorDto {
  return {
    sponsorId: record.sponsor_id,
    sponsorName: record.sponsor_name,
    title: record.title,
    isActive: record.is_active ?? false
  };
}

export class SponsorsService {
  constructor(private readonly db: DbClient) {}

  async list(
    query: SponsorsQuery
  ): Promise<{ items: SponsorDto[]; pagination: PaginationMeta }> {
    const andClauses: Prisma.sponsorWhereInput[] = [];

    if (query.search) {
      andClauses.push({
        OR: [
          { sponsor_name: { contains: query.search } },
          { title: { contains: query.search } }
        ]
      });
    }

    if (query.active === "true") {
      andClauses.push({ is_active: true });
    } else if (query.active === "false") {
      andClauses.push({ OR: [{ is_active: false }, { is_active: null }] });
    }

    const where: Prisma.sponsorWhereInput =
      andClauses.length > 0 ? { AND: andClauses } : {};

    const skip = (query.page - 1) * query.limit;
    const [total, rows] = await Promise.all([
      this.db.sponsor.count({ where }),
      this.db.sponsor.findMany({
        where,
        orderBy: [{ is_active: "desc" }, { sponsor_name: "asc" }],
        skip,
        take: query.limit
      })
    ]);

    return {
      items: rows.map(mapSponsor),
      pagination: buildPaginationMeta(query.page, query.limit, total)
    };
  }

  async create(input: CreateSponsorBody): Promise<SponsorDto> {
    const existing = await this.db.sponsor.findFirst({
      where: { sponsor_name: input.sponsorName }
    });
    if (existing) {
      throw new ConflictError(`A sponsor named "${input.sponsorName}" already exists.`);
    }

    const created = await this.db.sponsor.create({
      data: {
        sponsor_name: input.sponsorName,
        title: input.title ?? null,
        is_active: input.isActive
      }
    });

    return mapSponsor(created);
  }

  async update(sponsorId: number, input: UpdateSponsorBody): Promise<SponsorDto> {
    const existing = await this.db.sponsor.findUnique({
      where: { sponsor_id: sponsorId }
    });
    if (!existing) {
      throw new NotFoundError("Sponsor not found.");
    }

    if (input.sponsorName && input.sponsorName !== existing.sponsor_name) {
      const duplicate = await this.db.sponsor.findFirst({
        where: {
          sponsor_name: input.sponsorName,
          sponsor_id: { not: sponsorId }
        }
      });
      if (duplicate) {
        throw new ConflictError(`A sponsor named "${input.sponsorName}" already exists.`);
      }
    }

    const updated = await this.db.sponsor.update({
      where: { sponsor_id: sponsorId },
      data: {
        ...(input.sponsorName !== undefined ? { sponsor_name: input.sponsorName } : {}),
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.isActive !== undefined ? { is_active: input.isActive } : {})
      }
    });

    return mapSponsor(updated);
  }

  async toggleStatus(
    sponsorId: number,
    input: ToggleSponsorStatusBody
  ): Promise<SponsorDto> {
    const existing = await this.db.sponsor.findUnique({
      where: { sponsor_id: sponsorId }
    });
    if (!existing) {
      throw new NotFoundError("Sponsor not found.");
    }

    const updated = await this.db.sponsor.update({
      where: { sponsor_id: sponsorId },
      data: { is_active: input.isActive }
    });

    return mapSponsor(updated);
  }

  async delete(sponsorId: number): Promise<{ sponsorId: number }> {
    const existing = await this.db.sponsor.findUnique({
      where: { sponsor_id: sponsorId }
    });
    if (!existing) {
      throw new NotFoundError("Sponsor not found.");
    }

    await this.db.sponsor.delete({
      where: { sponsor_id: sponsorId }
    });

    return { sponsorId };
  }
}
