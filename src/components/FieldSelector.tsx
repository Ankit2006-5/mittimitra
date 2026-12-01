"use client";

import React, { useState } from "react";
import { Plus, X } from "lucide-react";
import { useApp } from "./AppProvider";

export function FieldSelector() {
  const { user, activeFieldId, setActiveFieldId, crops, language, dict, refreshUser } = useApp();
  const [openAdd, setOpenAdd] = useState(false);
  const [name, setName] = useState("");
  const [cropId, setCropId] = useState("wheat");
  const [areaAcres, setAreaAcres] = useState("2");
  const [saving, setSaving] = useState(false);

  if (!user || user.fields.length === 0) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name || (language === "hi" ? "नया खेत" : "New Field"),
          cropId,
          areaAcres: Number(areaAcres) || 1.5,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        await refreshUser();
        if (json.field?.id) setActiveFieldId(json.field.id);
        setOpenAdd(false);
        setName("");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor="field-select">
        {dict.dashboard.selectField}
      </label>
      <select
        id="field-select"
        value={activeFieldId || user.fields[0].id}
        onChange={(e) => setActiveFieldId(e.target.value)}
        className="min-h-[56px] flex-1 rounded-2xl border-2 border-emerald-700 bg-white px-4 text-lg font-extrabold text-slate-900 dark:border-emerald-600 dark:bg-[#132018] dark:text-white"
      >
        {user.fields.map((f) => (
          <option key={f.id} value={f.id}>
            {f.crop.icon} {f.name} ({f.areaAcres} {dict.common.acre})
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={() => setOpenAdd(true)}
        className="inline-flex min-h-[56px] items-center gap-1.5 rounded-2xl border-2 border-emerald-700 bg-emerald-50 px-4 text-base font-extrabold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100"
      >
        <Plus className="h-5 w-5" />
        <span>{language === "hi" ? "नया खेत" : "Add Field"}</span>
      </button>

      {openAdd && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-xl dark:bg-[#132018]"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black">{dict.dashboard.addField}</h2>
              <button
                type="button"
                onClick={() => setOpenAdd(false)}
                aria-label={dict.common.close}
                className="min-h-[48px] min-w-[48px] rounded-xl p-2"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div>
              <label className="block text-base font-bold">
                {language === "hi" ? "खेत का नाम" : "Field Name"}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={language === "hi" ? "जैसे: पूर्वी खेत" : "e.g. East Plot"}
                className="mt-1 min-h-[56px] w-full rounded-2xl border-2 border-slate-400 px-4 text-lg dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-base font-bold">
                {language === "hi" ? "फसल" : "Crop"}
              </label>
              <select
                value={cropId}
                onChange={(e) => setCropId(e.target.value)}
                className="mt-1 min-h-[56px] w-full rounded-2xl border-2 border-slate-400 px-4 text-lg dark:bg-slate-900"
              >
                {crops.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {language === "hi" ? c.nameHi : c.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-base font-bold">
                {language === "hi" ? "एकड़" : "Area (Acres)"}
              </label>
              <input
                type="number"
                step="0.5"
                min="0.25"
                value={areaAcres}
                onChange={(e) => setAreaAcres(e.target.value)}
                className="mt-1 min-h-[56px] w-full rounded-2xl border-2 border-slate-400 px-4 text-lg dark:bg-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[56px] w-full rounded-2xl bg-emerald-700 text-lg font-black text-white"
            >
              {dict.common.save}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
