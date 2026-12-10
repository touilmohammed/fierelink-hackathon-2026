/**
 * Routes HTTP du module M2 (bénévoles & matching).
 * Monté sur /api/volunteers dans apps/api/src/app.ts.
 */
import { AcceptMissionInputSchema, VolunteerProfileInputSchema } from "@fierelink/shared";
import { Router } from "express";
import { createVolunteerStore, getOrInitFairShifts, resetVolunteerStore, type VolunteerStore } from "./mockData";
import {
  VolunteerConflictError,
  VolunteerNotFoundError,
  acceptMission,
  getPassByAccessToken,
  getPlanning,
  registerAndMatch,
} from "./service";

export function volunteersRouter(store: VolunteerStore = createVolunteerStore()): Router {
  const r = Router();

  r.post("/register-and-match", async (req, res) => {
    const input = VolunteerProfileInputSchema.parse(req.body);
    const result = await registerAndMatch(store, input);
    res.status(201).json(result);
  });

  r.post("/accept", (req, res) => {
    const input = AcceptMissionInputSchema.parse(req.body);
    try {
      const pass = acceptMission(store, input);
      res.json(pass);
    } catch (err) {
      if (err instanceof VolunteerNotFoundError) {
        return void res.status(404).json({ error: "not_found", message: err.message });
      }
      if (err instanceof VolunteerConflictError) {
        return void res.status(409).json({ error: "shift_full", message: err.message });
      }
      throw err;
    }
  });

  r.get("/pass/:accessToken", (req, res) => {
    try {
      const pass = getPassByAccessToken(store, req.params.accessToken);
      res.json(pass);
    } catch (err) {
      if (err instanceof VolunteerNotFoundError) {
        return void res.status(404).json({ error: "pass_not_found", message: err.message });
      }
      throw err;
    }
  });

  // Prototype : remise à zéro avant une démo (stockage en mémoire, aucune donnée réelle).
  // À retirer quand les données seront dans Supabase.
  r.post("/demo/reset", (_req, res) => {
    resetVolunteerStore(store);
    res.status(204).end();
  });

  // Planning de l'organisateur (prénoms seulement). Prototype : pas encore d'authentification organisateur.
  r.get("/planning/:fairId", (req, res) => {
    res.json(getPlanning(store, req.params.fairId));
  });

  r.get("/shifts/:fairId", (req, res) => {
    const shifts = getOrInitFairShifts(store, req.params.fairId);
    res.json({ fairId: req.params.fairId, shifts });
  });

  return r;
}
