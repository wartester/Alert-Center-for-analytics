import userRepository from './user.repository.js';

class UserService {

    async register(userData) {

        return await userRepository.create(userData);

    }

    async getUserByEmail(email) {

        return await userRepository.findByEmail(email);

    }

    async getUserByEID(EID) {

        return await userRepository.findByEIDwithPassword(EID);

    }

    async getUserByEIDwithOutPassword(EID) {
        return await userRepository.findByEIDwithOutPassword(EID);
    }

    async getUserById(id) {

        return await userRepository.findById(id);

    }

    async getAllUsers() {

        return await userRepository.findAll();

    }

    async getAllUsersByRole(role) {

        return await userRepository.findAllByRole(role);

    }

    async getAllUsersByRoleAndDepartment(role, department) {

        return await userRepository.findAllByRoleAndDepartment(role, department);

    }

    async createManyUsers(usersData) {

        return await userRepository.createMany(usersData);

    }

    async getProfile(EID) {
        const profile = await userRepository.findByEID(EID);
        return profile;
    }

    async getPaginate(page, departmentIds, limit) {
        return await userRepository.paginate(page, departmentIds, limit);
    }
}

export default new UserService();
