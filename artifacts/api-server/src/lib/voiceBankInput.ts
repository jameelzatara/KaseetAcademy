import { z } from "zod";
import { mediaId } from "./projectStorage";

export const voiceInput = z.object({
  name: z.string().trim().min(1).max(160),
  gender: z.enum(["", "ذكر", "أنثى"]).default(""),
  age: z.string().trim().max(40).default(""),
  dialect: z.string().trim().max(80).default(""),
  type: z.string().trim().max(80).default(""),
  tones: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
  coverUrl: z.string().max(300).default("").refine(v => !v || !!mediaId(v), "مسار الصورة غير صالح"),
  featured: z.boolean().default(false),
  title: z.string().trim().max(200).optional(),
  course: z.string().trim().max(160).optional(),
  homeVisible: z.boolean().optional(),
  homeOrder: z.number().int().min(0).max(10000).optional(),
  published: z.boolean().default(true),
  revision: z.number().int().positive().optional(),
  samples: z.array(z.object({
    id: z.number().int().positive().optional(),
    category: z.string().trim().max(80).default(""),
    title: z.string().trim().min(1).max(200),
    duration: z.number().finite().positive().max(86400),
    audioUrl: z.string().max(300).refine(v => !!mediaId(v), "مسار الصوت غير صالح"),
    sortOrder: z.number().int().min(0).max(1000).default(0),
  })).min(1, "أضف تسجيلاً واحداً على الأقل").max(50),
}).superRefine((v, ctx) => {
  const ids = v.samples.filter(s => s.id != null).map(s => s.id);
  if (new Set(ids).size !== ids.length) ctx.addIssue({code:"custom",path:["samples"],message:"معرّفات التسجيلات مكررة"});
});
