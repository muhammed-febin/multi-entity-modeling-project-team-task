# Multi-entity Modeling (Simple Express + Mongoose)

This project demonstrates a multi-entity model (Project, Team, Task) using Express and Mongoose.

## Common fix for "Operation `projects.insertOne()` buffering timed out after 10000ms" error

This error usually means that Mongoose attempted to perform a DB write before connection was established or the MongoDB server is unreachable.

### ✅ Checklist
- Ensure MongoDB server is running and reachable at the `MONGO_URI` in `.env` (default `mongodb://localhost:27017/projectDB`).
- Start the server after database connection is established; `index.js` now waits for a successful mongoose connection before listening for requests.

### ⚙️ How to run locally on Windows
1. If you installed MongoDB as a Windows service:

```powershell
# start the service
net start MongoDB

# or list services and find the one that contains "Mongo"
Get-Service | Where-Object { $_.Name -match "Mongo" }
```

2. If you start `mongod` manually, run `mongod --dbpath <path-to-data>` from the folder where MongoDB is installed.

3. Check DB connectivity

```powershell
# check if port is listening
netstat -an | Select-String 27017

# try a simple connect with the mongo shell if installed
mongo --eval "db.getSiblingDB('projectDB').stats()"
```

4. Start the app

```powershell
# recommended
npm start
# or
node index.js
```

### 🔧 Extra debugging tips
- If MongoDB is remote or requires auth, ensure `MONGO_URI` in `.env` is fully formed, e.g., `mongodb+srv://username:password@cluster0.abcd.mongodb.net/projectDB?retryWrites=true&w=majority`.
- If you still get buffering timeout, try increasing `serverSelectionTimeoutMS` in `mongoose.connect()` or check for firewall rules.

## Example requests

Create a project:

```powershell
curl -X POST -H "Content-Type: application/json" -d '{"name":"My App","description":"desc"}' http://localhost:5000/projects
```

Get project by ID:

```powershell
curl http://localhost:5000/projects/<id>
```

Health check

```powershell
curl http://localhost:5000/health
# returns { "mongodbState": "connected" } or "disconnected" etc.
```


## License
MIT
