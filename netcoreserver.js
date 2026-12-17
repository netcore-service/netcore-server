import "dotenv/config";

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import router from "./routes/route.js";

import "./config/mongodb.js";

const app = express();

//Trust the first proxy (Render)
app.set("trust proxy", 1);

app.use(cors({
    origin:[
        "https://www.netcoremm.com",
        "https://netcoremm.com",
        "http://localhost:5173"
    ],
    credentials: true
}));

//Express Middlewares
app.use(express.json());
app.use(express.urlencoded({extended: true}));
app.use(cookieParser());

//Route
app.use("/api", router);

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=>{
    console.log(`Server running on ${PORT}`);
})