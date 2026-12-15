import { logger } from "../utils/logger.js";
import { setTimeout as sleep } from "node:timers/promises";
import { claimJobs, processJob } from "./queue.js";


export async function startWorker(signal?: AbortSignal) {
  logger.info("Worker started");
  while (!signal?.aborted) {
    try {
      const jobs = await claimJobs();

      const results = await Promise.allSettled(
        jobs.map(job => processJob(job))
      );

      results.forEach((result, index) => {
        if (result.status === "rejected") {
          logger.error("Job processing failed", {
            jobId: jobs[index].id,
            error: result.reason,
          });
        }
      });
    } catch (error) {
      logger.error("Worker iteration failed", error);
    }

    try {
      await sleep(10000, undefined, { signal });
    } catch (error) {
      if (!signal?.aborted) throw error;
    }
  }
}
