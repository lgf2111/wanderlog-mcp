import { z } from "zod";
import type { AppContext } from "../context.js";
import { WanderlogError, WanderlogValidationError } from "../errors.js";
import { submitOp } from "./shared.js";

export const renameTripInputSchema = {
  trip_key: z.string().min(1).describe("The trip to rename."),
  title: z.string().describe("New title for the trip."),
};

export const renameTripDescription = `
Renames a Wanderlog trip (its title shown in the trip list and at the top of the plan).
`.trim();

type Args = { trip_key: string; title: string };

export async function renameTrip(
  ctx: AppContext,
  args: Args,
): Promise<{ content: Array<{ type: "text"; text: string }>; isError?: boolean }> {
  try {
    const title = args.title.trim();
    if (!title) throw new WanderlogValidationError("Title can't be empty.");
    const oldTitle = await submitOp(ctx, args.trip_key, async (entry, submit) => {
      const old = entry.snapshot.title;
      if (old !== title) await submit([{ p: ["title"], od: old, oi: title }]);
      return old;
    });
    const text =
      oldTitle === title
        ? `Trip is already titled "${title}" — no change made.`
        : `Renamed trip: "${oldTitle}" → "${title}"`;
    return { content: [{ type: "text", text }] };
  } catch (err) {
    const msg =
      err instanceof WanderlogError
        ? err.toUserMessage()
        : `Unexpected error: ${(err as Error).message}`;
    return { content: [{ type: "text", text: msg }], isError: true };
  }
}
