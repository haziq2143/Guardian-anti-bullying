import { z } from "zod";

const activityFields = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(20).max(1500),
  format: z.enum(["ONLINE", "IN_PERSON", "HYBRID"]),
  location: z.string().trim().max(200).default(""),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
});

const activityStatus = z.enum(["DRAFT", "PUBLISHED", "CANCELLED", "COMPLETED"]);

function validateActivityDates(
  activity: { startsAt: string; endsAt: string; status: string },
  context: z.RefinementCtx
) {
  const startsAt = new Date(activity.startsAt);
  if (new Date(activity.endsAt) <= startsAt) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["endsAt"],
      message: "Activity end must be after its start.",
    });
  }
  if (activity.status === "PUBLISHED" && startsAt <= new Date()) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["startsAt"],
      message: "Published activities must start in the future.",
    });
  }
}

export const createCommunityActivitySchema = activityFields
  .extend({ status: activityStatus.default("DRAFT") })
  .superRefine(validateActivityDates);

export const updateCommunityActivitySchema = activityFields
  .extend({ status: activityStatus })
  .superRefine(validateActivityDates);
