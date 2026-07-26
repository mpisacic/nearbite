import { CreateFavoriteRequest } from "@nearbite/shared";

interface ValidationError {
  fieldName: string;
  message: string;
}

interface CreateFavoriteBodyValidation {
  validationErrors: ValidationError[];
}

export function validateCreateFavoriteBody(
  body: CreateFavoriteRequest,
): CreateFavoriteBodyValidation {
  const validationErrors: ValidationError[] = [];

  if (!body.restaurantId) {
    validationErrors.push({
      fieldName: "restaurantId",
      message: "restaurantId is required",
    });
  }

  if (!body.name) {
    validationErrors.push({
      fieldName: "name",
      message: "name is required",
    });
  }

  if (!body.comment) {
    validationErrors.push({
      fieldName: "comment",
      message: "comment is required",
    });
  }

  if ((body.comment?.length ?? 0) > 500) {
    validationErrors.push({
      fieldName: "comment",
      message: "comment must be at most 500 characters",
    });
  }

  return { validationErrors };
}
