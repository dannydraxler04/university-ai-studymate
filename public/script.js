document.addEventListener("DOMContentLoaded", () => {
    const generateBtn = document.getElementById("generateBtn");
    const resultsSection = document.getElementById("results");
    const lessonTitle = document.getElementById("lesson-title");
    const lessonSummary = document.getElementById("lesson-summary");
    const lessonKeypoints = document.getElementById("lesson-keypoints");
    const lessonMockexam = document.getElementById("lesson-mockexam");
    const lessonProgress = document.getElementById("lesson-progress");

    generateBtn.addEventListener("click", async () => {
        const topic = document.getElementById("topicInput").value.trim();
        const mode = document.querySelector('input[name="mode_s"]:checked')?.value;
        if (!topic) return alert("⚠ Please enter a topic.");
        if (!mode) return alert("⚠ Please select a mode.");

        clearSections();
        resultsSection.style.display = "block";
        lessonTitle.textContent = `Generating "${topic}"...`;

        try {
            if (mode === "quick") {
                const data = await fetchQuickStudy(topic);
                renderQuickStudy(topic, data);
                updateLearningStats(topic);
            } else {
                const [courseCode, courseTitle] = parseCourseInput(topic);
                const data = await fetchFullCourse(courseCode, courseTitle);
                renderFullCourse(data);
            }
        } catch (error) {
            lessonTitle.textContent = "❌ Error generating content";
            console.error(error);
        }
    });

    async function fetchQuickStudy(topic) {
        const res = await fetch("http://localhost:3000/generate-materials", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ topic })
        });
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        return res.json();
    }

    async function fetchFullCourse(courseCode, courseTitle) {
        const res = await fetch("http://localhost:3000/generate-course", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ courseCode, courseTitle })
        });
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        return res.json();
    }

    function renderQuickStudy(topic, data) {
        lessonTitle.textContent = topic;

        lessonSummary.innerHTML = `<h3>Summary</h3><p>${data.summary}</p>`;

        const points = data.summary.split(".").filter(p => p.trim().length > 0);
        lessonKeypoints.innerHTML = `<h3>Key Points</h3><ul>${points.map(p => `<li>${p.trim()}</li>`).join("")}</ul>`;

        if (data.mockExam?.length) {
            lessonMockexam.innerHTML = `<h3>Mock Exam</h3>` +
                data.mockExam.map((q, i) => `
                    <div class="question">
                        <strong>Q${i + 1}:</strong> ${q.question}
                        <ul>${q.options?.map(opt => `<li>${opt}</li>`).join("") || ""}
                        </ul>
                        <p><em>Answer: ${q.answer || "N/A"}</em></p>
                    </div>
                `).join("");
        } else {
            lessonMockexam.innerHTML = "<h3>Mock Exam</h3><p>No mock exam generated.</p>";
        }
    }

    function renderFullCourse(data) {
        lessonTitle.textContent = `${data.courseCode} - ${data.courseTitle}`;

        const markdownContent = marked.parse(data.courseContent);
        lessonSummary.innerHTML = `<h3>Full Semester Course</h3>${markdownContent}`;
        MathJax.typesetPromise();
    }

    function parseCourseInput(input) {
        const parts = input.split(" - ");
        return [parts[0] || "GEN101", parts[1] || parts[0]];
    }

    function clearSections() {
        lessonSummary.innerHTML = "";
        lessonKeypoints.innerHTML = "";
        lessonMockexam.innerHTML = "";
        lessonProgress.innerHTML = "";
    }

    function updateLearningStats(topic) {
        const today = new Date().toISOString().split("T")[0];
        let stats = JSON.parse(localStorage.getItem("studyStats")) || {
            completedTopics: [],
            lastStudyDate: null,
            streak: 0
        };

        if (!stats.completedTopics.includes(topic)) {
            stats.completedTopics.push(topic);
        }

        if (stats.lastStudyDate) {
            const lastDate = new Date(stats.lastStudyDate);
            const diffDays = Math.floor(
                (new Date(today) - lastDate) / (1000 * 60 * 60 * 24)
            );
            if (diffDays === 1) {
                stats.streak += 1;
            } else if (diffDays > 1) {
                stats.streak = 1;
            }
        } else {
            stats.streak = 1;
        }

        stats.lastStudyDate = today;
        localStorage.setItem("studyStats", JSON.stringify(stats));

        lessonProgress.innerHTML = `
            <h3>Your Progress</h3>
            <p>📚 Topics Completed: ${stats.completedTopics.length}</p>
            <p>🔥 Current Streak: ${stats.streak} days</p>
            <div class="progress-bar">
                <div class="progress" style="width:${Math.min((stats.completedTopics.length / 10) * 100, 100)}%"></div>
            </div>
        `;
    }
});
