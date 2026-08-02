/**
 * Assembles calcNcaa107Status() input from a student's transcript plus the
 * school's approved-course catalog.
 *
 * Catalog-first: if the school has any CourseClassification rows, the catalog
 * is the sole source of course categorisation. A transcript course absent from
 * the catalog resolves unclassified — it is NOT patched from CourseRecord stamps.
 *
 * Stamp fallback applies only when the school has zero catalog rows, and forces
 * a provisional result. See D2 Consumption Bridge build file §1.
 */
import {
  classifyCourses,
  type ClassificationRow,
  type RawTranscriptCourse,
} from "@/lib/calculations/classify-courses";
import type { F5CourseRecord } from "@/lib/calculations/f5";
import { resolveCourseName } from "@/lib/utils/course-normalize";

export type ClassificationSource = "catalog" | "stamps";

export interface ResolvedF5Input {
  courses: F5CourseRecord[];
  source: ClassificationSource;
  /** true when source === 'stamps' — school has no imported catalog */
  catalogMissing: boolean;
  /** transcript courses with no catalog match; empty when source === 'stamps' */
  unmatchedCourseNames: string[];
  academicYear: string | null;
}

export interface SchoolCatalogBundle {
  highSchoolId: string;
  classifications: ClassificationRow[];
  aliasMap: Record<string, string> | null;
}

/** Stamp-path mapper — copies CourseRecord NCAA fields onto F5CourseRecord. */
export function mapCourseRecordToF5(course: {
  id: string;
  courseName: string;
  gradeLetterNormalized: string;
  termEndDate: Date;
  ncaaD1Category: string | null;
  ncaaApproved: boolean;
  agCategory: string | null;
  classificationUpdatedAt: Date | null;
}): F5CourseRecord {
  return {
    id: course.id,
    courseName: course.courseName,
    gradeLetterNormalized: course.gradeLetterNormalized,
    termEndDate: course.termEndDate,
    ncaaD1Category: course.ncaaD1Category,
    ncaaApproved: course.ncaaApproved,
    agCategory: course.agCategory,
    classificationUpdatedAt: course.classificationUpdatedAt,
  };
}

export function toRawTranscriptCourse(course: {
  id: string;
  courseName: string;
  gradeLetterNormalized: string;
  termEndDate: Date;
}): RawTranscriptCourse {
  return {
    id: course.id,
    courseName: course.courseName,
    gradeLetterNormalized: course.gradeLetterNormalized,
    termEndDate: course.termEndDate,
  };
}

function maxAcademicYear(rows: ClassificationRow[]): string | null {
  if (rows.length === 0) return null;
  return rows.reduce(
    (max, row) => (row.academicYear > max ? row.academicYear : max),
    rows[0].academicYear
  );
}

function collectUnmatchedNames(
  transcript: RawTranscriptCourse[],
  classifications: ClassificationRow[],
  aliasMap: Record<string, string> | null
): string[] {
  const byName = new Set(classifications.map((c) => c.courseNameNormalized));
  const unmatched: string[] = [];
  for (const course of transcript) {
    const resolved = resolveCourseName(course.courseName, aliasMap);
    if (!byName.has(resolved)) {
      unmatched.push(course.courseName);
    }
  }
  return unmatched;
}

export function resolveF5Input<T extends RawTranscriptCourse>(
  transcript: T[],
  catalog: SchoolCatalogBundle,
  stampFallback: (c: T) => F5CourseRecord
): ResolvedF5Input {
  if (catalog.classifications.length === 0) {
    return {
      courses: transcript.map(stampFallback),
      source: "stamps",
      catalogMissing: true,
      unmatchedCourseNames: [],
      academicYear: null,
    };
  }

  const courses = classifyCourses(
    transcript,
    catalog.classifications,
    catalog.aliasMap
  );

  return {
    courses,
    source: "catalog",
    catalogMissing: false,
    unmatchedCourseNames: collectUnmatchedNames(
      transcript,
      catalog.classifications,
      catalog.aliasMap
    ),
    academicYear: maxAcademicYear(catalog.classifications),
  };
}
