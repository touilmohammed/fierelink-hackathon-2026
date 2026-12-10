/**
 * Routes HTTP du module M2 (inscription bénévoles).
 * Monté sur /api/volunteers dans apps/api/src/app.ts.
 */
import { VolunteerRegistrationInputSchema } from "@fierelink/shared";
import { Router, type RequestHandler } from "express";
import { createVolunteerStore, getOrInitFairShifts, resetVolunteerStore, type VolunteerStore } from "./mockData";
import { getPlanning, listVolunteers, registerVolunteer } from "./service";

/** organizer : garde des routes réservées à l'admin (liste des inscrits, planning, remise à zéro). */
export function volunteersRouter(store: VolunteerStore = createVolunteerStore(), organizer: RequestHandler): Router {
  const r = Router();

  r.post("/register", (req, res) => {
    const input = VolunteerRegistrationInputSchema.parse(req.body);
    const volunteer = registerVolunteer(store, input);
    res.status(201).json({ volunteer });
  });

  r.post("/demo/reset", organizer, (_req, res) => {
    resetVolunteerStore(store);
    res.status(204).end();
  });

  r.get("/planning/:fairId", organizer, (req, res) => {
    res.json(getPlanning(store, String(req.params.fairId)));
  });

  r.get("/shifts/:fairId", (req, res) => {
    const shifts = getOrInitFairShifts(store, String(req.params.fairId));
    res.json({ fairId: req.params.fairId, shifts });
  });

  r.get("/:fairId", organizer, (req, res) => {
    const volunteers = listVolunteers(store, String(req.params.fairId));
    res.json({ fairId: req.params.fairId, volunteers });
  });

  return r;
}
