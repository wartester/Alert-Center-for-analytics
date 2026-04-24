import userService from '../users/user.service.js';


class AuthController {
    async login(req, res) {
        const user = await userService.getUserByEID(req.user.EID);
        if (!user) {
            return res.status(401).json({
                message: "User not found",
            });
        }

        const updatedUser = {
            EID: user.EID,
            role: user.role,
            departmentId: user.departmentId,
            firstName: user.firstName,
            lastName: user.lastName,
            fullName: `${user.firstName} ${user.lastName}`,
            email: user.email,
            gender: user.gender,
            img: user.img ? user.img : "",
            _id: user._id
        }
        res.json({
            message: "Login successful",
            user: updatedUser,
        });
    }
    async logout(req, res) {
        req.logout((err) => {
            if (err) return res.sendStatus(400);

            req.session.destroy((destroyErr) => {
                if (destroyErr) {
                    console.error('Session destroy error:', destroyErr);
                    return res.status(500).json({ error: 'Session cleanup failed' });
                }

                res.clearCookie('alert-center-sid'); // Use your session cookie name
                res.status(200).json({ message: 'Logged out successfully' });
            });
        });
    }
}

export default new AuthController();
