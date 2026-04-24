import mongoose from "mongoose";
import Watcher from "./watchers.schema.js";

class WatcherRepository {
    async addWatchers(watcherIds, taskId) {
        await Promise.all(watcherIds.map(async (watcherId) => {
            const watcher = await Watcher.findOne({ userId: watcherId, taskId });
            if (watcher) return;
            await Watcher.create({
                taskId,
                userId: watcherId,
            })
        }))
    }

    async removeWatchers(watcherIds, taskId) {
        return await Promise.all(watcherIds.map(async (watcherId) => {
            const watcherObjId = new mongoose.Types.ObjectId(watcherId);
            const taskObjId = new mongoose.Types.ObjectId(taskId);
            const watcher = await Watcher.findOne({ userId: watcherObjId, taskId: taskObjId });
            if (!watcher) return;
            return await Watcher.deleteOne({ userId: watcherId, taskId });
        }))
    }
}

export default new WatcherRepository();