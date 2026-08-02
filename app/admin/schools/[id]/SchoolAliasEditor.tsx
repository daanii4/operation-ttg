"use client";

import { useCallback, useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

type AliasRow = { raw: string; canonical: string };

type AliasPayload = {
  aliases: Record<string, string>;
  catalogTargets: Array<{ normalized: string; display: string }>;
  unmatchedCandidates: string[];
};

export default function SchoolAliasEditor({ schoolId }: { schoolId: string }) {
  const [rows, setRows] = useState<AliasRow[]>([]);
  const [catalogTargets, setCatalogTargets] = useState<
    Array<{ normalized: string; display: string }>
  >([]);
  const [unmatchedCandidates, setUnmatchedCandidates] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seedRaw, setSeedRaw] = useState("");
  const [seedCanonical, setSeedCanonical] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/schools/${schoolId}/aliases`);
      const data = (await res.json()) as AliasPayload & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Failed to load aliases");
      setRows(
        Object.entries(data.aliases).map(([raw, canonical]) => ({ raw, canonical }))
      );
      setCatalogTargets(data.catalogTargets);
      setUnmatchedCandidates(data.unmatchedCandidates);
      if (data.catalogTargets[0]) {
        setSeedCanonical(data.catalogTargets[0].normalized);
      }
      if (data.unmatchedCandidates[0]) {
        setSeedRaw(data.unmatchedCandidates[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load aliases");
    } finally {
      setLoading(false);
    }
  }, [schoolId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(nextRows: AliasRow[]) {
    setSaving(true);
    setError(null);
    try {
      const aliases: Record<string, string> = {};
      for (const row of nextRows) {
        if (!row.raw.trim() || !row.canonical.trim()) continue;
        aliases[row.raw.trim()] = row.canonical.trim();
      }
      const res = await fetch(`/api/admin/schools/${schoolId}/aliases`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aliases }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Save failed");
      }
      setRows(
        Object.entries(data.aliases as Record<string, string>).map(
          ([raw, canonical]) => ({ raw, canonical })
        )
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  function addRow() {
    setRows((prev) => [...prev, { raw: "", canonical: "" }]);
  }

  function addFromUnmatched() {
    if (!seedRaw || !seedCanonical) return;
    setRows((prev) => {
      if (prev.some((r) => r.raw === seedRaw)) return prev;
      return [...prev, { raw: seedRaw, canonical: seedCanonical }];
    });
  }

  return (
    <Card variant="inner" padding="md">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-sans text-[13px] font-medium">Course name aliases</h3>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={() => void load()}>
            Reload
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={addRow}>
            Add row
          </Button>
          <Button
            type="button"
            size="sm"
            loading={saving}
            onClick={() => void save(rows)}
          >
            Save aliases
          </Button>
        </div>
      </div>

      <p className="mb-3 font-sans text-[12px] text-text-secondary">
        Keys and values must already be normalized (lowercase, trimmed, no periods). Editing
        aliases changes eligibility output on the next recalculation.
      </p>

      {unmatchedCandidates.length > 0 ? (
        <div className="mb-4 rounded border border-border bg-surface-card p-3">
          <p className="mb-2 font-sans text-[12px] font-medium">Seed from unmatched</p>
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1 font-sans text-[11px] text-text-secondary">
              Unmatched transcript name
              <select
                className="rounded border border-border px-2 py-1 font-mono text-[12px]"
                value={seedRaw}
                onChange={(e) => setSeedRaw(e.target.value)}
              >
                {unmatchedCandidates.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 font-sans text-[11px] text-text-secondary">
              Catalog target
              <select
                className="min-w-[220px] rounded border border-border px-2 py-1 font-mono text-[12px]"
                value={seedCanonical}
                onChange={(e) => setSeedCanonical(e.target.value)}
              >
                {catalogTargets.map((t) => (
                  <option key={t.normalized} value={t.normalized}>
                    {t.display} ({t.normalized})
                  </option>
                ))}
              </select>
            </label>
            <Button type="button" size="sm" variant="ghost" onClick={addFromUnmatched}>
              Add candidate
            </Button>
          </div>
        </div>
      ) : null}

      {loading ? (
        <p className="font-mono text-[12px] text-text-secondary">Loading aliases…</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full font-mono text-[11px]">
            <thead>
              <tr className="text-left text-text-secondary">
                <th className="pb-2 pr-4">Raw normalized</th>
                <th className="pb-2 pr-4">Canonical normalized</th>
                <th className="pb-2"> </th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-3 text-text-secondary">
                    No aliases yet.
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => (
                  <tr key={`${row.raw}-${idx}`} className="border-t border-border">
                    <td className="py-2 pr-4">
                      <input
                        className="w-full rounded border border-border px-2 py-1"
                        value={row.raw}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, raw: e.target.value } : r
                            )
                          )
                        }
                      />
                    </td>
                    <td className="py-2 pr-4">
                      <input
                        className="w-full rounded border border-border px-2 py-1"
                        value={row.canonical}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, canonical: e.target.value } : r
                            )
                          )
                        }
                        list={`catalog-targets-${schoolId}`}
                      />
                    </td>
                    <td className="py-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setRows((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <datalist id={`catalog-targets-${schoolId}`}>
            {catalogTargets.map((t) => (
              <option key={t.normalized} value={t.normalized}>
                {t.display}
              </option>
            ))}
          </datalist>
        </div>
      )}

      {error ? (
        <p className="mt-3 font-sans text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </Card>
  );
}
