// src/modules/auth/auth.types.ts
export type SafeUser = {
    id: string;
    username: string;
    email: string;
    firstName: string;
    lastName: string;
    totalCredits: number;
    creditsUsed: number;
    isVerified: boolean;
  };
  
  export type JwtAccessPayload = {
    sub: string; // userId
    tokenVersion: number;
    type: "access";
  };
  
  export type JwtRefreshPayload = {
    sub: string; // userId
    tokenVersion: number;
    type: "refresh";
  };
  