import passport from 'passport';
import { HTTP_STATUS } from './auth.constants.js';
export const authenticateJWT = passport.authenticate('jwt', { session: false });

export const authenticateLocal = passport.authenticate('local', { session: true });


export const checkAuth = (roles) => {
    return (req, res, next) => {
        if (!req.isAuthenticated()) {
            return res
                .status(HTTP_STATUS.UNAUTHORIZED)
                .json({ message: "Unauthorized" });
        }
        if (roles === undefined || roles?.length === 0) return next();
        for (const role of roles) {
            if (req.user?.role === role) return next();
        }

        res.status(HTTP_STATUS.FORBIDDEN).json({
            message: "Forbidden",
        });
    };
};