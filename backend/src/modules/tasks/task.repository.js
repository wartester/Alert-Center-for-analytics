import { HTTP_STATUS } from '../auth/auth.constants.js';
import { ROLES } from '../users/user.constants.js';
import User from '../users/user.schema.js';
import Watcher from '../watchers/watchers.schema.js';
import { TaskStatus } from './task.constants.js';
import Task from './task.schema.js';
import { getMongoObjectIdForms, removeUndefinedFields } from './task.validator.js';

class TaskRepository {

        async create(taskData) {

                return await Task.create(taskData);

        }

        async getById(taskId) {

                return await Task.findById(taskId);

        }

        async update(taskId, taskData, role) {

                const task = await this.getById(taskId);
                if (taskData.status && task.status === taskData.status && role !== ROLES.HR_HEAD) throw new Error("Task is already in status " + task.status);
                if (taskData.status && task.status === TaskStatus.IN_PROGRESS && taskData.status === TaskStatus.TO_DO && role !== ROLES.HR_HEAD) throw new Error("No permission to change");

                if (taskData.status === TaskStatus.TO_DO && !taskData.assigneeId) {
                        throw new Error('Assignee is required');
                }
                if ((taskData.status === TaskStatus.IN_PROGRESS || taskData.status === TaskStatus.COMPLETED || taskData.status === TaskStatus.ARCHIVED) && !task.assigneeId)
                        throw new Error("Task has no Assignee")
                if (taskData.status === TaskStatus.ARCHIVED && task.status !== TaskStatus.COMPLETED)
                        throw new Error("Task is not completed")
                if (taskData.status === TaskStatus.NEW && role !== ROLES.HR_HEAD) throw new Error("No permission to change");

                if (taskData.status === TaskStatus.NEW) {
                        taskData.assigneeId = null;
                        taskData.assignedAt = null;
                        taskData.toDoAt = null;
                        taskData.inProgressAt = null;
                        taskData.isArchived = false;
                        taskData.lastChangedBy = null;
                        taskData.lastUpdatedAt = null;
                        taskData.completedAt = null;
                }
                else if (taskData.status === TaskStatus.TO_DO && taskData.assigneeId) {
                        taskData.status = TaskStatus.TO_DO;
                        taskData.assignedAt = new Date();
                        taskData.toDoAt = new Date();
                        taskData.inProgressAt = null;
                        taskData.isArchived = false;
                        taskData.lastChangedBy = null;
                        taskData.lastUpdatedAt = new Date();
                        taskData.completedAt = null;
                }
                else if (taskData.status === TaskStatus.IN_PROGRESS) {
                        taskData.inProgressAt = new Date();
                        taskData.lastUpdatedAt = new Date();
                        taskData.completedAt = null;
                        if (taskData.assigneeId) delete taskData.assigneeId;
                        if (taskData.assignedAt) delete taskData.assignedAt;
                        if (taskData.isArchived) delete taskData.isArchived;
                        if (taskData.toDoAt) delete taskData.toDoAt;
                }
                else if (taskData.status === TaskStatus.COMPLETED) {
                        taskData.completedAt = new Date();
                        taskData.lastUpdatedAt = new Date();
                        if (taskData.assigneeId) delete taskData.assigneeId;
                        if (taskData.assignedAt) delete taskData.assignedAt;
                        if (taskData.isArchived) delete taskData.isArchived;
                        if (taskData.toDoAt) delete taskData.toDoAt;
                }
                else if (taskData.status === TaskStatus.ARCHIVED) {
                        taskData.isArchived = true;
                        if (taskData.assigneeId) delete taskData.assigneeId;
                        if (taskData.assignedAt) delete taskData.assignedAt;
                        if (taskData.isArchived) delete taskData.isArchived;
                        if (taskData.completedAt) delete taskData.completedAt;
                        if (taskData.toDoAt) delete taskData.toDoAt;
                        if (taskData.inProgressAt) delete taskData.inProgressAt;
                }

                removeUndefinedFields(taskData);
                let result = {};

                if (taskData && Object.keys(taskData).length > 0)
                        result = await Task.updateOne(
                                { _id: taskId },
                                {
                                        $set: {
                                                ...taskData,
                                                lastChangedBy: taskData.lastChangedBy,
                                                lastChangedAt: taskData.lastChangedAt
                                        }
                                }
                        );

                return result;

        }

        async delete(taskId) {

                const task = await Task.findByIdAndDelete(taskId);
                if (!task) throw new Error("Failded to delete task");
                const watchers = await Watcher.deleteMany({ taskId });
                return {
                        task,
                        watchers
                }
        }

        async getAll(params) {

                params.assigneeIds = await getMongoObjectIdForms(params.assigneeIds);
                params.departmentIds = await getMongoObjectIdForms(params.departmentIds);


                if (params.title && params.title !== "")
                        return await Task.aggregatePaginate(Task.aggregate([
                                {
                                        $search: {
                                                index: 'tasks',
                                                compound: {
                                                        should: [
                                                                {
                                                                        autocomplete: {
                                                                                query: params.title,
                                                                                path: 'title',
                                                                                fuzzy: { maxEdits: 2 }
                                                                        }
                                                                }
                                                        ]
                                                }
                                        }
                                },
                                {

                                        $match: {
                                                ...(params.statusArray && params.statusArray.length > 0 && { status: { $in: params.statusArray } }),
                                                ...(params.departmentIds && params.departmentIds.length > 0 && { departmentId: { $in: params.departmentIds } }),
                                                ...(params.priorities && params.priorities.length > 0 && { priority: { $in: params.priorities } }),
                                                ...(params.assigneeIds && params.assigneeIds.length > 0 && { assigneeId: { $in: params.assigneeIds } }),
                                        }
                                },
                                {
                                        $lookup: {
                                                from: "users",
                                                localField: "assigneeId",
                                                foreignField: "_id",
                                                as: "assignee"
                                        }
                                },
                                {
                                        $unwind: {
                                                path: "$assignee",
                                                preserveNullAndEmptyArrays: true
                                        }
                                },
                                {
                                        $project: {
                                                _id: 1,
                                                title: 1,
                                                insightSummary: 1,
                                                status: 1,
                                                priority: 1,
                                                createdAt: 1,
                                                lastUpdatedAt: 1,
                                                attachments: 1,
                                                departmentId: 1,
                                                assignee: {
                                                        _id: 1,
                                                        firstName: 1,
                                                        departmentId: 1,
                                                        lastName: 1,
                                                        email: 1,
                                                        gender: 1,
                                                        role: 1,
                                                        EID: 1,
                                                        createdAt: 1,
                                                        img: ""
                                                },
                                                noOfAttachments: { $size: { $ifNull: ["$attachments", []] } },
                                                noOfComments: { $size: { $ifNull: ["$comments", []] } }
                                        }
                                }
                        ]), {
                                page: params.page,
                                limit: params.limit
                        })

                return await Task.aggregatePaginate(Task.aggregate([

                        {

                                $match: {
                                        ...(params.statusArray && params.statusArray.length > 0 && { status: { $in: params.statusArray } }),
                                        ...(params.departmentIds && params.departmentIds.length > 0 && { departmentId: { $in: params.departmentIds } }),
                                        ...(params.priorities && params.priorities.length > 0 && { priority: { $in: params.priorities } }),
                                        ...(params.assigneeIds && params.assigneeIds.length > 0 && { assigneeId: { $in: params.assigneeIds } }),
                                }
                        },

                        {
                                $lookup: {
                                        from: "users",
                                        localField: "assigneeId",
                                        foreignField: "_id",
                                        as: "assignee"
                                }
                        },
                        {
                                $unwind: {
                                        path: "$assignee",
                                        preserveNullAndEmptyArrays: true
                                }
                        },

                        {
                                $project: {
                                        _id: 1,
                                        title: 1,
                                        insightSummary: 1,
                                        status: 1,
                                        priority: 1,
                                        createdAt: 1,
                                        lastUpdatedAt: 1,
                                        departmentId: 1,
                                        attachments: 1,
                                        assignee: {
                                                _id: 1,
                                                firstName: 1,
                                                departmentId: 1,
                                                lastName: 1,
                                                email: 1,
                                                gender: 1,
                                                role: 1,
                                                EID: 1,
                                                createdAt: 1,
                                                img: ""
                                        },
                                        noOfAttachments: { $size: { $ifNull: ["$attachments", []] } },
                                        noOfComments: { $size: { $ifNull: ["$comments", []] } }
                                }
                        }
                ]), {

                        page: params.page,
                        limit: params.limit
                })
        }


        async getMyTasks(params, _id) {


                params.assigneeIds = await getMongoObjectIdForms(params.assigneeIds);
                params.departmentIds = await getMongoObjectIdForms(params.departmentIds);

                if (params.title && params.title !== "")
                        return await Task.aggregatePaginate(Task.aggregate([
                                {
                                        $match: {
                                                assigneeId: _id
                                        }
                                },
                                {
                                        $search: {
                                                index: 'tasks',
                                                compound: {
                                                        should: [
                                                                {
                                                                        autocomplete: {
                                                                                query: params.title,
                                                                                path: 'title',
                                                                                fuzzy: { maxEdits: 2 }
                                                                        }
                                                                }
                                                        ]
                                                }
                                        }
                                },
                                {

                                        $match: {
                                                ...(params.statusArray && params.statusArray.length > 0 && { status: { $in: params.statusArray } }),
                                                ...(params.departmentIds && params.departmentIds.length > 0 && { departmentId: { $in: params.departmentIds } }),
                                                ...(params.priorities && params.priorities.length > 0 && { priority: { $in: params.priorities } }),
                                                ...(params.assigneeIds && params.assigneeIds.length > 0 && { assigneeId: { $in: params.assigneeIds } }),
                                        }
                                },
                                {
                                        $lookup: {
                                                from: "users",
                                                localField: "assigneeId",
                                                foreignField: "_id",
                                                as: "assignee"
                                        }
                                },
                                {
                                        $unwind: {
                                                path: "$assignee",
                                                preserveNullAndEmptyArrays: true
                                        }
                                },
                                {
                                        $project: {
                                                _id: 1,
                                                title: 1,
                                                insightSummary: 1,
                                                status: 1,
                                                priority: 1,
                                                createdAt: 1,
                                                lastUpdatedAt: 1,
                                                assignee: {
                                                        _id: 1,
                                                        firstName: 1,
                                                        departmentId: 1,
                                                        lastName: 1,
                                                        email: 1,
                                                        gender: 1,
                                                        role: 1,
                                                        EID: 1,
                                                        createdAt: 1,
                                                        img: ""
                                                },
                                                noOfAttachments: { $size: { $ifNull: ["$attachments", []] } },
                                                noOfComments: { $size: { $ifNull: ["$comments", []] } }
                                        }
                                }
                        ]), {
                                page: params.page,
                                limit: params.limit
                        })

                return await Task.aggregatePaginate(Task.aggregate([
                        {
                                $match: {
                                        assigneeId: _id
                                }
                        },
                        {

                                $match: {
                                        ...(params.statusArray && params.statusArray.length > 0 && { status: { $in: params.statusArray } }),
                                        ...(params.departmentIds && params.departmentIds.length > 0 && { departmentId: { $in: params.departmentIds } }),
                                        ...(params.priorities && params.priorities.length > 0 && { priority: { $in: params.priorities } }),
                                        ...(params.assigneeIds && params.assigneeIds.length > 0 && { assigneeId: { $in: params.assigneeIds } }),
                                }
                        },

                        {
                                $lookup: {
                                        from: "users",
                                        localField: "assigneeId",
                                        foreignField: "_id",
                                        as: "assignee"
                                }
                        },
                        {
                                $unwind: {
                                        path: "$assignee",
                                        preserveNullAndEmptyArrays: true
                                }
                        },

                        {
                                $project: {
                                        _id: 1,
                                        title: 1,
                                        insightSummary: 1,
                                        status: 1,
                                        priority: 1,
                                        createdAt: 1,
                                        lastUpdatedAt: 1,
                                        assignee: {
                                                _id: 1,
                                                firstName: 1,
                                                departmentId: 1,
                                                lastName: 1,
                                                email: 1,
                                                gender: 1,
                                                role: 1,
                                                EID: 1,
                                                createdAt: 1,
                                                img: ""
                                        },
                                        noOfAttachments: { $size: { $ifNull: ["$attachments", []] } },
                                        noOfComments: { $size: { $ifNull: ["$comments", []] } }
                                }
                        }
                ]), {

                        page: params.page,
                        limit: params.limit
                })
        }



        async getByStatus(status) {

                return await Task.find({ status });

        }

        async getByPriority(priority) {

                return await Task.find({ priority });

        }

        async getByAssigneeId(assigneeId) {

                return await Task.find({ assigneeId });

        }

        async getByDepartmentId(departmentId) {

                return await Task.find({ departmentId });

        }

        async blukAssignTasks(taskIds, watcherIds, assigneeId) {

                return await Task.updateMany({ _id: { $in: taskIds } }, { $set: { assigneeId, assignedAt: new Date(), status: TaskStatus.TO_DO } });

        }

        async getWatchingTasks(params) {


                params.assigneeIds = await getMongoObjectIdForms(params.assigneeIds);
                params.departmentIds = await getMongoObjectIdForms(params.departmentIds);

                const _id = (await User.findOne({ EID: params.EID }))._id;
                const watchers = await Watcher.aggregatePaginate(Watcher.aggregate([
                        {
                                $match: {
                                        userId: _id
                                }
                        },
                        {
                                $project: {
                                        taskId: 1,
                                        _id: 0
                                }
                        }, {
                                $lookup: {
                                        from: "tasks",
                                        localField: "taskId",
                                        foreignField: "_id",
                                        as: "taskData"
                                }
                        }, {
                                $unwind: "$taskData"
                        }, {
                                $replaceRoot: {
                                        newRoot: {
                                                $mergeObjects: ["$$ROOT", "$taskData"]  // Merge the fields of `watchers` into the root
                                        }
                                }
                        },
                        {
                                $project: {
                                        taskId: 0,
                                        taskData: 0,
                                }
                        },
                        {

                                $match: {
                                        ...(params.statusArray && params.statusArray.length > 0 && { status: { $in: params.statusArray } }),
                                        ...(params.departmentIds && params.departmentIds.length > 0 && { departmentId: { $in: params.departmentIds } }),
                                        ...(params.priorities && params.priorities.length > 0 && { priority: { $in: params.priorities } }),
                                        ...(params.assigneeIds && params.assigneeIds.length > 0 && { assigneeId: { $in: params.assigneeIds } }),
                                }
                        },
                        {
                                $lookup: {
                                        from: "users",
                                        foreignField: "_id",
                                        localField: "assigneeId",
                                        as: "assignee"
                                }
                        }, {
                                $unwind: "$assignee"
                        },
                        {
                                $project: {
                                        _id: 1,
                                        title: 1,
                                        insightSummary: 1,
                                        status: 1,
                                        priority: 1,
                                        createdAt: 1,
                                        lastUpdatedAt: 1,
                                        assignee: {
                                                _id: 1,
                                                firstName: 1,
                                                departmentId: 1,
                                                lastName: 1,
                                                email: 1,
                                                gender: 1,
                                                role: 1,
                                                EID: 1,
                                                createdAt: 1,
                                                img: ""
                                        },
                                        noOfAttachments: { $size: { $ifNull: ["$attachments", []] } },
                                        noOfComments: { $size: { $ifNull: ["$comments", []] } }
                                }
                        }
                ]), {
                        page: params.page,
                        limit: params.limit
                })

                return watchers

        }
}

export default new TaskRepository();