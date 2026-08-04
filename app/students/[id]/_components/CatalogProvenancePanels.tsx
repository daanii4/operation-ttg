"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import Card from "@/components/ui/Card";
import type { ProfileEligibilityPayload } from "../profile-types";

export function CatalogProvenancePanels({
  schoolName,
  highSchoolId,
  eligibility,
  isAdmin,
}: {
  schoolName: string;
  highSchoolId: string;
  eligibility: ProfileEligibilityPayload | null;
  isAdmin: boolean;
}) {
  if (!eligibility) return null;

  const source = eligibility.classificationSource;
  const unmatched = eligibility.unmatchedCourseNames ?? [];

  return (
    <div className="flex flex-col gap-3">
      {source === "stamps" ? (
        <Card variant="alert-yellow" padding="sm" className="rounded">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-band-yellow" />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-sans text-[12px] font-bold uppercase tracking-[0.06em] text-band-yellow">
                  Provisional
                </span>
                <span className="text-band-yellow">·</span>
                <span className="font-sans text-[12px] text-band-yellow">
                  No approved course list on file
                </span>
              </div>
              <p className="font-sans text-[12px] leading-relaxed text-band-yellow">
                No approved course list on file for {schoolName}. Eligibility figures are
                provisional and based on entered course categories rather than the school&apos;s
                NCAA-approved list. Import the list from the NCAA Eligibility Center portal to
                finalise.
                {isAdmin ? (
                  <>
                    {" "}
                    <Link
                      href={`/admin/schools/${highSchoolId}`}
                      className="underline underline-offset-2"
                    >
                      Open school catalog admin
                    </Link>
                    .
                  </>
                ) : null}
              </p>
            </div>
          </div>
        </Card>
      ) : null}

      {source === "catalog" && unmatched.length > 0 ? (
        <Card variant="inner" padding="sm" className="rounded border border-border">
          <h3 className="font-sans text-[13px] font-medium text-text-primary">
            Unmatched transcript courses
          </h3>
          <p className="mt-1 font-sans text-[12px] text-text-secondary">
            These courses have no entry on the school&apos;s approved list. That is often the
            correct finding — add an alias if the transcript name differs, or confirm the course
            is not NCAA-approved.
          </p>
          <ul className="mt-2 list-disc space-y-0.5 pl-5 font-mono text-[12px] text-text-primary">
            {unmatched.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
          {isAdmin ? (
            <p className="mt-2 font-sans text-[12px]">
              <Link
                href={`/admin/schools/${highSchoolId}`}
                className="text-olive-600 underline underline-offset-2"
              >
                Author aliases for this school
              </Link>
            </p>
          ) : null}
        </Card>
      ) : null}
    </div>
  );
}
