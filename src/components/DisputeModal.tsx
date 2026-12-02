"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  Copy,
  Check,
  Mail,
  MessageSquare,
  ShieldAlert,
  ExternalLink,
  Loader2,
} from "lucide-react";
import type { AuditResult, DisputeDrafts } from "@/types/invoice";

interface DisputeModalProps {
  isOpen: boolean;
  onClose: () => void;
  auditResult: AuditResult;
}

type LangKey = "az" | "ru" | "en";
type ChannelKey = "email" | "whatsapp";

export default function DisputeModal({
  isOpen,
  onClose,
  auditResult,
}: DisputeModalProps) {
  const [lang, setLang] = useState<LangKey>("az");
  const [channel, setChannel] = useState<ChannelKey>("email");
  const [drafts, setDrafts] = useState<DisputeDrafts | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    fetch("/api/generate-dispute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auditResult }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.ok && data.drafts) {
          setDrafts(data.drafts);
        }
      })
      .finally(() => setLoading(false));
  }, [isOpen, auditResult]);

  // A dialog must be dismissable from the keyboard, and the page behind it must
  // not scroll while it is open.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentLangDraft = drafts ? drafts[lang] : null;
  const activeText = currentLangDraft
    ? channel === "email"
      ? `Mövzu: ${currentLangDraft.subject}\n\n${currentLangDraft.emailBody}`
      : currentLangDraft.whatsappBody
    : "";

  const handleCopy = async () => {
    if (!activeText) return;
    await navigator.clipboard.writeText(activeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const mailtoHref = currentLangDraft
    ? `mailto:?subject=${encodeURIComponent(
        currentLangDraft.subject
      )}&body=${encodeURIComponent(currentLangDraft.emailBody)}`
    : "#";

  const whatsappHref = currentLangDraft
    ? `https://wa.me/?text=${encodeURIComponent(currentLangDraft.whatsappBody)}`
    : "#";

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-navy-950/75 backdrop-blur-sm flex items-center justify-center p-4 animate-slide-panel"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="bg-rose-600 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-semibold tracking-tight">
                Avtonom Təchizatçı Etiraz Məktubu Generatoru
              </h3>
              <p className="text-xs text-rose-100">
                Faktura № {auditResult.invoice.invoiceNumber} • Bloklanmış fərq:{" "}
                <strong>
                  {auditResult.totalLeakageBlockedAzn.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                  })}{" "}
                  AZN
                </strong>{" "}
                (ƏDV-siz)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/15 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Language & Channel Switchers */}
        <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
            {(
              [
                { id: "az", label: "🇦🇿 Azərbaycan (AZ)" },
                { id: "ru", label: "🇷🇺 Русский (RU)" },
                { id: "en", label: "🇬🇧 English (EN)" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLang(item.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  lang === item.id
                    ? "bg-navy-900 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setChannel("email")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                channel === "email"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              Rəsmi E-poçt
            </button>
            <button
              type="button"
              onClick={() => setChannel("whatsapp")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                channel === "whatsapp"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              WhatsApp Mesajı
            </button>
          </div>
        </div>

        {/* Message Preview Body */}
        <div className="p-6 overflow-y-auto flex-1 bg-white">
          {loading || !currentLangDraft ? (
            <div className="py-16 flex flex-col items-center justify-center text-slate-500 gap-3">
              <Loader2 className="w-7 h-7 animate-spin text-rose-600" />
              <span className="text-sm font-semibold">
                Rəsmi hüquqi-maliyyə etiraz mətni tərtib edilir...
              </span>
            </div>
          ) : (
            <div className="space-y-3">
              {channel === "email" && (
                <div className="rounded-xl bg-slate-100 border border-slate-200 px-4 py-2.5 text-xs">
                  <span className="font-medium text-slate-500 mr-2">
                    Mövzu (Subject):
                  </span>
                  <span className="font-semibold text-slate-900">
                    {currentLangDraft.subject}
                  </span>
                </div>
              )}

              <pre className="whitespace-pre-wrap font-sans text-sm text-slate-800 leading-relaxed bg-slate-50 rounded-xl border border-slate-200 p-5">
                {channel === "email"
                  ? currentLangDraft.emailBody
                  : currentLangDraft.whatsappBody}
              </pre>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            İstinad sənədləri: <strong>{auditResult.invoice.poNumber}</strong> və{" "}
            <strong>
              {auditResult.matchedGrn?.grnNumber ||
                auditResult.invoice.grnNumber ||
                "GRN"}
            </strong>{" "}
            avtomatik əlavə olundu.
          </div>

          <div className="flex items-center gap-2.5">
            {channel === "email" ? (
              <a
                href={mailtoHref}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-800 transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                E-poçt Proqramında Aç
              </a>
            ) : (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-900 transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                WhatsApp Web-də Aç
              </a>
            )}

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold shadow transition"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  Mətn Kopyalandı!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Bir-Kliklə Mətni Kopyala
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
