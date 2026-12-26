import express from "express";
import Crop from "./crop.model";

const router = express.Router();

// Public master list of active crops. The Add Batch form reads this to
// populate its crop select; batches can only be built from these.
router.get("/", async (_req, res) => {
  try {
    const crops = await Crop.find({ isActive: true }).sort({ name: 1 });

    res.status(200).json({
      success: true,
      message: "Crops retrieved successfully",
      data: crops,
    });
  } catch (error) {
    console.error("GET CROPS ERROR:", error);

    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to retrieve crops",
    });
  }
});

export const CropRoutes = router;
