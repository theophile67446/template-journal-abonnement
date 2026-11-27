import { useState } from "react";
import { motion } from "framer-motion";
import { Layers, Pencil, Plus, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/contexts/AppContext";
import {
  formatDateTime,
  generateEditionTitle,
  getEditionNamingPatternLabel,
  getNextNumericId,
  prependActivityLog,
  type EditionNamingPattern,
} from "@/lib/data";

const EMPTY_FORM = {
  id: 0,
  name: "",
  code: "",
  description: "",
  active: true,
  namingPattern: "label-date" as EditionNamingPattern,
};

export default function AdminEditionTypes() {
  const { editionTypes, editions, currentAdmin, setData } = useApp();
  const [form, setForm] = useState(EMPTY_FORM);

  function saveEditionType() {
    if (!form.name.trim() || !form.code.trim()) {
      toast.error("Le nom et le code sont obligatoires.");
      return;
    }

    const normalizedCode = form.code.trim().toUpperCase();
    const duplicate = editionTypes.some(
      (type) =>
        type.id !== form.id &&
        (type.code.toUpperCase() === normalizedCode ||
          type.name.toLowerCase() === form.name.trim().toLowerCase())
    );
    if (duplicate) {
      toast.error("Un autre type utilise deja ce nom ou ce code.");
      return;
    }

    setData((previous) => {
      const targetId = form.id || getNextNumericId(previous.editionTypes);
      const nextType = {
        id: targetId,
        name: form.name.trim(),
        code: normalizedCode,
        description: form.description.trim(),
        active: form.active,
        namingPattern: form.namingPattern,
        displayOrder:
          previous.editionTypes.find((type) => type.id === targetId)?.displayOrder ||
          previous.editionTypes.length + 1,
      };

      return {
        ...previous,
        editionTypes: form.id
          ? previous.editionTypes.map((type) => (type.id === form.id ? nextType : type))
          : [...previous.editionTypes, nextType],
        editions: previous.editions.map((edition) =>
          edition.type === previous.editionTypes.find((type) => type.id === form.id)?.code
            ? { ...edition, type: nextType.code, typeLabel: nextType.name }
            : edition
        ),
        activityLogs: prependActivityLog(previous.activityLogs, {
          actor: `Admin (${currentAdmin?.role || "Super Admin"})`,
          action: form.id ? "Mise a jour type edition" : "Creation type edition",
          target: nextType.name,
          date: formatDateTime(new Date()),
          ip: "154.72.168.12",
        }),
      };
    });

    toast.success(form.id ? "Type d'edition mis a jour." : "Type d'edition cree.");
    setForm(EMPTY_FORM);
  }

  return (
    <div className="max-w-3xl space-y-5">
      <Card className="border-border/60">
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-foreground">
              {form.id ? "Modifier un type d'edition" : "Nouveau type d'edition"}
            </h3>
            {form.id ? (
              <Button variant="outline" size="sm" onClick={() => setForm(EMPTY_FORM)}>
                Annuler
              </Button>
            ) : null}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label>Nom</Label>
              <Input value={form.name} onChange={(event) => setForm((value) => ({ ...value, name: event.target.value }))} className="mt-1.5" />
            </div>
            <div>
              <Label>Code</Label>
              <Input value={form.code} onChange={(event) => setForm((value) => ({ ...value, code: event.target.value.toUpperCase() }))} className="mt-1.5" />
            </div>
          </div>
          <div>
            <Label>Description</Label>
            <Input value={form.description} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))} className="mt-1.5" />
          </div>
          <div>
            <Label>Nomenclature automatique</Label>
            <div className="mt-1.5 grid gap-2">
              {([
                "label-date",
                "code-iso-date",
              ] as EditionNamingPattern[]).map((pattern) => (
                <button
                  key={pattern}
                  type="button"
                  onClick={() => setForm((value) => ({ ...value, namingPattern: pattern }))}
                  className={`rounded-xl border px-4 py-3 text-left transition ${form.namingPattern === pattern
                      ? "border-ct-green bg-ct-green/5"
                      : "border-border bg-white"
                    }`}
                >
                  <div className="text-sm font-semibold text-foreground">
                    {getEditionNamingPatternLabel(pattern)}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    Exemple: {generateEditionTitle(
                      {
                        name: form.name.trim() || "Cameroon Tribune",
                        code: form.code.trim().toUpperCase() || "CT",
                        namingPattern: pattern,
                      },
                      "01/04/2026"
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant={form.active ? "default" : "outline"} onClick={() => setForm((value) => ({ ...value, active: true }))}>
              Actif
            </Button>
            <Button variant={!form.active ? "default" : "outline"} onClick={() => setForm((value) => ({ ...value, active: false }))}>
              Inactif
            </Button>
            <Button className="ml-auto gap-2 bg-ct-green font-semibold text-white hover:bg-ct-green-light" onClick={saveEditionType}>
              {form.id ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {form.id ? "Enregistrer" : "Ajouter"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {editionTypes.map((type, index) => (
          <motion.div
            key={type.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <Card className="border-border/60">
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-ct-green/5">
                  <Layers className="h-5 w-5 text-ct-green" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-0.5 flex items-center gap-2">
                    <span className="text-sm font-bold text-foreground">{type.name}</span>
                    <span className="rounded bg-ct-green/10 px-2 py-0.5 text-[10px] font-bold text-ct-green">
                      {type.code}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">{type.description}</div>
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    {editions.filter((edition) => edition.type === type.code).length} edition(s) rattachee(s)
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    Nommage: {getEditionNamingPatternLabel(type.namingPattern)}
                  </div>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${type.active
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-gray-200 bg-gray-50 text-gray-600"
                    }`}
                >
                  {type.active ? "Actif" : "Inactif"}
                </span>
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-blue-600" onClick={() => setForm(type)}>
                  <Pencil className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
