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
      ["See the week", "Pending work is counted for you, and each day shows how much is due."],
      ["Finish with one click", "Press the button or drag the card across. Changed your mind? Move it back."],
    ],
    voice: {
      title: "Ask out loud",
      text: "Speak in English, Urdu or Hindi. The assistant reads your own tasks and answers with its voice.",
      question: "What should I finish first?",
      answer: "Submit the lab report. It is due today and marked high priority.",
    },
    closing: "Add the task you keep putting off.",
  },
  assistantPrompts: ["What should I do first?", "What is overdue?", "Plan my next three days"],
};

export const priorities = ["Low", "Medium", "High"] as const;
export const statuses = ["Pending", "Done"] as const;
