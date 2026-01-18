import "express";
import type { Request as ExpressRequest, Response, NextFunction } from "express";

export type AuthUser = {
  id: string;       // UUID
  username?: string;
  email?: string;
  isAdmin?: boolean;
};

declare global {
    namespace Express {
      interface Request {
        user: AuthUser | null;   // ✅ במקום unknown | null
        requestId: string;
        validated?: {
          body?: any;
          query?: any;
          params?: any;
        };
      }
    }
  }

export interface TypedRequest<TBody = unknown, TQuery = unknown, TParams = unknown>
  extends ExpressRequest {
  validated: {
    body: TBody;
    query?: TQuery;
    params?: TParams;
  };
}

export type ValidatedRequestHandler<TBody = unknown, TQuery = unknown, TParams = unknown> = (
  req: TypedRequest<TBody, TQuery, TParams>,
  res: Response,
  next?: NextFunction
) => Promise<any> | any;

export {};
