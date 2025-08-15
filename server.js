import express from "express"
import cors from "cors"
import bodyParsar from "body-parser"
import { spawn } from "child_process";


const app=express()
app.use(cors())
app.use(bodyParsar.json())



app.post("/runcode", async (req, res) => { // Ensure endpoint matches frontend
 
  
  try {
    const { code, stdin, language } = req.body;
    
    

    if (!language || language.toLowerCase() !== "python") {
      return res.json({
        run: { output: "Execution is only supported for Python." }
      });
    }

    const pythonCmd = process.platform === "win32" ? "python" : "python3";

    let output = "";
    let error = "";

    const pyProcess = spawn(pythonCmd, ["-c", code]);

    // Send stdin if provided
    if (stdin) {
      pyProcess.stdin.write(stdin + "\n");
    }
    pyProcess.stdin.end();

    pyProcess.stdout.on("data", (data) => {
      output += data.toString();
    });

    pyProcess.stderr.on("data", (data) => {
      error += data.toString();
    });

    pyProcess.on("error", (err) => {
      return res.json({
        run: { output: "", stderr: `Failed to start Python: ${err.message}` }
      });
    });

    // Kill the process after 3 mins if it hangs
    const timeout = setTimeout(() => pyProcess.kill("SIGKILL"), 180000);

    pyProcess.on("close", () => {
      clearTimeout(timeout);
      res.json({
        run: {
          output: output.trim(),
          stderr: error.trim()
        }
      });
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Execution failed" });
  }
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Python compiler backend running on port ${PORT}`));