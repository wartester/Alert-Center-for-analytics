import TaskRepository from './task.repository.js';

class TaskService {

    async createTask(taskData) {

        return await TaskRepository.create(taskData);

    }

    async getTaskById(taskId) {

        return await TaskRepository.getById(taskId);

    }

    async updateTask(taskId, taskData, role) {

        return await TaskRepository.update(taskId, taskData, role);

    }

    async deleteTask(taskId) {

        return await TaskRepository.delete(taskId);

    }

    async getAllTasks(params) {

        return await TaskRepository.getAll(params);

    }

    async getTasksByStatus(status) {

        return await TaskRepository.getByStatus(status);

    }

    async getTasksByPriority(priority) {

        return await TaskRepository.getByPriority(priority);

    }

    async getTasksByAssigneeId(assigneeId) {

        return await TaskRepository.getByAssigneeId(assigneeId);

    }

    async getTasksByDepartmentId(departmentId) {

        return await TaskRepository.getByDepartmentId(departmentId);

    }

    async blukAssignTasks(taskIds, watcherIds, assigneeId) {

        return await TaskRepository.blukAssignTasks(taskIds, watcherIds, assigneeId);

    }

    async getWatchingTasks(params) {
        return await TaskRepository.getWatchingTasks(params);
    }

    async getMyTasks(params, _id) {
        return await TaskRepository.getMyTasks(params, _id);
    }


}
export default new TaskService();