import axios from "axios"
import Chat from "../models/Chat.js"
import User from "../models/User.js"
import imagekit from "../configs/imageKit.js"
import openai from '../configs/openai.js'

// Text-based AI chat message controller
export const textMessageController = async (req, res) => {
    try {
        const userId = req.user._id
        const chatId = req.body.chatId
        const prompt = typeof req.body.prompt === 'string' ? req.body.prompt.trim() : ''
        if (!chatId || !prompt) {
            return res.status(400).json({ success: false, message: "Chat ID and prompt are required" })
        }

        const chat = await Chat.findOne({ userId, _id: chatId })
        if (!chat) return res.status(404).json({ success: false, message: "Chat not found" })

        const creditedUser = await User.findOneAndUpdate(
            { _id: userId, credits: { $gte: 1 } },
            { $inc: { credits: -1 } }
        )
        if (!creditedUser) {
            return res.status(402).json({ success: false, message: "You don't have enough credits to use this feature" })
        }

        chat.messages.push({ role: "user", content: prompt, timestamp: Date.now(), isImage: false })
        try {
            const { choices } = await openai.chat.completions.create({
                model: "gemini-2.0-flash",
                messages: [{ role: "user", content: prompt }],
            });
            if (!choices?.[0]?.message?.content) throw new Error("AI returned an empty response")

            const reply = { role: "assistant", content: choices[0].message.content, timestamp: Date.now(), isImage: false }
            chat.messages.push(reply)
            await chat.save()
            return res.json({ success: true, reply })
        } catch (error) {
            await User.updateOne({ _id: userId }, { $inc: { credits: 1 } })
            throw error
        }

    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Image Generation Message Controller
export const imageMessageController = async (req, res) => {
    try {
        const userId = req.user._id;
        const prompt = typeof req.body.prompt === 'string' ? req.body.prompt.trim() : ''
        const chatId = req.body.chatId
        const isPublished = Boolean(req.body.isPublished)
        if (!chatId || !prompt) {
            return res.status(400).json({ success: false, message: "Chat ID and prompt are required" })
        }

        const chat = await Chat.findOne({ userId, _id: chatId })
        if (!chat) return res.status(404).json({ success: false, message: "Chat not found" })

        const creditedUser = await User.findOneAndUpdate(
            { _id: userId, credits: { $gte: 2 } },
            { $inc: { credits: -2 } }
        )
        if (!creditedUser) {
            return res.status(402).json({ success: false, message: "You don't have enough credits to use this feature" })
        }

        try {
            const encodedPrompt = encodeURIComponent(prompt)
            const generatedImageUrl = `${process.env.IMAGEKIT_URL_ENDPOINT}/ik-genimg-prompt-${encodedPrompt}/quickgpt/${Date.now()}.png?tr=w-800,h-800`;
            const aiImageResponse = await axios.get(generatedImageUrl, { responseType: "arraybuffer", timeout: 60000 })
            const base64Image = `data:image/png;base64,${Buffer.from(aiImageResponse.data).toString('base64')}`;
            const uploadResponse = await imagekit.upload({
                file: base64Image,
                fileName: `${Date.now()}.png`,
                folder: "quickgpt"
            })

            chat.messages.push({ role: "user", content: prompt, timestamp: Date.now(), isImage: false })
            const reply = { role: 'assistant', content: uploadResponse.url, timestamp: Date.now(), isImage: true, isPublished }
            chat.messages.push(reply)
            await chat.save()
            return res.json({ success: true, reply })
        } catch (error) {
            await User.updateOne({ _id: userId }, { $inc: { credits: 2 } })
            throw error
        }

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
}