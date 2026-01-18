export class ApiError extends Error {
    public readonly status: number;
    public readonly detail: string;
    public readonly extra?: unknown;
  
    constructor(status: number, detail: string, extra?: unknown) {
      super(detail);
      this.status = status;
      this.detail = detail;
      this.extra = extra;
    }
  }
  