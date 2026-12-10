import { describe, expect, it } from "vitest";
import type { AppContext } from "../../src/context.ts";
import { applyOp, type Json0Op } from "../../src/ot/apply.ts";
import { renameTrip } from "../../src/tools/rename-trip.ts";
import { queenstownTrip } from "../fixtures/queenstown-trip.ts";

function makeContext() {
  const submitted: Json0Op[][] = [];
  const entry = { snapshot: structuredClone(queenstownTrip), version: 1, geos: [] };
  const ctx = {
    pool: {
      get: () => ({
        isSubscribed: true,
        version: 1,
        async submit(ops: Json0Op[]) {
          submitted.push(ops);
        },
      }),
    },
    tripCache: {
      getEntry: async () => entry,
      applyLocalOp: (_key: string, ops: Json0Op[], version: number) => {
        entry.snapshot = applyOp(entry.snapshot, ops);
        entry.version = version;
      },
      invalidate: () => {},
    },
  } as unknown as AppContext;
  return { ctx, entry, submitted };
}

describe("renameTrip", () => {
  it("replaces the title with a single op", async () => {
    const { ctx, entry, submitted } = makeContext();
    const res = await renameTrip(ctx, { trip_key: "k", title: " New name " });
    expect(res.isError).toBeUndefined();
    expect(submitted).toEqual([[{ p: ["title"], od: "Trip to Queenstown", oi: "New name" }]]);
    expect(entry.snapshot.title).toBe("New name");
  });

  it("is a no-op when the title is unchanged, and rejects empty titles", async () => {
    const { ctx, submitted } = makeContext();
    expect((await renameTrip(ctx, { trip_key: "k", title: "Trip to Queenstown" })).content[0]!.text).toContain("no change");
    expect((await renameTrip(ctx, { trip_key: "k", title: "  " })).isError).toBe(true);
    expect(submitted).toHaveLength(0);
  });
});
