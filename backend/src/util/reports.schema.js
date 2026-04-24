import mongoose from "mongoose";
import { orgDb } from "../database/connection.js";


const reportSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    taskId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Task',
        required: true,
    },
    reports: {
        type: [
            {
                fileKey: String
            }
        ],
        default: []
    }
})

const Report = orgDb.model('Report', reportSchema);
export default Report;