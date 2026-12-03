"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";

interface LessonItem {
  id: number;
  title: string;
  is_premium: boolean;
  saved: boolean;
  read: boolean;
  isPreview?: boolean;
}

interface Chapter {
  id: number;
  title: string;
  lessons: LessonItem[];
}

interface Subject {
  id: number;
  name: string;
  icon: string;
  color: string;
  chapters: Chapter[];
}

export default function FichesPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const [quota, setQuota] = useState<{ used: number; limit: number | null; isPremium: boolean } | undefined>(undefined);

  useEffect(() => {
    const targetChapter = Number(new URLSearchParams(window.location.search).get("chapitre"));
    fetch("/api/lessons")
      .then((r) => r.json())
      .then((d) => {
        if (d.subjects) {
          setSubjects(d.subjects);
          setQuota(d.quota ?? undefined);
          const initial: Record<number, boolean> = {};
          d.subjects.forEach((s: Subject) => {
            const contains = targetChapter > 0 && s.chapters.some((c) => c.id === targetChapter);
            initial[s.id] = !contains;
            if (contains) setTimeout(() => {
              document.getElementById(`chapitre-${targetChapter}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
            }, 150);
          });
          setOpen(initial);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const totalRead = subjects.reduce(
    (acc, s) => acc + s.chapters.reduce((a, c) => a + c.lessons.filter((l) => l.read).length, 0),
    0,
  );
  const totalLessons = subjects.reduce(
    (acc, s) => acc + s.chapters.reduce((a, c) => a + c.lessons.length, 0),
    0,
  );

  return (
    <div className="bg-background text-on-background font-body-md min-h-screen pb-16 font-['Hanken_Grotesk']">
      <PageHeader
        title="Fiches de cours"
        subtitle={`${totalRead}/${totalLessons} fiches lues`}
        quota={quota}
        right={
          <Link href="/ma-bibliotheque" className="w-10 h-10 flex items-center justify-center rounded-full text-primary hover:bg-primary-container/15 active:scale-95 duration-100" aria-label="Ma bibliothèque">
            <span className="material-symbols-outlined">collections_bookmark</span>
          </Link>
        }
      />

      <main className="px-margin-mobile pt-4 space-y-4">
        {loading && (
          <div className="flex justify-center py-16">
            <span className="material-symbols-outlined text-primary text-3xl animate-spin">progress_activity</span>
          </div>
        )}
        {!loading && totalLessons > 0 && (
          <div className="bg-primary-container/20 rounded-xl p-4 flex items-center gap-3">
            <span className="material-symbols-outlined text-primary text-2xl">book</span>
            <p className="font-body-sm text-on-surface flex-1">
              {totalRead >= totalLessons
                ? "Bravo ! Tu as lu toutes les fiches. 🎉"
                : `${totalRead} fiche${totalRead > 1 ? "s" : ""} lue${totalRead > 1 ? "s" : ""} — continue, la régularité paie !`}
            </p>
          </div>
        )}
        {!loading && (
          <>
            {subjects.map((s) => (
              <section key={s.id} className="bg-surface border border-outline-variant rounded-2xl overflow-hidden">
                <button
                  onClick={() => setOpen((o) => ({ ...o, [s.id]: !o[s.id] }))}
                  className="w-full flex items-center gap-3 px-4 py-4"
                >
                  <span className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${s.color}22`, color: s.color }}>
                    <span className="material-symbols-outlined">{s.icon}</span>
                  </span>
                  <div className="flex-1 text-left">
                    <h2 className="font-label-md font-semibold text-on-surface">{s.name}</h2>
                    <p className="font-label-xs text-on-surface-variant">
                      {s.chapters.reduce((a, c) => a + c.lessons.length, 0)} fiches
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant transition-transform duration-200" style={{ transform: open[s.id] ? "rotate(180deg)" : "none" }}>
                    expand_more
                  </span>
                </button>

                {open[s.id] &&
                  s.chapters.map((c) => {
                    const total = c.lessons.length;
                    const readCount = c.lessons.filter((l) => l.read).length;
                    const progress = total > 0 ? Math.round((readCount / total) * 100) : 0;
                    return (
                      <div key={c.id} id={`chapitre-${c.id}`} className="border-t border-outline-variant/60 px-4 py-3">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-label-sm text-on-surface-variant uppercase tracking-wide">{c.title}</h3>
                          <span className="text-[10px] font-bold text-on-surface-variant">{progress}%</span>
                        </div>
                        <div className="w-full bg-surface-container-low rounded-full h-2 mb-2 overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all duration-300"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <div className="space-y-1">
                          {c.lessons.map((l) => (
                            <Link
                              key={l.id}
                              href={`/fiches/${l.id}`}
                              className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-surface-container-low active:scale-[0.99] duration-100"
                            >
                              <span className={`w-6 h-6 rounded-full flex items-center justify-center ${l.read ? "bg-primary text-on-primary" : "bg-surface-container-high text-on-surface-variant"}`}>
                                <span className="material-symbols-outlined text-sm">{l.read ? "check" : "radio_button_unchecked"}</span>
                              </span>
                              <span className="flex-1 font-body-sm text-on-surface truncate">{l.title}</span>
                              {l.isPreview ? (
                                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-700 border border-emerald-200/50 flex items-center gap-1" title="Aperçu gratuit">
                                  <span className="material-symbols-outlined text-[10px]">preview</span>
                                  Aperçu
                                </span>
                              ) : l.is_premium && (
                                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-700 border border-amber-200/50 flex items-center gap-1" title="Contenu premium">
                                  <span className="material-symbols-outlined text-[10px]">lock</span>
                                  Premium
                                </span>
                              )}
                              <span className={`material-symbols-outlined text-lg ${l.saved ? "text-primary" : "text-outline-variant"}`}>
                                {l.saved ? "bookmark" : "bookmark_border"}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    );
                  })}
              </section>
            ))}
          </>
        )}
      </main>
    </div>
  );
}
