require('dotenv').config();
const express = require("express");
const cors = require("cors");
const sequelize = require("./config/db");
const Candidate = require("./models/Candidate");
const EmailTemplate = require("./models/EmailTemplate");
const Interview = require("./models/Interview");
const notFoundMiddleware = require("./middleware/notFoundMiddleware");
const errorMiddleware = require("./middleware/errorMiddleware");
const candidateRoutes = require("./routes/candidateRoutes");
const templateRoutes = require("./routes/templateRoutes");
const interviewRoutes = require("./routes/interviewRoutes");

const app = express();

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

app.use(candidateRoutes);
app.use(templateRoutes);
app.use(interviewRoutes);

// Not found middleware
app.use(notFoundMiddleware);
app.use(errorMiddleware);

const startServer = async () => {
    try {
        await sequelize.authenticate();
        console.log("Database connected successfully");

        await sequelize.sync();
        console.log("Database synchronized successfully");

        app.listen(process.env.PORT, () => {
            console.log(`Server is running on port ${process.env.PORT}`);
        });
    }
    catch (error) {
        console.error("Unable to connect to the database:", error);
    }
};

startServer();