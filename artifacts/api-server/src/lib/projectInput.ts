import { z } from "zod";

export const projectInput = z.object({
  title: z.string().trim().min(1).max(200),
  studentName: z.string().trim().min(1).max(160),
  category: z.string().trim().max(100).default(""),
  description: z.string().trim().max(3000).default(""),
  audioUrl: z.string().max(300),
  coverUrl: z.string().max(300).nullish().transform(value => value ?? ""),
  published: z.boolean().default(true),
  accent: z.enum(["gold", "orange", "red", "cream"]).default("gold"),
  durationSeconds: z.number().finite().positive().max(86400).nullable().default(null),
  segments: z.array(z.object({
    label: z.string().trim().min(1).max(60),
    startSeconds: z.number().finite().min(0).max(86400),
  })).max(30).default([]),
}).superRefine((p, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["segments"], message });
  if (!p.segments.length) return;
  if (!p.durationSeconds) fail("حدّد مدة التسجيل قبل إضافة المقاطع");
  if (p.segments[0].startSeconds !== 0) fail("يجب أن يبدأ المقطع الأول من 0:00");
  const labels = new Set<string>();
  p.segments.forEach((segment, i) => {
    if (labels.has(segment.label)) fail("اسم اللون الصوتي يجب ألا يتكرر");
    labels.add(segment.label);
    if (i && segment.startSeconds <= p.segments[i - 1].startSeconds) fail("رتّب بدايات المقاطع تصاعدياً دون تكرار");
    if (p.durationSeconds && segment.startSeconds >= p.durationSeconds) fail("بداية كل مقطع يجب أن تكون قبل نهاية التسجيل");
  });
});
