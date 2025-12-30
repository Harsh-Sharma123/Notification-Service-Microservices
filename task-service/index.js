const express = require("express");
const mongoose = require("mongoose");
const bodyParser = require("body-parser");
const amqp = require("amqplib");

const app = express();
const port = 3001;

app.use(bodyParser.json());

mongoose.connect("mongodb://mongo:27017/tasks").then(() => console.log("Connected to MongoDB!")).catch((err) => console.log(`Error Connecting to MongoDB ${err}`));

const taskSchema = new mongoose.Schema({
    title: String,
    description: String,
    userId: String,
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const Task = mongoose.model('Task', taskSchema);

// for rabbitmq connection
let channel, connection;

async function connectRabbitMQWithRetry(retries=10, delay=5000){
    while(retries){
        try{
            connection = await amqp.connect("amqp://rabbitmq:5672");
            channel = await connection.createChannel();
            await channel.assertQueue("task_created");
            console.log("Connected to RabbitMQ!");
            return ;
        }catch(err){
            console.log("RabbitMQ Connection Error ", err);
            retries--;
            console.log("Retrying Again .... Retries left ", retries);
            await new Promise(res => setTimeout(res, delay));
        }
    }
}



app.get("/", (req, res) => {
    res.end("Hello World!");
})

app.post("/tasks", async (req, res) => {
    const {title, description,  userId} = req.body;
    
    try{
        const task = new Task({title, description, userId});
        await task.save();

        const message = {taskId: task._id, userId, title};

        if(!channel){
            return res.status(503).json({error: 'RabbitMQ not connected!'});
        }

        channel.sendToQueue("task_created", Buffer.from(
            JSON.stringify(message)
        ));

        res.status(200).json(task);
    }catch(err){
        console.log("Error saving task : ", err);
        res.status(500).json({error: "Internal Server Error ", err});
    }
})

app.get("/tasks", async (req, res) => {
    const tasks = await Task.find();
    res.json(tasks);

})
 
app.listen(port, () => {
    console.log(`Task Service is listening at Port : ${port}`);
    connectRabbitMQWithRetry();
})