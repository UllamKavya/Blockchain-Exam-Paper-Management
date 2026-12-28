
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/user");

const createAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const email = "admin@gmail.com";
        const password = "Admin@12345";

        const hashedPassword = await bcrypt.hash(password, 10);

        let admin = await User.findOne({ email });

        if (admin) {
            admin.password = hashedPassword;
            admin.role = "admin";
            await admin.save();

            console.log("Admin account updated successfully!");
        } else {
            admin = new User({
                name: "Admin",
                email,
                password: hashedPassword,
                role: "admin"
            });

            await admin.save();

            console.log("Admin account created successfully!");
        }

        console.log("Admin Email:", email);

    } catch (error) {
        console.log("Error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

createAdmin();
