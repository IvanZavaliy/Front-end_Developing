"use strict";
// =============================================================================
// types.ts — Core type system for the type-safe API client generator
// =============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidationError = void 0;
// -----------------------------------------------------------------------------
// Validation Error
// -----------------------------------------------------------------------------
/** Custom error class for runtime validation failures */
class ValidationError extends Error {
    constructor(field, reason) {
        super(`Validation error for "${field}": ${reason}`);
        this.name = "ValidationError";
        this.field = field;
        this.reason = reason;
    }
}
exports.ValidationError = ValidationError;
//# sourceMappingURL=types.js.map