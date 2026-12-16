import { describe, expect, it } from "vitest";
import { incrementProductCount } from "../src/domain/analytics";

describe("Device-local event counters", () => {
  it("counts only the allowed event and cohort without retaining user fields or identifiers", () => {
    const stored = '{"sample":{"csv_imported":1,"email":"ignore@example.test"},"account":"unused","unclassified":{"report_generated":2}}';
    expect(incrementProductCount(stored, "report_published", "sample")).toEqual({
      sample: { csv_imported: 1, report_published: 1 }, unclassified: { report_generated: 2 },
    });
    expect(incrementProductCount(stored, { email: "private" }, "sample")).toBeNull();
    expect(incrementProductCount(stored, "analysis_started", "private-id")).toBeNull();
  });

  it("recovers from malformed history and clamps counters", () => {
    expect(incrementProductCount("invalid", "analysis_started", "unclassified")).toEqual({ unclassified: { analysis_started: 1 } });
    expect(incrementProductCount('{"sample":{"csv_imported":100000}}', "csv_imported", "sample")).toEqual({ sample: { csv_imported: 100000 } });
  });
});
