import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

console.log("✅ Gemini API Key loaded:", process.env.GEMINI_API_KEY ? "Yes" : "No");


app.post("/generate-materials", async (req, res) => {
    const { topic, mode } = req.body;
    if (!topic) {
        return res.status(400).json({ error: "Topic is required" });
    }

    let summaryPrompt = "";
    if (mode === "quick") {
        summaryPrompt = `You are a university-level AI teaching assistant.
Write a **brief, condensed summary** of "${topic}" in **4–6 sentences** using **Markdown format**.
Focus only on the most important points.
Include LaTeX syntax for any math formulas (e.g., $E=mc^2$).
Use clear, academic language suitable for university students.`;
    } else {
        summaryPrompt = `You are a highly knowledgeable university-level AI teaching assistant.
Write a **comprehensive lecture note** on "${topic}" in **at least 1,200 words** using **Markdown format**.
Structure your output as follows:
1. **Introduction** — explain the background and importance of the topic.
2. **Detailed Explanations** — break down each concept step-by-step.
3. **3–5 Real-World Examples** — clearly explain how the topic applies in real situations.
4. **Formulas** — include relevant formulas using LaTeX syntax:
   - Inline: $E = mc^2$
   - Block:
     $$
     \\theta = \\frac{a}{b}
     $$
5. **Summary** — bullet points highlighting the key takeaways.
6. **Practice Questions** — 5 conceptual and/or numerical questions with answers.
Ensure clarity, logical flow, and academic rigor.`;
    }

    try {
        const summary = await generateAIContent(summaryPrompt);

        const mockExamText = await generateAIContent(
            `Create a multiple-choice mock exam on "${topic}" with 5 well-structured questions.
Format the output as a JSON array:
[
  { "question": "...", "options": ["A", "B", "C", "D"], "answer": "A" }
]
Use LaTeX syntax for math where needed.`
        );

        let mockExam;
        try {
            mockExam = JSON.parse(mockExamText);
        } catch {
            mockExam = [{ question: mockExamText }];
        }

        res.json({
            summary: summary.trim(),
            mockExam
        });
    } catch (error) {
        console.error("❌ Backend error:", error);
        res.status(500).json({ error: "Failed to generate materials" });
    }
});

app.post("/generate-course", async (req, res) => {
    const { courseCode, courseTitle } = req.body;
    if (!courseCode || !courseTitle) {
        return res.status(400).json({ error: "Course code and title are required" });
    }

    const coursePrompt = `
You are a top-tier university academic content creator.
Create a **full semester course** in **Markdown** with **LaTeX math notation** where needed.

### Requirements:
1. **Course Overview**:
   - Detailed introduction (200–300 words)
   - 5 clear learning objectives in bullet form

2. **Weekly Modules (12–15 weeks)**:
   - Each week should have:
     - Markdown heading for module title
     - Lecture content: **1,200–1,500 words**
     - 3–5 academic examples (case studies, problems, or applications)
     - Relevant formulas in LaTeX
     - A bullet-point summary
     - 3 discussion questions
     - 5 practice problems with solutions

3. **Style**:
   - Logical progression from basic to advanced
   - Academic rigor — suitable for higher education
   - Use **#**, **##**, and **###** headings properly
   - Do **not** shorten content

### Input:
Course Code: ${courseCode}
Course Title: ${courseTitle}

### Output:
- Begin with "# Course Overview"
- Then "## Learning Objectives"
- Then one section per week: "## Week 1 – [Module Title]" ... "## Week 15 – [Module Title]"
`;

    try {
        const courseContent = await generateAIContent(coursePrompt);
        res.json({ courseCode, courseTitle, courseContent });
    } catch (error) {
        console.error("❌ Backend error:", error);
        res.status(500).json({ error: "Failed to generate course" });
    }
});

async function generateAIContent(prompt) {
    console.log("📝 Sending prompt to Gemini:", prompt);

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent?key=${process.env.GEMINI_API_KEY}`;
    const geminiResponse = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
                maxOutputTokens: 8000,
                temperature: 0.7
            }
        })
    });

    const data = await geminiResponse.json();
    console.log("📥 Gemini raw response:", JSON.stringify(data, null, 2));

    return data.candidates?.[0]?.content?.parts?.[0]?.text || "No response from Gemini";
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
