import express from 'express';
import client from './redis-connection.js';
import { addConnection, removeConnection } from './messageBroker.js';

const router = express();

export const isAuthenticated = (req, res, next) => {
    if (req.isAuthenticated()) return next();
    res.status(401).json({
        msg: "unauthorized"
    });
};

const eventHandlerRouteWithManualValidation = (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.flushHeaders();

    let connectionClosed = false;
    const sessionStore = req.sessionStore;
    const sessionID = req.sessionID;

    const cleanup = () => {
        if (!connectionClosed) {
            connectionClosed = true;
            // Remove the connection from active connections
            if (req.user && req.user.EID) {
                removeConnection(req.user.EID);
            }
            res.end();
        }
    };

    const validateSession = (callback) => {
        sessionStore.get(sessionID, (err, sessionData) => {
            if (err || !sessionData || !sessionData.passport || !sessionData.passport.user) {
                callback(false, null);
            } else {
                callback(true, sessionData.passport.user);
            }
        });
    };

    validateSession((isValid, userData) => {
        if (!isValid) {
            console.log('Session invalid, closing connection');
            res.write('data: {"message": "Session expired, please reconnect", "type": "session_expired"}\n\n');
            cleanup();
            return;
        }

        // Add the connection to active connections
        addConnection(res, userData.EID);

        res.write('data: {"message": "Connected to event stream", "type": "connected"}\n\n');
    });

    req.on('close', cleanup);
    req.on('error', cleanup);
};

const checkHandler = (req, res) => {
    res.status(200).json({
        msg: "Hello world"
    });
};

router.get('/events-manual', isAuthenticated, eventHandlerRouteWithManualValidation);
router.get('/status', isAuthenticated, checkHandler);

export default router;