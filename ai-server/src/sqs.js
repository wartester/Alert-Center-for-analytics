import dotenv from "dotenv"
import AWS from 'aws-sdk'
import axios from 'axios'

dotenv.config({path: "../.env"});

const sqs = new AWS.SQS({
    region: process.env.AWS_REGION || 'ap-south-1', // Replace with your AWS region
    accessKeyId: process.env.AWS_ACCESS_KEY_ID, // Or use environment variables
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  });

const QUEUE_URL = process.env.SQS_QUEUE_URL

function chatMessage(body){
    return new Promise((resolve, reject) => {
        console.log(body);
        const query = body.query;
        const user_id = body.userId;
        const task_id = body.taskId;
        const deep_analysis = body.deep_analysis;
        const user_answers = body.user_answers;
        const questions = body.questions;
    
        const path =
          "/home/laxman.v/Desktop/major_project/alert-center-for-analytics/ai-microservice/chat.py";
        const outputPath='/home/laxman.v/Desktop/major_project/alert-center-for-analytics/ai-server/output.txt'
        const result = spawnSync("python", [
          path,
          user_id,
          task_id,
          query,
          deep_analysis,
          questions,
          user_answers,
        ]);
    
        if (result.error) {
          return reject(
            new Error(`Python script execution failed: ${result.error.message}`)
          );
        }
        if (result.stderr) {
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
    QueueUrl: "https://sqs.ap-south-1.amazonaws.com/101566146634/alert-center-analytics",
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
        body = JSON.parse(message.Body);

        const response = await chatMessage(body)

        const deleteParams = {
          QueueUrl: QUEUE_URL,
          ReceiptHandle: message.ReceiptHandle,
        };
        await sqs.deleteMessage(deleteParams).promise();
        console.log('Message processed and deleted.');

        axios.post("localhost:3000/api/resultSQSCallBack", response)
        .then(function (response){
            console.log(response);
        }).catch(function (error){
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
 
// Start the long polling in a separate thread (run indefinitely)

export function startLongPolling() {

  setInterval(pollMessages, 5000); // Poll every 5 seconds (you can adjust the interval)

}
 
 
