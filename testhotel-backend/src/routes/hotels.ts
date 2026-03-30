import { Router } from "express";
import { z } from "zod";
import { hotelPageRequestSchema } from "../modules/ratehawk/schemas.js";
import { ratehawkService } from "../modules/ratehawk/service.js";

export const hotelsRouter = Router();

const paramsSchema = z.object({
  hotelId: z.string().min(1),
});

hotelsRouter.get("/hotels/:hotelId", async (req, res, next) => {
  try {
    const { hotelId } = paramsSchema.parse(req.params);
    const response = await ratehawkService.getHotelContent(hotelId);
    res.json(response);
  } catch (error) {
    next(error);
  }
});

hotelsRouter.post("/hotels/hp", async (req, res, next) => {
  try {
    const payload = hotelPageRequestSchema.parse(req.body);
    const response = await ratehawkService.getHotelPage(payload);
    res.json(response);
  } catch (error) {
    next(error);
  }
});
