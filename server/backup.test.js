// Backup and restore: a backup loaded into an empty database gives back the same data.
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { execFile } = require('child_process')
const { MongoMemoryServer } = require('mongodb-memory-server')
const { MongoClient, BSON, ObjectId } = require('mongoose').mongo
const { exportDatabase } = require('./scripts/backupDb')
const { importDatabase } = require('./scripts/restoreDb')

const { EJSON } = BSON

let mongoServer
let client
let workDir

const runScript = (script, args, env) => new Promise((resolve) => {
    execFile(process.execPath, [path.join(__dirname, 'scripts', script), ...args], {
        cwd: __dirname,
        env: { ...process.env, DATABASE_URI: '', MONGO_URI: '', ...env }
    }, (error, stdout, stderr) => resolve({ code: error ? error.code : 0, stdout, stderr }))
})

const snapshot = async (db) => {
    const names = (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name).sort()
    const result = {}
    for (const name of names) result[name] = EJSON.stringify(await db.collection(name).find({}).sort({ _id: 1 }).toArray(), { relaxed: false })
    return result
}

const seed = async (db) => {
    const userId = new ObjectId()
    await db.collection('users').insertMany([
        { _id: userId, name: 'רחל לוי', email: 'rachel@example.com', password: '$2b$10$hash', role: 'User', termsAcceptedAt: new Date('2026-12-22T10:00:00Z') },
        { name: 'Admin', email: 'admin@example.com', password: '$2b$10$hash2', role: 'Admin' }
    ])
    await db.collection('orders').insertOne({
        userId,
        orderNumber: 'ORD-1',
        totalPrice: 478.5,
        deliveryDate: new Date('2027-01-14T10:00:00Z'),
        items: [{ productId: new ObjectId(), quantity: 2, selectedOptions: { 'גודל': 'large', 'פירות': ['mango', 'melon'] } }]
    })
    await db.collection('products').insertOne({ name: 'מגש', price: 39, quantity: 10 })
}

test.before(async () => {
    mongoServer = await MongoMemoryServer.create()
    client = new MongoClient(mongoServer.getUri())
    await client.connect()
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'backup-test-'))
})

test.after(async () => {
    await client.close()
    await mongoServer.stop()
    fs.rmSync(workDir, { recursive: true, force: true })
})

test('a backup restored into an empty database gives back identical documents', async () => {
    const source = client.db('shop_source')
    await seed(source)
    const dir = path.join(workDir, 'round-trip')
    const manifest = await exportDatabase(source, dir)
    assert.deepEqual(manifest.collections, { orders: 1, products: 1, users: 2 })
    assert.equal(manifest.database, 'shop_source')

    const target = client.db('shop_target')
    await importDatabase(target, dir)
    assert.deepEqual(await snapshot(target), await snapshot(source))

    // Types survive, not only values.
    const order = await target.collection('orders').findOne({ orderNumber: 'ORD-1' })
    assert.ok(order.userId instanceof ObjectId)
    assert.ok(order.deliveryDate instanceof Date)
    assert.ok(order.items[0].productId instanceof ObjectId)
})

test('restoring replaces what is in each backed-up collection', async () => {
    const source = client.db('shop_replace_src')
    await seed(source)
    const dir = path.join(workDir, 'replace')
    await exportDatabase(source, dir)

    const target = client.db('shop_replace_dst')
    await target.collection('users').insertOne({ name: 'stale user' })
    await target.collection('notes').insertOne({ text: 'not in the backup' })
    await importDatabase(target, dir)
    assert.equal(await target.collection('users').countDocuments({ name: 'stale user' }), 0)
    assert.equal(await target.collection('users').countDocuments(), 2)
    // Collections the backup does not have are left alone.
    assert.equal(await target.collection('notes').countDocuments(), 1)
})

test('a damaged backup is refused before anything is deleted', async () => {
    const source = client.db('shop_damaged_src')
    await seed(source)
    const dir = path.join(workDir, 'damaged')
    await exportDatabase(source, dir)
    fs.writeFileSync(path.join(dir, 'users.json'), '[]')

    const target = client.db('shop_damaged_dst')
    await target.collection('orders').insertOne({ orderNumber: 'KEEP' })
    await assert.rejects(importDatabase(target, dir), /users\.json has 0 documents, the manifest says 2/)
    assert.equal(await target.collection('orders').countDocuments({ orderNumber: 'KEEP' }), 1)
})

test('the restore script changes nothing without --confirm', async () => {
    const source = client.db('shop_cli_src')
    await seed(source)
    const dir = path.join(workDir, 'cli')
    await exportDatabase(source, dir)

    const targetUri = `${mongoServer.getUri()}shop_cli_dst`
    await client.db('shop_cli_dst').collection('users').insertOne({ name: 'keep me' })
    const dryRun = await runScript('restoreDb.js', [dir], { DATABASE_URI: targetUri })
    assert.equal(dryRun.code, 0)
    assert.match(dryRun.stdout, /Nothing was changed/)
    assert.equal(await client.db('shop_cli_dst').collection('users').countDocuments({ name: 'keep me' }), 1)

    const confirmed = await runScript('restoreDb.js', [dir, '--confirm'], { DATABASE_URI: targetUri })
    assert.equal(confirmed.code, 0, confirmed.stderr)
    assert.equal(await client.db('shop_cli_dst').collection('users').countDocuments({ name: 'keep me' }), 0)
    assert.equal(await client.db('shop_cli_dst').collection('users').countDocuments(), 2)
})

test('the backup script writes a folder, and fails loudly on an empty database without printing the address', async () => {
    const uri = `${mongoServer.getUri()}shop_cli_src`
    const out = path.join(workDir, 'cli-backup')
    const ok = await runScript('backupDb.js', [out], { DATABASE_URI: uri })
    assert.equal(ok.code, 0, ok.stderr)
    assert.match(ok.stdout, /Backed up 4 documents from "shop_cli_src"/)
    assert.ok(fs.existsSync(path.join(out, 'manifest.json')))

    const emptyUri = `${mongoServer.getUri()}shop_nothing_here`
    const empty = await runScript('backupDb.js', [path.join(workDir, 'empty')], { DATABASE_URI: emptyUri })
    assert.equal(empty.code, 1)
    assert.match(empty.stderr, /is empty; check the database name/)
    assert.ok(!empty.stderr.includes(mongoServer.getUri()), 'the connection string must not be printed')

})
