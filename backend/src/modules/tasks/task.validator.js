import z from "zod";
import { TaskStatus, TaskPriority } from './task.constants.js';
import UserService from '../users/user.service.js';
import DepartmentService from '../departments/department.service.js';
import TaskService from './task.service.js';
import mongoose from "mongoose";

const validateUserId = async (userId) => {
    const user = await UserService.getUserById(userId);
    return user ? true : false;
}

const validateDepartmentId = async (departmentId) => {
    const department = await DepartmentService.getDepartmentById(departmentId);
    return department ? true : false;
}

const validateTaskId = async (taskId) => {
    const task = await TaskService.getTaskById(taskId);
    return task ? true : false;
}

const validateTaskStatus = async (status) => {
    return Object.values(TaskStatus).includes(status)
}

const validateTaskPriority = async (priority) => {
    return Object.values(TaskPriority).includes(priority)
}

const getMongoObjectIdForms = async (IDs) => {
    if (!IDs) return IDs;
    const result = IDs.map((id) => new mongoose.Types.ObjectId(id))
    return result;
}

const validateTaskIds = async (taskIds) => {
    for (let taskId of taskIds) {
        const result = await validateTaskId(taskId);
        if (!result) {
            return false;
        }
    }
    return true;
}

const validateTaskIdsToAssign = async (taskIds) => {
    for (const taskId of taskIds) {
        let result = await validateTaskId(taskId);
        if (!result) return false;
        const task = await TaskService.getTaskById(taskId);
        if (!(task.status === TaskStatus.NEW)) return false;
    }
    return true;
}

const validateDepartmentIds = async (departmentIds) => {
    for (const departmentId of departmentIds) {
        const result = await validateDepartmentId(departmentId);
        if (!result) return false;
    }
    return true;
}

const validateTaskPriorities = async (priorities) => {
    for (const priority of priorities) {
        const result = await validateTaskPriority(priority);
        if (!result) return false;
    }
    return true;
}

const validateTaskStatuses = async (statuses) => {
    for (const status of statuses) {
        const result = await validateTaskStatus(status);
        if (!result) return false;
    }
    return true;
}

const validateUserIds = async (userIds) => {
    for (const userId of userIds) {
        const result = await validateUserId(userId);
        if (!result) return false;
    }
    return true;
}

const createTaskSchema = z.object({

    title: z.string().min(1),
    priority: z.enum(Object.values(TaskPriority)),
    insightSummary: z.string(),
    departmentId: z.string().refine(validateDepartmentId, {
        message: 'Department not found'
    }),

});

function removeUndefinedFields(obj) {
    for (let key in obj) {
        if (obj[key] === undefined) {
            delete obj[key];
        }
    }
    return obj;
}

const updateTaskSchema = z.object({

    title: z.string().min(1).optional(),
    insightSummary: z.string().optional(),
    priority: z.enum(Object.values(TaskPriority)).optional(),
    status: z.enum(Object.values(TaskStatus)).optional(),
    departmentId: z.string().refine(validateDepartmentId, {
        message: 'Department not found'
    }).optional(),
    assigneeId: z.string().refine(validateUserId, {
        message: 'User not found'
    }).optional(),
    addWatchers: z.array(z.string()).refine(validateUserIds, {
        message: "Invalid Watcher Id"
    }).optional(),
    removeWatchers: z.array(z.string()).refine(validateUserIds, {
        message: "Invalid Watcher Id"
    }).optional()
});

const blukAssignTasksSchema = z.object({
    taskIds: z.array(z.string()).refine(validateTaskIds, {
        message: 'Task not found'
    }),
    watcherIds: z.array(z.string()).refine(validateUserIds, {
        message: "invalid watcher id"
    }).optional(),
    assigneeId: z.string().refine(validateUserId, {
        message: 'User not found'
    })
});

const deleteTaskSchema = z.object({
    id: z.string(),
});

const getTaskByIdSchema = z.object({

    id: z.string(),

});

const getAllTasksSchema = z.object({
    title: z.string().optional(),
    departmentIds: z.array(z.string()).refine(validateDepartmentIds, {
        message: "Department not Found"
    }).optional(),
    statusArray: z.array(z.string()).refine(validateTaskStatuses, {
        message: "Invalid Task Status"
    }).optional(),
    priorities: z.array(z.string()).refine(validateTaskPriorities, {
        message: "Invalid Priority"
    }).optional(),
    assigneeIds: z.array(z.string()).refine(validateUserIds, {
        message: "Invalid user Id"
    }).optional(),
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
})

const validateComment = z.object({
    comment: z.string().regex(/^[a-zA-Z0-9\s.,!?'"():;\-_[\]\\/`~@#$%^&*+=<>|]*$/, {
        message: 'Only alphanumeric characters, spaces, and common punctuation are allowed',
    })
})


export {
    createTaskSchema,
    updateTaskSchema,
    deleteTaskSchema,
    getTaskByIdSchema,
    blukAssignTasksSchema,
    validateTaskId,
    validateTaskIds,
    validateDepartmentId,
    validateTaskStatus,
    validateTaskPriority,
    validateUserId,
    validateUserIds,
    validateDepartmentIds,
    validateTaskPriorities,
    validateTaskStatuses,
    getAllTasksSchema,
    removeUndefinedFields,
    validateTaskIdsToAssign,
    getMongoObjectIdForms,
    validateComment
};

