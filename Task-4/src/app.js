require('dotenv').config({ quiet: true });
const express = require('express');
const connectDB = require('./db/mongoose');
const User = require('./models/user');
const userRouter = require('./routers/user');
const expenseRouter = require('./routers/expense');

const app = express();
app.use(express.json());
app.use(userRouter);
app.use(expenseRouter);

async function start() {
  if (!process.env.JWT_SECRET) throw new Error('Set JWT_SECRET in .env');
  await connectDB();
  await User.init(); // Ensure unique email index exists before requests.
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log('Expense API listening on port ' + port));
}

if (require.main === module) {
  start().catch(err => {
    console.error('Startup failed:', err.message);
    process.exit(1);
  });
}
module.exports = app;
