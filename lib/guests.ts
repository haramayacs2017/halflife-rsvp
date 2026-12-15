// Demo data for the UI preview. Fake guests — no real student records on screen.
// Replaced by SQLite rows when the bot is wired in (phase 2).

export type Status = "yes" | "no" | "maybe" | "pending";

export type Guest = {
  id: number;
  name: string;
  handle: string;
  dept: "CSc" | "ISY" | "SWE" | "IT";
  year: string;
  status: Status;
  plus: number;
  note: string;
  at: string;
};

export const EVENT = {
  title: "HALF-LIFE",
  subtitle: "CS & IS Night",
  date: "2026-12-27T19:00:00+03:00",
  venue: "Haramaya University · Main Campus Hall",
  capacity: 400,
  bot: "https://t.me/halflife_rsvp_bot",
};

export const GUESTS: Guest[] = [
  { id: 1, name: "Dagim Alemu", handle: "dagim_a", dept: "SWE", year: "5th", status: "yes", plus: 1, note: "Coming with my roommate", at: "2m ago" },
  { id: 2, name: "Hanna Tesfaye", handle: "hannat", dept: "CSc", year: "3rd", status: "yes", plus: 0, note: "", at: "6m ago" },
  { id: 3, name: "Yonas Gebre", handle: "yonasg", dept: "ISY", year: "4th", status: "maybe", plus: 0, note: "Depends on the exam schedule", at: "11m ago" },
  { id: 4, name: "Meron Bekele", handle: "meronb", dept: "CSc", year: "2nd", status: "yes", plus: 2, note: "Bringing two friends from IT", at: "18m ago" },
  { id: 5, name: "Abel Mekonnen", handle: "abelm", dept: "IT", year: "3rd", status: "pending", plus: 0, note: "", at: "24m ago" },
  { id: 6, name: "Sara Girma", handle: "sarag", dept: "ISY", year: "3rd", status: "yes", plus: 0, note: "", at: "31m ago" },
  { id: 7, name: "Kalkidan Wolde", handle: "kalki", dept: "CSc", year: "4th", status: "no", plus: 0, note: "Out of town that week", at: "44m ago" },
  { id: 8, name: "Nahom Assefa", handle: "nahom", dept: "SWE", year: "2nd", status: "yes", plus: 1, note: "", at: "52m ago" },
  { id: 9, name: "Bethel Tadesse", handle: "bety", dept: "ISY", year: "2nd", status: "maybe", plus: 0, note: "", at: "1h ago" },
  { id: 10, name: "Eyob Haile", handle: "eyobh", dept: "IT", year: "4th", status: "yes", plus: 0, note: "Bringing the projector", at: "1h ago" },
  { id: 11, name: "Rahel Desta", handle: "raheld", dept: "CSc", year: "5th", status: "pending", plus: 0, note: "", at: "2h ago" },
  { id: 12, name: "Samuel Kebede", handle: "samk", dept: "SWE", year: "3rd", status: "yes", plus: 0, note: "", at: "2h ago" },
  { id: 13, name: "Tsion Alemu", handle: "tsiona", dept: "ISY", year: "5th", status: "no", plus: 0, note: "Internship in Addis", at: "3h ago" },
  { id: 14, name: "Bereket Mulu", handle: "bereket", dept: "CSc", year: "3rd", status: "yes", plus: 1, note: "", at: "3h ago" },
  { id: 15, name: "Lidya Teshome", handle: "lidyat", dept: "IT", year: "2nd", status: "maybe", plus: 0, note: "Will confirm Friday", at: "4h ago" },
  { id: 16, name: "Mikiyas Fikru", handle: "mikiyas", dept: "SWE", year: "4th", status: "yes", plus: 0, note: "", at: "4h ago" },
  { id: 17, name: "Eyerusalem Bitew", handle: "eyerus", dept: "CSc", year: "2nd", status: "yes", plus: 0, note: "", at: "5h ago" },
  { id: 18, name: "Henok Asrat", handle: "henoka", dept: "ISY", year: "4th", status: "pending", plus: 0, note: "", at: "5h ago" },
  { id: 19, name: "Selam Nuru", handle: "selamn", dept: "IT", year: "3rd", status: "yes", plus: 1, note: "Plus one is CSc", at: "6h ago" },
  { id: 20, name: "Fikremariam Hailu", handle: "fikre", dept: "SWE", year: "5th", status: "yes", plus: 0, note: "", at: "7h ago" },
  { id: 21, name: "Hiwot Legesse", handle: "hiwotl", dept: "CSc", year: "4th", status: "no", plus: 0, note: "", at: "8h ago" },
  { id: 22, name: "Natnael Dagne", handle: "natnael", dept: "ISY", year: "2nd", status: "yes", plus: 0, note: "", at: "9h ago" },
  { id: 23, name: "Rediet Sisay", handle: "rediet", dept: "IT", year: "5th", status: "maybe", plus: 0, note: "", at: "10h ago" },
  { id: 24, name: "Amanuel Girmay", handle: "amanue", dept: "SWE", year: "3rd", status: "yes", plus: 2, note: "Team of three", at: "11h ago" },
];

export function stats(guests: Guest[]) {
  const yes = guests.filter((g) => g.status === "yes");
  const maybe = guests.filter((g) => g.status === "maybe");
  const no = guests.filter((g) => g.status === "no");
  const pending = guests.filter((g) => g.status === "pending");
  const headcount = yes.reduce((n, g) => n + 1 + g.plus, 0);
  return {
    yes: yes.length,
    maybe: maybe.length,
    no: no.length,
    pending: pending.length,
    headcount,
    total: guests.length,
    fill: Math.round((headcount / EVENT.capacity) * 100),
  };
}
