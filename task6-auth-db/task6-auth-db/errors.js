// An error that knows which HTTP status code it should produce.
class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
module.exports = { ApiError };
