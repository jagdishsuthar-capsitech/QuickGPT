import jwt from 'jsonwebtoken'
import User from '../models/User.js';

export const protect = async (req, res, next) => {
    const authorization = req.headers.authorization || ''
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : authorization

    try {
        if (!token) throw new Error('Missing token')
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        const userId = decoded.id;
        const user = await User.findById(userId).select('-password')

        if (!user) {
            return res.status(401).json({ success: false, message: "Not authorized, user not found" });
        }

        req.user = user;
        next()

    } catch (error) {
        res.status(401).json({ message: "Not authorized, token failed" })
    }
}