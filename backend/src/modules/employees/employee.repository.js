import Employee from "./employee.schema.js";

class EmployeeRepository {
    async create(employee) {
        return await employee.save();
    }
    async findAll() {
        return await Employee.find();
    }
    async findById(id) {
        return await Employee.findById(id);
    }
    async findByEID(EID) {
        return await Employee.findOne({ EID });
    }
    async findByEmail(email) {
        return await Employee.findOne({ email });
    }
    async findByRole(role) {
        return await Employee.find({ role });
    }
    async findByRoleAndDepartment(role, department) {
        return await Employee.find({ role, department });
    }

}

export default new EmployeeRepository();