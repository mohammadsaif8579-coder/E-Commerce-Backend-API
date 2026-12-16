import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { asyncHandler, HttpError } from '../utils/http.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const authorization = req.get('authorization') || '';
  const [scheme, token, ...extra] = authorization.split(' ');
  if (scheme !== 'Bearer' || !token || extra.length > 0) {
    throw new HttpError(401, 'Authentication is required.');
  }

  let claims;
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new HttpError(401, 'Invalid or expired authentication token.');
  }

  if (typeof claims !== 'object' || typeof claims.sub !== 'string') {
    throw new HttpError(401, 'Invalid authentication token.');
  }

  const user = await User.findById(claims.sub);
  if (!user) {
    throw new HttpError(401, 'The account for this token no longer exists.');
  }

  req.user = user;
  next();
});

export function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new HttpError(403, 'You do not have permission to perform this action.'));
    }
    return next();
  };
}
