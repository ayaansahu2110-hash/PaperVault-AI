import { z } from "zod";
const schema = z.object({
  full_name: z
    .string()
    .trim()
    .max(48)
    .transform((value) => value || "Student"),
  class_level: z.literal([8, 9, 10, 11, 12]),
  board: z.enum(["CBSE", "ICSE", "State Board"]),
});
export type Guest = z.infer<typeof schema>;
export const student: Guest = {
  full_name: "Student",
  class_level: 10,
  board: "CBSE",
};
export function guestProfile(input: unknown, demo = false): Guest {
  if (demo) return { ...student, full_name: "Demo Student" };
  return schema.safeParse(input).data ?? student;
}
