"use client";

import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { markDelivered } from "@/app/actions/courier";

const UNDO_SECONDS = 5;

// Tap -> confirm with the cash amount -> 5 s undo window -> server action.
// The action only runs after the window, so Undo needs no server rollback.
export default function DeliverButton({ id, amount, recipient }) {
  const t = useTranslations("courier");
  const [step, setStep] = useState("idle"); // idle | confirm | countdown
  const [left, setLeft] = useState(UNDO_SECONDS);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);

  useEffect(() => {
    if (step !== "countdown") return;
    if (left === 0) {
      startTransition(async () => {
        try {
          await markDelivered(id);
        } catch {
          setError(true);
          setStep("idle");
        }
      });
      return;
    }
    const timer = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [step, left, id]);

  if (step === "confirm")
    return (
      <div className="w-full space-y-3 rounded-lg border border-emerald-300 bg-emerald-50 p-3">
        <p className="font-semibold text-emerald-950">{t("confirmDelivered", { amount, recipient })}</p>
        <div className="flex gap-2">
          <button
            className="btn-ok min-h-12 flex-1"
            onClick={() => {
              setLeft(UNDO_SECONDS);
              setStep("countdown");
            }}
          >
            {t("confirmYes")}
          </button>
          <button className="btn-sm min-h-12 px-4" onClick={() => setStep("idle")}>
            {t("back")}
          </button>
        </div>
      </div>
    );

  if (step === "countdown")
    return (
      <div role="status" className="flex w-full items-center justify-between gap-3 rounded-lg bg-navy-900 p-3 text-white">
        <span>{pending || left === 0 ? t("saving") : t("deliveredIn", { n: left })}</span>
        {!pending && left > 0 && (
          <button className="min-h-10 rounded-md bg-gold-400 px-4 text-sm font-semibold text-navy-950" onClick={() => setStep("idle")}>
            {t("undo")}
          </button>
        )}
      </div>
    );

  return (
    <div className="space-y-1">
      <button className="btn-ok min-h-12 w-full px-6 sm:w-auto" onClick={() => setStep("confirm")}>
        {t("delivered")}
      </button>
      {error && <p className="err">{t("actionFailed")}</p>}
    </div>
  );
}
