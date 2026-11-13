import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { fetchMe } from "../stores/auth";

export default function SchoolProfile() {
  const [school, setSchool] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: "", address: "", contactEmail: "", contactPhone: "", logoUrl: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadSchool();
  }, []);

  const loadSchool = async () => {
    const res = await fetch("/api/v1/schools/me", { credentials: "include" });
    if (res.ok) {
      const data = await res.json();
      setSchool(data.data.school);
      setForm({
        name: data.data.school.name ?? "",
        address: data.data.school.address ?? "",
        contactEmail: data.data.school.contactEmail ?? "",
        contactPhone: data.data.school.contactPhone ?? "",
        logoUrl: data.data.school.logoUrl ?? "",
      });
    }
    setLoading(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/v1/schools/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: form.name || undefined,
          address: form.address || undefined,
          contactEmail: form.contactEmail || undefined,
          contactPhone: form.contactPhone || undefined,
          logoUrl: form.logoUrl || undefined,
        }),
      });
      if (!res.ok) throw new Error("Failed to update school");
      setEditing(false);
      await loadSchool();
    } catch {
      setError("Failed to update school profile");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-4">Loading school profile...</div>;
  if (!school) return <div className="p-4">School not found</div>;

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center gap-2 mb-6">
        <h1 className="text-2xl font-bold">School Profile</h1>
        <button
          onClick={() => setEditing(!editing)}
          className="px-4 py-2 rounded border border-gray-300 hover:bg-gray-50 text-sm"
        >
          {editing ? "Cancel" : "Edit"}
        </button>
      </div>

      <div className="bg-white rounded border p-6">
        {editing ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">School name</label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                className="mt-1 block w-full rounded border p-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Address</label>
              <input name="address" value={form.address} onChange={handleChange} className="mt-1 block w-full rounded border p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Contact email</label>
              <input type="email" name="contactEmail" value={form.contactEmail} onChange={handleChange} className="mt-1 block w-full rounded border p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Contact phone</label>
              <input type="tel" name="contactPhone" value={form.contactPhone} onChange={handleChange} className="mt-1 block w-full rounded border p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Logo URL</label>
              <input type="url" name="logoUrl" value={form.logoUrl} onChange={handleChange} className="mt-1 block w-full rounded border p-2" />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex gap-3">
              <button type="submit" disabled={saving} className="btn-primary px-4 py-2 rounded disabled:opacity-50">
                {saving ? "Saving..." : "Save"}
              </button>
              <button type="button" onClick={() => setEditing(false)} className="px-4 py-2 rounded border border-gray-300 text-sm">
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700">School name</label>
              <p className="text-lg">{school.name}</p>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700">Address</label>
              <p className="text-gray-600">{school.address ?? "—"}</p>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700">Contact email</label>
              <p className="text-gray-600">{school.contactEmail ?? "—"}</p>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700">Contact phone</label>
              <p className="text-gray-600">{school.contactPhone ?? "—"}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
