import client from './redis-connection.js';

// Store active connections with their user EIDs
const activeConnections = new Map();

export const addConnection = (res, userEID) => {
    activeConnections.set(userEID, res);
};

export const removeConnection = (userEID) => {
    activeConnections.delete(userEID);
};

// Start the message broker service
export const startMessageBroker = async () => {
    // Start processing the queue
    const processQueue = async () => {
        try {
            const message = await client.lPop('task_updates');
            if (message) {
                const data = JSON.parse(message);
                const { EID, message: notificationMessage } = data;

                const eventData = {
                    message: notificationMessage,
                    timestamp: new Date(),
                    type: 'task_update'
                };

                // Check if user is connected
                const userConnection = activeConnections.get(EID);
                if (userConnection) {
                    // Send notification if user is connected
                    userConnection.write(`data: ${JSON.stringify(eventData)}\n\n`);
                } else {
                    // Push back to queue if user is offline
                    await client.rPush('task_updates', message);
                }
            }
        } catch (error) {
            console.error('Error processing queue:', error);
        }
        // Continue processing
        setTimeout(processQueue, 100);
    };

    processQueue();
};