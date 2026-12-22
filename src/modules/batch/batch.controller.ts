import { Request, Response } from "express";
import { ParamsDictionary } from "express-serve-static-core";
import { BatchServices } from "./batch.service";

interface AuthRequest<P = ParamsDictionary> extends Request<P> {
  user?: {
    email: string;
  };
}

const createBatch = async (req: AuthRequest, res: Response) => {
  try {
    const result = await BatchServices.createBatch({
      ...req.body,
      operatorEmail: req.user?.email,
    });

    res.status(201).json({
      success: true,
      message: "Batch created successfully",
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Batch creation failed",
    });
  }
};


const getAllBatches = async (req: Request, res: Response) => {
  try {
    const result = await BatchServices.getAllBatches({
      search: req.query.search as string,
      category: req.query.category as string,
      district: req.query.district as string,
      sort: req.query.sort as string,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 9,
    });

    res.status(200).json({
      success: true,
      message: "Batches retrieved successfully",
      data: result,
    });
  } catch (error) {
    console.error("GET ALL BATCHES ERROR:", error);

    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Failed to retrieve batches",
    });
  }
};


const getSingleBatch = async (req: Request<{ id: string }>, res: Response) => {
  try {
    const result = await BatchServices.getSingleBatch(req.params.id);

    res.status(200).json({
      success: true,
      message: "Batch retrieved successfully",
      data: result,
    });
  } catch (error) {
    res.status(404).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Batch not found",
    });
  }
};

const getOperatorBatches = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const result = await BatchServices.getOperatorBatches(
      req.user!.email
    );

    res.status(200).json({
      success: true,
      message: "Operator batches retrieved successfully",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve operator batches",
    });
  }
};

const updateBatch = async (req: AuthRequest<{ id: string }>, res: Response) => {
  try {
    const result = await BatchServices.updateBatch(
      req.params.id,
      req.user!.email,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "Batch updated successfully",
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Batch update failed",
    });
  }
};

const deleteBatch = async (req: AuthRequest<{ id: string }>, res: Response) => {
  try {
    const result = await BatchServices.deleteBatch(
      req.params.id,
      req.user!.email
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Batch deletion failed",
    });
  }
};

const updateBatchStatus = async (
  req: AuthRequest<{ id: string }>,
  res: Response
) => {
  try {
    const result = await BatchServices.updateBatchStatus(
      req.params.id,
      req.user!.email,
      req.body.status
    );

    res.status(200).json({
      success: true,
      message: "Batch status updated successfully",
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Status update failed",
    });
  }
};

export const BatchControllers = {
  createBatch,
  getAllBatches,
  getSingleBatch,
  getOperatorBatches,
  updateBatch,
  deleteBatch,
  updateBatchStatus,
};
