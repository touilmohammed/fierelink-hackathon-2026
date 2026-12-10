/**
 * Stockage en mémoire des inscriptions bénévoles par foire
 * (en attendant le branchement sur Supabase après le merge M1).
 */
import type { VolunteerRegistration } from "@fierelink/shared";
import type { Shift } from "@fierelink/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ok, okList } from "../../lib/supabase";
import seedData from "../../../../../supabase/seed/demo-volunteers-shifts.json" with { type: "json" };

/** Inscriptions : en mémoire, ou table Supabase volunteer_registrations. */
export interface RegistrationRepo {
  add(volunteer: VolunteerRegistration): Promise<void>;
  /** Du plus récent au plus ancien. */
  list(fairId: string): Promise<VolunteerRegistration[]>;
  clear(): Promise<void>;
}

export interface VolunteerStore {
  registrations: RegistrationRepo;
  shiftsByFair: Map<string, Shift[]>;
}

const SEED_SHIFTS = seedData.shifts as Shift[];
const BASE_DEMO_SHIFTS = SEED_SHIFTS.filter((shift) => shift.fairId === "festa-legnu-demo");

function memoryRegistrations(): RegistrationRepo {
  const byFair = new Map<string, VolunteerRegistration[]>();
  return {
    add: async (v) => { byFair.set(v.fairId, [v, ...(byFair.get(v.fairId) ?? [])]); },
    list: async (fairId) => [...(byFair.get(fairId) ?? [])],
    clear: async () => { byFair.clear(); },
  };
}

interface RegistrationRow {
  id: string; fair_id: string; last_name: string; first_name: string; age: number; phone: string;
  availabilities: VolunteerRegistration["availabilities"]; created_at: string;
}

function supabaseRegistrations(db: SupabaseClient): RegistrationRepo {
  return {
    add: async (v) => {
      ok(await db.from("volunteer_registrations").insert({
        id: v.id, fair_id: v.fairId, last_name: v.lastName, first_name: v.firstName, age: v.age,
        phone: v.phone, availabilities: v.availabilities, created_at: v.createdAt,
      }));
    },
    list: async (fairId) =>
      okList(await db.from("volunteer_registrations").select("*").eq("fair_id", fairId).order("created_at", { ascending: false }).returns<RegistrationRow[]>())
        .map((r) => ({
          id: r.id, fairId: r.fair_id, lastName: r.last_name, firstName: r.first_name, age: r.age,
          phone: r.phone, availabilities: r.availabilities, createdAt: new Date(r.created_at).toISOString(),
        })),
    clear: async () => { ok(await db.from("volunteer_registrations").delete().not("id", "is", null)); },
  };
}

export function createVolunteerStore(db: SupabaseClient | null = null): VolunteerStore {
  return {
    registrations: db ? supabaseRegistrations(db) : memoryRegistrations(),
    shiftsByFair: new Map(),
  };
}

export async function resetVolunteerStore(store: VolunteerStore): Promise<void> {
  await store.registrations.clear();
  store.shiftsByFair.clear();
}

export function getOrInitFairShifts(store: VolunteerStore, fairId: string): Shift[] {
  const existing = store.shiftsByFair.get(fairId);
  if (existing) return existing;

  const ownShifts = SEED_SHIFTS.filter((shift) => shift.fairId === fairId);
  const shifts = (ownShifts.length > 0 ? ownShifts : BASE_DEMO_SHIFTS).map((shift) => ({
    ...shift,
    fairId,
    tags: [...shift.tags],
  }));
  store.shiftsByFair.set(fairId, shifts);
  return shifts;
}
