export interface IerrorDetail {
  field: string;
  message: string;
}

// An error we expect (bad input, not found, forbidden...). The error middleware
// sends its status code and message to the client.
export class AppError extends Error {
  constructor(
    public readonly status_code: number,
    message: string,
    public readonly errors?: IerrorDetail[]
  ) {
    super(message);
    this.name = "AppError";
  }
}
