import express from "express";
import { BatchControllers } from "./batch.controller";
import { verifyToken } from "../../middlewares/verifyToken";
import {
  verifyOperator,
  requireVerifiedOperator,
} from "../../middlewares/verifyOperator";

const router = express.Router();

// Public routes
router.get("/", BatchControllers.getAllBatches);

// Operator routes.
// NOTE: static paths (/my-batches) MUST be declared before "/:id",
// otherwise Express matches them as an id and they break.
router.get(
  "/my-batches",
  verifyToken,
  verifyOperator,
  BatchControllers.getOperatorBatches
);

router.get(
  "/:id/orders",
  verifyToken,
  verifyOperator,
  BatchControllers.getBatchOrders
);

// Creating or changing a batch also needs a verified operator.
router.post(
  "/",
  verifyToken,
  verifyOperator,
  requireVerifiedOperator,
  BatchControllers.createBatch
);

router.patch(
  "/:id",
  verifyToken,
  verifyOperator,
  requireVerifiedOperator,
  BatchControllers.updateBatch
);

router.delete(
  "/:id",
  verifyToken,
  verifyOperator,
  requireVerifiedOperator,
  BatchControllers.deleteBatch
);

router.patch(
  "/:id/status",
  verifyToken,
  verifyOperator,
  requireVerifiedOperator,
  BatchControllers.updateBatchStatus
);

// Keep the dynamic ":id" route last so it never swallows the static paths above.
router.get("/:id", BatchControllers.getSingleBatch);

export const BatchRoutes = router;
