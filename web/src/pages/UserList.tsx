import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { fetchMe } from "../stores/auth";

export default function UserList() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ email: "", password: "", firstName: "", lastName: "" });
  const [error, setError] = useState("");
  const [deactivating, setDeactivating] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    const res = await fetch("/api/v1/schools/users", { credentials: "include" });
    if (res.ok) {
      const data = await res.json();
      setUsers(data.data.users ?? []);
    }
    setLoading(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/v1/schools/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(form),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setError(err.error?.message || "Failed to create teacher");
      return;
    }
    setForm({ email: "", password: "", firstName: "", lastName: "" });
    setCreating(false);
    await loadUsers();
  };

  const handleDeactivate = async (userId: string) => {
    setDeactivating(userId);
    const res = await fetch(`/api/v1/schools/users/${userId}`, {
      method: "DELETE",
      credentials: "include",
    });
    setDeactivating(null);
    if (res.ok) {
      await loadUsers();
    } else {
      setError("Failed to deactivate user");
    }
  };

  if (loading) return <div className="p-4">Loading users...</div>;

  return (
    <div className="p-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">School Users</h1>
        <button
          onClick={() => setCreating(!creating)}
          className="px-4 py-2 rounded border border-gray-300 hover:bg-gray-50 text-sm"
        >
          {creating ? "Cancel" : "Add Teacher"}
        </button>
      </div>

      {creating && (
        <div className="bg-white rounded border p-6 mb-6">
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              <input type="email" name="email" value={form.email} onChange={handleChange} required className="mt-1 block w-full rounded border p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">First name</label>
              <input name="firstName" value={form.firstName} onChange={handleChange} required className="mt-1 block w-full rounded border p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Last name</label>
              <input name="lastName" value={form.lastName} onChange={handleChange} required className="mt-1 block w-full rounded border p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Password</label>
              <input type="password" name="password" value={form.password} onChange={handleChange} required minLength={8} className="mt-1 block w-full rounded border p-2" />
            </div>
            {error && <p className="col-span-full text-sm text-red-600">{error}</p>}
            <div className="col-span-full flex gap-3">
              <button type="submit" className="btn-primary px-4 py-2 rounded">Create Teacher</button>
              <button type="button" onClick={() => setCreating(false)} className="px-4 py-2 rounded border border-gray-300 text-sm">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded border overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-50 border-b">
              <th className="p-3 text-sm font-medium text-gray-700">Name</th>
              <th className="p-3 text-sm font-medium text-gray-700">Email</th>
              <th className="p-3 text-sm font-medium text-gray-700">Role</th>
              <th className="p-3 text-sm font-medium text-gray-700">Status</th>
              <th className="p-3 text-sm font-medium text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id || u.membershipId} className="border-b hover:bg-gray-50">
                <td className="p-3">{u.firstName} {u.lastName}</td>
                <td className="p-3 text-gray-600">{u.email}</td>
                <td className="p-3">
                  <span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-700">
                    {u.role}
                  </span>
                </td>
                <td className="p-3">{u.isActive ? (
                  <span className="text-green-600">Active</span>
                ) : (
                  <span className="text-red-600">Inactive</span>
                )}</td>
                <td className="p-3">
                  {u.isActive && u.role === "TEACHER" ? (
                    <button
                      disabled={deactivating === u.id}
                      onClick={() => handleDeactivate(u.id)}
                      className="px-3 py-1 rounded border border-red-200 text-red-600 text-xs hover:bg-red-50 disabled:opacity-50"
                    >
                      {deactivating === u.id ? "Deactivating..." : "Deactivate"}
                    </button>
                  ) : (
                    <span className="text-xs text-gray-400">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
