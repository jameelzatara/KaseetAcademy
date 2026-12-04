/**
 * Shared role guards for the admin panel.
 *
 * Two identities can exist in a session:
 *  - Owner admin:    session.isAdmin = true, no consultantId (password login)
 *  - Consultant:     session.consultantId set (email+password login);
 *                    if their DB role is 'admin' they also get isAdmin.
 *
 * Consultant-backed sessions are re-checked against the DB on every request
 * so deactivating an account (or demoting its role) revokes access immediately.
 */
import { createHash } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { pool } from "@workspace/db";

declare module "express-session" {
  interface SessionData {
    /** Fingerprint of ADMIN_PASSWORD at owner login: changing the password ends old owner sessions. */
    ownerKey?: string;
    /** consultant_accounts.session_version at login: a password change or deactivation bumps it. */
    consultantSessionVersion?: number;
  }
}

/** Fingerprint of the current owner password (never stored or logged in clear). */
export function ownerSessionKey(): string {
  return createHash("sha256").update("kaseet-owner:" + (process.env.ADMIN_PASSWORD ?? "")).digest("hex");
}

async function loadConsultant(id: number): Promise<{ role: string; isActive: boolean; name: string; sessionVersion: number } | null> {
  const { rows } = await pool.query(
    `SELECT role, is_active, name, session_version FROM consultant_accounts WHERE id = $1`,
    [id],
  );
  if (!rows.length) return null;
  return { role: rows[0].role, isActive: rows[0].is_active, name: rows[0].name, sessionVersion: rows[0].session_version ?? 1 };
}

function clearAuth(req: Request) {
  req.session.isAdmin = false;
  req.session.consultantId = undefined;
  req.session.consultantRole = undefined;
  req.session.consultantName = undefined;
  req.session.consultantSessionVersion = undefined;
  req.session.ownerKey = undefined;
}

/**
 * Re-validates the session's identity. Returns false (and clears the session)
 * when the account is gone, disabled, its password changed since login, or
 * the owner password was rotated.
 */
async function sessionStillValid(req: Request): Promise<boolean> {
  if (req.session?.consultantId) {
    const acct = await loadConsultant(req.session.consultantId);
    if (!acct || !acct.isActive) { clearAuth(req); return false; }
    // Sessions from before versioning adopt the current version once.
    if (req.session.consultantSessionVersion == null) req.session.consultantSessionVersion = acct.sessionVersion;
    if (req.session.consultantSessionVersion !== acct.sessionVersion) { clearAuth(req); return false; }
    req.session.consultantRole = acct.role;
    req.session.consultantName = acct.name;
    req.session.isAdmin = acct.role === "admin";
    return true;
  }
  if (req.session?.isAdmin) {
    if (req.session.ownerKey !== ownerSessionKey()) { clearAuth(req); return false; }
    return true;
  }
  return false;
}

/** Admin only. Consultant-backed admin sessions are re-verified in DB. */
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const hadIdentity = Boolean(req.session?.consultantId || req.session?.isAdmin);
    if (!(await sessionStillValid(req))) {
      res.status(hadIdentity ? 401 : 403).json({ error: hadIdentity ? "انتهت الجلسة — سجّل الدخول من جديد" : "غير مصرّح — للمدير فقط" });
      return;
    }
    if (!req.session?.isAdmin) { res.status(403).json({ error: "غير مصرّح — للمدير فقط" }); return; }
    next();
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
}

/** Admin OR active consultant. */
export async function requireAuthenticatedStaff(req: Request, res: Response, next: NextFunction) {
  try {
    if (await sessionStillValid(req)) { next(); return; }
    res.status(401).json({ error: "غير مصرّح" });
  } catch {
    res.status(500).json({ error: "خطأ في الخادم" });
  }
}

export async function requireStaff(req: Request, res: Response, next: NextFunction) {
  await requireAuthenticatedStaff(req, res, () => {
    if (!req.session.isAdmin && req.session.consultantRole !== "consultant") {
      res.status(403).json({ error: "غير مصرّح" }); return;
    }
    next();
  });
}

export async function requireProjectEditor(req: Request, res: Response, next: NextFunction) {
  await requireAuthenticatedStaff(req, res, () => {
    if (!req.session.isAdmin && req.session.consultantRole !== "sound_engineer") {
      res.status(403).json({ error: "غير مصرّح" }); return;
    }
    next();
  });
}
