import express from "express";
import cors from "cors";
import mongoose from "mongoose";

const app = express();
app.use(cors());
app.use(express.json());

// ===== MongoDB =====
const MONGO_URI = "mongodb://127.0.0.1:27017/neoncalc";

mongoose
  .connect(MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB connection error:", err));

const calcSchema = new mongoose.Schema(
  {
    a: { type: Number, required: true },
    b: { type: Number, required: true },
    op: { type: String, enum: ["add", "sub", "mul", "div"], required: true },
    result: { type: Number, required: true },
  },
  { timestamps: true }
);

const Calculation = mongoose.model("Calculation", calcSchema);

// ===== Routes =====

// Calculate and save history (keep last 10)
app.post("/api/calculate", async (req, res) => {
  try {
    const { a, b, op } = req.body;

    const numA = Number(a);
    const numB = Number(b);

    if (Number.isNaN(numA) || Number.isNaN(numB)) {
      return res.status(400).json({ error: "a and b must be valid numbers" });
    }

    let result;
    switch (op) {
      case "add":
        result = numA + numB;
        break;
      case "sub":
        result = numA - numB;
        break;
      case "mul":
        result = numA * numB;
        break;
      case "div":
        if (numB === 0) return res.status(400).json({ error: "Division by zero" });
        result = numA / numB;
        break;
      default:
        return res.status(400).json({ error: "Invalid operation" });
    }

    const saved = await Calculation.create({ a: numA, b: numB, op, result });

    // Trim history to last 10
    const all = await Calculation.find().sort({ createdAt: -1 }).limit(11);
    if (all.length > 10) {
      const toDelete = all.slice(10).map((x) => x._id);
      await Calculation.deleteMany({ _id: { $in: toDelete } });
    }

    return res.json({ result: saved.result });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Server error" });
  }
});

// Get last 10 calculations
app.get("/api/history", async (_req, res) => {
  try {
    const items = await Calculation.find().sort({ createdAt: -1 }).limit(10);
    res.json(
      items.map((x) => ({
        id: x._id,
        a: x.a,
        b: x.b,
        op: x.op,
        result: x.result,
        createdAt: x.createdAt,
      }))
    );
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Server error" });
  }
});
// Clear all history
app.delete("/api/history", async (_req, res) => {
  try {
    await Calculation.deleteMany({});
    res.json({ message: "History cleared successfully" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error" });
  }
});

const PORT = 5000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on http://192.168.1.151:${PORT}`);
});



