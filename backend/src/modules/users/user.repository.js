import User from './user.schema.js';

class UserRepository {

    async create(user) {

        return await User.create(user);

    }

    async findByEmail(email) {

        return await User.findOne({ email });

    }

    async findByEID(EID) {

        return await User.findOne({ EID }).select("-password_hash");

    }

    async findByEIDwithPassword(EID) {
        return await User.findOne({ EID })
    }
    async findByEIDwithOutPassword(EID) {
        return await User.findOne({ EID }).select("-password_hash")
    }

    async findById(id) {

        return await User.findById(id);

    }

    async findAll() {

        return await User.find();

    }

    async findAllByRole(role) {

        return await User.find({ role });

    }

    async findAllByRoleAndDepartment(role, department) {

        return await User.find({ role, department });

    }

    async createMany(usersData) {

        return await User.insertMany(usersData);

    }

    async paginate(page, departmentIds, limit) {

    }
}

export default new UserRepository();