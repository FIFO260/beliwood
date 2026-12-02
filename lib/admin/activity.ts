// ============================================================
// lib/admin/activity.ts — história zmien v admine („kto čo zmenil")
// ============================================================
// Filip 2026-12-02: v Účte je krátka história (vytvoril / upravil /
// zverejnil / archivoval / zmazal dielo, prihlásenie…). Je to osobný
// údaj (meno + čas) → uchováva sa 90 dní, staršie záznamy sa mažú pri
// každom zápise. Uvedené v zásadách ochrany údajov.
// Zlyhanie zápisu histórie NIKDY nezastaví samotnú zmenu (len log).
// ============================================================

import { desc, eq, lt, sql } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { activityLogTable, adminUsersTable } from "@/lib/db/schema";

export type Action =
  | "login"
  | "logout"
  | "password"
  | "create"
  | "update"
  | "publish"
  | "unpublish"
  | "archive"
  | "delete"
  | "photo-add"
  | "photo-delete"
  | "cleanup";
export type Entity = "account" | "work" | "material" | "settings" | "files";

export const ACTIVITY_DAYS = 90;

export async function logActivity(
  userId: number | null,
  action: Action,
  entity: Entity,
  entityId?: number | null,
  label?: string | null,
) {
  try {
    await db.insert(activityLogTable).values({
      userId,
      action,
      entity,
      entityId: entityId ?? null,
      label: label ? label.slice(0, 200) : null,
    });
    await db
      .delete(activityLogTable)
      .where(lt(activityLogTable.createdAt, sql`now() - make_interval(days => ${ACTIVITY_DAYS})`));
  } catch (e) {
    console.error("[activity] zápis histórie zlyhal:", e instanceof Error ? e.message : e);
  }
}

/** Posledné záznamy (najnovšie hore) aj s menom používateľa. */
export async function recentActivity(limit = 100) {
  return db
    .select({
      id: activityLogTable.id,
      action: activityLogTable.action,
      entity: activityLogTable.entity,
      entityId: activityLogTable.entityId,
      label: activityLogTable.label,
      createdAt: activityLogTable.createdAt,
      username: adminUsersTable.username,
    })
    .from(activityLogTable)
    .leftJoin(adminUsersTable, eq(adminUsersTable.id, activityLogTable.userId))
    .orderBy(desc(activityLogTable.createdAt))
    .limit(limit);
}
