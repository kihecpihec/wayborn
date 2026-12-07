import { test } from "node:test";
import { exerciseSubmissionBoundaries } from "./exerciseSubmission.ts";

test(
  "real Edge HTTP: concurrency, pagination, cross-account privacy, terminal cleanup and durable rate limiting",
  exerciseSubmissionBoundaries,
);
