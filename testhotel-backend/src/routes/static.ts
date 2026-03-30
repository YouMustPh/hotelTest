import { Router } from "express";
import {
  staticHotelLookupQuerySchema,
  staticRegionLookupQuerySchema,
  staticSyncTriggerSchema,
} from "../modules/ratehawk/schemas.js";
import { ratehawkService } from "../modules/ratehawk/service.js";

export const staticRouter = Router();

staticRouter.get("/static/hotels", async (req, res, next) => {
  try {
    const parsed = staticHotelLookupQuerySchema.parse(req.query);
    const response = await ratehawkService.lookupStaticHotels(
      parsed.query,
      parsed.limit,
    );
    res.json(response);
  } catch (error) {
    next(error);
  }
});

staticRouter.get("/static/regions", async (req, res, next) => {
  try {
    const parsed = staticRegionLookupQuerySchema.parse(req.query);
    const response = await ratehawkService.lookupStaticRegions(
      parsed.query,
      parsed.limit,
    );
    res.json(response);
  } catch (error) {
    next(error);
  }
});

staticRouter.get("/static/sync/status", async (_req, res, next) => {
  try {
    const response = await ratehawkService.getStaticSyncStatus();
    res.json(response);
  } catch (error) {
    next(error);
  }
});

staticRouter.post("/static/sync", async (req, res, next) => {
  try {
    const parsed = staticSyncTriggerSchema.parse(req.body ?? {});
    await ratehawkService.triggerStaticSync(parsed.mode);
    res.json({ accepted: true, mode: parsed.mode });
  } catch (error) {
    next(error);
  }
});
