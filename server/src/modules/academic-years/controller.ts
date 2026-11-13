import { Request, Response } from "express";
import * as academicYearService from "./service";
import { sendSuccess, sendError } from "../../utils/response";
import { asyncHandler } from "../../middleware/error";
import { academicYearSchema, updateAcademicYearSchema } from "./schema";
import { getSchoolId } from "../../middleware/tenant";

export const createAcademicYear = asyncHandler(async (req: Request, res: Response) => {
  const schoolId = getSchoolId(req);
  if (!schoolId) {
    sendError(res, "NO_SCHOOL_CONTEXT", "No school context", 400);
    return;
  }
  const input = academicYearSchema.parse(req.body);
  const academicYear = await academicYearService.createAcademicYear(schoolId, input);
  // Return the academic year directly from service (it already includes needed data)
  sendSuccess(res, { academicYear }, 201);
});

export const getAcademicYears = asyncHandler(async (req: Request, res: Response) => {
  const schoolId = getSchoolId(req);
  if (!schoolId) {
    sendError(res, "NO_SCHOOL_CONTEXT", "No school context", 400);
    return;
  }
  const academicYears = await academicYearService.getAcademicYears(schoolId);
  sendSuccess(res, { academicYears });
});

export const getActiveAcademicYear = asyncHandler(async (req: Request, res: Response) => {
  const schoolId = getSchoolId(req);
  if (!schoolId) {
    sendError(res, "NO_SCHOOL_CONTEXT", "No school context", 400);
    return;
  }
  const academicYear = await academicYearService.getActiveAcademicYear(schoolId);
  sendSuccess(res, { academicYear });
});

export const activateAcademicYear = asyncHandler(async (req: Request, res: Response) => {
  const schoolId = getSchoolId(req);
  if (!schoolId) {
    sendError(res, "NO_SCHOOL_CONTEXT", "No school context", 400);
    return;
  }
  const { academicYearId } = req.params;
  await academicYearService.activateAcademicYear(schoolId, academicYearId);
  sendSuccess(res, { message: "Academic year activated" });
});

export const updateAcademicYear = asyncHandler(async (req: Request, res: Response) => {
  const schoolId = getSchoolId(req);
  if (!schoolId) {
    sendError(res, "NO_SCHOOL_CONTEXT", "No school context", 400);
    return;
  }
  const { academicYearId } = req.params;
  const input = updateAcademicYearSchema.parse(req.body);
  const academicYear = await academicYearService.updateAcademicYear(schoolId, academicYearId, input);
  sendSuccess(res, { academicYear });
});
