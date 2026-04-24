import Department from "./department.schema.js";

class DepartmentRepository {
    async create(department) {
        return await Department.create(department);
    }

    async getById(id) {
        return await Department.findById(id);
    }

    async getAll() {
        return await Department.find();
    }

    async update(id, department) {
        return await Department.findByIdAndUpdate(id, department, { new: true });
    }

    async delete(id) {
        return await Department.findByIdAndDelete(id);
    }
}

export default new DepartmentRepository();