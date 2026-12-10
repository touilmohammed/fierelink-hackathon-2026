/**
 * Routes HTTP du module M2 (inscription bénévoles).
 * Monté sur /api/volunteers dans apps/api/src/app.ts.
 */
import { VolunteerRegistrationInputSchema } from "@fierelink/shared";
import { Router } from "express";
import { createVolunteerStore, type VolunteerStore } from "./mockData";
import { listVolunteers, registerVolunteer } from "./service";

export function volunteersRouter(store: VolunteerStore = createVolunteerStore()): Router {
  const r = Router();

  r.post("/register", (req, res) => {
    const input = VolunteerRegistrationInputSchema.parse(req.body);
    const volunteer = registerVolunteer(store, input);
    res.status(201).json({ volunteer });
  });

  r.get("/:fairId", (req, res) => {
    const volunteers = listVolunteers(store, req.params.fairId);
    res.json({ fairId: req.params.fairId, volunteers });
  });

  return r;
}
