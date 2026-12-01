"use client";

import React from "react";
import Link from "next/link";
import { Download, Printer, Share2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { FieldSelector } from "@/components/FieldSelector";
import { SpeakButton } from "@/components/VoiceControls";
import { useFieldData } from "@/lib/useFieldData";

export default function ReportsPage() {
  const { user, language, dict } = useApp();
  const { data, loading } = useFieldData(30);

  if (!user) {
    return (
      <div className="rounded-3xl bg-white p-6 text-center shadow">
        <Link href="/" className="inline-flex min-h-[56px] items-center rounded-2xl bg-emerald-700 px-6 font-black text-white">
          {dict.nav.home}
        </Link>
      </div>
    );
  }

  if (loading || !data) {
    return <div className="py-14 text-center text-xl font-bold">{dict.common.loading}</div>;
  }

  const { field, crop, latest, recommendation, weather } = data;

  const downloadPdf = async () => {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("MittiMitra - Soil Health & Fertilizer Report", 14, 18);
    doc.setFontSize(11);
    doc.text(`Farmer: ${user.name} (${user.district}, ${user.state})`, 14, 28);
    doc.text(`Field: ${field.name} | Crop: ${crop.nameEn} (${field.cropStage}) | Area: ${field.areaAcres} acres`, 14, 35);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 14, 42);

    doc.setFontSize(14);
    doc.text(`Soil Health Score: ${recommendation.healthScore} / 100`, 14, 54);
    doc.setFontSize(11);
    doc.text(
      `Nitrogen (N): ${latest.nitrogen} kg/ha [${recommendation.statuses.N.toUpperCase()}]`,
      14,
      64
    );
    doc.text(
      `Phosphorus (P): ${latest.phosphorus} kg/ha [${recommendation.statuses.P.toUpperCase()}]`,
      14,
      71
    );
    doc.text(
      `Potassium (K): ${latest.potassium} kg/ha [${recommendation.statuses.K.toUpperCase()}]`,
      14,
      78
    );
    doc.text(
      `Moisture: ${latest.moisture}% | Temp: ${latest.temperature} C | pH: ${latest.ph}`,
      14,
      85
    );

    doc.setFontSize(14);
    doc.text("Recommended Fertilizer (Per Acre & Total):", 14, 98);
    doc.setFontSize(11);
    const wrapped = doc.splitTextToSize(recommendation.summaryEn, 180);
    doc.text(wrapped, 14, 106);

    doc.text(
      `Urea: ${recommendation.perAcre.ureaKg} kg/acre (${recommendation.totalForField.ureaBags} bags)`,
      14,
      122
    );
    doc.text(
      `DAP: ${recommendation.perAcre.dapKg} kg/acre (${recommendation.totalForField.dapBags} bags)`,
      14,
      129
    );
    doc.text(
      `Potash (MOP): ${recommendation.perAcre.mopKg} kg/acre (${recommendation.totalForField.mopBags} bags)`,
      14,
      136
    );
    doc.text(
      `Estimated Savings vs Usual Practice: Rs ${recommendation.economics.moneySavedInr} | Est. Yield Boost: +${recommendation.economics.estimatedYieldGainPct}%`,
      14,
      146
    );

    const wNote = doc.splitTextToSize(`Weather Note: ${weather.advisoryEn}`, 180);
    doc.text(wNote, 14, 158);

    doc.setFontSize(9);
    const disc = doc.splitTextToSize(recommendation.verificationNote, 180);
    doc.text(disc, 14, 180);

    doc.save(`MittiMitra-Report-${field.cropId}.pdf`);
  };

  const whatsappText =
    language === "hi"
      ? `🌱 *मिट्टीमित्र मिट्टी रिपोर्ट*\nकिसान: ${user.name}\nखेत: ${field.name} (${crop.nameHi}, ${field.areaAcres} एकड़)\nस्कोर: ${recommendation.healthScore}/100\nN: ${latest.nitrogen} | P: ${latest.phosphorus} | K: ${latest.potassium} kg/ha\nसलाह: ${recommendation.summaryHi}\nबचत: ₹${recommendation.economics.moneySavedInr}`
      : `🌱 *MittiMitra Soil Report*\nFarmer: ${user.name}\nField: ${field.name} (${crop.nameEn}, ${field.areaAcres} acres)\nScore: ${recommendation.healthScore}/100\nN: ${latest.nitrogen} | P: ${latest.phosphorus} | K: ${latest.potassium} kg/ha\nAdvice: ${recommendation.summaryEn}\nSaved: Rs ${recommendation.economics.moneySavedInr}`;

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  return (
    <div className="space-y-4">
      <div className="no-print">
        <FieldSelector />
      </div>

      {/* Action Buttons */}
      <div className="no-print flex flex-wrap gap-3">
        <button
          type="button"
          onClick={downloadPdf}
          className="inline-flex min-h-[58px] flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-5 text-lg font-black text-white shadow-md"
        >
          <Download className="h-6 w-6" />
          <span>{language === "hi" ? "PDF रिपोर्ट डाउनलोड करें" : "Download PDF Report"}</span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[58px] items-center justify-center gap-2 rounded-2xl border-2 border-emerald-700 bg-white px-5 text-lg font-black text-emerald-900"
        >
          <Printer className="h-6 w-6" />
          <span>{language === "hi" ? "प्रिंट / सेव PDF" : "Print"}</span>
        </button>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[58px] flex-1 items-center justify-center gap-2 rounded-2xl bg-green-600 px-5 text-lg font-black text-white shadow-md"
        >
          <Share2 className="h-6 w-6" />
          <span>{language === "hi" ? "WhatsApp पर भेजें" : "Share on WhatsApp"}</span>
        </a>
      </div>

      {/* Printable Report Card */}
      <article className="space-y-4 rounded-3xl border-2 border-emerald-700 bg-white p-6 text-slate-900 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-200 pb-4">
          <div>
            <h1 className="text-2xl font-black text-emerald-900">
              {language === "hi" ? "मिट्टीमित्र — मिट्टी स्वास्थ्य रिपोर्ट" : "MittiMitra — Soil Health Report"}
            </h1>
            <p className="text-base font-bold text-slate-600">
              {user.name} • {user.district}, {user.state} • {new Date().toLocaleDateString()}
            </p>
          </div>
          <div className="no-print">
            <SpeakButton text={whatsappText.replace(/\*/g, "")} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl bg-emerald-50 p-3">
            <div className="text-xs font-bold text-slate-600">{language === "hi" ? "खेत व फसल" : "Field & Crop"}</div>
            <div className="font-black">
              {crop.icon} {language === "hi" ? crop.nameHi : crop.nameEn}
            </div>
            <div className="text-sm font-bold">{field.areaAcres} {dict.common.acre}</div>
          </div>
          <div className="rounded-2xl bg-emerald-50 p-3">
            <div className="text-xs font-bold text-slate-600">{dict.dashboard.soilHealthScore}</div>
            <div className="text-2xl font-black text-emerald-800">{recommendation.healthScore}/100</div>
          </div>
          <div className="rounded-2xl bg-amber-50 p-3">
            <div className="text-xs font-bold text-slate-600">{dict.recommend.moneySaved}</div>
            <div className="text-2xl font-black text-amber-900">₹{recommendation.economics.moneySavedInr}</div>
          </div>
          <div className="rounded-2xl bg-lime-50 p-3">
            <div className="text-xs font-bold text-slate-600">{dict.recommend.yieldBoost}</div>
            <div className="text-2xl font-black text-lime-900">+{recommendation.economics.estimatedYieldGainPct}%</div>
          </div>
        </div>

        <table className="w-full border-collapse text-left text-base">
          <thead>
            <tr className="border-b-2 border-slate-300">
              <th className="py-2 font-black">{language === "hi" ? "तत्व" : "Parameter"}</th>
              <th className="py-2 font-black">{language === "hi" ? "मान" : "Value"}</th>
              <th className="py-2 font-black">{language === "hi" ? "स्थिति" : "Status"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 font-bold">
            <tr>
              <td className="py-2">{dict.dashboard.nitrogen}</td>
              <td>{latest.nitrogen} kg/ha</td>
              <td>{(dict.status as Record<string, string>)[recommendation.statuses.N]}</td>
            </tr>
            <tr>
              <td className="py-2">{dict.dashboard.phosphorus}</td>
              <td>{latest.phosphorus} kg/ha</td>
              <td>{(dict.status as Record<string, string>)[recommendation.statuses.P]}</td>
            </tr>
            <tr>
              <td className="py-2">{dict.dashboard.potassium}</td>
              <td>{latest.potassium} kg/ha</td>
              <td>{(dict.status as Record<string, string>)[recommendation.statuses.K]}</td>
            </tr>
            <tr>
              <td className="py-2">{dict.dashboard.moisture} / {dict.dashboard.temperature} / pH</td>
              <td>{latest.moisture}% / {latest.temperature}°C / {latest.ph}</td>
              <td>{(dict.status as Record<string, string>)[recommendation.statuses.moisture] || recommendation.statuses.moisture}</td>
            </tr>
          </tbody>
        </table>

        <div className="rounded-2xl bg-emerald-50 p-4">
          <div className="font-black text-emerald-900">{dict.recommend.title}</div>
          <p className="mt-1 font-bold">
            {language === "hi" ? recommendation.summaryHi : recommendation.summaryEn}
          </p>
          <p className="mt-2 text-sm font-bold text-amber-900">
            ☁️ {language === "hi" ? weather.advisoryHi : weather.advisoryEn}
          </p>
        </div>

        <p className="text-xs font-bold text-slate-500">{dict.common.verifyNote}</p>
      </article>
    </div>
  );
}
