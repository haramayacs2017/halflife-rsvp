import type { D1Database } from "@cloudflare/workers-types";
import { EVENT_SLUG } from "./config";

export type Student = {
  id: string;
  id_norm: string;
  name: string;
  dept: string | null;
  year: string | null;
  campus: string | null;
};

export type Account = {
  telegram_id: number;
  telegram_username: string | null;
  telegram_name: string | null;
  student_id: string | null;
  student_id_norm: string | null;
  full_name: string;
  dept: string | null;
  section: string | null;
  year: string | null;
  verified: number;
  created_at: string;
  updated_at: string;
};

export type Rsvp = {
  id: number;
  status: "yes" | "no";
  plus_ones: number;
  note: string | null;
  confirmation_token: string | null;
  updated_at: string;
};

export type EventRow = {
  id: number;
  slug: string;
  title: string;
  subtitle: string | null;
  starts_at: string;
  venue: string | null;
  capacity: number | null;
  status: string;
};

export async function getEvent(db: D1Database): Promise<EventRow | null> {
  return db
    .prepare("SELECT * FROM events WHERE slug = ?")
    .bind(EVENT_SLUG)
    .first<EventRow>();
}

export async function getAccount(db: D1Database, telegramId: number): Promise<Account | null> {
  return db
    .prepare("SELECT * FROM accounts WHERE telegram_id = ?")
    .bind(telegramId)
    .first<Account>();
}

export async function getRsvp(
  db: D1Database,
  eventId: number,
  telegramId: number,
): Promise<Rsvp | null> {
  return db
    .prepare(
      "SELECT id, status, plus_ones, note, confirmation_token, updated_at FROM rsvps WHERE event_id = ? AND telegram_id = ?",
    )
    .bind(eventId, telegramId)
    .first<Rsvp>();
}

export async function findStudent(db: D1Database, idNorm: string): Promise<Student | null> {
  return db
    .prepare("SELECT id, id_norm, name, dept, year, campus FROM students WHERE id_norm = ?")
    .bind(idNorm)
    .first<Student>();
}

export async function getAccountByStudent(
  db: D1Database,
  idNorm: string,
): Promise<Account | null> {
  return db
    .prepare("SELECT * FROM accounts WHERE student_id_norm = ?")
    .bind(idNorm)
    .first<Account>();
}

export function json(data: unknown, status = 200, headers?: Record<string, string>) {
  return Response.json(data, { status, headers });
}
