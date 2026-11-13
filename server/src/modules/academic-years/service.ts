import { prisma } from "../../config/prisma";
import { logger } from "../../config/logger";

/**
 * Create a new academic year for a school.
 * If isActive is true, all other academic years for the school are deactivated first.
 */
export async function createAcademicYear(
  schoolId: string,
  input: { name: string; startDate: string; endDate: string; isActive?: boolean }
) {
  if (input.isActive) {
    await prisma.academicYear.updateMany({
      where: { schoolId, isActive: true },
      data: { isActive: false },
    });
  }

  const academicYear = await prisma.academicYear.create({
    data: {
      schoolId,
      name: input.name,
      startDate: new Date(input.startDate),
      endDate: new Date(input.endDate),
      isActive: input.isActive ?? false,
    },
  });

  logger.info({ schoolId, academicYearId: academicYear.id }, "Academic year created");
  return academicYear;
}

/**
 * List all academic years for a school, newest first.
 */
export async function getAcademicYears(schoolId: string) {
  return prisma.academicYear.findMany({
    where: { schoolId },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Get the currently active academic year for a school, if any.
 */
export async function getActiveAcademicYear(schoolId: string) {
  return prisma.academicYear.findFirst({
    where: { schoolId, isActive: true },
    include: {
      school: true,
    },
  });
}

/**
 * Activate an academic year for a school. Deactivates all others.
 * Verifies the academic year belongs to the requesting school (tenant scoping).
 */
export async function activateAcademicYear(schoolId: string, academicYearId: string) {
  const existing = await prisma.academicYear.findFirst({
    where: { id: academicYearId, schoolId },
  });
  if (!existing) {
    const err: any = new Error("ACADEMIC_YEAR_NOT_FOUND");
    err.statusCode = 404;
    throw err;
  }

  await prisma.$transaction([
    prisma.academicYear.updateMany({
      where: { schoolId, isActive: true },
      data: { isActive: false },
    }),
    prisma.academicYear.update({
      where: { id: academicYearId },
      data: { isActive: true },
    }),
  ]);

  logger.info({ schoolId, academicYearId }, "Academic year activated");
  return { success: true };
}

/**
 * Update an academic year's fields. If isActive is set to true, activates it
 * (deactivating all others). Tenant-scoped to the given school.
 */
export async function updateAcademicYear(
  schoolId: string,
  academicYearId: string,
  input: { name?: string; startDate?: string; endDate?: string; isActive?: boolean }
) {
  const existing = await prisma.academicYear.findFirst({
    where: { id: academicYearId, schoolId },
  });
  if (!existing) {
    const err: any = new Error("ACADEMIC_YEAR_NOT_FOUND");
    err.statusCode = 404;
    throw err;
  }

  if (input.isActive === true) {
    await prisma.$transaction([
      prisma.academicYear.updateMany({
        where: { schoolId, isActive: true },
        data: { isActive: false },
      }),
      prisma.academicYear.update({
        where: { id: academicYearId },
        data: { isActive: true },
      }),
    ]);
  } else {
    const updateData: any = {};
    if (input.name !== undefined) updateData.name = input.name;
    if (input.startDate !== undefined) updateData.startDate = new Date(input.startDate);
    if (input.endDate !== undefined) updateData.endDate = new Date(input.endDate);
    if (input.isActive !== undefined) updateData.isActive = input.isActive;

    await prisma.academicYear.update({
      where: { id: academicYearId },
      data: updateData,
    });
  }

  return prisma.academicYear.findUnique({ where: { id: academicYearId } });
}
