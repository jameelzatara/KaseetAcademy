import type { Request } from "express";
import { pool } from "@workspace/db";
import { logger } from "./logger.js";

/** Who is acting: the team member's name, or "المدير" for the owner login. */
export function actorLabel(req: Request): string {
  const s = req.session as { consultantName?: string; consultantId?: number } | undefined;
  return s?.consultantName ? `${s.consultantName} (#${s.consultantId})` : "المدير";
}

/**
 * One line in the general change log (seats, cohorts, discount codes…).
 * Never throws: a logging failure must not undo or block the change itself.
 */
export async function logAdminChange(
  req: Request, entity: string, entityId: string | number, action: string, details: Record<string, unknown> = {},
): Promise<void> {
  try {
    await pool.query(
      "INSERT INTO admin_audit (entity, entity_id, actor, action, details) VALUES ($1, $2, $3, $4, $5::jsonb)",
      [entity, String(entityId), actorLabel(req), action, JSON.stringify(details)]);
  } catch (err) {
    logger.error({ err }, "admin_audit insert failed");
  }
}
