import { NextFunction, Request, Response } from "express";
import User from "../modules/user/user.model";

export interface OperatorUser {
  email: string;
  name: string;
  farmName: string;
  isVerified: boolean;
}

declare global {
  namespace Express {
    interface Request {
      operator?: OperatorUser;
    }
  }
}

// Looks the account up in the database (never trusts the role inside the JWT)
// and attaches the operator profile to the request when it is an operator.
export const verifyOperator = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const email = req.user?.email;

  if (!email) {
    res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
    return;
  }

  try {
    const account = await User.findOne({ email });

    if (!account) {
      res.status(401).json({
        success: false,
        message: "Account not found",
      });
      return;
    }

    if (account.role !== "operator") {
      res.status(403).json({
        success: false,
        message: "Operator access required",
      });
      return;
    }

    req.operator = {
      email,
      name: account.name || email,
      farmName: account.farmName || "",
      isVerified: account.isVerified === true,
    };

    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Operator check failed",
    });
  }
};

// Only a verified operator may create or change a batch.
export const requireVerifiedOperator = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (!req.operator) {
    res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
    return;
  }

  if (!req.operator.isVerified) {
    res.status(403).json({
      success: false,
      message:
        "Your account is waiting for admin verification. You can create batches after you are verified.",
    });
    return;
  }

  next();
};
