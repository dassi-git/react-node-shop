// Vercel serverless entry point for the online demo.
// The Express app from server/ handles every /api request on the same domain as the client,
// so the HttpOnly auth cookie (SameSite=Strict) keeps working.
const { app } = require('../server/server')
const connectDB = require('../server/config/dbconn')
const logger = require('../server/config/logger')

// Reuse one database connection across requests while the function stays warm.
let connection = null

const ensureConnection = () => {
    if (!connection) {
        connection = connectDB().catch((error) => {
            connection = null
            throw error
        })
    }
    return connection
}

module.exports = async (req, res) => {
    try {
        await ensureConnection()
    } catch (error) {
        logger.error('Database connection failed', { message: error.message })
        res.statusCode = 503
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ success: false, message: 'Service temporarily unavailable' }))
        return
    }
    return app(req, res)
}
