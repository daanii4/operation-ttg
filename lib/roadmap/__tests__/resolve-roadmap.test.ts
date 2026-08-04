import {
  getNextRoadmapFocus,
  getProductRoadmapSnapshot,
} from "../resolve-roadmap";

describe("product roadmap", () => {
  it("resolves v0.1 as LIVE with F5 live", () => {
    const snapshot = getProductRoadmapSnapshot();
    const v01 = snapshot.phases.find((p) => p.id === "v0.1");
    expect(v01?.status).toBe("LIVE");
    const f5 = v01?.items.find((i) => i.id === "f5-10-7");
    expect(f5?.status).toBe("live");
  });

  it("marks band chart live when mounted on OverviewScreen", () => {
    const snapshot = getProductRoadmapSnapshot();
    const v01 = snapshot.phases.find((p) => p.id === "v0.1");
    const chart = v01?.items.find((i) => i.id === "cohort-band-chart");
    expect(chart?.status).toBe("live");
  });

  it("marks D2 classification live once F5 consumption is wired", () => {
    const snapshot = getProductRoadmapSnapshot();
    const v01 = snapshot.phases.find((p) => p.id === "v0.1");
    expect(v01?.items.find((i) => i.id === "d2-classification")?.status).toBe("live");
    expect(v01?.items.find((i) => i.id === "d2-first-catalog-import")?.status).toBe(
      "planned"
    );
  });

  it("resolves v0.2 as IN_BUILD with Supabase auth live and DB reads planned", () => {
    const snapshot = getProductRoadmapSnapshot();
    const v02 = snapshot.phases.find((p) => p.id === "v0.2");
    expect(v02?.status).toBe("IN_BUILD");
    expect(v02?.items.find((i) => i.id === "f1-f7-calcs")?.status).toBe("live");
    expect(v02?.items.find((i) => i.id === "auth-supabase")?.status).toBe("live");
    expect(v02?.items.find((i) => i.id === "db-cohort-reads")?.status).toBe("planned");
  });

  it("returns next focus as first live catalog import testing gate", () => {
    const next = getNextRoadmapFocus();
    expect(next).not.toBeNull();
    expect(next!.capabilityId).toBe("d2-first-catalog-import");
    expect(next!.status).toBe("planned");
    expect(next!.promptForUser.toLowerCase()).toContain("begin testing");
    expect(next!.blockers.some((b) => /BEGIN TESTING/i.test(b))).toBe(true);
  });

  it("keeps the committed build snapshot non-zero so production cannot show 0/N live", () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const generated = require("../generated-snapshot.json");
    const v01 = generated.phases.find((p: { id: string }) => p.id === "v0.1");
    expect(v01.liveCount).toBeGreaterThan(0);
    expect(v01.status).toBe("LIVE");
  });
});
