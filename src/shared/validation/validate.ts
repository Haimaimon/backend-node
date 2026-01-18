// src/validation/validate.ts
import type { Request, Response, NextFunction } from "express";
import type { ZodTypeAny, infer as zInfer } from "zod";

type Schemas<B extends ZodTypeAny | undefined, Q extends ZodTypeAny | undefined, P extends ZodTypeAny | undefined> = {
  body?: B;
  query?: Q;
  params?: P;
};

export function validate<
  B extends ZodTypeAny | undefined = undefined,
  Q extends ZodTypeAny | undefined = undefined,
  P extends ZodTypeAny | undefined = undefined
>(schemas: Schemas<B, Q, P>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    req.validated = {
      body: schemas.body ? schemas.body.parse(req.body) : undefined,
      query: schemas.query ? schemas.query.parse(req.query) : undefined,
      params: schemas.params ? schemas.params.parse(req.params) : undefined,
    };

    // 👇 שורה חשובה: מחזירה טיפוס ל-TS בתוך הקונטרולר דרך casting
    next();
  };
}

// עוזר טיפוסי לשימוש בקונטרולר (נוח מאוד)
export type ValidatedBody<T extends ZodTypeAny> = zInfer<T>;
