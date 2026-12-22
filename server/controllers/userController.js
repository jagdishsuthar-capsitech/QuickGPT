import User from "../models/User.js";
import jwt from 'jsonwebtoken'
import bcrypt from "bcryptjs";
import Chat from "../models/Chat.js";

//generate JWT
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d'
    })
}


// API to register user
export const registerUser = async (req, res) => {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : ''
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    const password = typeof req.body.password === 'string' ? req.body.password : ''

    try {
        if (!name || !email || password.length < 8) {
            return res.status(400).json({ success: false, message: "Name and a password of at least 8 characters are required" })
        }
        const userExists = await User.findOne({ email })

        if (userExists) {
            return res.status(409).json({ success: false, message: "User already exists" })
        }

        const user = await User.create({ name, email, password })
        const token = generateToken(user._id)
        res.json({ success: true, token })
    } catch (error) {
        return res.json({ success: false, message: error.message })
    }
}

// API to login user
export const loginUser = async (req, res) => {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    const password = typeof req.body.password === 'string' ? req.body.password : ''
    try {
        const user = await User.findOne({ email })
        if (user) {
            const isMatch = await bcrypt.compare(password, user.password)

            if (isMatch) {
                const token = generateToken(user._id);
                return res.json({ success: true, token })
            }
        }
        return res.json({ success: false, message: "Invalid email or password" })
    } catch (error) {
        return res.json({ success: false, message: error.message })
    }
}


// API to get user data
export const getUser = async (req, res) => {
    try {
        return res.json({
            success: true,
            user: {
                _id: req.user._id,
                name: req.user.name,
                email: req.user.email,
                credits: req.user.credits
            }
        })
    } catch (error) {
        return res.json({ success: false, message: error.message })
    }
}

// API to get publiished images
export const getPublishedImages = async (req, res) => {
    try {
        const publishedImageMessages = await Chat.aggregate([
            { $unwind: "$messages" },
            {
                $match: {
                    "messages.isImage": true,
                    "messages.isPublished": true
                }
            },
            {
                $project: {
                    _id: 0,
                    imageUrl: "$messages.content",
                    userName: "$userName"
                }
            }
        ])

        res.json({ success: true, images: publishedImageMessages.reverse() })
    } catch (error) {
        return res.json({ success: false, message: error.message })
    }
}