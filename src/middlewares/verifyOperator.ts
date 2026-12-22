import { NextFunction, Request, Response } from "express";

export const verifyOperator = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (req.user?.role !== "operator") {
    res.status(403).json({
      success: false,
      message: "Operator access required",
    });
    return;
  }

  next();
};
