const express = require("express");

const mongoose = require("mongoose");

const bodyParser = require("body-parser");

const app = express();
const port = 3000;

app.use(bodyParser.json());

mongoose.connect("mongodb://mongo:27017/users").then(() => console.log("Connected to MongoDB!")).catch((err) => console.log(`MongoDB Connection Error : ${err}`));

const userSchema = new mongoose.Schema({
    name: String,
    email: String
});

const User = mongoose.model('User', userSchema);

app.get("/", (req, res) => {
    res.send("Hello World!");
});

app.get("/users", async (req, res) => {
    const users = await User.find();
    res.json(users);
})

app.post('/users', async (req, res) => {
    const { name, email } = req.body;

    try {
        const user = new User({name, email});
        await user.save();
        res.status(200).json(user);
    }catch (err){
        console.error("Error Saving New User : ", err);
        res.status(500).json({error: 'Internal Server Error!'});
    }
})

app.listen(port, () => {
    console.log(`User Service is listening on port ${port}`)
})