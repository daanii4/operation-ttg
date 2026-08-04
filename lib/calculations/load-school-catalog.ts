/**
 * Batched school catalog loader for the D2 Consumption Bridge.
 * Cohort recalcs must call loadSchoolCatalogs — never N+1 via loadSchoolCatalog.
 */
import { prismaTtg } from "@/lib/prisma";
import type { ClassificationRow } from "@/lib/calculations/classify-courses";
import type { SchoolCatalogBundle } from "@/lib/calculations/resolve-f5-input";

function parseAliasMap(raw: unknown): Record<string, string> | null {
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }
  const entries = Object.entries(raw as Record<string, unknown>);
  if (entries.length === 0) return null;
  const map: Record<string, string> = {};
  for (const [key, value] of entries) {
    if (typeof value === "string") map[key] = value;
  }
  return Object.keys(map).length > 0 ? map : null;
}

function emptyBundle(highSchoolId: string): SchoolCatalogBundle {
  return {
    highSchoolId,
    classifications: [],
    aliasMap: null,
  };
}

/** Loads catalog + alias map for one school. */
export async function loadSchoolCatalog(
  highSchoolId: string
): Promise<SchoolCatalogBundle> {
  const map = await loadSchoolCatalogs([highSchoolId]);
  return map.get(highSchoolId) ?? emptyBundle(highSchoolId);
}

/**
 * Batch variant — one query for classifications across all requested schools,
 * one for the schools' alias maps. Use this in cohort/roster recalcs.
 */
export async function loadSchoolCatalogs(
  highSchoolIds: string[]
): Promise<Map<string, SchoolCatalogBundle>> {
  const uniqueIds = Array.from(new Set(highSchoolIds.filter(Boolean)));
  const result = new Map<string, SchoolCatalogBundle>();

  for (const id of uniqueIds) {
    result.set(id, emptyBundle(id));
  }

  if (uniqueIds.length === 0) {
    return result;
  }

  const [classificationRows, schools] = await Promise.all([
    prismaTtg.courseClassification.findMany({
      where: { highSchoolId: { in: uniqueIds } },
      select: {
        highSchoolId: true,
        courseNameNormalized: true,
        ncaaD1Category: true,
        ncaaApproved: true,
        agCategory: true,
        lastVerifiedDate: true,
        academicYear: true,
      },
    }),
    prismaTtg.highSchool.findMany({
      where: { id: { in: uniqueIds } },
      select: {
        id: true,
        courseNameAliases: true,
      },
    }),
  ]);

  for (const school of schools) {
    const bundle = result.get(school.id) ?? emptyBundle(school.id);
    bundle.aliasMap = parseAliasMap(school.courseNameAliases);
    result.set(school.id, bundle);
  }

  for (const row of classificationRows) {
    const bundle = result.get(row.highSchoolId) ?? emptyBundle(row.highSchoolId);
    const classification: ClassificationRow = {
      courseNameNormalized: row.courseNameNormalized,
      ncaaD1Category: row.ncaaD1Category,
      ncaaApproved: row.ncaaApproved,
      agCategory: row.agCategory,
      lastVerifiedDate: row.lastVerifiedDate,
      academicYear: row.academicYear,
    };
    bundle.classifications.push(classification);
    result.set(row.highSchoolId, bundle);
  }

  return result;
}
