export function notFound(req, res) {
  res.status(404).json({ message: `No endpoint at ${req.method} ${req.path}` });
}

// Every unexpected error ends here. Details go to the server log, never to the browser.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err.type === "entity.parse.failed") return res.status(400).json({ message: "The request body is not valid JSON" });
  if (err.type === "entity.too.large") return res.status(413).json({ message: "The request body is too large" });
  console.error(err);
  res.status(500).json({ message: "Something went wrong on the server. Please try again." });
}
