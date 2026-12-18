function notFound(req, res) {
  res.status(404).json({ message: "Route not found" });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  console.error(error);
  res.status(500).json({ message: "Invalid Google credential or server error" });
}

module.exports = { notFound, errorHandler };
