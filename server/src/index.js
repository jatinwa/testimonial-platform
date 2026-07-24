import { app } from "./app.js";

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`Testimonial API listening on http://localhost:${PORT}`);
});
