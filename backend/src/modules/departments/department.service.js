import DepartmentRepository from "./department.repository.js";

class DepartmentService {
    async createDepartment(department) {
        return await DepartmentRepository.create(department);
    }

    async getDepartmentById(id) {
        return await DepartmentRepository.getById(id);
    }

    async getAllDepartments() {
        return await DepartmentRepository.getAll();
    }

    async updateDepartment(id, department) {
        return await DepartmentRepository.update(id, department);
    }

    async deleteDepartment(id) {
        return await DepartmentRepository.delete(id);
    }
}

export default new DepartmentService();
