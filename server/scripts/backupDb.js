// Database backup: writes every collection to a folder as Extended JSON, which keeps
// ObjectIds and dates exactly, so the folder can be loaded back with restoreDb.js.
//
// Usage, from the server folder, with DATABASE_URI in server/.env or the environment:
//   node scripts/backupDb.js <output folder>
// The daily GitHub Actions run (.github/workflows/backup.yml) calls this, then encrypts the folder.
const fs = require('fs')
const path = require('path')
require('dotenv').config({ path: path.resolve(__dirname, '../.env') })
const { MongoClient, BSON } = require('mongoose').mongo

const { EJSON } = BSON

const exportDatabase = async (db, outDir) => {
    fs.mkdirSync(outDir, { recursive: true })
    const collections = (await db.listCollections({}, { nameOnly: true }).toArray())
        .map((collection) => collection.name)
        .filter((name) => !name.startsWith('system.'))
        .sort()

    const counts = {}
    for (const name of collections) {
        const documents = await db.collection(name).find({}).sort({ _id: 1 }).toArray()
        fs.writeFileSync(path.join(outDir, `${name}.json`), EJSON.stringify(documents, null, 0, { relaxed: false }))
        counts[name] = documents.length
    }

    const manifest = { database: db.databaseName, createdAt: new Date().toISOString(), collections: counts }
    fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2))
    return manifest
}

const main = async () => {
    const outDir = process.argv[2]
    const uri = process.env.DATABASE_URI || process.env.MONGO_URI
    if (!outDir) throw new Error('Usage: node scripts/backupDb.js <output folder>')
    if (!uri) throw new Error('DATABASE_URI is not set')

    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 15000 })
    try {
        await client.connect()
        const manifest = await exportDatabase(client.db(), path.resolve(outDir))
        const total = Object.values(manifest.collections).reduce((sum, count) => sum + count, 0)
        // An empty backup usually means a wrong database name in the URI, so fail loudly.
        if (total === 0) throw new Error(`Database "${manifest.database}" is empty; check the database name in DATABASE_URI`)
        console.log(`Backed up ${total} documents from "${manifest.database}":`)
        for (const [name, count] of Object.entries(manifest.collections)) console.log(`  ${name}: ${count}`)
    } finally {
        await client.close()
    }
}

if (require.main === module) {
    main().catch((error) => {
        // Only the message: a connection error must never print the connection string.
        console.error('Backup failed:', error.message)
        process.exit(1)
    })
}

module.exports = { exportDatabase }
