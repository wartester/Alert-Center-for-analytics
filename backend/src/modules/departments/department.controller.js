import Department from "./department.schema.js";
import DepartmentService from "./department.service.js";

class DepartmentController {
    async createDepartment(req, res) {
        const department = await DepartmentService.createDepartment(req.body);
        res.status(201).json(department);
    }

    async getDepartmentById(req, res) {
        const department = await DepartmentService.getDepartmentById(req.params.id);
        res.status(200).json(department);
    }

    async getAllDepartments(req, res) {
        const departments = await DepartmentService.getAllDepartments();
        res.status(200).json(departments);
    }

    async updateDepartment(req, res) {
        const department = await DepartmentService.updateDepartment(req.params.id, req.body);
        res.status(200).json(department);
    }

    async deleteDepartment(req, res) {
        const department = await DepartmentService.deleteDepartment(req.params.id);
        res.status(200).json(department);
    }

    async getDepartmentIds(req, res) {
        if (!req.body) req.body = {}
        const {
            name = "",
            page = 1,
            limit = 6
        } = req.body;

        if (typeof (name) !== 'string') throw new Error("Invalid name");

        if (name && name !== "")
            return await Department.aggregatePaginate(Department.aggregate([
                {
                    $search: {
                        index: 'departments',
                        compound: {
                            should: [
                                {
                                    autocomplete: {
                                        query: name,
                                        path: 'name',
                                        fuzzy: { maxEdits: 2 }
                                    }
                                }
                            ]
                        }
                    }
                },
                {
                    $project: {
                        createdAt: 0,
                        updatedAt: 0,
                        __v: 0
                    }
                }
            ]), {
                page,
                limit
            })

        return Department.aggregatePaginate(Department.aggregate([
            {
                $project: {
                    createdAt: 0,
                    updatedAt: 0,
                    __v: 0
                }
            }
        ]), {
            page,
            limit
        })

    }

}

export default new DepartmentController();
