import mongoose from 'mongoose';
import { orgDb } from '../../database/connection.js';
import mongooseAggregatePaginate from 'mongoose-aggregate-paginate-v2';

const WatcherSchema = new mongoose.Schema({

    taskId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Task',
        required: true
    },

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    createdAt: {
        type: Date,
        default: Date.now
    }

})

WatcherSchema.plugin(mongooseAggregatePaginate)

const Watcher = orgDb.model('Watcher', WatcherSchema);

export default Watcher;
