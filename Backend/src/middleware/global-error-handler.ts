import type { ErrorRequestHandler } from "express";
import { randomUUID } from "node:crypto";
import { ZodError } from "zod";
import createError from "http-errors";
import { Prisma } from "../generated/prisma/client.js";

export const globalErrorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  let status = 500,
    msg = "An unexpected error occurred.";
  if (err instanceof ZodError) {
    status = 400;
    const issue = err.issues[0];
    msg = [issue.path.join("."), issue.message].filter(Boolean).join(": ");
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2025") {
      status = 404;
      msg = "Record not found";
    }
    if (err.code === "P2002") {
      status = 409;
      msg = "This name or request already exists.";
    }
    if (["P2003", "P2034"].includes(err.code)) {
      status = 409;
      msg = "A related record changed. Refresh and try again.";
    }
  } else if (createError.isHttpError(err) && err.status < 500) {
    status = err.status;
    msg = "body" in err ? "Invalid request body" : err.message;
  }
  const ref = randomUUID();
  if (status >= 500)
    console.error("Request failed", ref, err instanceof Error ? err.name : "Unknown error");
  res
    .status(status)
    .json({
      errors: [
        {
          ref,
          type: status === 400 ? "ValidationError" : "RequestError",
          msg,
          path: req.path,
          location: "server",
        },
      ],
    });
};
