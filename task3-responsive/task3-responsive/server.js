// Task 3 is a front-end task, so the server only serves the static files.
// You can also just double-click index.html (Bootstrap loads from a CDN, so you need internet).
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3002;   // 3002 so it doesn't clash with Tasks 1 and 2

app.use(express.static(__dirname));
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
