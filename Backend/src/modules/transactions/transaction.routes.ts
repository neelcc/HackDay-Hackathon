import { Router } from "express";
import * as c from "./transaction.controller.js";
export default Router()
  .get("/", c.list)
  .post("/", c.create)
  .get("/:id", c.get)
  .patch("/:id", c.edit)
  .delete("/:id", c.remove);
