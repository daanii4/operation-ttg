import { NextResponse } from "next/server";
import { z } from "zod";
import { prismaTtg } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth/session";
import {
  handleAuthError,
  notFoundResponse,
  unauthorizedResponse,
} from "@/lib/auth/api-errors";
import { normalizeCourseName } from "@/lib/utils/course-normalize";
import { loadSchoolCatalog } from "@/lib/calculations/load-school-catalog";
import {
  mapCourseRecordToF5,
  resolveF5Input,
} from "@/lib/calculations/resolve-f5-input";

export const dynamic = "force-dynamic";

function parseAliasMap(raw: unknown): Record<string, string> {
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === "string") out[key] = value;
  }
  return out;
}

const PatchSchema = z.object({
  aliases: z.record(z.string(), z.string()),
});

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    try {
      await requireAdminSession();
    } catch {
      return unauthorizedResponse();
    }

    const school = await prismaTtg.highSchool.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        schoolName: true,
        courseNameAliases: true,
        classifications: {
          select: {
            courseNameNormalized: true,
            courseNameDisplay: true,
          },
          orderBy: { courseNameDisplay: "asc" },
          take: 2000,
        },
      },
    });
    if (!school) return notFoundResponse();

    const catalog = await loadSchoolCatalog(school.id);
    const students = await prismaTtg.studentAthlete.findMany({
      where: { highSchoolId: school.id },
      select: { courses: true },
    });

    const unmatched = new Set<string>();
    for (const student of students) {
      const resolved = resolveF5Input(student.courses, catalog, mapCourseRecordToF5);
      for (const name of resolved.unmatchedCourseNames) {
        unmatched.add(normalizeCourseName(name));
      }
    }

    const existingAliases = parseAliasMap(school.courseNameAliases);
    const catalogTargets = school.classifications.map((c) => ({
      normalized: c.courseNameNormalized,
      display: c.courseNameDisplay,
    }));

    return NextResponse.json({
      highSchoolId: school.id,
      schoolName: school.schoolName,
      aliases: existingAliases,
      catalogTargets,
      unmatchedCandidates: Array.from(unmatched).sort(),
      updatedBy: null,
    });
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    let session;
    try {
      session = await requireAdminSession();
    } catch {
      return unauthorizedResponse();
    }

    const school = await prismaTtg.highSchool.findUnique({
      where: { id: params.id },
      select: { id: true },
    });
    if (!school) return notFoundResponse();

    const json = await req.json();
    const parsed = PatchSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.message, code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const normalized: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed.data.aliases)) {
      const normKey = normalizeCourseName(key);
      const normValue = normalizeCourseName(value);
      if (key !== normKey || value !== normValue) {
        return NextResponse.json(
          {
            error:
              "Alias keys and values must already be normalizeCourseName()-normalized",
            code: "VALIDATION_ERROR",
            detail: { key, value, expectedKey: normKey, expectedValue: normValue },
          },
          { status: 400 }
        );
      }
      if (!normKey || !normValue) {
        return NextResponse.json(
          { error: "Alias key and value must be non-empty", code: "VALIDATION_ERROR" },
          { status: 400 }
        );
      }
      normalized[normKey] = normValue;
    }

    const updated = await prismaTtg.highSchool.update({
      where: { id: params.id },
      data: { courseNameAliases: normalized },
      select: {
        id: true,
        courseNameAliases: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      highSchoolId: updated.id,
      aliases: parseAliasMap(updated.courseNameAliases),
      updatedAt: updated.updatedAt.toISOString(),
      updatedBy: session.userId,
    });
  } catch (err) {
    return handleAuthError(err);
  }
}
