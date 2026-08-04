/**
 * Writes a build-time roadmap snapshot so /about/roadmap status does not depend on
 * filesystem probes inside the Vercel serverless bundle (those probe targets are not
 * imported, so NFT tracing omits them and every capability falsely shows as planned).
 */
import fs from "node:fs";
import path from "node:path";
import { computeProductRoadmapSnapshotFromProbes } from "../lib/roadmap/resolve-roadmap";

const outDir = path.join(process.cwd(), "lib/roadmap");
const outFile = path.join(outDir, "generated-snapshot.json");

const snapshot = computeProductRoadmapSnapshotFromProbes();
fs.writeFileSync(outFile, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");

const live = snapshot.phases.reduce((n, p) => n + p.liveCount, 0);
const planned = snapshot.phases.reduce((n, p) => n + p.plannedCount, 0);
console.log(
  `[roadmap] wrote ${path.relative(process.cwd(), outFile)} — ${live} live / ${planned} planned across phases`
);
