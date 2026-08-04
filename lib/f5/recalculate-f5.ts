import { calcNcaa107Status, type F5SchoolCalendar } from "@/lib/calculations/f5";
import { loadSchoolCatalog } from "@/lib/calculations/load-school-catalog";
import {
  mapCourseRecordToF5,
  resolveF5Input,
} from "@/lib/calculations/resolve-f5-input";
import { prismaTtg } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

function mapCalendarFromHighSchool(highSchool: {
  seniorFallTermStart: Date | null;
  summerTermEnd: Date | null;
  maxCoresPerTerm: number;
  maxEmsPerTerm: number;
  calendarSourceUrl: string | null;
} | null): F5SchoolCalendar | null {
  if (!highSchool?.seniorFallTermStart) {
    return null;
  }

  return {
    seniorFallTermStart: highSchool.seniorFallTermStart,
    summerTermEndDate: highSchool.summerTermEnd ?? undefined,
    maxCoresPerTerm: highSchool.maxCoresPerTerm,
    maxEmsPerTerm: highSchool.maxEmsPerTerm,
    calendarSourceUrl: highSchool.calendarSourceUrl,
  };
}

export async function recalculateF5(studentId: string): Promise<void> {
  const student = await prismaTtg.studentAthlete.findUnique({
    where: { id: studentId },
    include: {
      courses: true,
      highSchool: {
        select: {
          seniorFallTermStart: true,
          summerTermEnd: true,
          maxCoresPerTerm: true,
          maxEmsPerTerm: true,
          calendarSourceUrl: true,
        },
      },
    },
  });

  if (!student) {
    return;
  }

  const catalog = await loadSchoolCatalog(student.highSchoolId);
  const resolved = resolveF5Input(student.courses, catalog, mapCourseRecordToF5);

  const result = calcNcaa107Status(
    {
      id: student.id,
      targetDivision: student.targetDivision,
      enrollmentDateGrade9: student.enrollmentDateGrade9,
      highSchoolId: student.highSchoolId,
      highSchoolName: student.highSchoolName,
      grade: student.grade,
    },
    resolved.courses,
    mapCalendarFromHighSchool(student.highSchool),
    new Date()
  );

  const persisted = resolved.catalogMissing
    ? { ...result, provisionalFlag: true, evidenceTier: "Provisional" as const }
    : result;

  await prismaTtg.f5Result.create({
    data: {
      studentId: student.id,
      computedAt: persisted.computedAt,
      applicable: persisted.applicable,
      notApplicableReason: persisted.notApplicableReason ?? null,
      lockInDate: persisted.lockInDate,
      lockInDateBasis: persisted.lockInDateBasis,
      provisionalFlag: persisted.provisionalFlag,
      daysToLock: persisted.daysToLock,
      pastLock: persisted.pastLock,
      completedTotal: persisted.completedTotal,
      completedEngMathSci: persisted.completedEngMathSci,
      missingTotal: persisted.missingTotal,
      missingEngMathSci: persisted.missingEngMathSci,
      riskBand: persisted.riskBand,
      evidenceTier: persisted.evidenceTier,
      agFailureDualFlags: persisted.agFailureDualFlags as unknown as Prisma.InputJsonValue,
      unclassifiedCourseIds: persisted.unclassifiedCourses.map((course) => course.id),
      recommendedCoursesNextTerm:
        persisted.recommendedCoursesNextTerm as unknown as Prisma.InputJsonValue,
      classificationSource: resolved.source,
      unmatchedCourseCount: resolved.unmatchedCourseNames.length,
    },
  });
}
