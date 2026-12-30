// Internal errors (middleware, guards) are English. Errors a user can read
// are Indonesian, thrown from services with a message that says what the user
// can do.

export class BadRequestError extends Error {
  constructor(message: string) {
    super(message);

    this.name = "BadRequestError";
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);

    this.name = "NotFoundError";
  }
}

// Someone else changed the same data since the client read it.
export class ConflictError extends Error {
  constructor(message: string) {
    super(message);

    this.name = "ConflictError";
  }
}

export class ValidationError extends Error {
  public items?: object;

  constructor(message: string, items?: object) {
    super(message);

    this.name = "ValidationError";
    this.items = items;
  }
}

export class UnauthorizedError extends Error {
  constructor(message: string) {
    super(message);

    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends Error {
  constructor(message: string) {
    super(message);

    this.name = "ForbiddenError";
  }
}

export class PayloadTooLargeError extends Error {
  constructor(message: string) {
    super(message);

    this.name = "PayloadTooLargeError";
  }
}

export class TooManyRequestsError extends Error {
  constructor(message: string) {
    super(message);

    this.name = "TooManyRequestsError";
  }
}
