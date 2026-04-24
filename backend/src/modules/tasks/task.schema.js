import mongoose from 'mongoose';
import { orgDb } from '../../database/connection.js';
import { TaskStatus, TaskPriority } from './task.constants.js';
import mongooseAggregatePaginate from 'mongoose-aggregate-paginate-v2';
import commentSchema from '../comments/comment.schema.js';

const taskSchema = new mongoose.Schema({

    title: {

        type: String,
        required: true,

    },

    insightSummary: {

        type: String,
        required: true,

    },

    departmentId: {

        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
        required: true,

    },

    createdAt: {

        type: Date,
        default: Date.now

    },

    assigneeId: {

        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',

    },

    assignedAt: {

        type: Date,
        default: null

    },

    status: {

        type: String,
        enum: Object.values(TaskStatus),
        default: TaskStatus.NEW

    },

    priority: {

        type: String,
        enum: Object.values(TaskPriority),
        default: TaskPriority.NORMAL

    },

    completedAt: {

        type: Date,
        default: null

    },

    lastUpdatedAt: {

        type: Date,
        default: null

    },

    isArchived: {

        type: Boolean,
        default: false

    },

    attachments: {
        type: [
            {
                fileName: String,
                fileType: String,
                fileKey: String,
                uploadedAt: {
                    type: Date,
                    default: Date.now
                }
            }
        ],
        default: []
    },

    lastChangedBy: {

        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',

    },

    toDoAt: {

        type: Date,
        default: null

    },

    inProgressAt: {

        type: Date,
        default: null

    },

    comments: {
        type: [commentSchema],
        default: []
    }

});

taskSchema.plugin(mongooseAggregatePaginate)

const Task = orgDb.model('Task', taskSchema);

export default Task;
