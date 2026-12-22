
import express from "express";
import { BatchControllers } from "./batch.controller";
import { verifyToken } from "../../middlewares/verifyToken";
import { verifyOperator } from "../../middlewares/verifyOperator";

const router = express.Router();

// Public routes
router.get("/", BatchControllers.getAllBatches);
router.get("/:id", BatchControllers.getSingleBatch);

// Operator protected routes
router.post(
  "/",
  verifyToken,
  verifyOperator,
  BatchControllers.createBatch
);

router.get(
  "/my-batches",
  verifyToken,
  verifyOperator,
  BatchControllers.getOperatorBatches
);

router.patch(
  "/:id",
  verifyToken,
  verifyOperator,
  BatchControllers.updateBatch
);

router.delete(
  "/:id",
  verifyToken,
  verifyOperator,
  BatchControllers.deleteBatch
);

router.patch(
  "/:id/status",
  verifyToken,
  verifyOperator,
  BatchControllers.updateBatchStatus
);

export const BatchRoutes = router;
