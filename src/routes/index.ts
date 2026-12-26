
import express from "express";
import { BatchRoutes } from "../modules/batch/batch.route";
import { CropRoutes } from "../modules/crop/crop.route";

const router = express.Router();

router.use("/batches", BatchRoutes);
router.use("/crops", CropRoutes);

export default router;
