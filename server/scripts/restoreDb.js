// Loads a backup folder made by backupDb.js into a database.
//
// Usage, from the server folder, with DATABASE_URI pointing at the database to fill:
//   node scripts/restoreDb.js <backup folder> --confirm
// Each collection in the backup replaces the collection of the same name: its current
// documents are deleted first. Without --confirm nothing is changed, only a summary is shown.
const fs = require('fs')
const path = require('path')
require('dotenv').config({ path: path.resolve(__dirname, '../.env') })
const { MongoClient, BSON } = require('mongoose').mongo

const { EJSON } = BSON

const readBackup = (dir) => {
    const manifestPath = path.join(dir, 'manifest.json')
    if (!fs.existsSync(manifestPath)) throw new Error(`No manifest.json in ${dir}; is this a backup folder?`)
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    const collections = Object.keys(manifest.collections).map((name) => {
        const documents = EJSON.parse(fs.readFileSync(path.join(dir, `${name}.json`), 'utf8'), { relaxed: false })
        if (documents.length !== manifest.collections[name]) {
            throw new Error(`${name}.json has ${documents.length} documents, the manifest says ${manifest.collections[name]}`)
        }
        return { name, documents }
    })
    return { manifest, collections }
}

const importDatabase = async (db, dir) => {
    const { manifest, collections } = readBackup(dir)
    for (const { name, documents } of collections) {
        const collection = db.collection(name)
        await collection.deleteMany({})
        if (documents.length) await collection.insertMany(documents, { ordered: true })
    }
    return manifest
}

const main = async () => {
    const dir = process.argv[2]
    const confirmed = process.argv.includes('--confirm')
    const uri = process.env.DATABASE_URI || process.env.MONGO_URI
    if (!dir) throw new Error('Usage: node scripts/restoreDb.js <backup folder> --confirm')

    const { manifest } = readBackup(path.resolve(dir))
    console.log(`Backup of "${manifest.database}" from ${manifest.createdAt}:`)
    for (const [name, count] of Object.entries(manifest.collections)) console.log(`  ${name}: ${count}`)
    if (!confirmed) {
        console.log('\nNothing was changed. Run again with --confirm to replace these collections in DATABASE_URI.')
        return
    }
    if (!uri) throw new Error('DATABASE_URI is not set')

    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 15000 })
    try {
        await client.connect()
        await importDatabase(client.db(), path.resolve(dir))
        console.log(`\nRestored into "${client.db().databaseName}".`)
    } finally {
        await client.close()
    }
}

if (require.main === module) {
    main().catch((error) => {
        console.error('Restore failed:', error.message)
        process.exit(1)
    })
}

module.exports = { importDatabase, readBackup }
