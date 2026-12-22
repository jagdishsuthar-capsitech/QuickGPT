import mongoose from 'mongoose';

const connectDB = async () => {
    try {
        mongoose.connection.on('connected', () => console.log('Database connected'))
        if (!process.env.MONGODB_URI) {
            throw new Error('MONGODB_URI is required')
        }
        await mongoose.connect(process.env.MONGODB_URI)
    } catch (error) {
        console.error(`Database connection failed: ${error.message}`)
        throw error
    }
}

export default connectDB;