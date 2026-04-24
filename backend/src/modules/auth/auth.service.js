import userService from '../users/user.service.js';
import { comparePassword } from './auth.util.js';

class AuthService {
    async validateUser(EID, password) {
        const user = await userService.getUserByEID(EID);
        if (!user) return null;
        const match = await comparePassword(password, user.password_hash);
        if (match) return user;
        return match;
    }
}

export default new AuthService();