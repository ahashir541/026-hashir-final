// Colour schemes people can choose. The first is the default; colours are in globals.css.
export const themes = [
  ["sky", "Blue"],
  ["meadow", "Green"],
  ["blossom", "Pink"],
  ["sunrise", "Orange"],
] as const;

export const app = {
  name: "Student Task Tracker",
  tagline: "Every course. Every deadline. One place.",
  description: "For students at any university. Add your courses, bring in your university calendar, and see each assignment and paper before it is due.",
  home: {
    notes: [
      { title: "Database Systems", color: "lime", items: ["Submit the lab report", "Revise SQL joins"] },
      { title: "Calculus II", color: "sky", items: ["Finish problem set 6", "Read chapter four"] },
      { title: "Contract Law paper", color: "coral", items: ["Offer and acceptance", "Past paper, one hour"] },
    ],
    stepsTitle: "Set up once, then just study",
    steps: [
      ["Add your courses", "Name your university and give each course a notebook."],
      ["Bring in your work", "Paste the calendar link from Moodle, Canvas or Google Calendar. New deadlines arrive by themselves. You can also type or say them."],
      ["Answer one question a day", "Before a paper, the tracker asks how ready you are and shows what is left to revise."],
    ],
    voice: {
      title: "Ask out loud",
      text: "Speak in English, Urdu or Hindi. The assistant reads your own tasks and answers with its voice.",
      question: "What should I finish first?",
      answer: "Submit the lab report. It is due today and marked high priority.",
    },
    horizonTitle: "Drag a deadline and watch the hill move",
    horizonText: "The Horizon turns your next ten days into a landscape. A high hill is a heavy day, so spread the work before it arrives.",
    featuresTitle: "Built for a full semester",
    features: [
      ["Capture", "Add form with checks", "One sentence to a filled form", "Voice in English, Urdu and Hindi", "Work from your university calendar", "Private accounts or a guest list"],
      ["Plan", "A notebook for each course", "Paper countdown and readiness", "Workload Horizon", "Drag to a new day", "Seven-day strip", "Search and status filter", "Steps suggested by AI", "Study plan for the time you have"],
      ["Finish", "Done or Pending in one click", "Drag across the board", "Focus timer", "Undo", "Keyboard commands", "Edit and safe delete"],
      ["Look back", "Pending count", "Daily streak", "Twelve-week activity map", "On-time rate", "Focus time per task", "CSV export"],
    ],
    closing: "Add the task you keep putting off.",
  },
  assistantPrompts: ["What should I do first?", "What is overdue?", "Plan my next three days"],
};

export const kinds = ["Assignment", "Quiz", "Paper", "Project", "Other"] as const;
export const periods = ["Daily", "Weekly", "Monthly", "Whole plan"] as const;
export const repeats = ["Never", "Daily", "Weekly", "Monthly"] as const;
export const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const colors = ["sky", "coral", "lime", "violet", "amber", "pink"] as const;
export const priorities = ["Low", "Medium", "High"] as const;
export const statuses = ["Pending", "Done"] as const;
