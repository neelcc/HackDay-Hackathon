import { Router } from "express";
import * as c from "./analytics.controller.js";
export default Router()
  .get("/overview", c.overview)
  .get("/daily", c.daily)
  .get("/monthly", c.monthly)
  .get("/tags", c.tags);
