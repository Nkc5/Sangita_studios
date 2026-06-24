const https = require('https');
const fs = require('fs');
const express = require("express");
const router = require("./router/routes");
const cors = require("cors");
const cron = require("node-cron");
const { cleanBlacklistedTokens } = require('./utils/utils');
const swagger = require("swagger-ui-express")
const outPutFile = require("./config/swagger_output.json")
require("dotenv").config({})
const multer = require('multer');


const app = express();

const PORT = process.env.PORT

app.use(cors());
app.use(express.json())

app.use("/", router);

const options = {
  key: fs.readFileSync('ssl/selfsigned.key'),
  cert: fs.readFileSync('ssl/selfsigned.crt'),
   passphrase: 'nitish'
};

cron.schedule("0 0 * * *", () => {
  cleanBlacklistedTokens();
});



app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    console.error('Multer Error:', err);
    return res.status(400).json({ message: 'File upload error', error: err.message });
  } else if (err) {
    console.error('Internal Server Error:', err);
    return res.status(500).json({ message: 'Internal server error', error: err.message });
  }
});



app.use('/sangeetha-apis-doc',swagger.serve, swagger.setup(outPutFile))
app.listen(PORT, (err) => {
    if (!err) {
      console.log(`Backend is Connected to Port ${PORT}`);
    } else {
      console.log("CONNECTION ERROR", err);
    }
  });

// https.createServer(options, app).listen(PORT || 8080, () => {
//   console.log(`HTTPS server running on https://localhost:${PORT || 8080}`);
// }).on('error', (err) => {
//   console.error("HTTPS Server Error:", err);
// });