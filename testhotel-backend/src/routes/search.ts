import { Router } from "express";
import {
  destinationLookupQuerySchema,
  searchRequestSchema,
} from "../modules/ratehawk/schemas.js";
import { ratehawkService } from "../modules/ratehawk/service.js";

export const searchRouter = Router();

searchRouter.post("/search", async (req, res, next) => {
  try {
    const payload = searchRequestSchema.parse(req.body);
    const response = await ratehawkService.search(payload);
    res.json(response);
  } catch (error) {
    next(error);
  }
});

searchRouter.get("/lookups/destinations", async (req, res, next) => {
  try {
    const parsed = destinationLookupQuerySchema.parse({
      query: req.query.query,
    });
    const response = await ratehawkService.lookupDestinations(parsed.query);
    res.json(response);
  } catch (error) {
    next(error);
  }
});
