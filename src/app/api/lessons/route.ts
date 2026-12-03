import { guardApi } from "@/lib/api-guard";
import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { FICHE_MONTHLY_LIMIT } from "@/lib/quotas";

async function GETHandler() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  // Récupération du quota uniquement pour les non-premium (un seul appel DB)
  let fq: { used: number; limit: number | null; isPremium: boolean } | undefined = undefined;
  const subCheck = await queryOne<{ c: number }>(
    "SELECT COUNT(*) AS c FROM subscriptions WHERE user_id = ? AND status IN ('active','trial')",
    user.id,
  );
  const isPremium = subCheck ? subCheck.c > 0 : false;
  if (!isPremium) {
    fq = await queryOne<{ used: number; limit: number | null; isPremium: boolean }>(
      `SELECT COUNT(*) AS used, ${FICHE_MONTHLY_LIMIT} AS limit, 0 AS isPremium
       FROM lesson_reads WHERE user_id = ? AND read_at >= ?`,
      user.id,
      new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
    );
  }

  const rows = await query<{
    subject_id: number;
    subject_name: string;
    icon: string;
    color: string;
    chapter_id: number;
    chapter_title: string;
    chapter_pos: number;
    lesson_id: number;
    lesson_title: string;
    is_premium: number;
    saved: number;
    read: number;
    position: number;
  }>(
    `SELECT s.id AS subject_id, s.name AS subject_name, s.icon, s.color,
            c.id AS chapter_id, c.title AS chapter_title, c.position AS chapter_pos,
            l.id AS lesson_id, l.title AS lesson_title, l.is_premium,
            (SELECT COUNT(*) FROM saved_lessons sl WHERE sl.user_id = ? AND sl.lesson_id = l.id) AS saved,
            (SELECT COUNT(*) FROM lesson_reads lr WHERE lr.user_id = ? AND lr.lesson_id = l.id) AS read
     FROM subjects s
     JOIN chapters c ON c.subject_id = s.id
     JOIN lessons l ON l.chapter_id = c.id
     ORDER BY s.id, c.position, l.position`,
    user.id,
    user.id,
  );

  const subjects: Record<
    number,
    { id: number; name: string; icon: string; color: string; chapters: Record<number, { id: number; title: string; lessons: unknown[] }> }
  > = {};

  for (const r of rows) {
    subjects[r.subject_id] ??= {
      id: r.subject_id,
      name: r.subject_name,
      icon: r.icon,
      color: r.color,
      chapters: {},
    };
    const ch = (subjects[r.subject_id].chapters[r.chapter_id] ??= {
      id: r.chapter_id,
      title: r.chapter_title,
      lessons: [],
    });
    ch.lessons.push({
      id: r.lesson_id,
      title: r.lesson_title,
      is_premium: r.is_premium === 1,
      saved: r.saved > 0,
      read: r.read > 0,
      position: r.position,
      isPreview: r.is_premium === 1 && r.position <= 3,
    });
  }

  return NextResponse.json({
    subjects: Object.values(subjects).map((s) => ({
      ...s,
      chapters: Object.values(s.chapters),
    })),
    quota: fq ? { used: fq.used, limit: fq.limit, isPremium: false } : { isPremium: true },
  });
}

export const GET = guardApi("GET /api/lessons", GETHandler);
