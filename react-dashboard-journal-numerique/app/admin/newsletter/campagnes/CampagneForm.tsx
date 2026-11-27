"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2, Send, Mail, AlertTriangle } from "lucide-react";

const UID_STR = "api::newsletter-campaign.newsletter-campaign";

interface Topic    { documentId: string; topicId: string; label: string; color?: string; }
interface Template { documentId: string; name: string; }
interface CampagneData {
  documentId?: string;
  title?: string; subject?: string; previewText?: string;
  status?: string; targetTopics?: string[]; scheduledAt?: string;
  htmlContent?: string; textContent?: string;
}

export default function CampagneForm({
  initial, topics, templates,
}: {
  initial?: CampagneData;
  topics: Topic[];
  templates: Template[];
}) {
  const router = useRouter();
  const [title,         setTitle]         = useState(initial?.title ?? "");
  const [subject,       setSubject]       = useState(initial?.subject ?? "");
  const [previewText,   setPreviewText]   = useState(initial?.previewText ?? "");
  const safeTopics = Array.isArray(initial?.targetTopics) ? initial.targetTopics : [];
  const [targetAll,     setTargetAll]     = useState(safeTopics.length === 0);
  const [selTopics,     setSelTopics]     = useState<string[]>(safeTopics);
  const [htmlContent,   setHtmlContent]   = useState(initial?.htmlContent ?? "");
  const [scheduleLater, setScheduleLater] = useState(false);
  const [scheduledAt,   setScheduledAt]   = useState(initial?.scheduledAt?.slice(0, 16) ?? "");
  const [testEmail,     setTestEmail]     = useState("");
  const [saving,        setSaving]        = useState(false);
  const [dispatching,   setDispatching]   = useState(false);
  const [sendingTest,   setSendingTest]   = useState(false);
  const [error,         setError]         = useState("");
  const [testMsg,       setTestMsg]       = useState("");
  const [confirmSend,   setConfirmSend]   = useState(false);
  const [savedId,       setSavedId]       = useState(initial?.documentId ?? "");

  function toggleTopic(topicId: string) {
    setSelTopics((prev) =>
      prev.includes(topicId) ? prev.filter((t) => t !== topicId) : [...prev, topicId]
    );
  }

  async function saveToStrapi(status: string, extra: Record<string, unknown> = {}): Promise<string | null> {
    if (!title.trim() || !subject.trim()) { setError("Titre et objet obligatoires."); return null; }
    const payload = {
      title: title.trim(), subject: subject.trim(),
      previewText: previewText.trim() || undefined,
      status,
      targetTopics: targetAll ? [] : selTopics,
      htmlContent: htmlContent.trim() || undefined,
      ...extra,
    };
    const id = savedId || initial?.documentId;
    const url = id
      ? `/api/strapi/collection-types/${UID_STR}/${id}`
      : `/api/strapi/collection-types/${UID_STR}`;
    const res = await fetch(url, {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) { setError("Erreur lors de l'enregistrement."); return null; }
    const json = await res.json();
    const newId = json?.data?.documentId ?? json?.documentId ?? id ?? null;
    if (newId) setSavedId(newId);
    return newId;
  }

  async function saveDraft() {
    setSaving(true); setError("");
    await saveToStrapi("draft");
    setSaving(false);
    router.push("/admin/newsletter/campagnes");
    router.refresh();
  }

  async function schedule() {
    if (!scheduledAt) { setError("Veuillez choisir une date d'envoi."); return; }
    setSaving(true); setError("");
    await saveToStrapi("scheduled", {
      scheduledAt: new Date(scheduledAt).toISOString(),
    });
    setSaving(false);
    router.push("/admin/newsletter/campagnes");
    router.refresh();
  }

  async function sendTest() {
    if (!testEmail) { setTestMsg("Veuillez entrer un email."); return; }
    if (!subject.trim()) { setTestMsg("Veuillez renseigner l'objet de la campagne."); return; }
    setSendingTest(true); setTestMsg("");
    const res = await fetch("/api/newsletter/send-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to: testEmail, subject: subject.trim(), htmlContent: htmlContent.trim() }),
    });
    const json = await res.json().catch(() => ({}));
    const errMsg = json?.error?.message ?? json?.message ?? "Erreur lors de l'envoi.";
    setTestMsg(res.ok ? "Email de test envoyé !" : String(errMsg));
    setSendingTest(false);
  }

  async function dispatchNow() {
    setConfirmSend(false);
    setDispatching(true); setError("");

    // Save first to get/confirm documentId
    const id = await saveToStrapi("draft");
    if (!id) { setDispatching(false); return; }

    const res = await fetch(`/api/newsletter/campaigns/${id}/dispatch`, { method: "POST" });
    const json = await res.json().catch(() => ({}));

    if (res.ok) {
      router.push("/admin/newsletter/campagnes");
      router.refresh();
    } else {
      setError(json?.error ?? json?.message ?? "Erreur lors de l'envoi de la campagne.");
      setDispatching(false);
    }
  }

  const wpInput = "w-full text-[13px] px-3 py-2 border border-gray-200 rounded-lg bg-white focus:border-gray-400 focus:outline-none";

  const isSent = initial?.status === "sent" || initial?.status === "sending";

  return (
    <div className="flex gap-6 items-start max-w-5xl">
      {/* Confirmation dialog */}
      {confirmSend && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-sm w-full mx-4">
            <div className="flex items-center gap-3 mb-3">
              <AlertTriangle size={20} className="text-amber-500 shrink-0" />
              <p className="font-bold text-[#1d2327] text-[15px]">Confirmer l'envoi</p>
            </div>
            <p className="text-[13px] text-gray-600 mb-5">
              Cette action va envoyer la campagne <strong>"{title}"</strong> à tous les abonnés actifs confirmés.
              L'opération est irréversible.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmSend(false)}
                className="flex-1 py-2 border border-gray-200 rounded-lg text-[13px] font-medium text-gray-600 hover:bg-gray-50 transition-colors">
                Annuler
              </button>
              <button onClick={dispatchNow}
                className="flex-1 py-2 bg-[#0A8A43] hover:bg-[#066833] text-white rounded-lg text-[13px] font-bold transition-colors">
                Envoyer maintenant
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Corps */}
      <div className="flex-1 space-y-4">
        {error && (
          <div className="px-4 py-3 bg-red-50 border border-red-200 text-red-700 text-[13px] rounded-xl">
            {error}
          </div>
        )}

        {isSent && (
          <div className="px-4 py-3 bg-green-50 border border-green-200 text-green-700 text-[13px] rounded-xl">
            Cette campagne a déjà été envoyée. Les champs sont en lecture seule.
          </div>
        )}

        {/* Paramètres */}
        <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-4">
          <p className="text-[12px] font-black text-gray-400 uppercase tracking-wider">Paramètres</p>
          <div>
            <label className="text-[13px] font-medium text-[#1d2327] block mb-1.5">Titre interne *</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={wpInput}
              placeholder="Matinale — Juin 2026" disabled={isSent} />
          </div>
          <div>
            <label className="text-[13px] font-medium text-[#1d2327] block mb-1.5">Objet de l'email *</label>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} className={wpInput}
              placeholder="L'actualité camerounaise du jour" disabled={isSent} />
          </div>
          <div>
            <label className="text-[13px] font-medium text-[#1d2327] block mb-1.5">Texte de prévisualisation</label>
            <input value={previewText} onChange={(e) => setPreviewText(e.target.value)} className={wpInput}
              placeholder="Découvrez les titres de ce matin..." disabled={isSent} />
          </div>
        </div>

        {/* Audience */}
        <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-4">
          <p className="text-[12px] font-black text-gray-400 uppercase tracking-wider">Audience</p>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" checked={targetAll} onChange={() => setTargetAll(true)} disabled={isSent} />
            <span className="text-[13px]">Tous les abonnés actifs</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" checked={!targetAll} onChange={() => setTargetAll(false)} disabled={isSent} />
            <span className="text-[13px]">Par thématiques</span>
          </label>
          {!targetAll && (
            <div className="grid grid-cols-2 gap-2 pl-6">
              {topics.map((t) => (
                <label key={t.topicId} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={selTopics.includes(t.topicId)}
                    onChange={() => toggleTopic(t.topicId)} disabled={isSent} />
                  <span className="text-[13px]">{t.label}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Contenu */}
        <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-4">
          <p className="text-[12px] font-black text-gray-400 uppercase tracking-wider">Contenu HTML</p>
          <textarea value={htmlContent} onChange={(e) => setHtmlContent(e.target.value)} rows={14}
            className={wpInput + " resize-y font-mono text-[12px]"} disabled={isSent}
            placeholder={"<h2>Bonjour,</h2>\n<p>Voici l'actualité du jour...</p>\n\nVariables : {{subject}} {{recipientEmail}} {{unsubscribeUrl}} {{date}}"} />
          <p className="text-[11px] text-gray-400">
            Variables : <code>{'{{subject}}'}</code> <code>{'{{recipientEmail}}'}</code> <code>{'{{unsubscribeUrl}}'}</code> <code>{'{{date}}'}</code>
            <br/>Le contenu sera automatiquement encadré dans le gabarit email Cameroon Tribune.
          </p>
        </div>
      </div>

      {/* Sidebar actions */}
      <div className="w-[260px] shrink-0 space-y-3">

        {!isSent && (
          <>
            {/* Enregistrer brouillon */}
            <div className="bg-white border border-gray-100 rounded-xl p-4 space-y-3">
              <button type="button" onClick={saveDraft} disabled={saving || !title.trim()}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#1d2327] hover:bg-black text-white rounded-lg text-[13px] font-medium transition-colors disabled:opacity-50">
                {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                Enregistrer brouillon
              </button>
            </div>

            {/* Envoyer maintenant */}
            <div className="bg-white border border-gray-100 rounded-xl p-4 space-y-3">
              <p className="text-[12px] font-bold text-gray-400 uppercase tracking-wider">Envoi immédiat</p>
              <button type="button" onClick={() => {
                if (!title.trim() || !subject.trim()) { setError("Titre et objet obligatoires."); return; }
                setError("");
                setConfirmSend(true);
              }} disabled={dispatching}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white rounded-lg text-[13px] font-bold transition-colors disabled:opacity-50">
                {dispatching ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                {dispatching ? "Envoi en cours…" : "Envoyer maintenant"}
              </button>
            </div>

            {/* Envoyer test */}
            <div className="bg-white border border-gray-100 rounded-xl p-4 space-y-3">
              <p className="text-[12px] font-bold text-gray-400 uppercase tracking-wider">Envoyer un test</p>
              <input value={testEmail} onChange={(e) => setTestEmail(e.target.value)} type="email"
                placeholder="admin@exemple.cm" className={wpInput} />
              <button type="button" onClick={sendTest} disabled={sendingTest}
                className="w-full flex items-center justify-center gap-2 py-2 border border-gray-200 text-[#1d2327] rounded-lg text-[13px] font-medium hover:bg-gray-50 transition-colors">
                {sendingTest ? <Loader2 size={13} className="animate-spin" /> : <Mail size={13} />}
                Envoyer le test
              </button>
              {testMsg && (
                <p className={`text-[12px] ${testMsg.includes("!") ? "text-green-600" : "text-red-500"}`}>
                  {testMsg}
                </p>
              )}
            </div>

            {/* Planification */}
            <div className="bg-white border border-gray-100 rounded-xl p-4 space-y-3">
              <p className="text-[12px] font-bold text-gray-400 uppercase tracking-wider">Planification</p>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={scheduleLater} onChange={() => setScheduleLater(!scheduleLater)} />
                <span className="text-[13px]">Planifier l'envoi</span>
              </label>
              {scheduleLater && (
                <>
                  <input type="datetime-local" value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)} className={wpInput} />
                  <button type="button" onClick={schedule} disabled={saving || !scheduledAt}
                    className="w-full flex items-center justify-center gap-2 py-2.5 bg-gray-700 hover:bg-gray-900 text-white rounded-lg text-[13px] font-medium transition-colors disabled:opacity-50">
                    <Save size={13} /> Planifier
                  </button>
                </>
              )}
            </div>
          </>
        )}

        {isSent && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4">
            <p className="text-[13px] font-bold text-green-700 mb-1">Campagne envoyée</p>
            <p className="text-[12px] text-green-600">
              {initial?.status === "sending" ? "Envoi en cours…" : "Cette campagne a été envoyée avec succès."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
