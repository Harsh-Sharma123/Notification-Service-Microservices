const express = require("express");
const bodyParser = require("body-parser");
const mongoose = require("mongoose");
const amqp = require("amqplib");

const app = express();

app.use(bodyParser.json())
const port = 3002;

let channel, connection;

async function startRabbitMQ (retries=10, delay=5000){
    while(retries){
        try{
            connection = await amqp.connect("amqp://rabbitmq:5672");
            channel = await connection.createChannel();
            await channel.assertQueue("task_created");
            console.log("Notification Service Connected to RabbitMQ!");
            break ;
        }catch(err){
            console.log("RabbitMQ Connection Error ", err);
            retries--;
            console.log("Retrying Again .... Retries left ", retries);
            await new Promise(res => setTimeout(res, delay));
        }
    }

    if(!channel) return;

    channel.consume("task_created", (msg) => {
        const taskData = JSON.parse(msg.content.toString());
        console.log("Notification:  NEW TASK: ", taskData.title);
        console.log("Notification:  NEW TASK: ", taskData);
        channel.ack(msg);
    });
}

app.get("/", (req, res) => {
    console.log("Hello Notification Service!");
})

app.listen(port, () => {
    console.log(`Notification Service is listening at port : ${port}`);
    startRabbitMQ();
})