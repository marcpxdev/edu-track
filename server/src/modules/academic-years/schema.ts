import { z } from "zod";

export const academicYearSchema = z.object({
  name: z.string().min(1, "Academic year name is required"),
  startDate: z.string().datetime("Invalid start date"),
  endDate: z.string().datetime("Invalid end date"),
  isActive: z.boolean().optional().default(false),
});

export const updateAcademicYearSchema = academicYearSchema.partial();

export type AcademicYearInput = z.infer<typeof academicYearSchema>;
export type UpdateAcademicYearInput = z.infer<typeof updateAcademicYearSchema>;
