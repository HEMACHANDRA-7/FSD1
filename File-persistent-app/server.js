import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.join(__dirname, 'data');
const dataFilePath = path.join(dataDir, 'faculty.json');

// Ensure data directory and file exist safely
if (!fs.existsSync(dataDir)) {
    try {
        fs.mkdirSync(dataDir, { recursive: true });
    } catch (e) {
        console.error("Could not create data directory:", e);
    }
}
if (!fs.existsSync(dataFilePath)) {
    try {
        fs.writeFileSync(dataFilePath, JSON.stringify([
            { "id": 1, "name": "Dr. Ramesh", "dept": "CSE", "designation": "Professor" },
            { "id": 2, "name": "Dr. Priya", "dept": "ECE", "designation": "Associate Professor" }
        ], null, 2));
    } catch (e) {
        console.error("Could not create initial faculty.json:", e);
    }
}

const app = express();

// Enable CORS so browsers can access from any domain
app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization");
    if (req.method === "OPTIONS") {
        return res.sendStatus(200);
    }
    next();
});

// Middleware to parse JSON request bodies
app.use(express.json());

const readData = () => {
    try {
        const data = fs.readFileSync(dataFilePath, 'utf8');
        return JSON.parse(data);
    } catch (e) {
        console.error("Error reading faculty data:", e);
        return [];
    }
};

const writeData = (data) => {
    try {
        fs.writeFileSync(dataFilePath, JSON.stringify(data, null, 2));
    } catch (e) {
        console.error("Error writing faculty data:", e);
    }
};

// ==================================================
// Root & Health Check Endpoints (Ensures Render health check succeeds)
// ==================================================
app.get("/", (req, res) => {
    res.status(200).json({
        status: "success",
        service: "fsd-file-persistent-app",
        message: "File Persistent Faculty API is running successfully!",
        endpoints: {
            getAllFaculty: "GET /api/v1/faculty",
            getFacultyById: "GET /api/v1/faculty/:id",
            createFaculty: "POST /api/v1/faculty",
            updateFaculty: "PUT /api/v1/faculty/:id",
            deleteFaculty: "DELETE /api/v1/faculty/:id",
            health: "GET /health"
        }
    });
});

app.get("/health", (req, res) => {
    res.status(200).send("OK");
});

// Shortcut redirect for convenience
app.get("/faculty", (req, res) => {
    res.redirect("/api/v1/faculty");
});

// ==================================================
// 1. POST - Create a new faculty
// URL: /api/v1/faculty
// ==================================================
app.post("/api/v1/faculty", (req, res) => {
    const allFaculty = readData();
    const newFaculty = {
        id: allFaculty.length > 0 ? Math.max(...allFaculty.map(f => f.id || 0)) + 1 : 1,
        ...req.body
    };

    allFaculty.push(newFaculty);
    writeData(allFaculty);

    res.status(201).json({
        message: "Faculty created successfully",
        data: newFaculty
    });
});

// ==================================================
// 2. GET - Read all faculty
// URL: /api/v1/faculty
// URL: /api/v1/faculty?dept=CSE
// ==================================================
app.get("/api/v1/faculty", (req, res) => {
    const { dept } = req.query;
    let faculty = readData();
    if (dept) {
        faculty = faculty.filter((f) => f.dept === dept);
    }
    res.status(200).json({
        message: "Faculty fetched successfully",
        data: faculty
    });
});

// ==================================================
// 3. GET - Read faculty by ID
// URL: /api/v1/faculty/:id
// ==================================================
app.get("/api/v1/faculty/:id", (req, res) => {
    const facultyId = parseInt(req.params.id);
    const facultyMember = readData().find((f) => f.id === facultyId);

    if (facultyMember) {
        res.status(200).json({
            message: "Faculty details fetched successfully",
            data: facultyMember
        });
    } else {
        res.status(404).json({
            message: "Faculty not found"
        });
    }
});

// ==================================================
// 4. PUT - Update faculty by ID
// URL: /api/v1/faculty/:id
// ==================================================
app.put("/api/v1/faculty/:id", (req, res) => {
    const facultyId = parseInt(req.params.id);
    const allFaculty = readData();
    const facultyIndex = allFaculty.findIndex((f) => f.id === facultyId);

    if (facultyIndex !== -1) {
        const updatedFaculty = {
            ...allFaculty[facultyIndex],
            ...req.body
        };
        allFaculty[facultyIndex] = updatedFaculty;
        writeData(allFaculty);

        res.status(200).json({
            message: "Faculty updated successfully",
            data: updatedFaculty
        });
    } else {
        res.status(404).json({
            message: "Faculty not found"
        });
    }
});

// ==================================================
// 5. DELETE ALL - Clear entire faculty data
// URL: /api/v1/faculty
// ==================================================
app.delete("/api/v1/faculty", (req, res) => {
    writeData([]);
    res.status(200).json({
        message: "All faculty records cleared successfully",
        data: []
    });
});

// ==================================================
// 6. DELETE - Delete faculty by ID
// URL: /api/v1/faculty/:id
// ==================================================
app.delete("/api/v1/faculty/:id", (req, res) => {
    const facultyId = parseInt(req.params.id);
    const allFaculty = readData();
    const facultyIndex = allFaculty.findIndex((f) => f.id === facultyId);

    if (facultyIndex !== -1) {
        const deletedFaculty = allFaculty.splice(facultyIndex, 1)[0];
        writeData(allFaculty);

        res.status(200).json({
            message: "Faculty deleted successfully",
            data: deletedFaculty
        });
    } else {
        res.status(404).json({
            message: "Faculty not found"
        });
    }
});

// ==================================================
// Start the server
// ==================================================
const PORT = process.env.PORT || 5000;
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}/`);
});
