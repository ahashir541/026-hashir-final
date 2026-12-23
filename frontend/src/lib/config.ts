// Colour schemes people can choose. The first is the default; colours are in globals.css.
export const themes = [
  ["forest", "Forest"],
  ["ocean", "Ocean"],
  ["berry", "Berry"],
  ["marigold", "Marigold"],
] as const;

export const app = {
  name: "Student Task Tracker",
  tagline: "Know what is due before it is late.",
  description: "Keep assignments, quizzes and lab work in one list. Tick them off with one click, or say a new task out loud.",
  home: {
    previewTitle: "This week",
    preview: [
      ["Submit the lab report", "Due today, high priority"],
      ["Revise SQL joins", "Quiz on Friday"],
      ["Finish calculus set 6", "Questions 4 to 12"],
      ["Return library books", "Before the holidays"],
    ],
    stepsTitle: "From “I forgot” to “already done”",
    steps: [
      ["Write it or say it", "One sentence is enough. The form fills itself in and you check it."],
      ["Break it up", "Ask for steps, change them to suit you, and tick them off as you go."],
      ["Finish with one click", "Press the button or drag the card across. Changed your mind? Move it back."],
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
      ["Capture", "Add form with checks", "One sentence to a filled form", "Voice in English, Urdu and Hindi", "Private accounts or a guest list"],
      ["Plan", "Workload Horizon", "Drag to a new day", "Seven-day strip", "Search and status filter", "Steps suggested by AI", "Study plan for the time you have"],
      ["Finish", "Done or Pending in one click", "Drag across the board", "Focus timer", "Undo", "Keyboard commands", "Edit and safe delete"],
      ["Look back", "Pending count", "Daily streak", "Twelve-week activity map", "On-time rate", "Focus time per task", "CSV export"],
    ],
    closing: "Add the task you keep putting off.",
  },
  assistantPrompts: ["What should I do first?", "What is overdue?", "Plan my next three days"],
};

export const priorities = ["Low", "Medium", "High"] as const;
export const statuses = ["Pending", "Done"] as const;
