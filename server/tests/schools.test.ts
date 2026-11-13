import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { createApp } from "../src/app";
import { prisma } from "./setup";
import request from "supertest";

describe("Schools module (integration)", () => {
  const app = createApp();

  beforeEach(async () => {
    await prisma.$transaction([
      prisma.session.deleteMany(),
      prisma.userSchoolMembership.deleteMany(),
      prisma.user.deleteMany(),
      prisma.school.deleteMany(),
    ]);
  });

  afterEach(async () => {
    await prisma.session.deleteMany();
    await prisma.userSchoolMembership.deleteMany();
    await prisma.user.deleteMany();
    await prisma.school.deleteMany();
  });

  it("gets school profile as admin", async () => {
    const registerRes = await request(app)
      .post("/api/v1/auth/register")
      .send({
        email: "admin1@test.edu",
        password: "Password123!",
        firstName: "Admin",
        lastName: "User",
        schoolName: "School 1",
      });
    expect(registerRes.status).toBe(201);
    // Extract token from cookies - the login/register endpoint sets HttpOnly cookies
    const token = registerRes.headers["set-cookie"].find((c: string) => c.startsWith("session_token="));
    const adminToken = token ? token.split("=")[1].split(";")[0] : null;
    expect(adminToken).toBeTruthy();

    const profileRes = await request(app)
      .get("/api/v1/schools/me")
      .set("Cookie", [`session_token=${adminToken}`]);
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.success).toBe(true);
    expect(profileRes.body.data.school.name).toBe("School 1");
  });

  it("updates school profile", async () => {
    const registerRes = await request(app)
      .post("/api/v1/auth/register")
      .send({
        email: "admin2@test.edu",
        password: "Password123!",
        firstName: "Admin",
        lastName: "User",
        schoolName: "School 2",
      });
    expect(registerRes.status).toBe(201);
    // Extract token from cookies - the login/register endpoint sets HttpOnly cookies
    const token = registerRes.headers["set-cookie"].find((c: string) => c.startsWith("session_token="));
    const adminToken = token ? token.split("=")[1].split(";")[0] : null;
    expect(adminToken).toBeTruthy();

    const updateRes = await request(app)
      .patch("/api/v1/schools/me")
      .set("Cookie", [`session_token=${adminToken}`])
      .send({ address: "123 School Street" });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.success).toBe(true);
    expect(updateRes.body.data.school.address).toBe("123 School Street");
  });

  it("creates a teacher account", async () => {
    const registerRes = await request(app)
      .post("/api/v1/auth/register")
      .send({
        email: "admin3@test.edu",
        password: "Password123!",
        firstName: "Admin",
        lastName: "User",
        schoolName: "School 3",
      });
    expect(registerRes.status).toBe(201);
    // Extract token from cookies - the login/register endpoint sets HttpOnly cookies
    const token = registerRes.headers["set-cookie"].find((c: string) => c.startsWith("session_token="));
    const adminToken = token ? token.split("=")[1].split(";")[0] : null;
    expect(adminToken).toBeTruthy();

    const teacherRes = await request(app)
      .post("/api/v1/schools/users")
      .set("Cookie", [`session_token=${adminToken}`])
      .send({
        email: "teacher1@test.edu",
        password: "Password123!",
        firstName: "Teacher",
        lastName: "One",
      });
    expect(teacherRes.status).toBe(201);
    expect(teacherRes.body.success).toBe(true);
    expect(teacherRes.body.data.user.email).toBe("teacher1@test.edu");
    expect(teacherRes.body.data.role).toBe("TEACHER");
  });

  it("lists school users", async () => {
    const registerRes = await request(app)
      .post("/api/v1/auth/register")
      .send({
        email: "admin4@test.edu",
        password: "Password123!",
        firstName: "Admin",
        lastName: "User",
        schoolName: "School 4",
      });
    expect(registerRes.status).toBe(201);
    // Extract token from cookies - the login/register endpoint sets HttpOnly cookies
    const token = registerRes.headers["set-cookie"].find((c: string) => c.startsWith("session_token="));
    const adminToken = token ? token.split("=")[1].split(";")[0] : null;
    expect(adminToken).toBeTruthy();

    const usersRes = await request(app)
      .get("/api/v1/schools/users")
      .set("Cookie", [`session_token=${adminToken}`]);
    expect(usersRes.status).toBe(200);
    expect(usersRes.body.success).toBe(true);
    expect(usersRes.body.data.users.length).toBeGreaterThan(0);
    const users = usersRes.body.data.users;
    const adminUser = users.find((u: any) => u.email === "admin4@test.edu");
    expect(adminUser).toBeDefined();
    expect(adminUser.role).toBe("SCHOOL_ADMIN");
  });

  it("deactivates a teacher user", async () => {
    const registerRes = await request(app)
      .post("/api/v1/auth/register")
      .send({
        email: "admin5@test.edu",
        password: "Password123!",
        firstName: "Admin",
        lastName: "User",
        schoolName: "School 5",
      });
    expect(registerRes.status).toBe(201);
    // Extract token from cookies - the login/register endpoint sets HttpOnly cookies
    const token = registerRes.headers["set-cookie"].find((c: string) => c.startsWith("session_token="));
    const adminToken = token ? token.split("=")[1].split(";")[0] : null;
    expect(adminToken).toBeTruthy();

    const teacherRes = await request(app)
      .post("/api/v1/schools/users")
      .set("Cookie", [`session_token=${adminToken}`])
      .send({
        email: "todeactivate@test.edu",
        password: "Password123!",
        firstName: "To",
        lastName: "Deactivate",
      });
    expect(teacherRes.status).toBe(201);
    const userId = teacherRes.body.data.user.id;

    const deactivateRes = await request(app)
      .delete(`/api/v1/schools/users/${userId}`)
      .set("Cookie", [`session_token=${adminToken}`]);
    expect(deactivateRes.status).toBe(200);
    expect(deactivateRes.body.success).toBe(true);
    expect(deactivateRes.body.data?.message).toBe("User deactivated");

    const listRes = await request(app)
      .get("/api/v1/schools/users")
      .set("Cookie", [`session_token=${adminToken}`]);
    expect(listRes.status).toBe(200);
    expect(listRes.body.success).toBe(true);
    const users = listRes.body.data?.users || [];
    const deactivatedUser = users.find((u: any) => u.id === userId);
    expect(deactivatedUser).toBeDefined();
    expect(deactivatedUser.isActive).toBe(false);
  });

  it("completes end-to-end admin workflow", async () => {
    const registerRes = await request(app)
      .post("/api/v1/auth/register")
      .send({
        email: "admin6@test.edu",
        password: "Password123!",
        firstName: "Admin",
        lastName: "User",
        schoolName: "School 6",
      });
    expect(registerRes.status).toBe(201);
    // Extract token from cookies - the login/register endpoint sets HttpOnly cookies
    const token = registerRes.headers["set-cookie"].find((c: string) => c.startsWith("session_token="));
    const adminToken = token ? token.split("=")[1].split(";")[0] : null;
    expect(adminToken).toBeTruthy();

    const profileRes = await request(app)
      .get("/api/v1/schools/me")
      .set("Cookie", [`session_token=${adminToken}`]);
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.data.school.name).toBe("School 6");

    const updateRes = await request(app)
      .patch("/api/v1/schools/me")
      .set("Cookie", [`session_token=${adminToken}`])
      .send({ contactEmail: "updated@test.edu" });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.school.contactEmail).toBe("updated@test.edu");

    const createRes = await request(app)
      .post("/api/v1/schools/users")
      .set("Cookie", [`session_token=${adminToken}`])
      .send({
        email: "workflowteacher@test.edu",
        password: "Password123!",
        firstName: "Workflow",
        lastName: "Teacher",
      });
    expect(createRes.status).toBe(201);
    const teacherId = createRes.body.data.user.id;

    const listRes = await request(app)
      .get("/api/v1/schools/users")
      .set("Cookie", [`session_token=${adminToken}`]);
    expect(listRes.status).toBe(200);
    const users = listRes.body.data.users;
    const newTeacher = users.find((u: any) => u.id === teacherId);
    expect(newTeacher).toBeDefined();
    expect(newTeacher.email).toBe("workflowteacher@test.edu");

    const deactivateRes = await request(app)
      .delete(`/api/v1/schools/users/${teacherId}`)
      .set("Cookie", [`session_token=${adminToken}`]);
    expect(deactivateRes.status).toBe(200);
    expect(deactivateRes.body.success).toBe(true);
    expect(deactivateRes.body.data?.message).toBe("User deactivated");

    const finalListRes = await request(app)
      .get("/api/v1/schools/users")
      .set("Cookie", [`session_token=${adminToken}`]);
    expect(finalListRes.status).toBe(200);
    expect(finalListRes.body.success).toBe(true);
    const finalUsers = finalListRes.body.data?.users || [];
    const deactivatedTeacher = finalUsers.find((u: any) => u.id === teacherId);
    expect(deactivatedTeacher).toBeDefined();
    expect(deactivatedTeacher.isActive).toBe(false);

    const finalProfileRes = await request(app)
      .get("/api/v1/schools/me")
      .set("Cookie", [`session_token=${adminToken}`]);
    expect(finalProfileRes.status).toBe(200);
    expect(finalProfileRes.body.data.school.contactEmail).toBe("updated@test.edu");
  });
});