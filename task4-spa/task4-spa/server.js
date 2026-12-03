// Task 4 is a front-end task, so the server only serves the static files.
// Routing happens in the browser (hash routing: #/, #/signup, #/habits),
// so the server never needs to know about those paths.
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3003;   // 3003 so it doesn't clash with Tasks 1-3

app.use(express.static(__dirname));
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
