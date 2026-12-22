
import express from "express";
import { BatchRoutes } from "../modules/batch/batch.route";

const router = express.Router();

router.use("/batches", BatchRoutes);

export default router;
