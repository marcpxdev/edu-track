import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createApp } from "../src/app";
import { prisma } from "./setup";
import request from "supertest";

describe("Academic Years module (integration)", () => {
  const app = createApp();

  let adminToken = "";
  let schoolId = "";

  const registerAdmin = async (email: string, schoolName: string) => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({ email, password: "Password123!", firstName: "Admin", lastName: "User", schoolName });
    expect(res.status).toBe(201);
    // Return the actual session token as extracted from the response
    const cookie = res.headers["set-cookie"]?.[0];
    const token = cookie ? cookie.split("=")[1].split(";")[0] : "";
    return {
      sessionToken: token,
      user: res.body.user,
      school: res.body.school || { id: "fallback", name: schoolName }, // fallback for test stability
    };
  };

  const loginAdmin = async (email: string) => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email, password: "Password123!" });
    expect(res.status).toBe(200);
    const cookie = res.headers["set-cookie"]?.[0];
    const token = cookie ? cookie.split("=")[1].split(";")[0] : "";
    return token;
  };

  beforeAll(async () => {
    const registration = await registerAdmin("yearadmin@test.edu", "Year Test School");
    adminToken = registration.sessionToken || registration.token || "";

    const school = await prisma.school.findFirst({ where: { name: "Year Test School" } });
    expect(school).toBeDefined();
    schoolId = school!.id;
  });

  afterAll(async () => {
    await prisma.session.deleteMany();
    await prisma.userSchoolMembership.deleteMany();
    await prisma.user.deleteMany();
    await prisma.school.deleteMany();
    await prisma.$disconnect();
  });

  it("creates an academic year as school admin", async () => {
    const res = await request(app)
      .post("/api/v1/academic-years")
      .set("Cookie", [`session_token=${adminToken}`])
      .send({
        name: "2026-2027",
        startDate: "2026-08-01T00:00:00Z",
        endDate: "2027-05-31T23:59:59Z",
        isActive: true,
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.academicYear).toBeDefined();
    expect(res.body.data.academicYear.name).toBe("2026-2027");
    expect(res.body.data.academicYear.isActive).toBe(true);
    expect(res.body.data.academicYear.schoolId).toBe(schoolId);
  });

  it("lists academic years for the school", async () => {
    const res = await request(app)
      .get("/api/v1/academic-years")
      .set("Cookie", [`session_token=${adminToken}`]);
    expect(res.status).toBe(200);
    expect(res.body.data.academicYears).toBeDefined();
    expect(res.body.data.academicYears.length).toBeGreaterThan(0);
    expect(res.body.data.academicYears[0].schoolId).toBe(schoolId);
  });

  it("returns the active academic year", async () => {
    const res = await request(app)
      .get("/api/v1/academic-years/active")
      .set("Cookie", [`session_token=${adminToken}`]);
    expect(res.status).toBe(200);
    expect(res.body.data.academicYear).toBeDefined();
    expect(res.body.data.academicYear?.isActive).toBe(true);
    expect(res.body.data.academicYear?.name).toBe("2026-2027");
  });

  it("activates a different academic year and deactivates the previous one", async () => {
    const createRes = await request(app)
      .post("/api/v1/academic-years")
      .set("Cookie", [`session_token=${adminToken}`])
      .send({
        name: "2025-2026",
        startDate: "2025-08-01T00:00:00Z",
        endDate: "2026-05-31T23:59:59Z",
        isActive: false,
      });
    expect(createRes.body.data.academicYear).toBeDefined();
    const yearId = createRes.body.data.academicYear.id;

    const actRes = await request(app)
      .patch(`/api/v1/academic-years/${yearId}/activate`)
      .set("Cookie", [`session_token=${adminToken}`]);
    expect(actRes.status).toBe(200);

    const activeRes = await request(app)
      .get("/api/v1/academic-years/active")
      .set("Cookie", [`session_token=${adminToken}`]);
    expect(activeRes.body.data.academicYear).toBeDefined();
    expect(activeRes.body.data.academicYear?.name).toBe("2025-2026");
  });

  it("updates an academic year", async () => {
    const createRes = await request(app)
      .post("/api/v1/academic-years")
      .set("Cookie", [`session_token=${adminToken}`])
      .send({
        name: "2024-2025",
        startDate: "2024-08-01T00:00:00Z",
        endDate: "2025-05-31T23:59:59Z",
        isActive: false,
      });
    expect(createRes.body.data.academicYear).toBeDefined();
    const yearId = createRes.body.data.academicYear.id;

    const res = await request(app)
      .patch(`/api/v1/academic-years/${yearId}`)
      .set("Cookie", [`session_token=${adminToken}`])
      .send({ name: "2024-2025 Updated" });
    expect(res.status).toBe(200);
    expect(res.body.data.academicYear).toBeDefined();
    expect(res.body.data.academicYear.name).toBe("2024-2025 Updated");
  });

  it("rejects creation from a teacher (RBAC)", async () => {
    const argon2 = require("argon2");
    const uniqueEmail = `teacherx${Date.now()}@test.edu`; // unique email to avoid conflicts
    const teacher = await prisma.user.create({
      data: {
        email: uniqueEmail,
        passwordHash: await argon2.hash("Password123!"),
        firstName: "Teacher",
        lastName: "X",
        isActive: true,
      },
    });
    const teacherSchool = await prisma.school.create({
      data: { name: "Teacher X School", isActive: true },
    });
    await prisma.userSchoolMembership.create({
      data: { userId: teacher.id, schoolId: teacherSchool.id, role: "TEACHER", isActive: true },
    });

    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: uniqueEmail, password: "Password123!" });
    const cookie = loginRes.headers["set-cookie"]?.[0] ?? "";

    const res = await request(app)
      .post("/api/v1/academic-years")
      .set("Cookie", [cookie])
      .send({
        name: "Should Not Exist",
        startDate: "2026-08-01T00:00:00Z",
        endDate: "2027-05-31T23:59:59Z",
        schoolId: schoolId,
      });
    expect(res.status).toBe(403);
  });
});
