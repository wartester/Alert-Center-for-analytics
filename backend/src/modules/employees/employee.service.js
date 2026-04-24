import employeeRepository from "./employee.repository.js";

class EmployeeService {
    async create(employee) {
        return await employeeRepository.create(employee);
    }
    async getAllEmployees() {
        return await employeeRepository.findAll();
    }
    async getEmployeeById(id) {
        return await employeeRepository.findById(id);
    }
    async getEmployeeByEID(EID) {
        return await employeeRepository.findByEID(EID);
    }
    async getEmployeeByEmail(email) {
        return await employeeRepository.findByEmail(email);
    }
    async getEmployeeByRole(role) {
        return await employeeRepository.findByRole(role);
    }
    async getEmployeeByRoleAndDepartment(role, department) {
        return await employeeRepository.findByRoleAndDepartment(role, department);
    }
}

export default new EmployeeService();