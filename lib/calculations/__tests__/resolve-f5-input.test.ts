import { resolveF5Input, mapCourseRecordToF5 } from "@/lib/calculations/resolve-f5-input";
import type { ClassificationRow } from "@/lib/calculations/classify-courses";

const transcript = [
  {
    id: "1",
    courseName: "English II",
    gradeLetterNormalized: "B",
    termEndDate: new Date("2025-06-01"),
    ncaaD1Category: "eng",
    ncaaApproved: true,
    agCategory: "b",
    classificationUpdatedAt: new Date("2025-01-01"),
  },
  {
    id: "2",
    courseName: "Pottery",
    gradeLetterNormalized: "A",
    termEndDate: new Date("2025-06-01"),
    ncaaD1Category: "addl_any",
    ncaaApproved: true,
    agCategory: "f",
    classificationUpdatedAt: new Date("2025-01-01"),
  },
];

const classifications: ClassificationRow[] = [
  {
    courseNameNormalized: "english 2",
    ncaaD1Category: "eng",
    ncaaApproved: true,
    agCategory: "b",
    lastVerifiedDate: new Date("2026-01-01"),
    academicYear: "2025-26",
  },
];

describe("resolveF5Input", () => {
  it("falls back to stamps when catalog is empty and marks catalogMissing", () => {
    const resolved = resolveF5Input(
      transcript,
      { highSchoolId: "hs1", classifications: [], aliasMap: null },
      mapCourseRecordToF5
    );
    expect(resolved.source).toBe("stamps");
    expect(resolved.catalogMissing).toBe(true);
    expect(resolved.unmatchedCourseNames).toEqual([]);
    expect(resolved.courses[0].ncaaD1Category).toBe("eng");
    expect(resolved.courses[1].ncaaD1Category).toBe("addl_any");
  });

  it("uses catalog only and does not per-course fallback to stamps", () => {
    const resolved = resolveF5Input(
      transcript,
      {
        highSchoolId: "hs1",
        classifications,
        aliasMap: { "english ii": "english 2" },
      },
      mapCourseRecordToF5
    );
    expect(resolved.source).toBe("catalog");
    expect(resolved.catalogMissing).toBe(false);
    expect(resolved.courses[0].ncaaD1Category).toBe("eng");
    // Pottery has a stamp but no catalog row — must stay unclassified
    expect(resolved.courses[1].ncaaD1Category).toBeNull();
    expect(resolved.courses[1].ncaaApproved).toBe(false);
    expect(resolved.unmatchedCourseNames).toEqual(["Pottery"]);
    expect(resolved.academicYear).toBe("2025-26");
  });
});
