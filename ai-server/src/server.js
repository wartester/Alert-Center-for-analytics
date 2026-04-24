import express from "express";
import { spawn, spawnSync } from "child_process";
import fs from "fs";
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import mime from 'mime-types';

const app = express();
app.use(express.json());

app.post("/api/query", (req, res) => {
        const r = new Promise((resolve, reject) => {
                const query = req.body.query;
                const user_id = req.body.userId;
                const task_id = req.body.taskId;
                const deep_analysis = req.body.deep_analysis ? req.body.deep_analysis : false;
                const user_answer = req.body.user_answer ? req.body.user_answer : "";
                const questions = req.body.questions ? req.body.questions : [];
                console.log(query, user_id, task_id, deep_analysis, user_answer, questions)
                const path = "/home/venkateshwarlu.n/Desktop/major_project/alert-center-for-analytics/ai-microservice/chat.py";
                const outputPath='/home/venkateshwarlu.n/Desktop/major_project/alert-center-for-analytics/ai-server/output.txt'
                const result = spawnSync("python", [
                        path,
                        user_id,
                        task_id,
                        query,
                        deep_analysis,
                        questions,
                        user_answer,
                ]);
                if (result.error) {
                        return reject(
                                new Error(`Python script execution failed: ${result.error.message}`)
                        );
                }
                if (result.stdout) {
                        console.log("Std out");
                        console.log(result.stdout.toString())
                        // console.log(result.stdout)
                }
                if (result.stderr && result.stderr.length > 0) {
                        console.log(result.stderr.toString())
                        console.log('std error')
                }

                if (!fs.existsSync(outputPath)) {
                        return reject(new Error("Output was not generated"));
                }


                const data = fs.readFileSync(outputPath).toString();
                console.log('hello')
                console.log(data.toString());
                // const data = "empty"
                resolve(
                        data);
        });

        r.then((data) => {
                res.status(200).send({
                        data,
                })
        }).catch((err) => {
                console.error(err);
                res.status(500).send({
                        error: "Internal Server Error",
                })
        })
});



import dotenv from "dotenv"
import AWS from 'aws-sdk'
import axios from 'axios'

dotenv.config();

const sqs = new AWS.SQS({
        region: process.env.AWS_REGION || 'ap-south-1', // Replace with your AWS region
        accessKeyId: process.env.AWS_ACCESS_KEY_ID, // Or use environment variables
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
});

const s3 = new S3Client({
        region: process.env.AWS_REGION || 'ap-south-1', // Replace with your AWS region
        credentials: {
                accessKeyId: process.env.AWS_ACCESS_KEY_ID, // Or use environment variables
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
        },
});


const QUEUE_URL = process.env.SQS_QUEUE_URL

function chatMessage(body) {
        return new Promise((resolve, reject) => {
                // console.log(body);
                const query = body.query;
                const taskId = body.taskId;
                const path = "/home/venkateshwarlu.n/Desktop/major_project/alert-center-for-analytics/ai-microservice/chat.py";
                const outputPath='/home/venkateshwarlu.n/Desktop/major_project/alert-center-for-analytics/ai-server/report.html';
                const result = spawnSync("python", [
                        path,
                        taskId,
                        query,
                ]);

                if (result.error) {
                        return reject(
                                new Error(`Python script execution failed: ${result.error.message}`)
                        );
                }
                if (result.stdout) {
                        console.log("Std out");
                        console.log(result.stdout.toString());
                }
                if (result.stderr) {
                        console.log(result.stderr.toString())
                        console.log('std error')
                }

                if (!fs.existsSync(outputPath)) {
                        return reject(new Error("Output was not generated"));
                }

                const data = fs.readFileSync(outputPath).toString();

                return resolve(data);
        });
}

async function pollMessages() {
        const params = {
                QueueUrl: QUEUE_URL,
                MaxNumberOfMessages: 10,
                WaitTimeSeconds: 20,
        };

        console.log("Polling for messages...");
        console.log(params);
        try {
                const data = await sqs.receiveMessage(params).promise();
                if (data.Messages && data.Messages.length > 0) {
                        for (let message of data.Messages) {
                                console.log('Received message:', message.Body);
                                const body = JSON.parse(message.Body);

                                const response = await chatMessage(body)

                                const deleteParams = {
                                        QueueUrl: QUEUE_URL,
                                        ReceiptHandle: message.ReceiptHandle,
                                };
                                await sqs.deleteMessage(deleteParams).promise();
                                console.log('Message processed and deleted.');

                                console.log(response);

                                const filePath = '/home/venkateshwarlu.n/Desktop/major_project/alert-center-for-analytics/ai-server/report.html';
                                const fileStream = fs.createReadStream(filePath);


                                const Key = 'reports/' + body.taskId + "/" + body.userId + `/${Date.now()}-report.html`;
                                const uploadParams = {
                                        Bucket: process.env.S3_BUCKET_NAME,
                                        Key: Key, // File name in S3
                                        Body: fileStream,
                                        ContentType: mime.lookup(filePath) || 'application/octet-stream',
                                };

                                try {
                                        const command = new PutObjectCommand(uploadParams);
                                        await s3.send(command);
                                        console.log('File uploaded successfully to S3!');
                                } catch (err) {
                                        console.error('Upload failed:', err);
                                        console.log('Failed to upload file to S3.');
                                }

                                axios.post("http://localhost:3000/api/resultSQSCallBack", {
                                        data: {
                                                result: Key,
                                                socketId: body.socketId,
                                                isDeepAnalysis: true,
                                                userId: body.userId,
                                                taskId: body.taskId
                                        }
                                })
                                        .then(function (response) {
                                        }).catch(function (error) {
                                                console.log(error);
                                        })
                        }
                } else {
                        console.log('No new messages.');
                }
        } catch (error) {
                console.error('Error receiving message from SQS:', error);
        }

}

function startLongPolling() {

        setInterval(pollMessages, 5000); // Poll every 5 seconds (you can adjust the interval)

}

app.listen(6000, (err) => {
        console.log("AI service listening on port 6000");
        startLongPolling();
});


