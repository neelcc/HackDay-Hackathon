import { Router } from "express";
import * as c from "./trip.controller.js";
export default Router()
  .get("/", c.list)
  .post("/", c.create)
  .patch("/:id", c.edit)
  .delete("/:id", c.remove)
  .get("/:id", c.get)
  .get("/:id/summary", c.summary)
  .patch("/:id/complete", c.complete);
