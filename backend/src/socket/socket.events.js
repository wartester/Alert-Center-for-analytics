import axios from "axios";
import { createSessionStore } from "../app.js";
import AWS from 'aws-sdk';


const sqs = new AWS.SQS({
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        region: process.env.AWS_REGION || 'ap-south-1'
});

export const connectedUsers = new Map();


const sendMessage = async (messageBody) => {
        const params = {
                QueueUrl: process.env.SQS_QUEUE_URL,
                MessageBody: JSON.stringify(messageBody),
        };

        try {
                const result = await sqs.sendMessage(params).promise();
                return result;
        } catch (err) {
                throw err;
        }
};


export const handleEvent = (
        socket,
        eventName,
        callback
) => {
        socket.on(eventName, (data) => {

                const sessionID = socket.request.sessionID;
                const sessionStore = createSessionStore();
                sessionStore.get(sessionID, (err, session) => {
                        if (err || !session) {
                                socket.disconnect();
                                return;
                        }
                        if (session.cookie && session.cookie.expires) {
                                const expiryTime = new Date(session.cookie.expires);
                                if (expiryTime <= new Date()) {
                                        socket.disconnect();
                                }
                        }
                        callback(data);
                });

        });
};

export const registerEvents = (socket, io) => {

        // handleEvent(socket, "first_query", async (data) => {
        //     // api call to the model server with {socket.id, query, taskId, userId}

        //     console.log("first_quary", data);
        //     const { query, taskId, userId } = data;

        //     // io.to(socket.id).emit('result',{
        //     //     msg: "result"
        //     // })
        //     // if(!query || !taskId || !userId) 



        //     const result = await axios.post(`${process.env.AI_MODEL_URL}/api/query`, {
        //         query,
        //         taskId,
        //         userId,
        //         deep_analysis: true
        //     })


        //     // console.log(result.data);
        //     io.to(socket.id).emit("result", { msg: result.data.data })
        //     // io.to(socket.id).emit("result", { msg: "hello"})
        // });

        handleEvent(socket, "dp_query", async (data) => {
                // push to sqs {socket.id, query, questions, userId, taskId, userAnswer}
                // data = await JSON.parse(data);
                const { query, taskId, userId } = data;
                const sqsData = {
                        socketId: socket.id,
                        query,
                        taskId,
                        userId,
                }
                console.log(sqsData);
                await sendMessage(sqsData);
                console.log("message queued successfully");

        });

        handleEvent(socket, "query", async (data) => {
                const { query, taskId, userId } = data;
                // console.log("query", data);
                const result = await axios.post(`${process.env.AI_MODEL_URL}/api/query`, {
                        socketId: socket.id,
                        query,
                        taskId,
                        userId,
                        deep_analysis: false
                })


                io.to(socket.id).emit("result", {
                        msg: result.data.data
                })
        });


};