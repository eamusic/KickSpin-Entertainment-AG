import { and, desc, eq, gt, ilike, max, or, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { session as sessionTable, user } from "../accounts/auth-schema";
import { adminAudit } from "../audit/audit.schema";
import { betTicket } from "../bets/bets.schema";
import { listPendingEvents } from "../bets/settlement.repository";
import { casinoRound } from "../casino/casino.schema";
import { sportsEvent } from "../sportsbook/sportsbook.schema";
import { ledgerEntry, wallet } from "../wallet/wallet.schema";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const DAY_MS = 86_400_000;

export type UserValues = {
  name?: string;
  email?: string;
  role?: string;
  emailVerified?: boolean;
};

// ---------- Resumen ----------
export async function dashboardStats() {
  const since = new Date(Date.now() - DAY_MS);

  const [users] = await db
    .select({
      total: sql<number>`count(*)::int`,
      banned: sql<number>`(count(*) filter (where ${user.banned}))::int`,
    })
    .from(user);

  const [open] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(betTicket)
    .where(eq(betTicket.status, "open"));

  const [flow] = await db
    .select({
      staked: sql<string>`coalesce(sum(-${ledgerEntry.amount}) filter (where ${ledgerEntry.type} in ('bet_stake','casino_bet')), 0)`,
      paid: sql<string>`coalesce(sum(${ledgerEntry.amount}) filter (where ${ledgerEntry.type} in ('bet_win','casino_win')), 0)`,
      refunded: sql<string>`coalesce(sum(${ledgerEntry.amount}) filter (where ${ledgerEntry.type} in ('bet_refund','casino_refund')), 0)`,
    })
    .from(ledgerEntry)
    .innerJoin(wallet, eq(ledgerEntry.walletId, wallet.id))
    .where(and(eq(wallet.currency, "EUR"), gt(ledgerEntry.createdAt, since)));

  const [bal] = await db
    .select({ total: sql<string>`coalesce(sum(${wallet.balance}), 0)` })
    .from(wallet)
    .where(eq(wallet.currency, "EUR"));

  const [odds] = await db.select({ last: max(sportsEvent.oddsUpdatedAt) }).from(sportsEvent);
  const pending = await listPendingEvents();

  const staked = Number(flow?.staked ?? 0);
  const paid = Number(flow?.paid ?? 0);
  const refunded = Number(flow?.refunded ?? 0);

  return {
    users: users.total,
    usersBanned: users.banned,
    openTickets: open.n,
    staked24h: staked,
    paid24h: paid,
    refunded24h: refunded,
    houseNet24h: staked - refunded - paid,
    playerBalances: Number(bal?.total ?? 0),
    pendingEvents: pending.length,
    lastOddsUpdate: odds?.last ?? null,
  };
}

// ---------- Usuarios ----------
export async function listUsers(q: string, limit: number) {
  const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const where = q ? or(ilike(user.email, pattern), ilike(user.name, pattern)) : undefined;

  return db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      banned: user.banned,
      banReason: user.banReason,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
      balance: wallet.balance,
    })
    .from(user)
    .leftJoin(wallet, and(eq(wallet.userId, user.id), eq(wallet.currency, "EUR")))
    .where(where)
    .orderBy(desc(user.createdAt))
    .limit(limit);
}

export async function getUserRow(tx: Tx, id: string) {
  const rows = await tx.select().from(user).where(eq(user.id, id));
  return rows[0];
}

export async function updateUserRow(tx: Tx, id: string, values: UserValues) {
  await tx.update(user).set({ ...values, updatedAt: new Date() }).where(eq(user.id, id));
}

export async function setBanRow(tx: Tx, id: string, banned: boolean, reason: string | null) {
  await tx
    .update(user)
    .set({ banned, banReason: reason, banExpires: null, updatedAt: new Date() })
    .where(eq(user.id, id));
}

export async function deleteSessions(tx: Tx, userId: string) {
  await tx.delete(sessionTable).where(eq(sessionTable.userId, userId));
}

// ---------- Apuestas ----------
export async function listTickets(status: string | null, limit: number) {
  return db
    .select({
      id: betTicket.id,
      type: betTicket.type,
      stake: betTicket.stake,
      totalOddsMilli: betTicket.totalOddsMilli,
      potentialPayout: betTicket.potentialPayout,
      payout: betTicket.payout,
      status: betTicket.status,
      createdAt: betTicket.createdAt,
      userName: user.name,
      userEmail: user.email,
      legs: sql<number>`(select count(*)::int from bet_leg l where l.ticket_id = ${betTicket.id})`,
    })
    .from(betTicket)
    .innerJoin(user, eq(user.id, betTicket.userId))
    .where(status ? eq(betTicket.status, status) : undefined)
    .orderBy(desc(betTicket.createdAt))
    .limit(limit);
}

// ---------- Casino ----------
export async function casinoOverview() {
  const since = new Date(Date.now() - DAY_MS);

  const [s] = await db
    .select({
      rounds: sql<number>`count(*)::int`,
      staked: sql<string>`coalesce(sum(${casinoRound.betAmount}) filter (where ${casinoRound.status} <> 'rolled_back'), 0)`,
      paid: sql<string>`coalesce(sum(${casinoRound.winAmount}) filter (where ${casinoRound.status} = 'settled'), 0)`,
    })
    .from(casinoRound)
    .where(gt(casinoRound.createdAt, since));

  const rows = await db
    .select({
      id: casinoRound.id,
      gameId: casinoRound.gameId,
      status: casinoRound.status,
      betAmount: casinoRound.betAmount,
      winAmount: casinoRound.winAmount,
      createdAt: casinoRound.createdAt,
      userName: user.name,
    })
    .from(casinoRound)
    .innerJoin(user, eq(user.id, casinoRound.userId))
    .orderBy(desc(casinoRound.createdAt))
    .limit(50);

  const staked = Number(s?.staked ?? 0);
  const paid = Number(s?.paid ?? 0);
  return { rounds: s?.rounds ?? 0, staked, paid, net: staked - paid, rows };
}

// ---------- Auditoría ----------
export async function listAudit(limit: number) {
  return db
    .select({
      id: adminAudit.id,
      actor: adminAudit.actor,
      actorName: user.name,
      action: adminAudit.action,
      targetId: adminAudit.targetId,
      details: adminAudit.details,
      createdAt: adminAudit.createdAt,
    })
    .from(adminAudit)
    .leftJoin(user, eq(user.id, adminAudit.actor))
    .orderBy(desc(adminAudit.createdAt))
    .limit(limit);
}
