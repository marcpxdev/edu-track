import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { tenantIsolation } from "../../middleware/tenant";
import { requireRole } from "../../middleware/rbac";
import { validate } from "../../middleware/validation";
import { academicYearSchema, updateAcademicYearSchema } from "./schema";
import * as controller from "./controller";

const router = Router();

// All academic year routes require authentication + tenant isolation
router.use(authenticate);
router.use(tenantIsolation);

router.post(
  "/",
  requireRole("SCHOOL_ADMIN", "PLATFORM_ADMIN"),
  validate(academicYearSchema, "body"),
  controller.createAcademicYear
);
router.get("/", controller.getAcademicYears);
router.get("/active", controller.getActiveAcademicYear);
router.patch(
  "/:academicYearId",
  requireRole("SCHOOL_ADMIN", "PLATFORM_ADMIN"),
  validate(updateAcademicYearSchema, "body"),
  controller.updateAcademicYear
);
router.patch(
  "/:academicYearId/activate",
  requireRole("SCHOOL_ADMIN", "PLATFORM_ADMIN"),
  controller.activateAcademicYear
);

export default router;
