"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2 } from "lucide-react";
import { slugify } from "@/lib/utils";

const UID = "api::author.author";

interface Author {
  documentId: string;
  name?: string;
  slug?: string;
  email?: string;
  bio?: string;
  initials?: string;
}

export default function AuthorForm({ author }: { author?: Author }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState(author?.name ?? "");
  const [slug, setSlug] = useState(author?.slug ?? "");
  const [email, setEmail] = useState(author?.email ?? "");
  const [bio, setBio] = useState(author?.bio ?? "");
  const [initials, setInitials] = useState(author?.initials ?? "");

  const isEdit = !!author?.documentId;
  const input = "w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-gray-400 bg-white transition-colors";
  const label = "block text-sm font-medium text-[#1d2327] mb-1.5";

  async function save() {
    if (!name) { setError("Le nom est obligatoire"); return; }
    setError(""); setSaving(true);
    try {
      const res = await fetch(
        isEdit ? `/api/strapi/collection-types/${UID}/${author!.documentId}` : `/api/strapi/collection-types/${UID}`,
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, slug: slug || slugify(name), email: email || undefined, bio: bio || undefined, initials: initials || undefined }),
        }
      );
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Erreur");
      start(() => router.push("/admin/auteurs"));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally { setSaving(false); }
  }

  return (
    <div className="max-w-2xl space-y-6">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>}
      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className={label}>Nom complet <span className="text-red-500">*</span></label>
            <input value={name} onChange={(e) => setName(e.target.value)} onBlur={() => !slug && setSlug(slugify(name))} className={input} />
          </div>
          <div>
            <label className={label}>Initiales</label>
            <input value={initials} onChange={(e) => setInitials(e.target.value)} placeholder="JD" maxLength={5} className={input} />
          </div>
          <div>
            <label className={label}>Slug</label>
            <input value={slug} onChange={(e) => setSlug(e.target.value)} className={input} />
          </div>
          <div className="col-span-2">
            <label className={label}>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          </div>
          <div className="col-span-2">
            <label className={label}>Biographie</label>
            <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={5} className={input} />
          </div>
        </div>
      </div>
      <div className="flex justify-end gap-3">
        <button onClick={() => router.back()} className="px-4 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition-colors">Annuler</button>
        <button onClick={save} disabled={saving} className="flex items-center gap-2 px-5 py-2 bg-[#1d2327] hover:bg-black text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-60">
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          Enregistrer
        </button>
      </div>
    </div>
  );
}
