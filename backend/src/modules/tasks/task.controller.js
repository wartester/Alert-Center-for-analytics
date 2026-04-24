import TaskService from './task.service.js';
import { HTTP_STATUS } from '../auth/auth.constants.js';
import {
	blukAssignTasksSchema,
	createTaskSchema,
	getAllTasksSchema,
	updateTaskSchema,
	validateComment,
	validateTaskId,
	validateTaskIds,
	validateTaskIdsToAssign,
	validateUserId,
	validateUserIds,
} from './task.validator.js';
import watcherRepository from '../watchers/watcher.repository.js';
import Watcher from '../watchers/watchers.schema.js';
import mongoose from 'mongoose';
import User from '../users/user.schema.js';
import { TaskStatus, TaskPriority } from './task.constants.js';
import Task from './task.schema.js';
import { ROLES } from '../users/user.constants.js';
import { client } from '../../database/connection.js';
import Report from '../../util/reports.schema.js';

class TaskController {

	async createTask(req, res) {

		const taskData = req.body;
		await createTaskSchema.parseAsync(taskData);
		const task = await TaskService.createTask(taskData);
		const result = {};
		if (task) {
			result.status = HTTP_STATUS.CREATED;
			result.data = task;
		} else {
			result.status = HTTP_STATUS.BAD_REQUEST;
			result.message = 'Failed to create task';
		}
		return result;

	}

	async getTaskById(req, res) {

		const taskId = req.params.id;
		const user = await User.findOne({
			EID: req.user.EID
		})
		// const task = await Report.aggregate([
		// 	{
		// 		$match: {
		// 			taskId: new mongoose.Types.ObjectId(taskId),
		// 			userId: user._id
		// 		}
		// 	},
		// 	{
		// 		$lookup: {
		// 			from: "tasks",
		// 			localField: "taskId",
		// 			foreignField: "_id",
		// 			as: "task"
		// 		}
		// 	},
		// 	{
		// 		$unwind: {
		// 			path: "$task",
		// 			preserveNullAndEmptyArrays: true
		// 		}
		// 	},
		// 	{
		// 		$replaceRoot: {
		// 			newRoot: {
		// 				$mergeObjects: ["$$ROOT", "$task"]  // Merge the fields of `watchers` into the root
		// 			}
		// 		}
		// 	},
		// 	{
		// 		$project: {
		// 			task: 0,
		// 			_id: 0,
		// 			userId: 0,
		// 			taskId: 0,
		// 			__v: 0
		// 		}
		// 	}
		// ]);
		const task = await Task.aggregate([
			{
				$match: {
					_id: new mongoose.Types.ObjectId(taskId)
				}
			},
			{
				$lookup: {
					from: "reports",
					let: { taskId: "$_id" },
					pipeline: [
						{
							$match: {
								$expr: {
									$and: [
										{ $eq: ["$taskId", "$$taskId"] },
										{ $eq: ["$userId", user._id] }
									]
								}
							}
						}
					],
					as: "report"
				}
			},
			{
				$unwind: {
					path: "$report",
					preserveNullAndEmptyArrays: true
				}
			},
			{
				$replaceRoot: {
					newRoot: {
						$mergeObjects: ["$$ROOT", "$report"]
					}
				}
			},
			{
				$project: {
					report: 0,
					__v: 0,
					userId: 0
				}
			},
			{
				$set: {
				  _id: "$taskId"
				}
			}
		]);



		const result = {};
		if (task) {
			result.status = HTTP_STATUS.OK;
			result.data = task[0];
		} else {
			result.status = HTTP_STATUS.NOT_FOUND;
			result.message = 'Task not found';
		}
		return result;
	}

	async updateTask(req, res) {

		const taskId = req.params.id;
		if (!req.body) req.body = {};
		const {
			title,
			insightSummary,
			departmentId,
			assigneeId,
			status,
			priority,
			attachments,
			addWatchers = [],
			removeWatchers = [],
		} = req.body;

		const taskData = {
			title,
			insightSummary,
			departmentId,
			assigneeId,
			status,
			priority,
			attachments,
		}
		if (!validateTaskId(taskId)) throw new Error("invalid task Id")


		const result = {
			status: null,
			data: {}
		};

		const user = await User.findOne({ EID: req.user.EID });
		const task = await Task.findById(taskId);

		if ((task.assigneeId && user._id.toString() !== task.assigneeId.toString()) && user.role !== ROLES.HR_HEAD) throw new Error("no permission to perform operation");
		if (!task.assigneeId && user.role !== ROLES.HR_HEAD) throw new Error("no permission to perform operation");

		if (taskData.assigneeId && taskData.assigneeId === "") delete taskData.assigneeId;
		await updateTaskSchema.parseAsync(taskData);
		await TaskService.updateTask(taskId, taskData, req.user.role);
		const updatedTask = await Task.findById(taskId);

		if (assigneeId && validateUserId(assigneeId)) {
			const assignee = await User.findById(updatedTask.assigneeId.toString());
			client.rPush("task_updates", JSON.stringify({
				EID: assignee.EID,
				message: `A task has been assigned to you. ${task.title}`
			}))
		}

		if (addWatchers.length > 0) {
			await watcherRepository.addWatchers(addWatchers, taskId);
			result.data.addWatchers = "done";
			for (const watcherId of addWatchers) {
				const watcher = await User.findById(watcherId);
				client.rPush("task_updates", JSON.stringify({
					EID: watcher.EID,
					message: `You are added as watcher to task ${task.title}`
				}))
			}
		}
		if (removeWatchers.length > 0) {
			const u = await watcherRepository.removeWatchers(removeWatchers, taskId);
			result.data.removeWatchers = "done";
		}

		if (updatedTask) {
			result.status = HTTP_STATUS.OK;
			result.data.task = updatedTask;
		} else {
			result.status = HTTP_STATUS.BAD_REQUEST;
			result.message = 'Failed to update task';
		}
		return result;

	}


	async deleteTask(req, res) {

		const taskId = req.params.id;
		if (!validateTaskId(taskId)) {
			return {
				status: HTTP_STATUS.NOT_FOUND,
				message: 'Task not found'
			}
		}
		const task = await TaskService.deleteTask(taskId);
		const result = {};
		if (task) {
			result.status = HTTP_STATUS.NO_CONTENT;
			result.message = 'Task deleted successfully';
		} else {
			result.status = HTTP_STATUS.BAD_REQUEST;
			result.message = 'Failed to delete task';
		}
		return result;
	}

	async getAllTasks(req, res) {
		if (!req.body) req.body = {};
		const {
			title = "",
			departmentIds = [],
			statusArray = [],
			priorities = [],
			assigneeIds = [],
			page = 1,
			limit = 6
		} = req.body;

		const params = {
			title,
			departmentIds,
			statusArray,
			priorities,
			assigneeIds,
			page,
			limit
		}

		await getAllTasksSchema.parseAsync(params);

		const tasks = await TaskService.getAllTasks(params);
		return {
			status: HTTP_STATUS.OK,
			data: tasks
		}
	}

	async getTasksByStatus(req, res) {

		const status = req.params.status;
		const tasks = await TaskService.getTasksByStatus(status);
		return {
			status: HTTP_STATUS.OK,
			data: tasks
		}

	}

	async getTasksByPriority(req, res) {

		const priority = req.params.priority;
		const tasks = await TaskService.getTasksByPriority(priority);
		return {
			status: HTTP_STATUS.OK,
			data: tasks
		}

	}

	async getTasksByAssignee(req, res) {

		const assignee = req.params.assignee;
		const tasks = await TaskService.getTasksByAssigneeId(assignee);
		return {
			status: HTTP_STATUS.OK,
			data: tasks
		}

	}

	async getTasksByDepartment(req, res) {

		const departmentId = req.params.departmentId;
		const tasks = await TaskService.getTasksByDepartmentId(departmentId);
		return {
			status: HTTP_STATUS.OK,
			data: tasks
		}

	}

	async getWatcherIds(req, res) {
		const id = req.params.id;
		if (!validateTaskId(id)) throw new Error("Invalid Task Id");
		const watchers = await Watcher.aggregate([
			{
				$match: {
					taskId: new mongoose.Types.ObjectId(id)
				}
			},
			{
				$lookup: {
					from: "users",
					localField: "userId",
					foreignField: "_id",
					as: "watcher"
				}
			}, {
				$unwind: "$watcher"
			},
			{
				$project: {
					firstName: "$watcher.firstName",
					lastName: "$watcher.lastName",
					EID: "$watcher.EID",
					email: "$watcher.email",
					img: "$watcher.img",
					_id: "$watcher._id"
				}
			}
		])

		return {
			status: HTTP_STATUS.OK,
			data: watchers
		}
	}

	async watchingTasks(req, res) {
		const EID = req.user.EID;

		if (!req.body) req.body = {};

		const {
			title = "",
			departmentIds = [],
			statusArray = [],
			priorities = [],
			assigneeIds = [],
			page = 1,
			limit = 6
		} = req.body;

		const params = {
			title,
			departmentIds,
			statusArray,
			priorities,
			assigneeIds,
			page,
			limit
		}

		await getAllTasksSchema.parseAsync(params);

		params.EID = EID;
		const tasks = await TaskService.getWatchingTasks(params);
		return {
			status: HTTP_STATUS.OK,
			data: tasks
		}
	}

	async myTasks(req, res) {
		if (!req.body) req.body = {};
		const {
			title = "",
			departmentIds = [],
			statusArray = [],
			priorities = [],
			page = 1,
			limit = 6
		} = req.body;

		const params = {
			title,
			departmentIds,
			statusArray,
			priorities,
			page,
			limit
		}
		await getAllTasksSchema.parseAsync(params);
		const _id = (await User.findOne({ EID: req.user.EID }))._id;
		if (!_id) throw new Error("user not found");
		const tasks = await TaskService.getMyTasks(params, _id);

		return {
			status: HTTP_STATUS.OK,
			data: tasks
		}
	}

	async bulkAssignTasks(req, res) {
		if (!req.body) req.body = {};

		const id = req.params.id;
		if (!validateUserId(id)) throw new Error("Invalid User Id");
		const {
			taskIds = [],
			watcherIds = []
		} = req.body;

		if (!validateTaskIdsToAssign(taskIds)) throw new Error("Invalid TaskId");
		if (!validateUserIds(watcherIds)) throw new Error("Invalid Watcher Id");

		const finalResult = {
			data: {}
		};
		const result = await Promise.all(taskIds.map(async (taskId) => {
			await TaskService.updateTask(taskId, {
				status: TaskStatus.TO_DO,
				assigneeId: id,
			}, req.user.role)


			if (watcherIds.length > 0) {
				await watcherRepository.addWatchers(watcherIds, taskId);
				finalResult.data.addWatchers = "done";
			}

		}))

		finalResult.data.response = result;
		return {
			status: HTTP_STATUS.OK,
			data: {
				msg: "assigned tasks",
				finalResult
			}
		}
	}

	async addComment(req, res) {
		if (!req.body) req.body = {};
		const taskId = req.params.id;
		const comment = req.body.comment;
		if (!taskId) throw new Error("TaskId required");
		if (typeof (taskId) !== 'string') throw new Error("Invalid Type TaskId");
		if (!validateTaskId(taskId)) throw new Error("Invalid TaskId");
		validateComment.parse({ comment });
		const user = await User.findOne({ EID: req.user.EID });
		const userId = user._id.toString();
		const task = await Task.findById(taskId);
		const assigneeId = task.assigneeId.toString();
		const watcherObjIds = await Watcher.find({ taskId });
		const watcherIds = watcherObjIds.map((watcherObjId) => watcherObjId.userId.toString());

		if ((userId !== assigneeId) && (req.user.role !== ROLES.HR_HEAD) && !(watcherIds.includes(userId))) throw new Error("no permission for operation");

		const updatedTask = await Task.updateOne({ _id: task._id }, {
			$push: {
				comments: {
					userId: user._id,
					content: comment,
					createdAt: Date.now()
				}
			}
		})

		return {
			status: HTTP_STATUS.OK,
			data: updatedTask
		}
	}

	async getReports(req, res) {
		if (!req.body) req.body = {};
		const { timeline, departmentIds = [] } = req.body;
		if (!timeline || !['monthly', 'quarterly', 'yearly'].includes(timeline)) {
			throw new Error("Invalid timeline. Must be one of: monthly, quarterly, yearly");
		}

		// Calculate date range based on timeline
		const now = new Date();
		const startDate = new Date();
		if (timeline === 'monthly') {
			// For monthly, go back 30 days from current date
			startDate.setMonth(now.getMonth() - 1);
		} else if (timeline === 'quarterly') {
			// For quarterly, go back 3 months from current date
			startDate.setMonth(now.getMonth() - 3);
		} else {
			// For yearly, go back 365 days from current date
			startDate.setFullYear(now.getFullYear() - 1);
		}

		// Prepare match stage for department filter
		const departmentMatch = departmentIds.length > 0 ? {
			departmentId: { $in: departmentIds.map(id => new mongoose.Types.ObjectId(id)) }
		} : {};

		// Get overall metrics
		const overallMetrics = await Task.aggregate([
			{
				$match: {
					createdAt: { $gte: startDate },
					...departmentMatch
				}
			},
			{
				$facet: {
					"totalTasks": [{ $count: "count" }],
					"completedTasks": [
						{ $match: { status: TaskStatus.COMPLETED } },
						{ $count: "count" }
					],
					"criticalTasks": [
						{ $match: { priority: TaskPriority.CRITICAL } },
						{ $count: "count" }
					],
					"avgCompletionTime": [
						{ $match: { status: TaskStatus.COMPLETED } },
						{
							$group: {
								_id: null,
								avgDays: {
									$avg: {
										$divide: [
											{ $subtract: ["$completedAt", "$createdAt"] },
											1000 * 60 * 60 * 24 // Convert to days
										]
									}
								}
							}
						}
					],
					"pendingTasks": [
						{
							$match: {
								status: {
									$in: [TaskStatus.NEW, TaskStatus.TO_DO, TaskStatus.IN_PROGRESS]
								}
							}
						},
						{ $count: "count" }
					],
					"recentCompletions": [
						{
							$match: {
								status: TaskStatus.COMPLETED,
								completedAt: { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) } // Last 7 days
							}
						},
						{ $count: "count" }
					],
					"quarterlyMetrics": [
						{
							$group: {
								_id: {
									year: { $year: "$createdAt" },
									quarter: {
										$ceil: {
											$divide: [{ $add: [{ $month: "$createdAt" }, 2] }, 3]
										}
									}
								},
								totalTasks: { $sum: 1 },
								completedTasks: {
									$sum: {
										$cond: [
											{ $eq: ["$status", TaskStatus.COMPLETED] },
											1,
											0
										]
									}
								},
								criticalTasks: {
									$sum: {
										$cond: [
											{ $eq: ["$priority", TaskPriority.CRITICAL] },
											1,
											0
										]
									}
								}
							}
						},
						{
							$sort: {
								"_id.year": 1,
								"_id.quarter": 1
							}
						}
					]
				}
			}
		]);

		// Get status-wise distribution
		const statusDistribution = await Task.aggregate([
			{
				$match: {
					createdAt: { $gte: startDate },
					...departmentMatch
				}
			},
			{
				$group: {
					_id: "$status",
					count: { $sum: 1 }
				}
			}
		]);

		// Get priority-wise distribution
		const priorityDistribution = await Task.aggregate([
			{
				$match: {
					createdAt: { $gte: startDate },
					...departmentMatch
				}
			},
			{
				$group: {
					_id: "$priority",
					count: { $sum: 1 }
				}
			}
		]);

		// Get department-wise distribution
		const departmentDistribution = await Task.aggregate([
			{
				$match: {
					createdAt: { $gte: startDate },
					...departmentMatch
				}
			},
			{
				$lookup: {
					from: "departments",
					localField: "departmentId",
					foreignField: "_id",
					as: "department"
				}
			},
			{
				$unwind: "$department"
			},
			{
				$group: {
					_id: "$department.name",
					count: { $sum: 1 }
				}
			}
		]);

		// Get weekly task creation and completion trends
		const weeklyTrends = await Task.aggregate([
			{
				$match: {
					createdAt: { $gte: startDate },
					...departmentMatch
				}
			},
			{
				$group: {
					_id: {
						year: { $year: "$createdAt" },
						week: { $week: "$createdAt" }
					},
					created: { $sum: 1 },
					completed: {
						$sum: {
							$cond: [
								{ $eq: ["$status", TaskStatus.COMPLETED] },
								1,
								0
							]
						}
					}
				}
			}
		]);

		// Calculate expected completion metrics
		const totalTasks = overallMetrics[0].totalTasks[0]?.count || 0;
		const completedTasks = overallMetrics[0].completedTasks[0]?.count || 0;
		const pendingTasks = overallMetrics[0].pendingTasks[0]?.count || 0;
		const recentCompletions = overallMetrics[0].recentCompletions[0]?.count || 0;
		const avgCompletionTime = overallMetrics[0].avgCompletionTime[0]?.avgDays || 0;

		// Calculate completion rate (tasks per day)
		const completionRate = recentCompletions / 7; // tasks per day based on last week

		// Calculate expected completions
		const expectedCompletionsThisWeek = Math.round(completionRate * 7);
		const expectedCompletionsThisMonth = Math.round(completionRate * 30);

		// Calculate days until all tasks complete
		const daysUntilCompletion = completionRate > 0 ? Math.ceil(pendingTasks / completionRate) : null;

		// Format quarterly metrics
		const quarterlyMetrics = overallMetrics[0].quarterlyMetrics.map(q => ({
			period: `Q${q._id.quarter} ${q._id.year}`,
			totalTasks: q.totalTasks,
			completedTasks: q.completedTasks,
			criticalTasks: q.criticalTasks
		}));

		// Helper function to get start and end of week
		const getWeekDates = (year, week) => {
			const start = new Date(year, 0, 1 + (week - 1) * 7);
			const end = new Date(start);
			end.setDate(start.getDate() + 6);
			return {
				start: start.toISOString().split('T')[0],
				end: end.toISOString().split('T')[0]
			};
		};

		// Helper function to get all weeks between two dates
		const getAllWeeks = (startDate, endDate) => {
			const weeks = [];
			const currentDate = new Date(startDate);
			const end = new Date(endDate);
			const today = new Date();

			// Only include weeks up to current date
			while (currentDate <= end && currentDate <= today) {
				const year = currentDate.getFullYear();
				const week = getWeekNumber(currentDate);
				const dates = getWeekDates(year, week);

				// For the current week, adjust end date to today if needed
				const weekEndDate = currentDate > today ?
					today.toISOString().split('T')[0] :
					dates.end;

				weeks.push({
					year,
					week,
					startDate: dates.start,
					endDate: weekEndDate
				});

				// Move to next week
				currentDate.setDate(currentDate.getDate() + 7);
			}

			return weeks;
		};

		// Helper function to get week number
		const getWeekNumber = (date) => {
			const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
			const pastDaysOfYear = Math.floor((date.getTime() - firstDayOfYear.getTime()) / (1000 * 60 * 60 * 24));
			return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
		};

		// Get all weeks in the timeline
		const allWeeks = getAllWeeks(startDate, now);

		// Create a map of existing trends
		const trendsMap = weeklyTrends.reduce((acc, trend) => {
			const key = `${trend._id.year}-W${trend._id.week}`;
			acc[key] = {
				created: trend.created,
				completed: trend.completed
			};
			return acc;
		}, {});

		// Combine all weeks with their trends
		const completeWeeklyTrends = allWeeks.map(week => {
			const key = `${week.year}-W${week.week}`;
			return {
				week: key,
				dateRange: {
					start: week.startDate,
					end: week.endDate
				},
				created: trendsMap[key]?.created || 0,
				completed: trendsMap[key]?.completed || 0
			};
		});

		return {
			status: HTTP_STATUS.OK,
			data: {
				filters: {
					timeline,
					departmentIds: departmentIds.length > 0 ? departmentIds : 'all'
				},
				overallMetrics: {
					totalTasks,
					completedTasks,
					criticalTasks: overallMetrics[0].criticalTasks[0]?.count || 0,
					avgDaysToComplete: Math.round(avgCompletionTime),
					expectedCompletionsThisWeek,
					expectedCompletionsThisMonth,
					daysUntilCompletion,
					pendingTasks
				},
				quarterlyMetrics,
				statusDistribution: statusDistribution.reduce((acc, curr) => {
					acc[curr._id] = curr.count;
					return acc;
				}, {}),
				priorityDistribution: priorityDistribution.reduce((acc, curr) => {
					acc[curr._id] = curr.count;
					return acc;
				}, {}),
				departmentDistribution: departmentDistribution.reduce((acc, curr) => {
					acc[curr._id] = curr.count;
					return acc;
				}, {}),
				weeklyTrends: completeWeeklyTrends
			}
		};
	}

}

export default new TaskController();