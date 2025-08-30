import rateLimit from 'express-rate-limit';

// General API rate limiter
export const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Customer authentication rate limiter (temporarily disabled for development)
export const customerAuthRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // TEMPORARILY INCREASED: 1000 attempts (was 5)
  message: {
    success: false,
    message: 'Too many customer authentication attempts, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Admin authentication rate limiter (temporarily disabled for development)
export const adminAuthRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // TEMPORARILY INCREASED: 1000 attempts (was 20)
  message: {
    success: false,
    message: 'Too many admin authentication attempts, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Combined auth rate limiter that applies different limits based on request
export const authRateLimiter = (req: any, res: any, next: any) => {
  // Check if this is an admin login attempt
  if (req.body && req.body.email === 'admin') {
    return adminAuthRateLimiter(req, res, next);
  } else {
    return customerAuthRateLimiter(req, res, next);
  }
};

export const strictRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // Limit each IP to 10 requests per minute
  message: {
    success: false,
    message: 'Rate limit exceeded, please slow down.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});